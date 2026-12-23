import { Router } from "express";
import Booking from "../models/Booking.js";
import { protect, requireAdmin } from "../middleware/auth.middleware.js";

const router = Router();

router.get("/dashboard", protect, requireAdmin, async (req, res) => {
  const now = new Date();
  const currentYear = now.getUTCFullYear();
  const currentMonth = now.getUTCMonth();
  const start = new Date(Date.UTC(currentYear, currentMonth - 11, 1));
  const end = new Date(Date.UTC(currentYear, currentMonth + 1, 1));

  try {
    const grouped = await Booking.aggregate([
      {
        $match: {
          status: "confirmed",
          checkIn: { $gte: start, $lt: end }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: "$checkIn" },
            month: { $month: "$checkIn" }
          },
          bookings: { $sum: 1 },
          revenue: { $sum: "$totalPrice" }
        }
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } }
    ]);

    const byMonth = new Map(
      grouped.map((item) => [
        `${item._id.year}-${String(item._id.month).padStart(2, "0")}`,
        item
      ])
    );
    const monthly = Array.from({ length: 12 }, (_, index) => {
      const monthDate = new Date(Date.UTC(currentYear, currentMonth - 11 + index, 1));
      const key = monthDate.toISOString().slice(0, 7);
      const values = byMonth.get(key);

      return {
        key,
        bookings: values?.bookings || 0,
        revenue: values?.revenue || 0
      };
    });

    res.json({
      totalBookings: monthly.reduce((total, item) => total + item.bookings, 0),
      totalRevenue: monthly.reduce((total, item) => total + item.revenue, 0),
      monthly
    });
  } catch (error) {
    console.error("Admin dashboard error:", error);
    res.status(500).json({ message: "Could not load dashboard statistics." });
  }
});

export default router;
