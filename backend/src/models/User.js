import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    passwordHash: {
      type: String,
      required: true,
      select: false
    },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user"
    },
        savedHotels: [
    {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Hotel"
    }
    ],
    savedDestinations: [
    {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Destination"
    }
    ]
  },
  { timestamps: true }
);

export default mongoose.model("User", userSchema);
