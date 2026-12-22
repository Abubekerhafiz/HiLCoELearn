
import { useEffect, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Download01Icon, File01Icon } from "@hugeicons/core-free-icons";
import { materialIcons } from "../fileIcons";

// The library reads are public, so a token is only attached when there
// is one to attach.
function readHeaders() {
  const token = localStorage.getItem("hilcoelearn-token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function StudyMaterials({
    autoOpen = false,
    onOpened = () => {},
    canUpload = true,
    onRequireAuth = () => {},
}) {
    // Arriving from "Browse courses" -> "Be the first to upload" lands on
    // an open form. This component remounts each time the page changes,
    // so the prop can seed the state directly instead of an effect.
    const [showUploadForm, setShowUploadForm] = useState(autoOpen);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadError, setUploadError] = useState("");
    const [uploadSuccess, setUploadSuccess] = useState("");

    // Tell the parent we have consumed the request, so coming back to
    // this page normally does not reopen the form.
    useEffect(() => {
        if (autoOpen) {
            onOpened();
        }
    }, [autoOpen, onOpened]);
      async function handleDownload(materialId, originalName) {
    try {
      const response = await fetch(
        `http://localhost:5000/api/study-materials/${materialId}/download`,
        { headers: readHeaders() }
      );

      if (!response.ok) {
        throw new Error("Failed to download file");
      }

      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = originalName;
      document.body.appendChild(link);
      link.click();

      link.remove();
      window.URL.revokeObjectURL(downloadUrl);
    } catch (error) {
      alert(error.message);
    }
  }
  async function handleUpload(event) {
  event.preventDefault();

  const form = event.currentTarget;
  const formData = new FormData(form);

  setIsUploading(true);
  setUploadError("");
  setUploadSuccess("");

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

    // Refresh the materials displayed on the page.
    const materialsResponse = await fetch(
      "http://localhost:5000/api/study-materials",
      { headers: readHeaders() }
    );

    if (!materialsResponse.ok) {
      throw new Error("Upload succeeded, but materials could not be refreshed.");
    }

    const updatedMaterials = await materialsResponse.json();

    setMaterials(updatedMaterials);
    form.reset();
    setShowUploadForm(false);
    setUploadSuccess("Study material uploaded successfully!");
   } catch (error) {
    setUploadError(error.message);
   } finally {
    setIsUploading(false);
   }
 }
  const [materials, setMaterials] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [sortOrder, setSortOrder] = useState("newest");

  // The course catalogue: uploading picks from this list instead of
  // typing a course name, so one course can never be spelled two ways.
  const [courses, setCourses] = useState([]);
  const [selectedCourseCode, setSelectedCourseCode] = useState("");
  const [showCourseForm, setShowCourseForm] = useState(false);
  const [newCourse, setNewCourse] = useState({ name: "", code: "" });
  const [isAddingCourse, setIsAddingCourse] = useState(false);
  const [courseError, setCourseError] = useState("");
  const [courseSuccess, setCourseSuccess] = useState("");

  useEffect(() => {
    async function fetchMaterials() {
      try {
        const response = await fetch(
          "http://localhost:5000/api/study-materials",
          { headers: readHeaders() }
        );

        if (!response.ok) {
          throw new Error("Failed to load study materials");
        }

        const data = await response.json();

        setMaterials(data);
      } catch (error) {
        setError(error.message);
      } finally {
        setIsLoading(false);
      }
    }

    fetchMaterials();
  }, []);

  useEffect(() => {
    async function fetchCourses() {
      try {
        const response = await fetch("http://localhost:5000/api/courses", {
          headers: readHeaders(),
        });

        if (!response.ok) {
          throw new Error("Failed to load courses");
        }

        const data = await response.json();

        setCourses(Array.isArray(data.courses) ? data.courses : []);
      } catch (error) {
        console.error("Error fetching courses:", error);
      }
    }

    fetchCourses();
  }, []);

  // A student who finds their course missing adds it right here, without
  // leaving the upload form.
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

      setCourses((current) =>
        [...current, data.course].sort((a, b) => a.code.localeCompare(b.code))
      );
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

const filteredMaterials = materials
  .filter((material) => {
    const search = searchTerm.toLowerCase();

    const matchesSearch =
      material.title.toLowerCase().includes(search) ||
      material.course.toLowerCase().includes(search) ||
      material.courseCode.toLowerCase().includes(search);

    const matchesCategory =
      selectedCategory === "All" ||
      material.category === selectedCategory;

    return matchesSearch && matchesCategory;
  })
  .sort((a, b) => {
    if (sortOrder === "newest") {
      return new Date(b.createdAt) - new Date(a.createdAt);
    }

    if (sortOrder === "oldest") {
      return new Date(a.createdAt) - new Date(b.createdAt);
    }

    if (sortOrder === "title") {
      return a.title.localeCompare(b.title);
    }

    return 0;
  });

  if (isLoading) {
    return <p>Loading study materials...</p>;
  }

  if (error) {
    return <p>{error}</p>;
  }

  return (
    <section className="content-section page-section">
    <div className="study-materials-header">
      <div>
        <h1>Study materials</h1>
        <p className="welcome-text">
          Explore lecture notes, presentations, and past exams.
        </p>
      </div>

     <button
       className="upload-material-button"
       onClick={() => {
         // Reading is open to everyone; sharing needs an account, so a
         // guest is sent to sign in instead of shown a form that will
         // fail on submit.
         if (!canUpload) {
           onRequireAuth();
           return;
         }

         setShowUploadForm(!showUploadForm);
         setUploadError("");
         setUploadSuccess("");
       }}
     >
       {canUpload
         ? showUploadForm
           ? "Cancel upload"
           : "+ Upload material"
         : "Sign in to upload"}
     </button>
    </div>

    {uploadError && (
      <p className="upload-error" role="alert">
        {uploadError}
      </p>
    )}

    {uploadSuccess && (
      <p className="upload-success" role="status">
        {uploadSuccess}
      </p>
    )}
    <div className="materials-toolbar">
  <input
    type="text"
    className="materials-search"
    placeholder="Search by title, course, or course code..."
    value={searchTerm}
    onChange={(event) => setSearchTerm(event.target.value)}
  />

   <select
    className="materials-filter"
    value={selectedCategory}
    onChange={(event) => setSelectedCategory(event.target.value)}
   >
    <option value="All">All file types</option>
    <option value="PDF">PDF</option>
    <option value="PPT">PowerPoint</option>
    <option value="Document">Documents</option>
    <option value="Image">Images</option>
    </select>

   <select
    className="materials-sort"
    value={sortOrder}
    onChange={(event) => setSortOrder(event.target.value)}
   >
    <option value="newest">Newest</option>
    <option value="oldest">Oldest</option>
    <option value="title">Title</option>
    </select>
  </div>
  <p className="materials-count">
  Showing {filteredMaterials.length} of {materials.length} materials
</p>
    {showUploadForm && (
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

    <button
     type="submit"
     className="upload-material-button"
     disabled={isUploading}
    >
      {isUploading ? "Uploading..." : "Upload material"}
    </button>
    </form>
    )}

      <div className="resource-grid">
        {filteredMaterials.map((material) => (
          <article className="resource-card" key={material._id}>
            <div className="file-illustration">
              <span className="file-type">
                {material.category}
              </span>
             <HugeiconsIcon
                icon={materialIcons[material.category] || File01Icon}
                size={38}
                strokeWidth={1.6}
                />
            </div>

            <div className="resource-details">
              <span className="course-code">
                {material.courseCode}
              </span>

              <h3>{material.title}</h3>

              <p>{material.course}</p>

              {material.materialType && (
                <span className="material-type">{material.materialType}</span>
              )}

            <div className="resource-meta">
              <span>By {material.uploader?.name || "Student"}</span>
              <span>{new Date(material.createdAt).toLocaleDateString()}</span>
            </div>

           <button
            className="download-button"
            onClick={() => handleDownload(material._id, material.originalName)}
        >
            <HugeiconsIcon icon={Download01Icon} size={18} />
            <span>Download</span>
           </button>
            </div>
          </article>
        ))}
      </div>

     {filteredMaterials.length === 0 && (
  <div className="empty-state">
    {materials.length === 0 ? (
      <>
        <h3>No study materials yet</h3>
        <p>Be the first to share a study material.</p>
      </>
    ) : (
      <>
        <h3>No matching materials found</h3>
        <p>Try another search term or select a different file type.</p>
        <button
          className="download-button"
          onClick={() => {
            setSearchTerm("");
            setSelectedCategory("All");
          }}
        >
          Clear filters
        </button>
      </>
    )}
  </div>
 )}
    </section>
  );
}

export default StudyMaterials;
