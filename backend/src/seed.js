import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import Destination from "./models/Destination.js";
import Hotel from "./models/Hotel.js";

try {
  await connectDB();

  const destinationData = [
    {
      name: "Cairo",
      country: "Egypt",
      description: "Explore historic Cairo and the Nile.",
      imageUrl: "",
      location: { type: "Point", coordinates: [31.2357, 30.0444] },
    },
    {
      name: "Istanbul",
      country: "Türkiye",
      description: "Discover the city between Europe and Asia.",
      imageUrl: "",
      location: { type: "Point", coordinates: [28.9784, 41.0082] },
    },
    {
      name: "Paris",
      country: "France",
      description: "Visit museums, cafés, and famous landmarks.",
      imageUrl: "",
      location: { type: "Point", coordinates: [2.3522, 48.8566] },
    },
  ];

  const destinations = [];

  for (const data of destinationData) {
    const destination = await Destination.findOneAndUpdate(
      { name: data.name, country: data.country },
      { $set: data },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
    );

    destinations.push(destination);
  }

  const hotelData = [
    {
      name: "Nile View Hotel",
      city: "Cairo",
      pricePerNight: 90,
      coordinates: [31.233, 30.044],
    },
    {
      name: "Garden Inn",
      city: "Cairo",
      pricePerNight: 65,
      coordinates: [31.24, 30.05],
    },
    {
      name: "Blue Mosque Hotel",
      city: "Istanbul",
      pricePerNight: 110,
      coordinates: [28.976, 41.005],
    },
    {
      name: "Bosphorus Stay",
      city: "Istanbul",
      pricePerNight: 135,
      coordinates: [29.0, 41.04],
    },
    {
      name: "Left Bank Rooms",
      city: "Paris",
      pricePerNight: 150,
      coordinates: [2.337, 48.85],
    },
    {
      name: "Central Paris Hotel",
      city: "Paris",
      pricePerNight: 180,
      coordinates: [2.3522, 48.857],
    },
  ];

  for (const data of hotelData) {
    const destination = destinations.find((item) => item.name === data.city);

    await Hotel.findOneAndUpdate(
      { name: data.name, destination: destination._id },
      {
        $set: {
          name: data.name,
          destination: destination._id,
          pricePerNight: data.pricePerNight,
          description: `A comfortable stay in ${data.city}.`,
          location: { type: "Point", coordinates: data.coordinates },
        },
      },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
    );
  }

  console.log("Sample destinations and hotels are ready.");
} catch (error) {
  console.error("Seeding failed:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
