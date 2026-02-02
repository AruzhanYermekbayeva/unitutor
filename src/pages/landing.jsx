import React from "react";
import { Link } from "react-router-dom";  
import "../styles/landing.css";

export default function Landing() {
  return (
    <div className="landing">
      <nav className="navbar">
        <h2 className="logo">UniTutor</h2>
        <div className="nav-links">
          <Link to="/login">Login</Link>                    
          <Link to="/register" className="btn-primary">     
            Get Started
          </Link>
        </div>
      </nav>

      <div className="hero">
        <div className="hero-text">
          <h1>Find the Right Tutor. Fast.</h1>
          <p>
            Book short, affordable tutoring sessions with top students from
            your university.
          </p>
          <Link to="/register" className="btn-primary big-btn">  
            Book Now
          </Link>
        </div>
        <div className="hero-image">
          <img
            src="src/assets/students.png"
            alt="Students studying"
          />
        </div>
      </div>

     <div className="footer">
  <div className="footer-container">

    <div className="footer-top">

      <div className="footer-brand">
        <h2>TutorBooking</h2>
        <p>Find your perfect tutor easily</p>
      </div>

      <div className="footer-links">
        <h4>Follow us</h4>
        <a href="#">Instagram</a>
        <a href="#">Telegram</a>
        <a href="#">TikTok</a>
      </div>

    </div>

    <div className="footer-bottom">
      © 2026 TutorBooking. All rights reserved.
    </div>

  </div>
</div>


    </div>
  );
}
