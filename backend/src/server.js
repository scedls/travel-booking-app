import "dotenv/config";
import express from "express";
import cors from "cors";
import { createServer } from "node:http";
import mongoose from "mongoose";
import { Server } from "socket.io";
import { connectDB } from "./config/db.js";
import Hotel from "./models/Hotel.js";
import destinationRoutes from "./routes/destination.routes.js";
import hotelRoutes from "./routes/hotel.routes.js";
import bookingRoutes from "./routes/booking.routes.js";
import authRoutes from "./routes/auth.routes.js";
import wishlistRoutes from "./routes/wishlist.routes.js";
import reviewRoutes from "./routes/review.routes.js";
import itineraryRoutes from "./routes/itinerary.routes.js";
import weatherRoutes from "./routes/weather.routes.js";
import currencyRoutes from "./routes/currency.routes.js";
import documentRoutes from "./routes/document.routes.js";
import { startBookingReminderScheduler } from "./services/bookingReminders.js";
import adminRoutes from "./routes/admin.routes.js";

const app = express();
const PORT = process.env.PORT || 5000;
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: process.env.CLIENT_URL || "http://localhost:5173" }
});

app.set("io", io);
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json());
app.use("/api/destinations", destinationRoutes);
app.use("/api/weather", weatherRoutes);
app.use("/api/currency", currencyRoutes);
app.use("/api/documents", documentRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/hotels", hotelRoutes);
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "Travel API is running" });
});
app.use("/api/wishlist", wishlistRoutes);
app.use("/api/itinerary", itineraryRoutes);
app.use("/api/hotels", reviewRoutes);

io.on("connection", (socket) => {
  socket.on("hotel:join", async (hotelId) => {
    if (typeof hotelId !== "string" || !mongoose.isValidObjectId(hotelId)) {
      return;
    }

    try {
      if (await Hotel.exists({ _id: hotelId })) {
        socket.join(`hotel:${hotelId}`);
      }
    } catch (error) {
      console.error("Hotel review room join error:", error);
    }
  });

  socket.on("hotel:leave", (hotelId) => {
    if (typeof hotelId === "string" && mongoose.isValidObjectId(hotelId)) {
      socket.leave(`hotel:${hotelId}`);
    }
  });
});

try {
  await connectDB();
  startBookingReminderScheduler();

  httpServer.listen(PORT, () => {
    console.log(`API listening at http://localhost:${PORT}`);
  });
} catch (error) {
  console.error("Startup failed:", error.message);
  process.exit(1);
}
