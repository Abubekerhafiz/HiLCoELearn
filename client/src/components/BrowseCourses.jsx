import { useEffect, useMemo, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Compass01Icon,
  Download01Icon,
  File01Icon,
} from "@hugeicons/core-free-icons";
import { materialIcons } from "../fileIcons";
import PreviewModal from "./PreviewModal";
import UploadMaterial from "./UploadMaterial";

const API_BASE = "http://localhost:5000";

// Only these can be drawn by a browser, so only these offer a preview.
const PREVIEWABLE = new Set(["Image", "PDF"]);

const MATERIAL_TYPES = ["Notes", "Slides", "Past exam", "Lab", "Other"];

// The library reads are public, so a token is only attached when there
// is one to attach.
function readHeaders() {
  const token = localStorage.getItem("hilcoelearn-token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// One material card, shared by the course detail and the flat search
// results. The type badge only shows in the flat list, where a card can
// be any kind from any course.
function MaterialCard({ material, showType = false, onPreview, onDownload }) {
  return (
    <article className="resource-card">
      <div className="file-illustration">
        <span className="file-type">{material.category}</span>
        <HugeiconsIcon
          icon={materialIcons[material.category] || File01Icon}
          size={38}
          strokeWidth={1.6}
        />

        {/* The real image over the placeholder icon, so a card never
            goes blank if it fails to load. */}
        {material.category === "Image" && (
          <img
            className="file-thumbnail"
            src={`${API_BASE}/api/study-materials/${material._id}/file`}
            alt=""
            loading="lazy"
            onError={(event) => {
              event.currentTarget.style.display = "none";
            }}
          />
        )}
      </div>

      <div className="resource-details">
        <span className="course-code">{material.courseCode}</span>
        <h3>{material.title}</h3>
        <p>{material.course}</p>

        {showType && material.materialType && (
          <span className="material-type">{material.materialType}</span>
        )}

        <div className="resource-meta">
          <span>By {material.uploader?.name || "Student"}</span>
          <span>{new Date(material.createdAt).toLocaleDateString()}</span>
        </div>

        <div className="card-actions">
          {PREVIEWABLE.has(material.category) && (
            <button
              type="button"
              className="preview-button"
              onClick={() => onPreview(material)}
            >
              Preview
            </button>
          )}

          <button
            className="download-button"
            onClick={() => onDownload(material._id, material.originalName)}
          >
            <HugeiconsIcon icon={Download01Icon} size={18} />
            <span>Download</span>
          </button>
        </div>
      </div>
    </article>
  );
}

// The shared library, organised the way a student actually looks for
// things: pick a course, then pick the kind of material. A search or a
// filter switches the same page to flat results across every course, so
// one page answers both questions.
function BrowseCourses({
  selectedCode = "",
  onSelect = () => {},
  canUpload = true,
  onRequireAuth = () => {},
}) {
  const [courses, setCourses] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  // The material whose file is open in the preview dialog, if any.
  const [previewMaterial, setPreviewMaterial] = useState(null);

  // Cross-course search and filters. All defaults mean "no query", so
  // the course grid stays until one of them changes.
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState("All");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedYear, setSelectedYear] = useState("All");
  const [sortOrder, setSortOrder] = useState("newest");

  // The upload form and the banner it shows once it succeeds.
  const [uploadOpen, setUploadOpen] = useState(false);
  const [notice, setNotice] = useState("");

  // Bumped after an upload so the effect below refetches the library.
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    async function load() {
      try {
        const headers = readHeaders();

        const [coursesResponse, materialsResponse] = await Promise.all([
          fetch("http://localhost:5000/api/courses", { headers }),
          fetch("http://localhost:5000/api/study-materials", { headers }),
        ]);

        if (!coursesResponse.ok || !materialsResponse.ok) {
          throw new Error("Failed to load the course library");
        }

        const coursesData = await coursesResponse.json();
        const materialsData = await materialsResponse.json();

        setCourses(
          Array.isArray(coursesData.courses) ? coursesData.courses : []
        );
        setMaterials(Array.isArray(materialsData) ? materialsData : []);
      } catch (loadError) {
        setError(loadError.message);
      } finally {
        setIsLoading(false);
      }
    }

    load();
  }, [reloadKey]);

  const selectedCourse = courses.find(
    (course) => course.code === selectedCode
  );

  // Course detail: the course's own files, bucketed by material type so
  // "past exams" never has to be searched for.
  const groupedMaterials = useMemo(() => {
    const mine = materials.filter(
      (material) => material.courseCode === selectedCode
    );

    return MATERIAL_TYPES.map((type) => ({
      type,
      items: mine.filter((material) => material.materialType === type),
    })).filter((group) => group.items.length > 0);
  }, [materials, selectedCode]);

  // Only the years that actually exist in the library are offered, so
  // the filter never shows an option that returns nothing.
  const availableYears = [
    ...new Set(materials.map((material) => material.year).filter(Boolean)),
  ].sort((a, b) => b - a);

  const showResults =
    searchTerm !== "" ||
    selectedType !== "All" ||
    selectedCategory !== "All" ||
    selectedYear !== "All" ||
    sortOrder !== "newest";

  const results = showResults
    ? materials
        .filter((material) => {
          const search = searchTerm.toLowerCase();

          const matchesSearch =
            material.title.toLowerCase().includes(search) ||
            material.course.toLowerCase().includes(search) ||
            material.courseCode.toLowerCase().includes(search);

          const matchesCategory =
            selectedCategory === "All" ||
            material.category === selectedCategory;

          const matchesType =
            selectedType === "All" || material.materialType === selectedType;

          // A material uploaded without a year still shows under "All
          // years"; it simply belongs to no particular year.
          const matchesYear =
            selectedYear === "All" ||
            String(material.year ?? "") === selectedYear;

          return matchesSearch && matchesCategory && matchesType && matchesYear;
        })
        .sort((a, b) => {
          if (sortOrder === "oldest") {
            return new Date(a.createdAt) - new Date(b.createdAt);
          }

          if (sortOrder === "title") {
            return a.title.localeCompare(b.title);
          }

          return new Date(b.createdAt) - new Date(a.createdAt);
        })
    : [];

  // Reading is open to everyone; sharing needs an account, so a guest
  // is sent to sign in instead of shown a form that would fail.
  function requestUpload() {
    if (!canUpload) {
      onRequireAuth();
      return;
    }

    setNotice("");
    setUploadOpen((open) => !open);
  }

  function handleUploaded() {
    setUploadOpen(false);
    setNotice("Study material uploaded successfully!");
    setReloadKey((key) => key + 1);
  }

  function handleCourseAdded(course) {
    setCourses((current) =>
      [...current, course].sort((a, b) => a.code.localeCompare(b.code))
    );
  }

  function clearFilters() {
    setSearchTerm("");
    setSelectedType("All");
    setSelectedCategory("All");
    setSelectedYear("All");
    setSortOrder("newest");
  }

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
    } catch (downloadError) {
      alert(downloadError.message);
    }
  }

  const uploadButton = (
    <button className="upload-material-button" onClick={requestUpload}>
      {canUpload
        ? uploadOpen
          ? "Cancel upload"
          : "+ Upload material"
        : "Sign in to upload"}
    </button>
  );

  const uploadForm = uploadOpen && (
    <UploadMaterial
      courses={courses}
      defaultCourseCode={selectedCourse?.code || ""}
      onCourseAdded={handleCourseAdded}
      onUploaded={handleUploaded}
    />
  );

  if (isLoading) {
    return (
      <section className="content-section page-section">
        <h1>Browse courses</h1>
        <p className="welcome-text">Loading the course library...</p>
      </section>
    );
  }

  if (error) {
    return (
      <section className="content-section page-section">
        <h1>Browse courses</h1>
        <p className="upload-error" role="alert">
          {error}
        </p>
      </section>
    );
  }

  // --- Course detail -------------------------------------------------
  if (selectedCourse) {
    return (
      <section className="content-section page-section">
        <button
          type="button"
          className="text-button back-button"
          onClick={() => onSelect("")}
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} size={16} strokeWidth={1.8} />
          <span>All courses</span>
        </button>

        <div className="course-header">
          <div>
            <span className="course-code">{selectedCourse.code}</span>
            <h1>{selectedCourse.name}</h1>
            <p className="welcome-text">
              {selectedCourse.materialCount === 0
                ? "No materials shared for this course yet."
                : `${selectedCourse.materialCount} material${
                    selectedCourse.materialCount === 1 ? "" : "s"
                  } shared by students.`}
            </p>
          </div>

          {uploadButton}
        </div>

        {uploadForm}

        {groupedMaterials.length === 0 ? (
          <div className="empty-state">
            <span>
              <HugeiconsIcon icon={Compass01Icon} size={30} strokeWidth={1.6} />
            </span>
            <h3>Nothing for {selectedCourse.code} yet</h3>
            <p>
              If you have notes, slides or a past exam for this course, sharing
              them here means nobody has to ask around for them.
            </p>
            <button
              type="button"
              className="download-button"
              onClick={requestUpload}
            >
              Be the first to upload
            </button>
          </div>
        ) : (
          groupedMaterials.map((group) => (
            <section className="content-section" key={group.type}>
              <div className="section-heading">
                <div>
                  <h2>{group.type}</h2>
                </div>
                <span className="group-count">{group.items.length}</span>
              </div>

              <div className="resource-grid">
                {group.items.map((material) => (
                  <MaterialCard
                    key={material._id}
                    material={material}
                    onPreview={setPreviewMaterial}
                    onDownload={handleDownload}
                  />
                ))}
              </div>
            </section>
          ))
        )}

        <PreviewModal
          material={previewMaterial}
          onClose={() => setPreviewMaterial(null)}
        />
      </section>
    );
  }

  // --- Course list, or flat results once a search or filter is set ---
  return (
    <section className="content-section page-section">
      <div className="study-materials-header">
        <div>
          <h1>Browse courses</h1>
          <p className="welcome-text">
            Pick a course to see every note, slide and past exam shared for it.
          </p>
        </div>

        {uploadButton}
      </div>

      {notice && (
        <p className="upload-success" role="status">
          {notice}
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
          value={selectedType}
          onChange={(event) => setSelectedType(event.target.value)}
        >
          <option value="All">All types</option>
          <option value="Notes">Notes</option>
          <option value="Slides">Slides</option>
          <option value="Past exam">Past exam</option>
          <option value="Lab">Lab</option>
          <option value="Other">Other</option>
        </select>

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

        {/* Only shown once at least one material carries a year, so the
            filter never offers a choice that returns nothing. */}
        {availableYears.length > 0 && (
          <select
            className="materials-filter"
            value={selectedYear}
            onChange={(event) => setSelectedYear(event.target.value)}
          >
            <option value="All">All years</option>
            {availableYears.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        )}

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

      {showResults && (
        <p className="materials-count">
          Showing {results.length} of {materials.length} materials
        </p>
      )}

      {uploadForm}

      {showResults ? (
        results.length > 0 ? (
          <div className="resource-grid">
            {results.map((material) => (
              <MaterialCard
                key={material._id}
                material={material}
                showType
                onPreview={setPreviewMaterial}
                onDownload={handleDownload}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h3>No matching materials found</h3>
            <p>Try another search term or select a different file type.</p>
            <button
              type="button"
              className="download-button"
              onClick={clearFilters}
            >
              Clear filters
            </button>
          </div>
        )
      ) : courses.length === 0 ? (
        <div className="empty-state">
          <span>
            <HugeiconsIcon icon={Compass01Icon} size={30} strokeWidth={1.6} />
          </span>
          <h3>No courses yet</h3>
          <p>Courses are added from the upload form.</p>
        </div>
      ) : (
        <div className="course-grid">
          {courses.map((course) => {
            const covered = course.materialCount > 0;

            return (
              <button
                type="button"
                key={course.code}
                className={`course-card ${covered ? "" : "is-empty"}`}
                onClick={() => onSelect(course.code)}
              >
                <span className="course-code">{course.code}</span>
                <h3>{course.name}</h3>

                <span className="course-card-footer">
                  <span>
                    {covered
                      ? `${course.materialCount} material${
                          course.materialCount === 1 ? "" : "s"
                        }`
                      : "No materials yet"}
                  </span>
                  <HugeiconsIcon
                    icon={ArrowRight01Icon}
                    size={16}
                    strokeWidth={1.8}
                  />
                </span>
              </button>
            );
          })}
        </div>
      )}

      <PreviewModal
        material={previewMaterial}
        onClose={() => setPreviewMaterial(null)}
      />
    </section>
  );
}

export default BrowseCourses;
