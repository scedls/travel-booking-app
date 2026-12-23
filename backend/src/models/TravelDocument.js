import mongoose from "mongoose";

const travelDocumentSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    originalName: { type: String, required: true },
    storedName: { type: String, required: true, unique: true },
    mimeType: {
      type: String,
      enum: ["application/pdf", "image/jpeg", "image/png"],
      required: true
    },
    size: { type: Number, required: true, min: 1 }
  },
  { timestamps: true }
);

export default mongoose.model("TravelDocument", travelDocumentSchema);
