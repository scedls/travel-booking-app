import { useState } from "react";
import { useTranslation } from "react-i18next";
import api from "../api/client";

const emptyForm = {
  name: "",
  country: "",
  description: "",
  imageUrl: "",
  longitude: "",
  latitude: ""
};

function getFormValues(destination) {
  const [longitude = "", latitude = ""] =
    destination.location?.coordinates || [];

  return {
    name: destination.name,
    country: destination.country,
    description: destination.description || "",
    imageUrl: destination.imageUrl || "",
    longitude: String(longitude),
    latitude: String(latitude)
  };
}

export default function AdminDestinations({ destinations, onSaved, onDeleted }) {
  const { t } = useTranslation();
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
  }

  function updateField(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSaving(true);

    const payload = {
      name: form.name,
      country: form.country,
      description: form.description,
      imageUrl: form.imageUrl,
      location: {
        type: "Point",
        coordinates: [Number(form.longitude), Number(form.latitude)]
      }
    };

    try {
      const response = editingId
        ? await api.put(`/destinations/${editingId}`, payload)
        : await api.post("/destinations", payload);

      onSaved(response.data);
      setMessage(
        editingId ? t("Destination updated.") : t("Destination created.")
      );
      resetForm();
    } catch (requestError) {
      setError(
        requestError.response?.data?.message || t("Could not save destination.")
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteDestination(destination) {
    if (!window.confirm(t("Delete {{name}}?", { name: destination.name }))) return;

    setError("");
    setMessage("");
    setDeletingId(destination._id);

    try {
      await api.delete(`/destinations/${destination._id}`);
      onDeleted(destination._id);
      if (editingId === destination._id) resetForm();
      setMessage(t("Destination deleted."));
    } catch (requestError) {
      setError(
        requestError.response?.data?.message || t("Could not delete destination.")
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="panel" aria-labelledby="destination-admin-heading">
      <div className="panel-heading">
        <h2 id="destination-admin-heading">{t("Manage destinations")}</h2>
      </div>

      <form className="booking-form" onSubmit={submit}>
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="admin-destination-name">{t("Destination name")}</label>
            <input
              id="admin-destination-name"
              name="name"
              value={form.name}
              onChange={updateField}
              maxLength="100"
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="admin-destination-country">{t("Country")}</label>
            <input
              id="admin-destination-country"
              name="country"
              value={form.country}
              onChange={updateField}
              maxLength="100"
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="admin-destination-image">{t("Image URL")}</label>
            <input
              id="admin-destination-image"
              name="imageUrl"
              type="url"
              value={form.imageUrl}
              onChange={updateField}
            />
          </div>

          <div className="form-field">
            <label htmlFor="admin-destination-longitude">{t("Longitude")}</label>
            <input
              id="admin-destination-longitude"
              name="longitude"
              type="number"
              min="-180"
              max="180"
              step="any"
              value={form.longitude}
              onChange={updateField}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="admin-destination-latitude">{t("Latitude")}</label>
            <input
              id="admin-destination-latitude"
              name="latitude"
              type="number"
              min="-90"
              max="90"
              step="any"
              value={form.latitude}
              onChange={updateField}
              required
            />
          </div>
        </div>

        <label htmlFor="admin-destination-description">{t("Description")}</label>
        <textarea
          id="admin-destination-description"
          name="description"
          value={form.description}
          onChange={updateField}
          maxLength="1000"
        />

        {error && <p role="alert">{error}</p>}
        {message && <p role="status">{message}</p>}

        <button type="submit" disabled={saving}>
          {saving
            ? t("Saving...")
            : editingId
              ? t("Save destination")
              : t("Add destination")}
        </button>
        {editingId && (
          <button type="button" onClick={resetForm}>
            {t("Cancel edit")}
          </button>
        )}
      </form>

      <ul className="saved-list">
        {destinations.map((destination) => (
          <li key={destination._id}>
            <span>
              {destination.name}, {destination.country}
            </span>
            <span>
              <button
                type="button"
                className="text-button"
                onClick={() => {
                  setForm(getFormValues(destination));
                  setEditingId(destination._id);
                  setError("");
                  setMessage("");
                }}
              >
                {t("Edit {{name}}", { name: destination.name })}
              </button>
              <button
                type="button"
                className="text-button"
                onClick={() => deleteDestination(destination)}
                disabled={deletingId === destination._id}
              >
                {deletingId === destination._id
                  ? t("Deleting...")
                  : t("Delete {{name}}", { name: destination.name })}
              </button>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
