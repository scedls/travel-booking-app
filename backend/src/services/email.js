import nodemailer from "nodemailer";

const smtp = {
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 587),
  secure: process.env.SMTP_SECURE === "true",
  user: process.env.SMTP_USER,
  password: process.env.SMTP_PASS,
  from: process.env.EMAIL_FROM || process.env.SMTP_USER
};

export function isEmailConfigured() {
  return Boolean(
    smtp.host &&
      Number.isInteger(smtp.port) &&
      smtp.port > 0 &&
      smtp.user &&
      smtp.password &&
      smtp.from
  );
}

const transporter = isEmailConfigured()
  ? nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.secure,
      auth: { user: smtp.user, pass: smtp.password }
    })
  : null;

export async function sendBookingReminder(booking) {
  if (!transporter) {
    throw new Error("SMTP is not configured.");
  }

  return transporter.sendMail({
    from: smtp.from,
    to: booking.user.email,
    subject: `Reminder: your stay at ${booking.hotel.name} is tomorrow`,
    text: [
      `Hello,`,
      ``,
      `This is a reminder that your stay at ${booking.hotel.name} begins tomorrow.`,
      `Check-in: ${booking.checkIn.toISOString().slice(0, 10)}`,
      `Check-out: ${booking.checkOut.toISOString().slice(0, 10)}`,
      `Guests: ${booking.guests}`,
      ``,
      `We look forward to welcoming you.`
    ].join("\n")
  });
}
