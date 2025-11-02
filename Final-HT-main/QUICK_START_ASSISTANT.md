# Quick Start: HandsTogether Assistant

## ✅ Installation Complete!

All files have been created and integrated. You're ready to use the assistant!

## 🚀 How to Run

### 1. Start Backend
```bash
cd backend
npm install  # if you haven't already
npm run dev
```

### 2. Start Frontend
```bash
cd frontend
npm install  # if you haven't already
npm run dev
```

### 3. Access the Assistant
1. Log into HandsTogether
2. Look at the sidebar (left side of screen)
3. Scroll down and find the **"Assistant"** button with a bot icon 🤖
4. Click it to open the assistant window

## 💬 Try These Queries

Copy and paste these into the assistant:

```
what is trending
```
- Shows top posts by likes

```
hotels in bangalore
```
- Lists hotels/points of interest

```
posts by [username]
```
- Replace [username] with an actual user's name from your database

```
events happening
```
- Shows upcoming community events

```
for sale
```
- Displays marketplace listings

## 📝 File Structure

```
backend/
├── controllers/
│   └── assistantController.js    ← Main logic
├── routes/
│   └── assistantRoutes.js         ← API routes
└── server.js                      ← Updated with new route

frontend/
├── src/
│   └── components/
│       ├── HandsTogetherAssistant.jsx  ← Chat UI
│       └── Dashboard.jsx               ← Updated with assistant
```

## 🔧 API Endpoint

```
POST http://localhost:8000/api/assistant
Content-Type: application/json
Authorization: Bearer YOUR_TOKEN

{
  "query": "your question"
}
```

## 🐛 Troubleshooting

### "Assistant button not showing"
- Refresh the page
- Check browser console for errors
- Make sure you're logged in

### "Network error" messages
- Verify backend is running on port 8000
- Check MongoDB connection in backend logs
- Ensure you have data in your collections

### "Sorry, I can only answer questions related to..."
- This means no data found for your query
- Try a different question
- Make sure you have posts/events/listings in your database

## 🎨 Customization

### Change Assistant Position
Edit `frontend/src/components/Dashboard.jsx` line ~569:
```javascript
position: 'fixed',
bottom: 20,    // ← Change these numbers
right: 20,     // ← to move it around
```

### Change Colors
Edit `frontend/src/components/HandsTogetherAssistant.jsx` line ~98:
Look for the `styles` object and modify colors there.

### Add New Query Types
Edit `backend/controllers/assistantController.js`:
1. Add keyword matching in `parseQuery()` function (around line 10)
2. Add handler in `handleAssistantQuery()` function (around line 130)

## 📚 Next Steps

1. Add more data to your MongoDB collections
2. Create a `community_faq` collection for FAQs
3. Test different query patterns
4. Customize the UI to match your brand

## 🎉 You're All Set!

The assistant is ready to help your community members find information quickly!

