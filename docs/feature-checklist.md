# Scenario B Feature Checklist

## Application features

- [x] User registration and login with hashed passwords and signed tokens.
- [x] Destination and hotel browsing, with destination autocomplete.
- [x] Destination and hotel coordinates displayed on an interactive map.
- [x] Nearby hotel search using browser geolocation and a five-kilometre radius.
- [x] Booking creation with date-overlap availability checks and price calculation.
- [x] Saved hotels and destinations (wishlist).
- [x] Personal itinerary planning with PDF export and share support where available.
- [x] Hotel reviews, aggregate ratings, and live updates through Socket.IO.
- [x] Destination weather and a seven-day forecast.
- [x] Currency conversion with cached exchange rates.
- [x] Private travel document upload, listing, download, and deletion.
- [x] Admin-only destination create, update, and delete operations.
- [x] Admin-only dashboard with monthly confirmed bookings and revenue.
- [x] English and Arabic interface with persistent selection and RTL layout.
- [x] Responsive layout verified at 320, 375, 768, and 1024 CSS px, including destination results, weather, the booking form, and Arabic RTL at 320 px.
- [x] Labelled form controls, status messages, and display preferences.
- [x] Scheduled booking reminder emails; SMTP configuration is required to enable delivery.

## Submission and verification

- [x] Local setup and environment-variable guidance in the README and `.env.example`.
- [x] Seed data and an admin bootstrap command are available.
- [x] Importable Postman collection covers the API routes.
- [x] Frontend ESLint and production build pass.
- [x] Backend syntax checks and API/Socket.IO smoke tests pass.
- [ ] Record and review the required 5–10 minute project demonstration video.

## Notes

- Configure SMTP values in the local `backend/.env` to send real reminder emails. Do not commit credentials.
- Import `backend/postman/Travel-Booking-API.postman_collection.json` and set collection variables for a running local API. Admin requests require an admin token; upload requests require selecting a local file in Postman.
- The dashboard aggregates confirmed bookings by check-in month for the latest 12 months.
