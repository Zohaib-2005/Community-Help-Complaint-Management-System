require("dotenv").config();
const path = require("path");
const express = require("express");
const session = require("express-session");
const { initializeDatabase, pool } = require("./db");
const authRoutes = require("./auth").router;
const complaintRoutes = require("./complaints");

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(session({
  name: "community_help.sid",
  secret: process.env.SESSION_SECRET || "local-development-secret-change-me",
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", secure: false, maxAge: 8 * 60 * 60 * 1000 }
}));

app.use("/api/auth", authRoutes);
app.use("/api/complaints", complaintRoutes);
app.use(express.static(path.join(__dirname, "..", "frontend")));

app.get("/api/health", (req, res) => res.json({ status: "ok", app: "Community Help" }));
app.get("*", (req, res) => res.sendFile(path.join(__dirname, "..", "frontend", "index.html")));

async function start() {
  try {
    await pool.query("SELECT 1");
    await initializeDatabase();
    app.listen(PORT, () => {
      console.log(`Community Help is running at http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("\nCould not connect to PostgreSQL.");
    console.error("Check that PostgreSQL is running and .env has the correct database name and password.");
    console.error("Details:", error.message);
    process.exit(1);
  }
}

start();
