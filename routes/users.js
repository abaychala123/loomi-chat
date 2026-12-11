
const express = require("express");
const { pool } = require("../config/database");
const requireAuth = require("../middleware/auth");

const router = express.Router();

router.use(requireAuth);

// SEARCH USERS
router.get("/search", async (req, res) => {
  try {
    const search = (req.query.q || "").trim();

    if (search.length < 2) {
      return res.json({
        success: true,
        users: []
      });
    }

    const result = await pool.query(
      `SELECT id, full_name, username, avatar_url, bio, is_online
       FROM users
       WHERE status = 'active'
       AND id <> $1
       AND (
         full_name ILIKE $2
         OR username ILIKE $2
       )
       ORDER BY is_online DESC, full_name ASC
       LIMIT 30`,
      [req.user.id, `%${search}%`]
    );

    return res.json({
      success: true,
      users: result.rows
    });

  } catch (error) {
    console.error("User search error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not search users."
    });
  }
});

// GET MY PROFILE
router.get("/me", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, full_name, username, email,
              avatar_url, bio, role, status,
              is_online, last_seen, created_at
       FROM users
       WHERE id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found."
      });
    }

    return res.json({
      success: true,
      user: result.rows[0]
    });

  } catch (error) {
    console.error("Profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not load profile."
    });
  }
});

// UPDATE MY PROFILE
router.put("/me", async (req, res) => {
  try {
    const { full_name, username, bio } = req.body;

    if (!full_name || !username) {
      return res.status(400).json({
        success: false,
        message: "Name and username are required."
      });
    }

    const cleanName = full_name.trim();
    const cleanUsername = username.trim().toLowerCase();
    const cleanBio = (bio || "").trim();

    if (cleanName.length < 2 || cleanName.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Name must be 2 to 100 characters."
      });
    }

    if (!/^[a-z0-9_]{3,30}$/.test(cleanUsername)) {
      return res.status(400).json({
        success: false,
        message: "Username must be 3 to 30 letters, numbers or underscores."
      });
    }

    if (cleanBio.length > 300) {
      return res.status(400).json({
        success: false,
        message: "Bio cannot exceed 300 characters."
      });
    }

    const result = await pool.query(
      `UPDATE users
       SET full_name = $1,
           username = $2,
           bio = $3,
           updated_at = NOW()
       WHERE id = $4
       RETURNING id, full_name, username, email,
                 avatar_url, bio, role`,
      [cleanName, cleanUsername, cleanBio, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found."
      });
    }

    return res.json({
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

    console.error("Profile update error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not update profile."
    });
  }
});

// GET ANOTHER USER'S PUBLIC PROFILE
router.get("/:id", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, full_name, username, avatar_url,
              bio, is_online, last_seen, created_at
       FROM users
       WHERE id = $1 AND status = 'active'`,
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found."
      });
    }

    return res.json({
      success: true,
      user: result.rows[0]
    });

  } catch (error) {
    console.error("Public profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not load user profile."
    });
  }
});

module.exports = router;
