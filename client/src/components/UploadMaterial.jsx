import { useState } from "react";

// The "share study material" form. The course list comes in as a prop
// so the catalogue has one source of truth, and every change is reported
// back up: a new course or a finished upload lets the parent refresh
// what the library shows.
function UploadMaterial({
  courses = [],
  defaultCourseCode = "",
  onCourseAdded = () => {},
  onUploaded = () => {},
}) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [selectedCourseCode, setSelectedCourseCode] =
    useState(defaultCourseCode);
  const [showCourseForm, setShowCourseForm] = useState(false);
  const [newCourse, setNewCourse] = useState({ name: "", code: "" });
  const [isAddingCourse, setIsAddingCourse] = useState(false);
  const [courseError, setCourseError] = useState("");
  const [courseSuccess, setCourseSuccess] = useState("");

  async function handleUpload(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);

    setIsUploading(true);
    setUploadError("");

    try {
      const token = localStorage.getItem("hilcoelearn-token");

      const response = await fetch(
        "http://localhost:5000/api/study-materials",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to upload material");
      }

      form.reset();
      onUploaded();
    } catch (error) {
      setUploadError(error.message);
    } finally {
      setIsUploading(false);
    }
  }

  // A student who finds their course missing adds it right here,
  // without leaving the upload form.
  async function handleAddCourse() {
    const code = newCourse.code.trim().toUpperCase();
    const name = newCourse.name.trim();

    setCourseError("");
    setCourseSuccess("");

    if (!code || !name) {
      setCourseError("Course code and course name are both needed.");
      return;
    }

    if (courses.some((course) => course.code === code)) {
      setCourseError(`${code} is already in the list.`);
      return;
    }

    setIsAddingCourse(true);

    try {
      const token = localStorage.getItem("hilcoelearn-token");

      const response = await fetch("http://localhost:5000/api/courses", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ code, name }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to add the course");
      }

      onCourseAdded(data.course);
      setSelectedCourseCode(data.course.code);
      setNewCourse({ name: "", code: "" });
      setShowCourseForm(false);
      setCourseSuccess(`${data.course.code} was added to the list.`);
    } catch (error) {
      setCourseError(error.message);
    } finally {
      setIsAddingCourse(false);
    }
  }

  return (
    <form className="upload-material-form" onSubmit={handleUpload}>
      <h2>Share study material</h2>
      <p>Add a resource for other students to use.</p>

      <div className="upload-form-grid">
        <div className="form-group">
          <label>Material title</label>
          <input
            name="title"
            type="text"
            placeholder="e.g. Introduction to Database Systems"
          />
        </div>

        <div className="form-group">
          <label>Course</label>
          <select
            name="courseCode"
            className="course-select"
            value={selectedCourseCode}
            onChange={(event) => {
              const value = event.target.value;

              if (value === "__add") {
                setShowCourseForm(true);
                setCourseError("");
                setCourseSuccess("");
                return;
              }

              setSelectedCourseCode(value);
              setCourseError("");
              setCourseSuccess("");
            }}
            required
          >
            <option value="" disabled>
              {courses.length === 0 ? "Loading courses..." : "Choose a course"}
            </option>

            {courses.map((course) => (
              <option key={course.code} value={course.code}>
                {course.code} — {course.name}
              </option>
            ))}

            <option value="__add">＋ Add a course not in the list</option>
          </select>
        </div>

        <div className="form-group">
          <label>Material type</label>
          <select name="materialType" defaultValue="Notes" required>
            <option value="Notes">Notes</option>
            <option value="Slides">Slides</option>
            <option value="Past exam">Past exam</option>
            <option value="Lab">Lab</option>
            <option value="Other">Other</option>
          </select>
        </div>

        <div className="form-group">
          <label>Year (optional)</label>
          <input
            name="year"
            type="number"
            min="1900"
            max="2100"
            placeholder="e.g. 2024"
          />
          <small>
            The year of the exam or lecture, not the day you uploaded it.
          </small>
        </div>

        <div className="form-group">
          <label>Description (optional)</label>
          <input
            name="description"
            type="text"
            placeholder="Briefly describe this material"
          />
        </div>

        <div className="form-group full-width">
          <label>Select files</label>
          <input
            name="files"
            type="file"
            multiple
            required
            accept=".pdf,.ppt,.pptx,.doc,.docx,.jpg,.jpeg,.png,.webp"
          />
          <small>You can select up to 10 files. Maximum 10 MB each.</small>
        </div>
      </div>

      {courseError && (
        <p className="upload-error" role="alert">
          {courseError}
        </p>
      )}

      {courseSuccess && (
        <p className="upload-success" role="status">
          {courseSuccess}
        </p>
      )}

      {showCourseForm && (
        <div className="add-course-form">
          <div className="form-group">
            <label>Course code</label>
            <input
              type="text"
              placeholder="e.g. SE350"
              value={newCourse.code}
              onChange={(event) =>
                setNewCourse((current) => ({
                  ...current,
                  code: event.target.value,
                }))
              }
            />
          </div>

          <div className="form-group">
            <label>Course name</label>
            <input
              type="text"
              placeholder="e.g. Web Technology"
              value={newCourse.name}
              onChange={(event) =>
                setNewCourse((current) => ({
                  ...current,
                  name: event.target.value,
                }))
              }
            />
          </div>

          <div className="add-course-actions">
            <button
              type="button"
              className="upload-material-button"
              disabled={isAddingCourse}
              onClick={handleAddCourse}
            >
              {isAddingCourse ? "Adding..." : "Add course"}
            </button>

            <button
              type="button"
              className="download-button"
              onClick={() => {
                setShowCourseForm(false);
                setCourseError("");
                setCourseSuccess("");
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {uploadError && (
        <p className="upload-error" role="alert">
          {uploadError}
        </p>
      )}

      <button
        type="submit"
        className="upload-material-button"
        disabled={isUploading}
      >
        {isUploading ? "Uploading..." : "Upload material"}
      </button>
    </form>
  );
}

export default UploadMaterial;
