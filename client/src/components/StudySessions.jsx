
import { useEffect, useState } from "react";

function StudySessions() {
  const [sessions, setSessions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const [subject, setSubject] = useState("");
  const [topic, setTopic] = useState("");
  const [duration, setDuration] = useState("");
  const [date, setDate] = useState("");

  const totalMinutes = sessions.reduce(
    (total, session) => total + Number(session.duration),
    0
  );

  const totalHours = Math.floor(totalMinutes / 60);
  const remainingMinutes = totalMinutes % 60;

  const averageMinutes =
    sessions.length > 0
      ? Math.round(totalMinutes / sessions.length)
      : 0;

  // Fetch existing study sessions
  useEffect(() => {
    async function fetchSessions() {
      try {
        const token = localStorage.getItem("hilcoelearn-token");

        const response = await fetch(
          "http://localhost:5000/api/study-sessions",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to load study sessions");
        }

        setSessions(data.studySessions || []);
      } catch (error) {
        console.error("Error fetching sessions:", error);
        setError(error.message);
      } finally {
        setIsLoading(false);
      }
    }

    fetchSessions();
  }, []);

  // Create a new study session
  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");
    setIsSaving(true);

    try {
      const token = localStorage.getItem("hilcoelearn-token");

      const response = await fetch(
        "http://localhost:5000/api/study-sessions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            subject,
            topic,
            duration: Number(duration),
            date,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to save study session");
      }

      setSessions((previousSessions) => [
        data.studySession,
        ...previousSessions,
      ]);

      setSubject("");
      setTopic("");
      setDuration("");
      setDate("");
    } catch (error) {
      console.error("Error saving session:", error);
      setFormError(error.message);
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return <p>Loading study sessions...</p>;
  }

  if (error) {
    return <p>{error}</p>;
  }

  return (
    <div className="study-sessions-page">
      <div className="study-sessions-header">
        <h1>Study Sessions</h1>
        <p>Track your study time and progress.</p>
      </div>

      <div className="study-form-section">
        <h2>Record a study session</h2>

        <form className="study-session-form" onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Subject (e.g. Database Systems)"
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            required
          />

          <input
            type="text"
            placeholder="Topic (e.g. Database Normalization)"
            value={topic}
            onChange={(event) => setTopic(event.target.value)}
            required
          />

          <input
            type="number"
            placeholder="Duration in minutes"
            value={duration}
            onChange={(event) => setDuration(event.target.value)}
            min="1"
            required
          />

          <input
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            required
          />

          {formError && (
            <p className="study-form-error">{formError}</p>
          )}

          <button
            className="save-session-button"
            type="submit"
            disabled={isSaving}
          >
            {isSaving ? "Saving..." : "Save session"}
          </button>
        </form>
      </div>

      <div className="study-stats">
        <div className="study-stat-card">
          <h3>Total sessions</h3>
          <p>{sessions.length}</p>
        </div>

        <div className="study-stat-card">
          <h3>Total study time</h3>
          <p>
            {totalHours}h {remainingMinutes}m
          </p>
        </div>

        <div className="study-stat-card">
          <h3>Average session</h3>
          <p>{averageMinutes} min</p>
        </div>
      </div>

      <div className="study-session-list-section">
        <h2>Your study sessions</h2>

        {sessions.length === 0 ? (
          <p className="empty-study-sessions">
            No study sessions yet. Record your first session!
          </p>
        ) : (
          <div className="study-session-list">
            {sessions.map((session) => (
              <div className="study-session-card" key={session._id}>
                <div className="study-session-info">
                  <h3>{session.subject}</h3>
                  <p>{session.topic}</p>
                </div>

                <div className="study-session-meta">
                  <span>{session.duration} minutes</span>
                  <span>
                    {new Date(session.date).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default StudySessions;
