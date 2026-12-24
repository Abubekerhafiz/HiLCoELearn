// Fetch a file as a blob and hand it to the browser's download flow.
// Shared by the browse page and the dashboard's recent list.

function readHeaders() {
  const token = localStorage.getItem("hilcoelearn-token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export default async function downloadMaterial(materialId, originalName) {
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
