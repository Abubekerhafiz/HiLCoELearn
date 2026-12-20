
import { useEffect, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Download01Icon,
  Pdf01Icon,
  Ppt01Icon,
  File01Icon,
  FileImageIcon,
} from "@hugeicons/core-free-icons";

const materialIcons = {
  PDF: Pdf01Icon,
  PPT: Ppt01Icon,
  Document: File01Icon,
  Image: FileImageIcon,
};
function StudyMaterials() {
    const [showUploadForm, setShowUploadForm] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadError, setUploadError] = useState("");
    const [uploadSuccess, setUploadSuccess] = useState("");
      async function handleDownload(materialId, originalName) {
    try {
      const token = localStorage.getItem("hilcoelearn-token");

      const response = await fetch(
        `http://localhost:5000/api/study-materials/${materialId}/download`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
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
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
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

  useEffect(() => {
    async function fetchMaterials() {
      try {
        const token = localStorage.getItem("hilcoelearn-token");

        const response = await fetch(
          "http://localhost:5000/api/study-materials",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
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
         setShowUploadForm(!showUploadForm);
         setUploadError("");
         setUploadSuccess("");
       }}
     >
       {showUploadForm ? "Cancel upload" : "+ Upload material"}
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
        <label>Course name</label>
        <input
          name="course"
          type="text"
          placeholder="e.g. Database Systems"
        />
      </div>

      <div className="form-group">
        <label>Course code</label>
        <input
          name="courseCode"
          type="text"
          placeholder="e.g. SE301"
        />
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
