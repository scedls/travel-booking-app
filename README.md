# Travel Booking App

MERN travel booking project for Advanced Programming, Scenario B.

## Local setup

1. Copy `backend/.env.example` to `backend/.env` and set your MongoDB URI, a
   private JWT secret, and the admin bootstrap values. To send booking reminder
   emails, also configure the SMTP values described below.
2. Install backend and frontend dependencies with `npm install --prefix backend`
   and `npm install --prefix frontend`.
3. Start the API with `npm run dev --prefix backend` and the UI with
   `npm run dev --prefix frontend`.
4. Seed sample destinations and hotels with `npm run seed --prefix backend`.

## Features

- Search destinations and hotels, use autocomplete or nearby search, and view
  locations on the map.
- Create bookings, manage saved trips, and plan an itinerary with PDF export.
- Review hotels with live review updates, check destination weather, and convert
  currencies.
- Store private travel documents in the authenticated document vault.
- Manage destinations and view booking statistics from the admin interface.
- Switch between English and Arabic; the Arabic interface uses right-to-left
  document direction.
- Change display theme and text size from the main page.

## Initial admin account

Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env`, then run
`npm run bootstrap-admin --prefix backend`. The command creates an admin when
that email is not registered, or promotes the existing account without changing
its password. Log out and back in after promotion so the UI receives the admin
role. Never commit `backend/.env`.

## Booking reminder email configuration

Booking reminder delivery is disabled until all required SMTP settings are
present in `backend/.env`. Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`,
`SMTP_USER`, `SMTP_PASS`, and optionally `EMAIL_FROM`. The scheduler runs daily
at 9:00 AM server time and emails users with confirmed stays starting the next
day. Keep the SMTP password private and do not commit `.env`.

### Test with Ethereal

Create a disposable test account at [Ethereal Email](https://ethereal.email/),
then put its generated credentials in `backend/.env`:

```env
SMTP_HOST=smtp.ethereal.email
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-ethereal-username
SMTP_PASS=your-ethereal-password
EMAIL_FROM="Travel Booking <no-reply@example.com>"
```

Run `npm run test-reminder-email --prefix backend`. The command sends a sample
reminder only through Ethereal and prints a preview URL for the captured email.
It does not create a booking or send to a real inbox. Once the SMTP settings
work, the normal scheduler can be tested with a confirmed booking and will send
the reminder at 9:00 AM server time on the day before check-in.

## API collection and feature checklist

Import `backend/postman/Travel-Booking-API.postman_collection.json` into
Postman. Set its variables for your local API, account credentials, and sample
destination/hotel/document IDs. Admin requests require an admin login; document
upload requires selecting a file in Postman. See
[`docs/feature-checklist.md`](./docs/feature-checklist.md) for implemented
features and remaining submission work.