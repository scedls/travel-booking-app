import cron from "node-cron";
import Booking from "../models/Booking.js";
import { isEmailConfigured, sendBookingReminder } from "./email.js";

async function sendTomorrowReminders() {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() + 1);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);

  const bookings = await Booking.find({
    status: "confirmed",
    reminderSent: false,
    checkIn: { $gte: start, $lt: end }
  })
    .populate("user", "email")
    .populate("hotel", "name");

  for (const booking of bookings) {
    if (!booking.user?.email || !booking.hotel?.name) {
      console.error("Skipping reminder for booking with missing user or hotel.");
      continue;
    }

    try {
      await sendBookingReminder(booking);
      booking.reminderSent = true;
      await booking.save();
    } catch (error) {
      console.error("Booking reminder delivery failed:", error.message);
    }
  }
}

export function startBookingReminderScheduler() {
  if (!isEmailConfigured()) {
    console.warn(
      "Booking reminders are disabled. Configure SMTP_HOST, SMTP_USER, SMTP_PASS, and EMAIL_FROM."
    );
    return;
  }

  cron.schedule("0 9 * * *", () => {
    sendTomorrowReminders().catch((error) => {
      console.error("Booking reminder job failed:", error);
    });
  });

  console.log("Booking reminder job scheduled for 9:00 AM server time.");
}
