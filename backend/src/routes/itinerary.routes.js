import { Router } from "express";
import Itinerary from "../models/Itinerary.js";
import { protect } from "../middleware/auth.middleware.js";

const router = Router();

router.use(protect);

router.get("/", async (req, res) => {
  try {
    const itinerary = await Itinerary.findOne({ user: req.userId });

    if (!itinerary) {
      return res.json({ itinerary: null });
    }

    const result = itinerary.toObject();
    result.days.sort((a, b) => a.date.localeCompare(b.date));

    for (const day of result.days) {
      day.activities.sort((a, b) => a.time.localeCompare(b.time));
    }

    res.json({ itinerary: result });
  } catch (error) {
    console.error("Itinerary loading error:", error);
    res.status(500).json({ message: "Could not load itinerary." });
  }
});

router.post("/activities", async (req, res) => {
  try {
    const { date, time, title, notes = "", tripName } = req.body;

    const validDate =
      typeof date === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(date) &&
      !Number.isNaN(new Date(`${date}T00:00:00.000Z`).getTime());

    const validTime =
      typeof time === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(time);

    const cleanTitle = typeof title === "string" ? title.trim() : "";

    if (!validDate || !validTime || !cleanTitle) {
      return res.status(400).json({
        message: "Enter a valid date, time, and activity title.",
      });
    }

    let itinerary = await Itinerary.findOne({ user: req.userId });

    if (!itinerary) {
      itinerary = new Itinerary({
        user: req.userId,
        tripName: tripName?.trim() || "My trip",
        days: [],
      });
    } else if (tripName?.trim()) {
      itinerary.tripName = tripName.trim();
    }

    let day = itinerary.days.find((item) => item.date === date);

    if (!day) {
      itinerary.days.push({ date, activities: [] });
      day = itinerary.days.find((item) => item.date === date);
    }

    day.activities.push({
      time,
      title: cleanTitle,
      notes: typeof notes === "string" ? notes.trim() : "",
    });

    await itinerary.save();

    res.status(201).json({
      message: "Activity added to your itinerary.",
      itinerary,
    });
  } catch (error) {
    console.error("Itinerary save error:", error);
    res.status(500).json({ message: "Could not save this activity." });
  }
});

export default router;
