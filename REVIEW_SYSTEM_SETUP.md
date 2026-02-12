# Complete Setup Guide: Review System for UniTutor

This guide provides step-by-step instructions to integrate the student review system into your UniTutor project.

## ✅ What Has Been Completed

All necessary backend and frontend files have been created and integrated:

### Backend Files Created:
1. **[backend/models/Review.js](../../backend/models/Review.js)** - Database schema for reviews
2. **[backend/routes/reviews.js](../../backend/routes/reviews.js)** - API endpoints for review operations
3. **[backend/server.js](../../backend/server.js)** - Updated with reviews route

### Frontend Files Created:
1. **[src/components/ReviewForm.jsx](../../src/components/ReviewForm.jsx)** - Form for students to leave reviews
2. **[src/components/ReviewsList.jsx](../../src/components/ReviewsList.jsx)** - Display tutor reviews
3. **[src/styles/reviews.css](../../src/styles/reviews.css)** - Styling for review components

### Pages Updated:
1. **[src/pages/dashboard.jsx](../../src/pages/dashboard.jsx)** - Student dashboard with review button
2. **[src/pages/tutor-dashboard.jsx](../../src/pages/tutor-dashboard.jsx)** - Tutor dashboard with reviews tab

## 🚀 Installation Steps

### Step 1: Install Backend Dependencies

```bash
cd backend
npm install
```

The review system uses existing dependencies from your `backend/package.json`.

### Step 2: Install Frontend Dependencies

```bash
npm install
```

No additional packages needed - review system uses existing dependencies (React, SweetAlert2, etc.).

### Step 3: Start the Backend Server

```bash
cd backend
npm start
```

Expected output:
```
Server on port 5000
```

The server should now have `/api/reviews` endpoints available.

### Step 4: Start the Frontend Development Server

In a new terminal (from project root):

```bash
npm run dev
```

Expected output:
```
  VITE v5.x.x  ready in xxx ms
  ➜  Local:   http://localhost:5173/
```

## 📋 How the Review System Works

### For Students:

1. **View Sessions**: Go to Student Dashboard
2. **Leave Review**: Click the ⭐ **Review** button on any completed session
3. **Fill Form**:
   - Select rating (1-5 stars)
   - Optional: Write a comment (max 1000 chars)
   - Optional: Check "Leave as anonymous review"
   - Click "Submit Review"

### For Tutors:

1. **View Reviews**: Go to Tutor Dashboard
2. **Click Reviews Tab**: See all reviews received
3. **View Details**:
   - Student name (or "Anonymous Student" if anonymous)
   - Rating (1-5 stars)
   - Comment text
   - Review date
   - Average rating and review count

## 🔌 API Endpoints

### Review Endpoints:

| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| POST | `/api/reviews` | ✓ | Create a review |
| GET | `/api/reviews/tutor/:tutorId` | | Get tutor's reviews |
| GET | `/api/reviews/:reviewId` | | Get single review |
| PUT | `/api/reviews/:reviewId` | ✓ | Update own review |
| DELETE | `/api/reviews/:reviewId` | ✓ | Delete own review |
| GET | `/api/reviews/student/my-reviews` | ✓ | Get student's reviews |

### Example Request (Create Review):

```bash
curl -X POST http://localhost:5000/api/reviews \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "tutorId": "tutor-id-here",
    "sessionId": "session-id-here",
    "rating": 5,
    "comment": "Great tutor!",
    "isAnonymous": false
  }'
```

## 📁 File Structure

```
unitutor/
├── backend/
│   ├── models/
│   │   ├── Review.js          ✨ NEW
│   │   ├── User.js
│   │   ├── Session.js
│   │   └── ...
│   ├── routes/
│   │   ├── reviews.js         ✨ NEW
│   │   ├── auth.js
│   │   └── ...
│   └── server.js              ✏️ UPDATED
├── src/
│   ├── components/
│   │   ├── ReviewForm.jsx     ✨ NEW
│   │   ├── ReviewsList.jsx    ✨ NEW
│   │   └── ...
│   ├── pages/
│   │   ├── dashboard.jsx      ✏️ UPDATED
│   │   ├── tutor-dashboard.jsx ✏️ UPDATED
│   │   └── ...
│   └── styles/
│       ├── reviews.css        ✨ NEW
│       ├── dashboard.css      ✏️ UPDATED
│       └── ...
└── ...
```

## 🎨 Features Included

✅ **Star Rating System** - 1-5 star visual rating  
✅ **Comments** - Optional detailed feedback (max 1000 chars)  
✅ **Anonymous Reviews** - Students can leave anonymous feedback  
✅ **Auto Rating Calculation** - Tutor average rating updates automatically  
✅ **Review Management** - Students can edit/delete their own reviews  
✅ **Review Display** - Beautiful card-based review display  
✅ **Responsive Design** - Works on mobile, tablet, and desktop  
✅ **Validation** - Client & server-side validation  
✅ **Error Handling** - User-friendly error messages with SweetAlert2  

## ⚠️ Important Notes

### Database:
- Make sure MongoDB is running and connection is configured in [backend/config/db.js](../../backend/config/db.js)
- Review schema includes a unique index on `sessionId` (only one review per session)

### Authentication:
- Reviews require valid JWT token in Authorization header
- Students can only modify/delete their own reviews
- Tutor reviews are public (but student names hidden if anonymous)

### Ports:
- Backend: `http://localhost:5000` (API requests)
- Frontend: `http://localhost:5173` (Vite dev server)

Make sure both ports are available before starting.

## 🧪 Testing the System

### Test Student Review:

1. Login as a student
2. Navigate to Dashboard
3. Find a completed session
4. Click the "⭐ Review" button
5. Fill out the form
6. Submit

### Test Tutor Reviews:

1. Login as a tutor
2. Go to Tutor Dashboard
3. Click the "Reviews" tab
4. View all reviews you've received

### Test API Directly:

```bash
# Get reviews for a tutor
curl http://localhost:5000/api/reviews/tutor/{tutorId}

# Get your own reviews (requires token)
curl -H "Authorization: Bearer YOUR_TOKEN" \
     http://localhost:5000/api/reviews/student/my-reviews
```

## 🐛 Troubleshooting

### Issue: "Review button not showing"
- Make sure session status is `completed`
- Check browser console for errors
- Verify token is valid

### Issue: "Cannot POST /api/reviews"
- Make sure backend server is running
- Check that reviews route is registered in server.js
- Verify Authorization header has valid token

### Issue: "Database error"
- Check MongoDB connection
- Make sure Review model is imported in server
- Check database logs

### Issue: "Review not displaying"
- Refresh the page
- Check browser console for API errors
- Verify tutor ID is correct

## 📞 Support

If you encounter any issues:

1. Check the browser console (F12) for JavaScript errors
2. Check the server logs for backend errors
3. Verify all services are running:
   - MongoDB
   - Backend server (port 5000)
   - Frontend dev server (port 5173)

## ✨ Next Steps

You can enhance the review system further:

- Add email notifications when tutor receives review
- Add review moderation system
- Add helpful/unhelpful voting
- Add review images
- Add review categories (Communication, Knowledge, Punctuality, etc.)
- Add review reply system for tutors

---

**Status**: ✅ All files created and integrated. Ready to test!
