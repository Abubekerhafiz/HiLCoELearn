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

// The shared library, organised the way a student actually looks for
// things: pick a course, then pick the kind of material.
function BrowseCourses({ onUpload, selectedCode = "", onSelect = () => {} }) {
  const [courses, setCourses] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  // The material whose file is open in the preview dialog, if any.
  const [previewMaterial, setPreviewMaterial] = useState(null);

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
  }, []);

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

          <button
            type="button"
            className="upload-material-button"
            onClick={onUpload}
          >
            + Upload material
          </button>
        </div>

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
              onClick={onUpload}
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
                  <article className="resource-card" key={material._id}>
                    <div className="file-illustration">
                      <span className="file-type">{material.category}</span>
                      <HugeiconsIcon
                        icon={materialIcons[material.category] || File01Icon}
                        size={38}
                        strokeWidth={1.6}
                      />

                      {/* The real image over the placeholder icon, so a
                          card never goes blank if it fails to load. */}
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
                      <span className="course-code">
                        {material.courseCode}
                      </span>
                      <h3>{material.title}</h3>
                      <p>{material.course}</p>

                      <div className="resource-meta">
                        <span>By {material.uploader?.name || "Student"}</span>
                        <span>
                          {new Date(material.createdAt).toLocaleDateString()}
                        </span>
                      </div>

                      <div className="card-actions">
                        {PREVIEWABLE.has(material.category) && (
                          <button
                            type="button"
                            className="preview-button"
                            onClick={() => setPreviewMaterial(material)}
                          >
                            Preview
                          </button>
                        )}

                        <button
                          className="download-button"
                          onClick={() =>
                            handleDownload(material._id, material.originalName)
                          }
                        >
                          <HugeiconsIcon icon={Download01Icon} size={18} />
                          <span>Download</span>
                        </button>
                      </div>
                    </div>
                  </article>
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

  // --- Course list ---------------------------------------------------
  return (
    <section className="content-section page-section">
      <div className="study-materials-header">
        <div>
          <h1>Browse courses</h1>
          <p className="welcome-text">
            Pick a course to see every note, slide and past exam shared for it.
          </p>
        </div>
      </div>

      {courses.length === 0 ? (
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
    </section>
  );
}

export default BrowseCourses;
