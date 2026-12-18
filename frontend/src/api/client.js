
import axios from "axios";

const api = axios.create({
  // Use the Vite proxy instead of calling localhost:5000 directly.
  baseURL: import.meta.env.VITE_API_BASE_URL || "/api",

  // Send the HTTP-only authentication cookie.
  withCredentials: true,

  headers: {
    "Content-Type": "application/json",
  },
});

// Add the JWT token if it exists in localStorage.
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("autocare_token");

    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error),
);

export default api;
