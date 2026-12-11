
const express = require("express");
const { pool } = require("../config/database");
const requireAuth = require("../middleware/auth");

const router = express.Router();

// All user routes require login
router.use(requireAuth);

// =====================================
// SEARCH USERS
// GET /api/users/search?q=abay
// =====================================

router.get("/search", async (req, res, next) => {
  try {
    const query = String(req.query.q || "").trim();

    if (query.length < 2) {
      return res.json({
        success: true,
        users: []
      });
    }

    const result = await pool.query(
      `SELECT
         id,
         full_name,
         username,
         avatar_url,
         bio,
         is_online,
         last_seen
       FROM users
       WHERE status = 'active'
         AND id <> $1
         AND (
           full_name ILIKE $2
           OR username ILIKE $2
         )
       ORDER BY is_online DESC, full_name ASC
       LIMIT 30`,
      [req.user.id, `%${query}%`]
    );

    res.json({
      success: true,
      users: result.rows
    });

  } catch (error) {
    next(error);
  }
});

// =====================================
// GET MY PROFILE
// GET /api/users/me
// =====================================

router.get("/me", async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT
         id,
         full_name,
         username,
         email,
         avatar_url,
         bio,
         role,
         status,
         is_online,
         last_seen,
         created_at
       FROM users
       WHERE id = $1`,
      [req.user.id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "User not found."
      });
    }

    res.json({
      success: true,
      user: result.rows[0]
    });

  } catch (error) {
    next(error);
  }
});

// =====================================
// UPDATE MY PROFILE
// PUT /api/users/me
// =====================================

router.put("/me", async (req, res, next) => {
  try {
    const fullName = String(req.body.full_name || "").trim();
    const username = String(req.body.username || "")
      .trim()
      .toLowerCase();

    const bio = String(req.body.bio || "").trim();

    if (fullName.length < 2 || fullName.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Full name must be between 2 and 100 characters."
      });
    }

    if (!/^[a-z0-9_]{3,30}$/.test(username)) {
      return res.status(400).json({
        success: false,
        message: "Username must contain 3–30 letters, numbers or underscores."
      });
    }

    if (bio.length > 500) {
      return res.status(400).json({
        success: false,
        message: "Bio cannot exceed 500 characters."
      });
    }

    const result = await pool.query(
      `UPDATE users
       SET
         full_name = $1,
         username = $2,
         bio = $3,
         updated_at = NOW()
       WHERE id = $4
       RETURNING
         id,
         full_name,
         username,
         email,
         avatar_url,
         bio,
         role,
         status`,
      [fullName, username, bio, req.user.id]
    );

    res.json({
      success: true,
      message: "Profile updated successfully.",
      user: result.rows[0]
    });

  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "That username is already taken."
      });
    }

    next(error);
  }
});

// =====================================
// GET PUBLIC USER PROFILE
// GET /api/users/:id
// =====================================

router.get("/:id", async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT
         id,
         full_name,
         username,
         avatar_url,
         bio,
         is_online,
         last_seen,
         created_at
       FROM users
       WHERE id = $1
         AND status = 'active'`,
      [req.params.id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "User not found."
      });
    }

    res.json({
      success: true,
      user: result.rows[0]
    });

  } catch (error) {
    next(error);
  }
});

module.exports = router;
