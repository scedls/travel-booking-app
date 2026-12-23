import { Router } from "express";
import mongoose from "mongoose";
import Booking from "../models/Booking.js";
import Hotel from "../models/Hotel.js";
import { protect } from "../middleware/auth.middleware.js";

const router = Router();

router.post("/", protect, async (req, res) => {
  try {
    const { hotelId, checkIn, checkOut, guests } = req.body;

    if (!mongoose.isValidObjectId(hotelId)) {
      return res.status(400).json({ message: "Choose a valid hotel." });
    }

    const startDate = new Date(checkIn);
    const endDate = new Date(checkOut);
    const guestCount = Number(guests);

    if (
      Number.isNaN(startDate.getTime()) ||
      Number.isNaN(endDate.getTime()) ||
      endDate <= startDate
    ) {
      return res.status(400).json({
        message: "Check-out must be later than check-in."
      });
    }

    if (!Number.isInteger(guestCount) || guestCount < 1) {
      return res.status(400).json({
        message: "Guests must be a whole number of at least 1."
      });
    }

    const hotel = await Hotel.findById(hotelId);

    if (!hotel) {
      return res.status(404).json({ message: "Hotel not found." });
    }

    const conflictingBooking = await Booking.findOne({
      hotel: hotel._id,
      status: { $ne: "cancelled" },
      checkIn: { $lt: endDate },
      checkOut: { $gt: startDate }
    });

    if (conflictingBooking) {
      return res.status(409).json({
        message: "Those dates are already booked for this hotel."
      });
    }

    const millisecondsPerDay = 1000 * 60 * 60 * 24;
    const nights = Math.round(
      (endDate.getTime() - startDate.getTime()) / millisecondsPerDay
    );

    const booking = await Booking.create({
    user: req.userId,
    hotel: hotel._id,
    checkIn: startDate,
    checkOut: endDate,
    guests: guestCount,
    totalPrice: nights * hotel.pricePerNight
    });


    res.status(201).json({
      message: "Booking confirmed.",
      booking
    });
  } catch (error) {
    console.error("Booking error:", error);
    res.status(500).json({ message: "Could not create booking." });
  }
});

export default router;
