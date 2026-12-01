require("dotenv").config(); // must stay on the first line so env values are ready for the files below

if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET is missing. Add it to your .env file.");
  process.exit(1);
}

const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/auth");
const adminRoutes = require("./routes/admin");
const { requireAuth, requireRole } = require("./middleware/auth");

const app = express();

app.use(
  cors({
    origin:
      process.env.FRONTEND_URL ||
      "https://pathwise-umber-zeta.vercel.app" ||
      "http://localhost:5173",
  }),
);
app.use(express.json());

app.get("/health", (req, res) => res.json({ status: "ok" }));
app.use("/auth", authRoutes);

app.use("/admin", requireAuth, requireRole("ADMIN"), adminRoutes);

app.use((req, res) => res.status(404).json({ error: "Not found." }));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Something went wrong on our side." });
});

module.exports = app;
