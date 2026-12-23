import jwt from "jsonwebtoken";
import User from "../models/User.js";

export function protect(req, res, next) {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Please log in first." });
  }

  try {
    const token = authorization.slice(7);
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = payload.userId;
    next();
  } catch {
    return res.status(401).json({ message: "Your login has expired. Please log in again." });
  }
}

export async function requireAdmin(req, res, next) {
  try {
    const user = await User.findById(req.userId).select("role");

    if (!user) {
      return res.status(401).json({ message: "Please log in first." });
    }

    if (user.role !== "admin") {
      return res.status(403).json({ message: "Admin access is required." });
    }

    next();
  } catch (error) {
    console.error("Admin authorization error:", error);
    res.status(500).json({ message: "Could not verify admin access." });
  }
}
