import mongoose from "mongoose";

const activitySchema = new mongoose.Schema({
  time: {
    type: String,
    required: true,
  },
  title: {
    type: String,
    required: true,
    trim: true,
  },
  notes: {
    type: String,
    default: "",
  },
});

const daySchema = new mongoose.Schema({
  date: {
    type: String,
    required: true,
  },
  activities: [activitySchema],
});

const itinerarySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    tripName: {
      type: String,
      default: "My trip",
    },
    days: [daySchema],
  },
  { timestamps: true },
);

export default mongoose.model("Itinerary", itinerarySchema);
