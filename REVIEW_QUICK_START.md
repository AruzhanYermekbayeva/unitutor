# Quick Start Checklist: Review System

## 🔧 Prerequisites
- [ ] Node.js and npm installed
- [ ] MongoDB running locally or connection string configured
- [ ] All dependencies installed (`npm install` in both root and backend)

## 🚀 Startup Steps

### Step 1: Terminal 1 - Start Backend
```bash
cd backend
npm start
```
✓ Wait for: "Server on port 5000"

### Step 2: Terminal 2 - Start Frontend
```bash
npm run dev
```
✓ Wait for: "Local: http://localhost:5173"

## 📱 Testing the Review System

### Quick Test Path:

1. **Login as Student**
   - Go to http://localhost:5173/login
   - Use student credentials
   - Click "Log in"

2. **Access Dashboard**
   - You're automatically on Student Dashboard
   - Look for "Recent Sessions" section

3. **Leave a Review**
   - Find a session with status "completed"
   - Click the ⭐ **Review** button
   - Rate the tutor (1-5 stars)
   - Add optional comment
   - Click "Submit Review"

4. **View Review as Tutor**
   - Log out
   - Login as the tutor
   - Go to http://localhost:5173/tutor-dashboard
   - Click "Reviews" tab
   - See your review!

## 📍 Key URLs

| Page | URL |
|------|-----|
| Login | http://localhost:5173/login |
| Student Dashboard | http://localhost:5173/dashboard |
| Tutor Dashboard | http://localhost:5173/tutor-dashboard |
| Backend API | http://localhost:5000/api |

## 🔌 API Endpoints to Test

### Create Review (requires Bearer token)
```bash
POST http://localhost:5000/api/reviews
```

### Get Tutor Reviews
```bash
GET http://localhost:5000/api/reviews/tutor/{tutorId}
```

### Get My Reviews (requires Bearer token)
```bash
GET http://localhost:5000/api/reviews/student/my-reviews
```

## ✅ Files Modified/Created

### Backend ✏️
- `backend/models/Review.js` - NEW
- `backend/routes/reviews.js` - NEW
- `backend/server.js` - UPDATED (added route)

### Frontend ✏️
- `src/components/ReviewForm.jsx` - NEW
- `src/components/ReviewsList.jsx` - NEW
- `src/pages/dashboard.jsx` - UPDATED (added imports, state, modal)
- `src/pages/tutor-dashboard.jsx` - UPDATED (added imports, tab, content)
- `src/styles/reviews.css` - NEW
- `src/styles/dashboard.css` - UPDATED (added modal styles)

## 🎯 What Works Now

✅ Students can leave reviews on completed sessions  
✅ Reviews show 1-5 star rating  
✅ Students can add optional comments  
✅ Anonymous reviews supported  
✅ Tutors see their average rating updated  
✅ Reviews display on tutor dashboard  
✅ Beautiful responsive UI  
✅ Form validation and error handling  

## ⚠️ If Something's Wrong

**Backend not starting:**
- Check if port 5000 is available
- Verify MongoDB connection
- Check `backend/.env` file exists

**Frontend not showing reviews:**
- Check browser console (F12) for errors
- Verify backend is running
- Clear cache and refresh page

**Reviews not saving:**
- Check network tab in DevTools
- Verify user token is valid
- Check browser console for error messages

## 💡 Pro Tips

- Use browser DevTools (F12) to debug
- Check `Console` tab for JavaScript errors
- Check `Network` tab to see API calls
- Use `Application` tab to view stored token

## 📋 Next Steps

After testing:
1. Create more student/tutor test accounts
2. Test all review operations (create, edit, delete)
3. Test anonymous reviews
4. Verify average rating calculation
5. Test responsiveness on mobile view

---

**All files are ready! Just follow the startup steps above.** ✨
