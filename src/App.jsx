import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Landing from './pages/landing.jsx';
import Login from './pages/login.jsx';
import Register from './pages/register.jsx';
import Dashboard from './pages/dashboard.jsx';
import Booking from './pages/booking.jsx';
import Profile from './pages/profile.jsx';
import TutorDashboard from './pages/tutor-dashboard.jsx';
function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/booking/:tutorId" element={<Booking />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/tutor-dashboard" element={<TutorDashboard />} />
      </Routes> 
    </Router>
  );
}

export default App;
