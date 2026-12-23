import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import User from "./models/User.js";

try {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();

  if (!email) {
    throw new Error("Set ADMIN_EMAIL in backend/.env before bootstrapping.");
  }

  await connectDB();

  const existingUser = await User.findOne({ email });

  if (existingUser) {
    existingUser.role = "admin";
    await existingUser.save();
    console.log("Existing account promoted to admin.");
  } else {
    const password = process.env.ADMIN_PASSWORD;

    if (!password || password.length < 8) {
      throw new Error(
        "Set ADMIN_PASSWORD in backend/.env (at least 8 characters) to create the admin account."
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    await User.create({ email, passwordHash, role: "admin" });
    console.log("Admin account created.");
  }
} catch (error) {
  console.error("Admin bootstrap failed:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
