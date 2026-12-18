import "dotenv/config";
import app from "./app.js";
import connectDB from "./config/db.js";
const PORT = process.env.PORT || 5000;
async function start() {
    try {
        if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error("JWT_SECRET must be at least 32 characters.");
        await connectDB(); app.listen(PORT, () => console.log(`API running at http://localhost:${PORT}`));
    } catch (e) { console.error("Startup failed:", e.message); process.exit(1); }
}
start();
