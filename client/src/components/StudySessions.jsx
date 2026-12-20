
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
  const [editingSessionId, setEditingSessionId] = useState(null);
  const [isDeleting, setIsDeleting] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("All");
  const [selectedDate, setSelectedDate] = useState("");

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

// Start editing a study session
function handleEdit(session) {
  setEditingSessionId(session._id);
  setSubject(session.subject);
  setTopic(session.topic);
  setDuration(String(session.duration));

  const sessionDate = new Date(session.date);
  const formattedDate = new Date(
    sessionDate.getTime() - sessionDate.getTimezoneOffset() * 60000
  )
    .toISOString()
    .split("T")[0];

  setDate(formattedDate);
  setFormError("");
}
// Delete a study session
async function handleDelete(sessionId) {
  const confirmDelete = window.confirm(
    "Are you sure you want to delete this study session?"
  );

  if (!confirmDelete) return;

  setIsDeleting(sessionId);

  try {
    const token = localStorage.getItem("hilcoelearn-token");

    const response = await fetch(
      `http://localhost:5000/api/study-sessions/${sessionId}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to delete study session");
    }

    setSessions((previousSessions) =>
      previousSessions.filter((session) => session._id !== sessionId)
    );

    if (editingSessionId === sessionId) {
      setEditingSessionId(null);
      setSubject("");
      setTopic("");
      setDuration("");
      setDate("");
    }
  } catch (error) {
    console.error("Error deleting session:", error);
    setFormError(error.message);
  } finally {
    setIsDeleting(null);
  }
}

  // Create a new study session
  // Create or update a study session
async function handleSubmit(event) {
  event.preventDefault();
  setFormError("");
  setIsSaving(true);

  try {
    const token = localStorage.getItem("hilcoelearn-token");

    const isEditing = Boolean(editingSessionId);

    const response = await fetch(
      isEditing
        ? `http://localhost:5000/api/study-sessions/${editingSessionId}`
        : "http://localhost:5000/api/study-sessions",
      {
        method: isEditing ? "PUT" : "POST",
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
      throw new Error(
        data.message || "Failed to save study session"
      );
    }

    if (isEditing) {
      setSessions((previousSessions) =>
        previousSessions.map((session) =>
          session._id === editingSessionId
            ? data.studySession
            : session
        )
      );

      setEditingSessionId(null);
    } else {
      setSessions((previousSessions) => [
        data.studySession,
        ...previousSessions,
      ]);
    }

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
   const filteredSessions = sessions.filter((session) => {
     const search = searchTerm.toLowerCase();

     const matchesSearch =
      session.subject.toLowerCase().includes(search) ||
      session.topic.toLowerCase().includes(search);

     const matchesSubject =
      selectedSubject === "All" ||
      session.subject === selectedSubject;

    const sessionDate = new Date(session.date).toLocaleDateString("en-CA");
    const matchesDate =
    selectedDate === "" || sessionDate === selectedDate;

     return matchesSearch && matchesSubject && matchesDate;
  });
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
             {isSaving
                ? "Saving..."
                : editingSessionId
                ? "Update session"
                : "Save session"}
        </button>
        {editingSessionId && (
        <button
           type="button"
           className="cancel-edit-button"
           onClick={() => {
             setEditingSessionId(null);
             setSubject("");
             setTopic("");
             setDuration("");
             setDate("");
             setFormError("");
          }}
       >
           Cancel
        </button>
      )}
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
        <div className="study-session-toolbar">
  <input
    type="text"
    placeholder="Search by subject or topic..."
    value={searchTerm}
    onChange={(e) => setSearchTerm(e.target.value)}
    className="study-session-search"
  />

  <select
    value={selectedSubject}
    onChange={(e) => setSelectedSubject(e.target.value)}
    className="study-session-filter"
  >
    <option value="All">All subjects</option>

    {[...new Set(sessions.map((session) => session.subject))].map(
      (subject) => (
        <option key={subject} value={subject}>
          {subject}
        </option>
      )
    )}
  </select>

  <input
    type="date"
    value={selectedDate}
    onChange={(e) => setSelectedDate(e.target.value)}
    className="study-session-filter"
   />
   <button
  type="button"
  className="clear-session-filters"
  onClick={() => {
    setSearchTerm("");
    setSelectedSubject("All");
    setSelectedDate("");
  }}
>
  Clear filters
</button>
 </div>

       {sessions.length === 0 ? (
   <p className="empty-study-sessions">
      No study sessions yet. Record your first session!
           </p>
        ) : filteredSessions.length === 0 ? (
           <p className="empty-study-sessions">
            No sessions match your search or filters.
           </p>
        ) : (
          <div className="study-session-list">
            {filteredSessions.map((session) => (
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

  <div className="study-session-actions">
    <button
      type="button"
      className="edit-session-button"
      onClick={() => handleEdit(session)}
    >
      Edit
    </button>

    <button
      type="button"
      className="delete-session-button"
      onClick={() => handleDelete(session._id)}
      disabled={isDeleting === session._id}
    >
      {isDeleting === session._id ? "Deleting..." : "Delete"}
    </button>
  </div>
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
