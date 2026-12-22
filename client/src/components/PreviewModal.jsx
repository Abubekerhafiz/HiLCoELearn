import { useEffect } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, Download01Icon } from "@hugeicons/core-free-icons";

const API_BASE = "http://localhost:5000";

// Files a browser can draw by itself. Everything else (PPT, DOC) gets a
// card explaining what the file is instead of an empty frame.
const RENDERABLE = new Set(["Image", "PDF"]);

// A 2 KB image shown as "0.00 MB" reads as a broken file, so anything
// under a megabyte is reported in kilobytes.
function formatSize(bytes) {
  if (!bytes) return "";

  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

function PreviewModal({ material, onClose }) {
  // Escape closes it, the way every other dialog on the web does.
  useEffect(() => {
    if (!material) return;

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [material, onClose]);

  if (!material) return null;

  const fileUrl = `${API_BASE}/api/study-materials/${material._id}/file`;
  const downloadUrl = `${API_BASE}/api/study-materials/${material._id}/download`;
  const canRender = RENDERABLE.has(material.category);

  return (
    <div
      className="preview-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={`Preview of ${material.title}`}
      onClick={onClose}
    >
      <div
        className="preview-panel"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="preview-header">
          <div>
            <span className="course-code">{material.courseCode}</span>
            <h2>{material.title}</h2>
            <p className="preview-subtitle">
              {material.course}
              {material.materialType ? ` · ${material.materialType}` : ""}
              {material.year ? ` · ${material.year}` : ""}
            </p>
          </div>

          <button
            type="button"
            className="preview-close"
            aria-label="Close preview"
            onClick={onClose}
          >
            <HugeiconsIcon icon={Cancel01Icon} size={20} strokeWidth={1.8} />
          </button>
        </header>

        <div className={`preview-body ${canRender ? "" : "is-placeholder"}`}>
          {material.category === "Image" && (
            <img src={fileUrl} alt={material.title} />
          )}

          {material.category === "PDF" && (
            <iframe src={fileUrl} title={`Preview of ${material.title}`} />
          )}

          {!canRender && (
            <div className="preview-unavailable">
              <p className="preview-unavailable-title">
                {material.originalName}
              </p>
              <p>
                {material.category === "PPT"
                  ? "PowerPoint files cannot be shown in the browser."
                  : "Word documents cannot be shown in the browser."}{" "}
                Download it to open it.
              </p>
            </div>
          )}
        </div>

        <footer className="preview-footer">
          <span className="preview-meta">
            {material.originalName}
            {material.fileSize ? ` · ${formatSize(material.fileSize)}` : ""}
            {material.uploader?.name ? ` · by ${material.uploader.name}` : ""}
          </span>

          <a className="preview-download" href={downloadUrl}>
            <HugeiconsIcon icon={Download01Icon} size={18} />
            <span>Download</span>
          </a>
        </footer>
      </div>
    </div>
  );
}

export default PreviewModal;
