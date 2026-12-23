import mongoose from "mongoose";

const rateSchema = new mongoose.Schema(
  {
    base: { type: String, required: true, unique: true, uppercase: true },
    rates: { type: Map, of: Number, required: true },
    rateDate: { type: String, required: true },
    fetchedAt: { type: Date, required: true }
  },
  { timestamps: true }
);

export default mongoose.model("Rate", rateSchema);
