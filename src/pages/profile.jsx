import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../styles/profile.css";

export default function Profile() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const [activeTab, setActiveTab] = useState("sessions");
  const [user, setUser] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState(null);
  const [editName, setEditName] = useState("");
  const [isEditingName, setIsEditingName] = useState(false);
  const [savingName, setSavingName] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);
  const showNotification = (message, type = "info") => {
    if (!message) return;
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

//грузит профиль
  useEffect(() => {
    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    const loadProfile = async () => {
      try {
        setLoading(true);

        const res = await fetch("http://localhost:5000/api/profile", {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.message || "Failed to load profile");
        }

        const data = await res.json();
        setUser(data);
        setEditName(data.name || "");
      } catch (err) {
        showNotification(err.message || "Failed to load profile", "error");
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [token, navigate]);

  useEffect(() => {
    if (!user || !token) return;

    const loadData = async () => {
      try {
        const path = user.role === "tutor" ? "/api/sessions/my-tutor" : "/api/sessions/my";

        const [sessionsRes, paymentsRes] = await Promise.all([
          fetch(`http://localhost:5000${path}`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch("http://localhost:5000/api/payments", {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        if (sessionsRes.ok) {
          const data = await sessionsRes.json();
          setSessions(Array.isArray(data) ? data : []);
        } else {
          showNotification("Failed to load sessions", "error");
        }

        if (paymentsRes.ok) {
          const data = await paymentsRes.json();
          setPaymentMethods(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        showNotification(err.message || "Failed to load data", "error");
      }
    };

    loadData();
  }, [user, token]);

//is it possible to cancel
  const canCancel = (session) => {
    if (!session || session.status === "cancelled" || session.status === "completed") return false;

    try {
      const dt = new Date(`${session.date}T${session.time || "00:00"}:00`);
      if (isNaN(dt.getTime())) return false;
      const hoursLeft = (dt - new Date()) / (1000 * 60 * 60);
      return hoursLeft > 2;
    } catch {
      return false;
    }
  };

  const handleCancel = async (sessionId) => {
    setCancellingId(sessionId);

    try {
      const res = await fetch(`http://localhost:5000/api/sessions/${sessionId}/cancel`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || "Failed to cancel session");
      }

      setSessions((prev) =>
        prev.map((s) => (s._id === sessionId ? { ...s, status: "cancelled" } : s))
      );

      showNotification("Session cancelled successfully", "success");
    } catch (err) {
      showNotification(err.message || "Failed to cancel session", "error");
    } finally {
      setCancellingId(null);
    }
  };

  //saving name
  const handleSaveName = async () => {
    if (!token || !editName.trim() || editName === user.name) return;

    setSavingName(true);

    try {
      const res = await fetch("http://localhost:5000/api/profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name: editName.trim() }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || "Failed to update name");
      }

      const updated = await res.json();
      setUser(updated);
      setIsEditingName(false);
      showNotification("Name updated successfully", "success");
    } catch (err) {
      showNotification(err.message || "Failed to update name", "error");
    } finally {
      setSavingName(false);
    }
  };

  const { upcoming, past, cancelled } = useMemo(() => {
    if (!Array.isArray(sessions) || sessions.length === 0) {
      return { upcoming: [], past: [], cancelled: [] };
    }

    const now = new Date();

    const sorted = [...sessions].sort((a, b) => {
      const da = new Date(`${a.date}T${a.time || "00:00"}:00`);
      const db = new Date(`${b.date}T${b.time || "00:00"}:00`);
      return da - db;
    });

    return {
      upcoming: sorted.filter(
        (s) =>
          new Date(`${s.date}T${s.time || "00:00"}:00`) >= now &&
          s.status !== "cancelled" &&
          s.status !== "completed"
      ),
      past: sorted.filter(
        (s) =>
          (new Date(`${s.date}T${s.time || "00:00"}:00`) < now || s.status === "completed") &&
          s.status !== "cancelled"
      ),
      cancelled: sorted.filter((s) => s.status === "cancelled"),
    };
  }, [sessions]);

  const deletePayment = async (id) => {
    try {
      const res = await fetch(`http://localhost:5000/api/payments/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) throw new Error("Failed to delete payment method");

      setPaymentMethods((prev) => prev.filter((p) => p._id !== id));
      showNotification("Payment method deleted", "success");
    } catch (err) {
      showNotification(err.message || "Failed to delete payment method", "error");
    }
  };

  if (loading) return <div className="loading">Loading profile...</div>;
  if (!user) return <div className="empty">No profile data</div>;

  return (
    <div className="profile-page">
      {notification && (
        <div className={`notification notification-${notification.type}`}>
          <span className="notification-message">{notification.message}</span>
          <button
            className="notification-close"
            onClick={() => setNotification(null)}
            aria-label="Close"
          >
            ×
          </button>
        </div>
      )}

      <div className="profile-layout">
        <aside className="profile-sidebar">
          <div className="user-card">
            <div className="avatar">👤</div>
            <div className="user-info">
              <h2>{user.name || "Name not set"}</h2>
              <p>{user.email}</p>
            </div>
          </div>

          <nav className="sidebar-nav">
            <button
              className={activeTab === "sessions" ? "nav-btn active" : "nav-btn"}
              onClick={() => setActiveTab("sessions")}
            >
              My Sessions
            </button>
            <button
              className={activeTab === "payments" ? "nav-btn active" : "nav-btn"}
              onClick={() => setActiveTab("payments")}
            >
              Payments
            </button>
            <button
              className={activeTab === "account" ? "nav-btn active" : "nav-btn"}
              onClick={() => setActiveTab("account")}
            >
              Account
            </button>
          </nav>

          <Link
            className="back-link"
            to={user.role === "tutor" ? "/tutor-dashboard" : "/dashboard"}
          >
            ← Back to dashboard
          </Link>
        </aside>

        <main className="profile-content">
          {activeTab === "sessions" && (
            <section className="panel">
              <div className="panel-header">
                <h1>My Sessions</h1>
                {user.role === "student" && (
                  <Link className="panel-action" to="/dashboard">
                    Book new session →
                  </Link>
                )}
              </div>

              {sessions.length === 0 ? (
                <div className="empty-state">
                  <h3>No sessions yet</h3>
                  {user.role === "student" ? (
                    <>
                      <p>Book your first session in the dashboard.</p>
                      <Link to="/dashboard" className="primary-link">
                        Find a tutor →
                      </Link>
                    </>
                  ) : (
                    <p>No booked sessions yet.</p>
                  )}
                </div>
              ) : (
                <>
                  <h2 className="subhead">Upcoming Sessions</h2>
                  {upcoming.length === 0 ? (
                    <p className="muted">No upcoming sessions</p>
                  ) : (
                    <div className="sessions-list">
                      {upcoming.map((s) => {
                        const can = canCancel(s);
                        const isCancelling = cancellingId === s._id;

                        return (
                          <div className="session-item upcoming" key={s._id}>
                            <div className="session-left">
                              <div className="session-title">
                                {user.role === "tutor"
                                  ? s.studentId?.name || "Student"
                                  : s.tutorId?.name || "Tutor"}{" "}
                                • {s.subject || "No subject"}
                              </div>
                              <div className="session-meta">
                                {s.date} {s.time || "—"} • {s.duration} min • {s.price || 0} ₸
                              </div>
                              {user.role === "student" && s.tutorId?.telegram && (
                                <div className="tutor-telegram">
                                  Tutor Telegram:{" "}
                                  <a
                                    href={`https://t.me/${s.tutorId.telegram.replace("@", "")}`}
                                    target="_blank"
                                    rel="noreferrer"
                                  >
                                    {s.tutorId.telegram}
                                  </a>
                                </div>
                              )}
                            </div>

                            <div className="session-right">
                              {can ? (
                                <button
                                  className="cancel-btn"
                                  onClick={() => handleCancel(s._id)}
                                  disabled={isCancelling}
                                >
                                  {isCancelling ? "Cancelling..." : "Cancel"}
                                </button>
                              ) : (
                                <span className="badge ok">Upcoming</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <h2 className="subhead">Past Sessions</h2>
                  {past.length === 0 ? (
                    <p className="muted">No past sessions</p>
                  ) : (
                    <div className="sessions-list">
                      {past.map((s) => (
                        <div className="session-item past" key={s._id}>
                          <div className="session-left">
                            <div className="session-title">
                              {user.role === "tutor"
                                ? s.studentId?.name || "Student"
                                : s.tutorId?.name || "Tutor"}{" "}
                              • {s.subject || "No subject"}
                            </div>
                            <div className="session-meta">
                              {s.date} {s.time || "—"} • {s.duration} min • {s.price || 0} ₸
                            </div>
                          </div>
                          <div className="session-right">
                            <span className={`badge ${s.status === "completed" ? "ok" : "neutral"}`}>
                              {s.status === "completed" ? "Finished" : "Past"}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {cancelled.length > 0 && (
                    <>
                      <h2 className="subhead">Cancelled Sessions</h2>
                      <div className="sessions-list">
                        {cancelled.map((s) => (
                          <div className="session-item cancelled" key={s._id}>
                            <div className="session-left">
                              <div className="session-title">
                                {user.role === "tutor"
                                  ? s.studentId?.name || "Student"
                                  : s.tutorId?.name || "Tutor"}{" "}
                                • {s.subject || "No subject"}
                              </div>
                              <div className="session-meta">
                                {s.date} {s.time || "—"} • {s.duration} min • {s.price || 0} ₸
                              </div>
                            </div>
                            <div className="session-right">
                              <span className="badge error">Cancelled</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </>
              )}
            </section>
          )}

          {activeTab === "payments" && (
            <section className="panel">
              <div className="panel-header">
                <h1>Payment Methods</h1>
                <button className="ghost-btn" type="button">
                  + Add Payment Method
                </button>
              </div>

              {paymentMethods.length === 0 ? (
                <p className="muted">No payment methods added yet</p>
              ) : (
                <div className="cards-grid">
                  {paymentMethods.map((p) => (
                    <div className="pay-card" key={p._id}>
                      <div className="pay-top">
                        <div>
                          <div className="pay-type">{p.method || "Unknown"}</div>
                          <div className="pay-last4">
                            **** **** **** {p.details?.slice(-4) || "—"}
                          </div>
                        </div>
                        {p.isDefault && <div className="badge ok">Default</div>}
                      </div>

                      <button
                        className="danger-btn"
                        type="button"
                        onClick={() => deletePayment(p._id)}
                        disabled={p.isDefault}
                      >
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {activeTab === "account" && (
            <section className="panel">
              <div className="panel-header">
                <h1>Account Settings</h1>
              </div>

              <div className="account-content">
                <div className="form-row">
                  <label>Email</label>
                  <input
                    type="email"
                    value={user.email || ""}
                    readOnly
                    disabled
                    className="read-only"
                  />
                </div>

                <div className="form-row">
                  <label>Name</label>
                  {isEditingName ? (
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      autoFocus
                    />
                  ) : (
                    <div className="read-only-value">
                      {user.name || "Name not specified"}
                      <button
                        className="edit-btn small"
                        onClick={() => setIsEditingName(true)}
                        type="button"
                      >
                        Edit
                      </button>
                    </div>
                  )}
                </div>

                {isEditingName && (
                  <div className="form-actions">
                    <button
                      className="primary-btn"
                      onClick={handleSaveName}
                      disabled={savingName || !editName.trim() || editName === user.name}
                    >
                      {savingName ? "Saving..." : "Save Name"}
                    </button>

                    <button
                      className="secondary-btn"
                      onClick={() => {
                        setIsEditingName(false);
                        setEditName(user.name || "");
                      }}
                      disabled={savingName}
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}