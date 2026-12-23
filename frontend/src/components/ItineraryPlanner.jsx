import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import api from "../api/client";
import { jsPDF } from "jspdf";

function getLocalDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export default function ItineraryPlanner({ isLoggedIn }) {
  const { t } = useTranslation();
  const [itinerary, setItinerary] = useState(null);
  const [tripName, setTripName] = useState("My trip");
  const [date, setDate] = useState(getLocalDate());
  const [time, setTime] = useState("09:00");
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!isLoggedIn) return;

    let active = true;

    api
      .get("/itinerary")
      .then((response) => {
        if (active) setItinerary(response.data.itinerary);
      })
      .catch(() => {
        if (active) setError(t("Could not load your itinerary."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isLoggedIn, t]);

  async function submitActivity(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSaving(true);

    try {
      await api.post("/itinerary/activities", {
        tripName,
        date,
        time,
        title,
        notes
      });

      const response = await api.get("/itinerary");
      setItinerary(response.data.itinerary);
      setTitle("");
      setNotes("");
      setMessage(t("Activity added to your itinerary."));
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          t("Could not save this activity.")
      );
    } finally {
      setSaving(false);
    }
  }

  if (!isLoggedIn) {
    return (
      <section aria-labelledby="itinerary-heading">
        <h2 id="itinerary-heading">{t("Trip itinerary")}</h2>
        <p>{t("Log in to create and view your itinerary.")}</p>
      </section>
    );
  }

  const days = itinerary?.days || [];

  async function exportItineraryPDF(action = "download") {
  if (!itinerary?.days?.length) {
    setError(t("Add an activity before exporting your itinerary."));
    return;
  }

  try {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 14;
    const bottomMargin = 16;
    let y = 20;

    function addText(text, size = 11, bold = false) {
      doc.setFont("helvetica", bold ? "bold" : "normal");
      doc.setFontSize(size);

      const lines = doc.splitTextToSize(String(text), pageWidth - margin * 2);
      const lineHeight = size >= 16 ? 8 : 6;

      if (y + lines.length * lineHeight > pageHeight - bottomMargin) {
        doc.addPage();
        y = 20;
      }

      doc.text(lines, margin, y);
      y += lines.length * lineHeight;
    }

    const tripTitle = itinerary.tripName || tripName || "My trip";

    addText(tripTitle, 18, true);
    addText("Travel itinerary", 11);
    y += 4;

    const sortedDays = [...itinerary.days].sort((a, b) =>
      a.date.localeCompare(b.date)
    );

    for (const day of sortedDays) {
      y += 3;
      addText(day.date, 14, true);

      const sortedActivities = [...day.activities].sort((a, b) =>
        a.time.localeCompare(b.time)
      );

      for (const activity of sortedActivities) {
        addText(`${activity.time}  ${activity.title}`, 11, true);

        if (activity.notes) {
          addText(`Notes  ${activity.notes}`, 10);
        }

        y += 2;
      }
    }

    const safeName =
      tripTitle.replace(/[^a-z0-9-_]+/gi, "_") || "travel-itinerary";
    const filename = `${safeName}.pdf`;

    if (action === "share" && navigator.share) {
      const file = new File([doc.output("blob")], filename, {
        type: "application/pdf"
      });

      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ title: tripTitle, files: [file] });
        setMessage(t("Itinerary shared."));
        return;
      }
    }

    doc.save(filename);
    setMessage(
      action === "share"
      ? t("Sharing isn't supported here. The PDF was downloaded instead.")
      : t("PDF download started. Check your browser downloads.")
    );
  } catch (error) {
    if (error?.name === "AbortError") return;
    setError(t("Could not create or share the itinerary PDF."));
  }
}

  return (
    <section aria-labelledby="itinerary-heading">
      <h2 id="itinerary-heading">{t("Trip itinerary")}</h2>
{itinerary?.days?.length > 0 && (
  <div className="pdf-actions">
  <button type="button" onClick={() => exportItineraryPDF("download")}>
    {t("Download PDF")}
  </button>

  <button type="button" onClick={() => exportItineraryPDF("share")}>
    {t("Share PDF")}
  </button>
</div>

)}

      <form onSubmit={submitActivity}>
        <label htmlFor="trip-name">{t("Trip name")}</label>
        <input
          id="trip-name"
          value={tripName}
          onChange={(event) => setTripName(event.target.value)}
          maxLength="100"
        />

        <label htmlFor="activity-date">{t("Date")}</label>
        <input
          id="activity-date"
          type="date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
          required
        />

        <label htmlFor="activity-time">{t("Time")}</label>
        <input
          id="activity-time"
          type="time"
          value={time}
          onChange={(event) => setTime(event.target.value)}
          required
        />

        <label htmlFor="activity-title">{t("Activity")}</label>
        <input
          id="activity-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder={t("Visit the museum")}
          maxLength="120"
          required
        />

        <label htmlFor="activity-notes">{t("Notes")}</label>
        <textarea
          id="activity-notes"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          maxLength="1000"
        />

        {error && <p role="alert">{error}</p>}
        {message && <p role="status">{message}</p>}

        <button type="submit" disabled={saving}>
          {saving ? t("Saving...") : t("Add activity")}
        </button>
      </form>

      {loading && <p>{t("Loading itinerary...")}</p>}

      {!loading && days.length === 0 && <p>{t("No activities yet. Add one above.")}</p>}

      {days.map((day) => (
        <article key={day._id || day.date}>
          <h3>{day.date}</h3>

          {day.activities.map((activity) => (
            <div key={activity._id}>
              <h4>
                {activity.time} · {activity.title}
              </h4>
              {activity.notes && <p>{activity.notes}</p>}
            </div>
          ))}
        </article>
      ))}
    </section>
  );
}
