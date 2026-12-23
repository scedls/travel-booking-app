import { Router } from "express";
import mongoose from "mongoose";
import User from "../models/User.js";
import Hotel from "../models/Hotel.js";
import Destination from "../models/Destination.js";
import { protect } from "../middleware/auth.middleware.js";

const router = Router();

router.use(protect);

const collections = {
  hotels: { Model: Hotel, field: "savedHotels" },
  destinations: { Model: Destination, field: "savedDestinations" }
};

router.get("/", async (req, res) => {
  try {
    const user = await User.findById(req.userId)
      .populate("savedHotels", "name description imageUrl pricePerNight")
      .populate("savedDestinations", "name country description imageUrl");

    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    res.json({
      hotels: user.savedHotels,
      destinations: user.savedDestinations
    });
  } catch (error) {
    console.error("Wishlist loading error:", error);
    res.status(500).json({ message: "Could not load saved trips." });
  }
});

router.post("/:type/:id", async (req, res) => {
  try {
    const collection = collections[req.params.type];

    if (!collection || !mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid saved item." });
    }

    const item = await collection.Model.findById(req.params.id);

    if (!item) {
      return res.status(404).json({ message: "Item not found." });
    }

    const user = await User.findByIdAndUpdate(
      req.userId,
      { $addToSet: { [collection.field]: item._id } },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    res.json({ message: "Saved.", itemId: item._id });
  } catch (error) {
    console.error("Saving item error:", error);
    res.status(500).json({ message: "Could not save that item." });
  }
});

router.delete("/:type/:id", async (req, res) => {
  try {
    const collection = collections[req.params.type];

    if (!collection || !mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid saved item." });
    }

    const user = await User.findByIdAndUpdate(
      req.userId,
      { $pull: { [collection.field]: req.params.id } },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    res.json({ message: "Removed from saved trips." });
  } catch (error) {
    console.error("Removing item error:", error);
    res.status(500).json({ message: "Could not remove that item." });
  }
});

export default router;
