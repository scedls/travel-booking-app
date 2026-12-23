import { Router } from "express";
import Hotel from "../models/Hotel.js";

const router = Router();

router.get("/nearby", async (req, res) => {
  const longitudeInput = req.query.longitude;
  const latitudeInput = req.query.latitude;

  if (
    typeof longitudeInput !== "string" ||
    typeof latitudeInput !== "string" ||
    !longitudeInput.trim() ||
    !latitudeInput.trim()
  ) {
    return res.status(400).json({
      message: "Longitude and latitude are required."
    });
  }

  const longitude = Number(longitudeInput);
  const latitude = Number(latitudeInput);

  if (
    !Number.isFinite(longitude) ||
    !Number.isFinite(latitude) ||
    longitude < -180 ||
    longitude > 180 ||
    latitude < -90 ||
    latitude > 90
  ) {
    return res.status(400).json({ message: "Invalid location coordinates." });
  }

  try {
    const hotels = await Hotel.find({
      location: {
        $near: {
          $geometry: {
            type: "Point",
            coordinates: [longitude, latitude]
          },
          $maxDistance: 5000
        }
      }
    })
      .limit(20)
      .populate("destination", "name country");

    res.json(hotels);
  } catch (error) {
    console.error("Nearby hotel search error:", error);
    res.status(500).json({ message: "Could not find nearby hotels." });
  }
});

router.get("/", async (req, res) => {
  try {
    const hotels = await Hotel.find()
      .sort({ name: 1 })
      .populate("destination", "name country");

    res.json(hotels);
  } catch (error) {
    res.status(500).json({ message: "Could not load hotels" });
  }
});

export default router;
