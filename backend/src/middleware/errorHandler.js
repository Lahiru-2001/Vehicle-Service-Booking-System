
export function notFound(req, res, next) {
  res.status(404);

  next(
    new Error(
      `Route not found: ${req.method} ${req.originalUrl}`
    )
  );
}

export function errorHandler(err, req, res, next) {
  let status = res.statusCode >= 400 ? res.statusCode : 500;

  let message = err.message || "Server error.";

  if (err.name === "ValidationError") {
    status = 400;

    message = Object.values(err.errors)
      .map((error) => error.message)
      .join(", ");
  }

  if (err.code === 11000) {
    status = 409;

    const field = Object.keys(err.keyPattern || {})[0];

    const messages = {
      email: "This email address is already registered.",
      phone: "This phone number is already registered.",
      registrationNumber:
        "This vehicle registration number is already registered.",
    };

    message =
      messages[field] ||
      "A record with this information already exists.";
  }

  if (err.name === "CastError") {
    status = 400;
    message = "Invalid resource ID.";
  }

  console.error(err);

  res.status(status).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === "development"
      ? { stack: err.stack }
      : {}),
  });
}
