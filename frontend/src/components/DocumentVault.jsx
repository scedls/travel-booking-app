import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import api from "../api/client";

export default function DocumentVault() {
  const { t } = useTranslation();
  const [documents, setDocuments] = useState([]);
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;

    api
      .get("/documents")
      .then((response) => {
        if (active) setDocuments(response.data);
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              t("Could not load your travel documents.")
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [t]);

  async function uploadDocument(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!file) {
      setError(t("Choose a PDF, JPEG, or PNG file."));
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    setSaving(true);

    try {
      const response = await api.post("/documents", formData);
      setDocuments((current) => [response.data, ...current]);
      setFile(null);
      event.target.reset();
      setMessage(t("Document uploaded privately."));
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          t("Could not upload your document.")
      );
    } finally {
      setSaving(false);
    }
  }

  async function downloadDocument(documentItem) {
    setError("");

    try {
      const response = await api.get(
        `/documents/${documentItem._id}/download`,
        { responseType: "blob" }
      );
      const url = URL.createObjectURL(response.data);
      const link = window.document.createElement("a");
      link.href = url;
      link.download = documentItem.originalName;
      window.document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setError(t("Could not download that document."));
    }
  }

  async function deleteDocument(documentItem) {
    if (!window.confirm(t("Delete {{name}}?", { name: documentItem.originalName }))) return;

    setError("");
    setMessage("");

    try {
      await api.delete(`/documents/${documentItem._id}`);
      setDocuments((current) =>
        current.filter((item) => item._id !== documentItem._id)
      );
      setMessage(t("Document deleted."));
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          t("Could not delete that document.")
      );
    }
  }

  return (
    <section className="panel document-vault" aria-labelledby="documents-heading">
      <h2 id="documents-heading">{t("Travel documents")}</h2>
      <p>{t("Only you can view and download these private files. Maximum size: 5 MB.")}</p>

      <form className="booking-form" onSubmit={uploadDocument}>
        <label htmlFor="travel-document-file">{t("Passport, visa, or insurance")}</label>
        <input
          id="travel-document-file"
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          onChange={(event) => setFile(event.target.files?.[0] || null)}
        />
        <button type="submit" disabled={saving}>
          {saving ? t("Uploading...") : t("Upload document")}
        </button>
      </form>

      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      {loading && <p role="status">{t("Loading your documents...")}</p>}
      {!loading && documents.length === 0 && (
        <p>{t("No travel documents uploaded yet.")}</p>
      )}

      {documents.length > 0 && (
        <ul className="saved-list">
          {documents.map((documentItem) => (
            <li key={documentItem._id}>
              <span>
                {documentItem.originalName} ·{" "}
                {(documentItem.size / (1024 * 1024)).toFixed(2)} MB
              </span>
              <span>
                <button
                  type="button"
                  className="text-button"
                  onClick={() => downloadDocument(documentItem)}
                >
                  {t("Download")}
                </button>
                <button
                  type="button"
                  className="text-button"
                  onClick={() => deleteDocument(documentItem)}
                >
                  {t("Delete")}
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
