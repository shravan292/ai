# HandsTogether Assistant Integration Guide

## Overview
The HandsTogether Assistant is an AI-powered chatbot integrated into your community platform that helps users find information from your MongoDB database.

## Features
- Query posts by user
- Find trending posts
- Search for hotels/points of interest
- Browse upcoming events
- Explore marketplace listings
- View public chat groups
- Access community FAQs

## Installation

### Backend Setup
The backend is already configured with:
1. **Controller**: `backend/controllers/assistantController.js`
2. **Routes**: `backend/routes/assistantRoutes.js`
3. **Server Integration**: Already added to `backend/server.js`

### Frontend Setup
The frontend component is ready:
1. **Component**: `frontend/src/components/HandsTogetherAssistant.jsx`
2. **Dashboard Integration**: Already added to `frontend/src/components/Dashboard.jsx`

## Usage

### For Users
1. Log into your HandsTogether account
2. Click the "Assistant" button in the sidebar (bottom of the menu)
3. The assistant window will appear in the bottom-right corner
4. Ask questions about your community data

### Example Queries
- **User Posts**: "user @john posts" or "posts by john"
- **Trending**: "what is trending" or "top posts"
- **Hotels**: "hotels in bangalore" or "nearby hotels"
- **Events**: "events happening" or "upcoming events"
- **Listings**: "for sale" or "listings"
- **Chats**: "public chat groups"
- **Help**: "faq" or "help"

## API Endpoint
```
POST http://localhost:8000/api/assistant
Content-Type: application/json
Authorization: Bearer <token>

{
  "query": "your question here"
}
```

## How It Works

### Intent Parsing
The assistant uses simple keyword matching to determine intent:
- Searches for keywords like "trending", "hotel", "event", etc.
- Matches user patterns like "user @username" or "posts by username"
- Falls back to "unknown" for unrecognized queries

### Data Retrieval
- Queries MongoDB collections based on parsed intent
- Returns top 3-5 most relevant results
- Summarizes large data sets for easy reading

### Personalization
- Uses JWT token to identify logged-in users
- Filters listings by user's neighborhood
- Provides personalized responses when applicable

## Security
- No external AI/LLM services used
- All data comes from your MongoDB database
- JWT authentication required for personalized responses
- No sensitive data (like emails) exposed in results

## Troubleshooting

### Assistant Not Showing
- Check if you're logged in
- Verify the Dashboard component imported `HandsTogetherAssistant`
- Check browser console for errors

### Queries Not Working
1. Verify MongoDB connection: Check `backend/server.js` logs
2. Check collections exist: Ensure posts, users, etc. have data
3. Verify JWT_SECRET is set in `.env` file

### FAQ Not Working
Create a `community_faq` collection in MongoDB with documents:
```json
{
  "question": "How do I post?",
  "answer": "Click the Post button and fill in the form..."
}
```

## Customization

### Adding New Intents
Edit `backend/controllers/assistantController.js`:
1. Add keyword matching in `parseQuery()` function
2. Add intent handler in `handleAssistantQuery()`

### Styling the Assistant
Edit inline styles in `frontend/src/components/HandsTogetherAssistant.jsx`:
- Colors, fonts, sizes in the `styles` object

## Future Enhancements
- Natural language processing (NLP) integration
- Machine learning for better intent recognition
- Voice input support
- Multi-language support
- Chat history persistence

## Support
For issues or questions, contact your development team or check the main project README.

