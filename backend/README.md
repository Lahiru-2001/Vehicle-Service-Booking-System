# Vehicle Service Booking API

## Install and configure
1. Install Node.js LTS and create a MongoDB database (Atlas or local).
2. Run `npm install` inside `backend`.
3. Copy `.env.example` to `.env` and set your MongoDB URI and a random JWT secret (at least 32 characters).
4. Run `npm run dev`.
5. Test `http://localhost:5000/api/health`.

## Admin account
Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD in `.env`, then run `npm run seed:admin`. Public registration only creates customer accounts.

## Routes
Auth: POST `/api/auth/register`, POST `/api/auth/login`, GET `/api/auth/me`, POST `/api/auth/logout`.
Vehicles (protected): GET/POST `/api/vehicles`, PATCH/DELETE `/api/vehicles/:id`.
Services: GET `/api/services/categories`, GET `/api/services/packages`; admin POST/PATCH/DELETE for `/categories` and `/packages`.
Bookings (protected): GET/POST `/api/bookings`, GET `/api/bookings/:id`, customer PATCH `/api/bookings/:id/cancel`, admin PATCH `/api/bookings/:id/status`.

Login/register return a JWT in JSON and set an HttpOnly cookie. Use Axios `withCredentials: true` for cookie-based requests. Never commit `.env`. Use HTTPS, secure cookies, rate limiting and restricted database network access in production.
