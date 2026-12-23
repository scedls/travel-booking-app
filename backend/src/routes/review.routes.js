import { Router } from "express";
import mongoose from "mongoose";
import Review from "../models/Review.js";
import Hotel from "../models/Hotel.js";
import { protect } from "../middleware/auth.middleware.js";

const router = Router();

router.get("/:hotelId/reviews", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.hotelId)) {
      return res.status(400).json({ message: "Invalid hotel ID." });
    }

    const hotel = await Hotel.findById(req.params.hotelId);

    if (!hotel) {
      return res.status(404).json({ message: "Hotel not found." });
    }

    const reviews = await Review.find({ hotel: hotel._id })
      .select("rating comment createdAt")
      .sort({ createdAt: -1 });

    res.json({
      averageRating: hotel.rating || 0,
      reviews,
    });
  } catch (error) {
    console.error("Review loading error:", error);
    res.status(500).json({ message: "Could not load reviews." });
  }
});

router.post("/:hotelId/reviews", protect, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.hotelId)) {
      return res.status(400).json({ message: "Invalid hotel ID." });
    }

    const rating = Number(req.body.rating);
    const comment =
      typeof req.body.comment === "string" ? req.body.comment.trim() : "";

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ message: "Choose a rating from 1 to 5." });
    }

    if (!comment) {
      return res.status(400).json({ message: "Write a short review." });
    }

    const hotel = await Hotel.findById(req.params.hotelId);

    if (!hotel) {
      return res.status(404).json({ message: "Hotel not found." });
    }

    const review = await Review.create({
      user: req.userId,
      hotel: hotel._id,
      rating,
      comment,
    });

    const result = await Review.aggregate([
      { $match: { hotel: hotel._id } },
      { $group: { _id: null, averageRating: { $avg: "$rating" } } },
    ]);

    const averageRating = Number(result[0].averageRating.toFixed(1));

    await Hotel.findByIdAndUpdate(hotel._id, { rating: averageRating });

    const reviewPayload = {
      _id: review._id,
      rating: review.rating,
      comment: review.comment,
      createdAt: review.createdAt
    };
    req.app
      .get("io")
      ?.to(`hotel:${hotel._id}`)
      .emit("review:new", { review: reviewPayload, averageRating });

    res.status(201).json({
      message: "Review submitted.",
      averageRating,
      review: reviewPayload
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "You have already reviewed this hotel.",
      });
    }

    console.error("Review submission error:", error);
    res.status(500).json({ message: "Could not submit your review." });
  }
});

export default router;
