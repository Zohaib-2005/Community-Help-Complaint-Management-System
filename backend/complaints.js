const express = require("express");
const { pool } = require("./db");
const { requireLogin, requireAdmin } = require("./auth");

const router = express.Router();

router.post("/", requireLogin, async (req, res) => {
  try {
    const { title, category, location, description } = req.body;
    if (!title || !category || !location || !description) {
      return res.status(400).json({ message: "Please complete all complaint fields." });
    }
    const result = await pool.query(
      `INSERT INTO complaints (user_id, title, category, location, description)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING complaint_id, title, category, location, description, status, created_at`,
      [req.session.user.user_id, String(title).trim(), category, String(location).trim(), String(description).trim()]
    );
    res.status(201).json({ message: "Your complaint has been submitted.", complaint: result.rows[0] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not submit complaint." });
  }
});

router.get("/mine", requireLogin, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT complaint_id, title, category, location, description, status, created_at, updated_at
       FROM complaints WHERE user_id = $1 ORDER BY created_at DESC`,
      [req.session.user.user_id]
    );
    res.json({ complaints: result.rows });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not load your complaints." });
  }
});

router.get("/admin/all", requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT c.complaint_id, c.title, c.category, c.location, c.description,
              c.status, c.created_at, u.name AS citizen_name, u.email AS citizen_email
       FROM complaints c JOIN users u ON c.user_id = u.user_id
       ORDER BY c.created_at DESC`
    );
    const stats = await pool.query(
      `SELECT COUNT(*)::int AS total,
       COUNT(*) FILTER (WHERE status = 'Pending')::int AS pending,
       COUNT(*) FILTER (WHERE status = 'In Progress')::int AS in_progress,
       COUNT(*) FILTER (WHERE status = 'Resolved')::int AS resolved
       FROM complaints`
    );
    res.json({ complaints: result.rows, stats: stats.rows[0] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not load admin dashboard." });
  }
});

router.patch("/:id/status", requireAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    const allowed = ["Pending", "In Progress", "Resolved"];
    if (!allowed.includes(status)) return res.status(400).json({ message: "Invalid complaint status." });
    const result = await pool.query(
      `UPDATE complaints SET status = $1, updated_at = CURRENT_TIMESTAMP
       WHERE complaint_id = $2 RETURNING complaint_id, status`,
      [status, req.params.id]
    );
    if (!result.rowCount) return res.status(404).json({ message: "Complaint not found." });
    res.json({ message: "Complaint status updated.", complaint: result.rows[0] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not update complaint." });
  }
});

module.exports = router;
