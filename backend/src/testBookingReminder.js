import "dotenv/config";
import nodemailer from "nodemailer";

const { isEmailConfigured, sendBookingReminder } = await import(
  "./services/email.js"
);

if (process.env.SMTP_HOST?.toLowerCase() !== "smtp.ethereal.email") {
  console.error(
    "This test command only sends through Ethereal. Set SMTP_HOST=smtp.ethereal.email."
  );
  process.exitCode = 1;
} else if (!isEmailConfigured()) {
  console.error(
    "Configure SMTP_PORT, SMTP_USER, SMTP_PASS, and EMAIL_FROM in backend/.env."
  );
  process.exitCode = 1;
} else {
  const checkIn = new Date();
  checkIn.setDate(checkIn.getDate() + 1);
  const checkOut = new Date(checkIn);
  checkOut.setDate(checkOut.getDate() + 1);

  try {
    const info = await sendBookingReminder({
      user: { email: process.env.SMTP_USER },
      hotel: { name: "Ethereal test hotel" },
      checkIn,
      checkOut,
      guests: 2
    });
    const previewUrl = nodemailer.getTestMessageUrl(info);

    if (!previewUrl) {
      throw new Error("Ethereal did not return a message preview URL.");
    }

    console.log("Test reminder sent to Ethereal.");
    console.log(`Preview it here: ${previewUrl}`);
  } catch (error) {
    console.error("Ethereal reminder test failed:", error.message);
    process.exitCode = 1;
  }
}
