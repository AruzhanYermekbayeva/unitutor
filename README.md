# UniTutor

Student-to-student tutoring platform. Students offer tutoring sessions in subjects they know and find tutors among peers. Communication happens via Telegram.

## Features

- Student and tutor profiles with subjects and bio
- Tutor search and discovery
- Session booking with date, time, and duration
- Reviews and ratings
- JWT-based authentication
- Role-based access (student / tutor)

## Tech Stack

| Layer | Stack |
|---|---|
| Frontend | React 19, React Router, Vite |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| Auth | JWT, bcrypt |

## Project Structure

```
├── backend/
│   ├── config/db.js          # MongoDB connection
│   ├── middleware/
│   │   └── authMiddleware.js # JWT verification
│   ├── models/
│   │   ├── User.js           # User model (student/tutor)
│   │   ├── Session.js        # Booking model
│   │   ├── Schedule.js       # Tutor availability
│   │   └── Payment.js        # Payment records
│   ├── routes/
│   │   ├── auth.js           # Register / login
│   │   ├── sessions.js       # Booking management
│   │   ├── profile.js        # Profile CRUD
│   │   ├── schedule.js       # Availability
│   │   └── payments.js       # Payment routes
│   └── server.js             # Entry point
└── src/
    └── pages/
        ├── landing.jsx
        ├── login.jsx
        ├── register.jsx
        ├── dashboard.jsx
        ├── tutor-dashboard.jsx
        ├── profile.jsx
        └── booking.jsx
```

## Getting Started

**Backend:**
```bash
cd backend
npm install
```

Create `backend/.env`:
```
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
PORT=5000
```

```bash
npm start
```

**Frontend:**
```bash
npm install
npm run dev
```

Open `http://localhost:5173`
