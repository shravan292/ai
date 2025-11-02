import mongoose from 'mongoose';
import PostModel from '../models/Post.js';
import UserModel from '../models/User.js';
import PointOfInterestModel from '../models/PointOfInterest.js';
import ListingModel from '../models/Listing.js';
import ChatModel from '../models/Chat.js';
import jwt from 'jsonwebtoken';

/**
 * Simple rule-based parser to determine which collection(s) to query.
 * This intentionally avoids complex NLP or external services.
 */
const parseQuery = (text) => {
  const q = text.toLowerCase();

  // user posts e.g., "user @rohan posts" or "posts by rohan"
  const userMatch = q.match(/(?:user\s*@?([a-z0-9_]+))|(?:posts\s+by\s+([a-z0-9_]+))/i);
  if (userMatch) {
    const username = (userMatch[1] || userMatch[2]).trim();
    return { intent: 'user_posts', username };
  }

  if (q.includes('trending') || q.includes('what is trending') || q.includes('top posts')) {
    return { intent: 'trending_posts' };
  }

  // nearby hotels: "nearby hotels in bangalore" or "hotels in bangalore"
  const hotelsMatch = q.match(/(?:hotels?|places)\s+(?:in|near|nearby)\s+([a-z\s]+)/i) || q.match(/(?:nearby|closest)\s+hotels?/i);
  if (q.includes('hotel') || hotelsMatch) {
    const city = hotelsMatch && hotelsMatch[1] ? hotelsMatch[1].trim() : null;
    return { intent: 'hotels', city };
  }

  // events
  if (q.includes('event') || q.includes('events happening') || q.includes('upcoming events')) {
    return { intent: 'events' };
  }

  // listings or sales
  if (q.includes('for sale') || q.includes('listing') || q.includes('sale') || q.includes('donation')) {
    return { intent: 'listings' };
  }

  // chats (public)
  if (q.includes('public chat') || q.includes('groups') || q.includes('chat groups')) {
    return { intent: 'public_chats' };
  }

  // faq
  if (q.includes('faq') || q.includes('how do i') || q.includes('help') || q.includes('admin faq')) {
    return { intent: 'faq' };
  }

  // fallback unknown
  return { intent: 'unknown' };
};

/**
 * Helper to safely summarize documents (no schema leaking).
 * We pick a few high-value fields depending on the collection.
 */
const summarizeDocs = (collectionName, docs) => {
  const summaries = [];

  docs.forEach((doc) => {
    if (!doc) return;
    // Convert Mongoose Document to POJO safely
    const obj = typeof doc.toObject === 'function' ? doc.toObject() : doc;

    if (collectionName === 'posts') {
      summaries.push({
        title: obj.title,
        category: obj.category,
        excerpt: obj.content && obj.content.slice(0, 220),
        likesCount: Array.isArray(obj.likes) ? obj.likes.length : obj.likes || 0,
        id: obj._id
      });
    } else if (collectionName === 'hotels' || collectionName === 'points_of_interest') {
      summaries.push({
        name: obj.name,
        category: obj.category,
        rating: obj.rating,
        address: obj.address,
        coords: obj.coordinates,
        id: obj._id
      });
    } else if (collectionName === 'listings') {
      summaries.push({
        title: obj.title,
        price: obj.price,
        category: obj.category,
        description: obj.description && obj.description.slice(0, 220),
        id: obj._id
      });
    } else if (collectionName === 'users') {
      summaries.push({
        name: obj.name,
        email: obj.email ? 'hidden' : undefined, // never reveal emails directly
        role: obj.role,
        profilePicUrl: obj.profilePicUrl,
        id: obj._id
      });
    } else if (collectionName === 'chats') {
      summaries.push({
        participantsCount: obj.participants ? obj.participants.length : 0,
        lastMessageAt: obj.lastMessage,
        isGroup: !!obj.isGroupChat,
        groupName: obj.groupName,
        id: obj._id
      });
    } else if (collectionName === 'faq' || collectionName === 'community_faq') {
      summaries.push({
        question: obj.question || obj.title || obj.q,
        answer: obj.answer ? (obj.answer.length > 300 ? obj.answer.slice(0, 300) + '...' : obj.answer) : undefined,
        id: obj._id
      });
    } else {
      // Generic fallback
      summaries.push({
        id: obj._id,
        preview: JSON.stringify(Object.keys(obj).slice(0,5))
      });
    }
  });

  return summaries;
};

// Main controller
export const handleAssistantQuery = async (req, res) => {
  try {
    const { query } = req.body;
    if (!query || typeof query !== 'string') {
      return res.status(400).json({ error: 'Query is required' });
    }

    // Optional: extract user from JWT if provided (to personalize)
    let currentUserId = null;
    const authHeader = req.headers.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      try {
        const payload = jwt.verify(token, process.env.JWT_SECRET || 'changeme');
        currentUserId = payload.userId;
      } catch (e) {
        // ignore invalid token - personalisation is optional
      }
    }

    const parsed = parseQuery(query);

    // Allowed collections mapping
    // NOTE: the code prefers Mongoose models when available, else direct collection reads
    if (parsed.intent === 'user_posts') {
      // find user by name-like handle (case-insensitive)
      const username = parsed.username;
      const user = await UserModel.findOne({ name: new RegExp(`^${username}$`, 'i') }).select('_id name');
      if (!user) {
        return res.json({ reply: "Sorry, I can only answer questions related to the HandsTogether community data." });
      }
      const posts = await PostModel.find({ createdBy: user._id }).sort({ createdAt: -1 }).limit(5);
      if (!posts || posts.length === 0) {
        return res.json({ reply: `No posts found for user ${user.name}.` });
      }
      const summary = summarizeDocs('posts', posts);
      return res.json({
        reply: `Top posts by ${user.name}:`,
        results: summary
      });
    }

    if (parsed.intent === 'trending_posts') {
      // trending: sort by likes count (preferably array length)
      const posts = await PostModel.find({})
        .sort({ createdAt: -1 })
        .limit(50)
        .lean();

      // compute likes length safely and choose top 5
      posts.forEach(p => {
        p._likesCount = Array.isArray(p.likes) ? p.likes.length : (p.likes || 0);
      });

      posts.sort((a,b) => (b._likesCount - a._likesCount) || (new Date(b.createdAt) - new Date(a.createdAt)));
      const top = posts.slice(0,5);
      const summary = summarizeDocs('posts', top);
      return res.json({ reply: 'Trending posts in the community:', results: summary });
    }

    if (parsed.intent === 'hotels') {
      // Query points_of_interest collection for hotels
      const filter = { category: 'hotels' };
      if (parsed.city) {
        // try to match city text in name or address (simple)
        filter.$or = [
          { name: new RegExp(parsed.city, 'i') },
          { address: new RegExp(parsed.city, 'i') }
        ];
      }
      const hotels = await PointOfInterestModel.find(filter).limit(5);
      if (!hotels || hotels.length === 0) {
        return res.json({ reply: "Sorry, I can only answer questions related to the HandsTogether community data." });
      }
      const summary = summarizeDocs('hotels', hotels);
      return res.json({ reply: 'Nearby hotels / POIs:', results: summary });
    }

    if (parsed.intent === 'events') {
      // events stored in posts with category 'Events'
      const events = await PostModel.find({ category: 'Events' }).sort({ createdAt: -1 }).limit(5);
      if (!events || events.length === 0) {
        return res.json({ reply: 'No upcoming events found.' });
      }
      const summary = summarizeDocs('posts', events);
      return res.json({ reply: 'Upcoming events in the community:', results: summary });
    }

    if (parsed.intent === 'listings') {
      let filter = {};
      if (currentUserId) {
        try {
          const user = await UserModel.findById(currentUserId);
          if (user && user.neighborhoodId) {
            filter.neighborhoodId = user.neighborhoodId;
          }
        } catch (err) {
          console.error('Error fetching user for listings:', err);
        }
      }
      
      const listings = await ListingModel.find(filter)
        .sort({ createdAt: -1 })
        .limit(5);
      if (!listings || listings.length === 0) {
        return res.json({ reply: "Sorry, I can only answer questions related to the HandsTogether community data." });
      }
      const summary = summarizeDocs('listings', listings);
      return res.json({ reply: 'Marketplace listings:', results: summary });
    }

    if (parsed.intent === 'public_chats') {
      // find chats that look like public groups (isGroupChat:true)
      const chats = await ChatModel.find({ isGroupChat: true }).sort({ lastMessage: -1 }).limit(5);
      if (!chats || chats.length === 0) {
        return res.json({ reply: 'No public groups found.' });
      }
      const summary = summarizeDocs('chats', chats);
      return res.json({ reply: 'Public chat groups:', results: summary });
    }

    if (parsed.intent === 'faq') {
      // try reading a collection named community_faq if it exists
      const collections = await mongoose.connection.db.listCollections().toArray();
      const hasFaq = collections.find(c => c.name === 'community_faq' || c.name === 'faqs');
      if (!hasFaq) {
        return res.json({ reply: "Sorry, I can only answer questions related to the HandsTogether community data." });
      }
      const faqDocs = await mongoose.connection.db.collection(hasFaq.name).find({}).limit(5).toArray();
      if (!faqDocs || faqDocs.length === 0) {
        return res.json({ reply: 'No FAQ entries found.' });
      }
      const summary = summarizeDocs('faq', faqDocs);
      return res.json({ reply: 'Community FAQs:', results: summary });
    }

    // Unknown intent -> fallback per rules
    return res.json({ reply: "Sorry, I can only answer questions related to the HandsTogether community data." });
  } catch (err) {
    console.error('Assistant error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

