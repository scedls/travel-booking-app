import { Router } from "express";
import mongoose from "mongoose";
import Destination from "../models/Destination.js";
import Hotel from "../models/Hotel.js";
import { protect, requireAdmin } from "../middleware/auth.middleware.js";


const router = Router();

function parseDestination(body = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    body = {};
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const country = typeof body.country === "string" ? body.country.trim() : "";
  if (
    (body.description !== undefined &&
      typeof body.description !== "string") ||
    (body.imageUrl !== undefined && typeof body.imageUrl !== "string")
  ) {
    return { error: "Description and image URL must be text." };
  }

  const description =
    typeof body.description === "string" ? body.description.trim() : "";
  const imageUrl = typeof body.imageUrl === "string" ? body.imageUrl.trim() : "";
  const coordinates = body.location?.coordinates;

  if (!name || !country) {
    return { error: "Destination name and country are required." };
  }

  if (
    !Array.isArray(coordinates) ||
    coordinates.length !== 2 ||
    coordinates.some(
      (coordinate) =>
        (typeof coordinate !== "number" && typeof coordinate !== "string") ||
        String(coordinate).trim() === ""
    )
  ) {
    return { error: "Enter longitude and latitude coordinates." };
  }

  const [longitude, latitude] = coordinates.map(Number);

  if (
    !Number.isFinite(longitude) ||
    !Number.isFinite(latitude) ||
    longitude < -180 ||
    longitude > 180 ||
    latitude < -90 ||
    latitude > 90
  ) {
    return { error: "Coordinates must be valid longitude and latitude values." };
  }

  return {
    value: {
      name,
      country,
      description,
      imageUrl,
      location: { type: "Point", coordinates: [longitude, latitude] }
    }
  };
}

router.get("/", async (req, res) => {
  try {
    const destinations = await Destination.find().sort({ name: 1 });
    res.json(destinations);
  } catch (error) {
    res.status(500).json({ message: "Could not load destinations" });
  }
});

router.get("/suggest", async (req, res) => {
  const query = typeof req.query.q === "string" ? req.query.q.trim() : "";

  if (!query) {
    return res.json([]);
  }

  if (query.length > 100) {
    return res.status(400).json({ message: "Search text is too long." });
  }

  const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const prefix = { $regex: `^${escapedQuery}`, $options: "i" };

  try {
    const destinations = await Destination.find({
      $or: [{ name: prefix }, { country: prefix }]
    })
      .select("name country location")
      .sort({ name: 1 })
      .limit(5);

    res.json(destinations);
  } catch (error) {
    console.error("Destination suggestion error:", error);
    res.status(500).json({ message: "Could not load destination suggestions." });
  }
});

router.post("/", protect, requireAdmin, async (req, res) => {
  const parsed = parseDestination(req.body);

  if (parsed.error) {
    return res.status(400).json({ message: parsed.error });
  }

  try {
    const destination = await Destination.create(parsed.value);
    res.status(201).json(destination);
  } catch (error) {
    console.error("Destination creation error:", error);
    res.status(500).json({ message: "Could not create destination." });
  }
});

router.put("/:id", protect, requireAdmin, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid destination ID." });
  }

  const parsed = parseDestination(req.body);

  if (parsed.error) {
    return res.status(400).json({ message: parsed.error });
  }

  try {
    const destination = await Destination.findByIdAndUpdate(
      req.params.id,
      { $set: parsed.value },
      { new: true, runValidators: true }
    );

    if (!destination) {
      return res.status(404).json({ message: "Destination not found." });
    }

    res.json(destination);
  } catch (error) {
    console.error("Destination update error:", error);
    res.status(500).json({ message: "Could not update destination." });
  }
});

router.delete("/:id", protect, requireAdmin, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid destination ID." });
  }

  try {
    const destination = await Destination.findById(req.params.id);

    if (!destination) {
      return res.status(404).json({ message: "Destination not found." });
    }

    if (await Hotel.exists({ destination: destination._id })) {
      return res.status(409).json({
        message: "Remove the destination's hotels before deleting it."
      });
    }

    await destination.deleteOne();
    res.json({ message: "Destination deleted." });
  } catch (error) {
    console.error("Destination deletion error:", error);
    res.status(500).json({ message: "Could not delete destination." });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const destination = await Destination.findById(req.params.id);
    if (!destination) {
      return res.status(404).json({ message: "Destination not found" });
    }
    res.json(destination);
  } catch (error) {
    res.status(500).json({ message: "Could not load destination" });
  }
});

router.get("/:id/hotels", async (req, res) => {
  try {
    const hotels = await Hotel.find({
      destination: req.params.id
    }).populate("destination", "name country");

    res.json(hotels);
  } catch (error) {
    res.status(500).json({ message: "Could not load hotels" });
  }
});

export default router;
