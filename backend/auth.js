const express = require("express");
const bcrypt = require("bcryptjs");
const { pool } = require("./db");

const router = express.Router();

function requireLogin(req, res, next) {
  if (!req.session.user) return res.status(401).json({ message: "Please log in first." });
  next();
}

function requireAdmin(req, res, next) {
  if (!req.session.user || req.session.user.role !== "admin") {
    return res.status(403).json({ message: "Administrator access required." });
  }
  next();
}

router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: "Please complete all fields." });
    if (String(password).length < 8) return res.status(400).json({ message: "Password must be at least 8 characters." });

    const normalizedEmail = String(email).trim().toLowerCase();
    const exists = await pool.query("SELECT user_id FROM users WHERE email = $1", [normalizedEmail]);
    if (exists.rowCount) return res.status(409).json({ message: "This email is already registered." });

    const hash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      "INSERT INTO users (name, email, password) VALUES ($1, $2, $3) RETURNING user_id, name, email, role",
      [String(name).trim(), normalizedEmail, hash]
    );
    req.session.user = result.rows[0];
    res.status(201).json({ message: "Account created successfully.", user: req.session.user });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not create account." });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: "Enter your email and password." });

    const result = await pool.query(
      "SELECT user_id, name, email, password, role FROM users WHERE email = $1",
      [String(email).trim().toLowerCase()]
    );
    if (!result.rowCount) return res.status(401).json({ message: "Invalid email or password." });

    const account = result.rows[0];
    const valid = await bcrypt.compare(password, account.password);
    if (!valid) return res.status(401).json({ message: "Invalid email or password." });

    delete account.password;
    req.session.user = account;
    res.json({ message: "Welcome back.", user: account });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Login failed." });
  }
});

router.post("/logout", (req, res) => {
  req.session.destroy(() => res.json({ message: "Logged out." }));
});

router.get("/me", (req, res) => {
  res.json({ user: req.session.user || null });
});

module.exports = { router, requireLogin, requireAdmin };
