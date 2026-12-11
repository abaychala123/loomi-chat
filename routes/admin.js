
const express = require("express");
const { pool } = require("../config/database");
const requireAuth = require("../middleware/auth");
const requireAdmin = require("../middleware/admin");

const router = express.Router();

router.use(requireAuth);
router.use(requireAdmin);

// ADMIN DASHBOARD STATISTICS
router.get("/stats", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        COUNT(*) AS total_users,
        COUNT(*) FILTER (WHERE role = 'student') AS total_students,
        COUNT(*) FILTER (WHERE role = 'admin') AS total_admins,
        COUNT(*) FILTER (WHERE status = 'active') AS active_users,
        COUNT(*) FILTER (WHERE status = 'suspended') AS suspended_users,
        COUNT(*) FILTER (
          WHERE created_at >= CURRENT_DATE
        ) AS new_today
      FROM users
    `);

    const messageResult = await pool.query(
      "SELECT COUNT(*) AS total_messages FROM messages"
    );

    const groupResult = await pool.query(
      "SELECT COUNT(*) AS total_groups FROM groups"
    );

    const channelResult = await pool.query(
      "SELECT COUNT(*) AS total_channels FROM channels"
    );

    return res.json({
      success: true,
      stats: {
        ...result.rows[0],
        total_messages: messageResult.rows[0].total_messages,
        total_groups: groupResult.rows[0].total_groups,
        total_channels: channelResult.rows[0].total_channels
      }
    });

  } catch (error) {
    console.error("Admin statistics error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not load dashboard statistics."
    });
  }
});

// GET USERS
router.get("/users", async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, parseInt(req.query.limit, 10) || 20)
    );

    const offset = (page - 1) * limit;
    const search = (req.query.search || "").trim();
    const status = req.query.status || "";

    const conditions = [];
    const values = [];
    let index = 1;

    if (search) {
      conditions.push(
        `(full_name ILIKE $${index} OR username ILIKE $${index} OR email ILIKE $${index})`
      );
      values.push(`%${search}%`);
      index++;
    }

    if (["active", "suspended", "deleted"].includes(status)) {
      conditions.push(`status = $${index}`);
      values.push(status);
      index++;
    }

    const where = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    const countResult = await pool.query(
      `SELECT COUNT(*) FROM users ${where}`,
      values
    );

    const totalUsers = Number(countResult.rows[0].count);
    const totalPages = Math.ceil(totalUsers / limit);

    const usersResult = await pool.query(
      `SELECT id, full_name, username, email, role,
              status, avatar_url, is_online, created_at
       FROM users
       ${where}
       ORDER BY created_at DESC
       LIMIT $${index} OFFSET $${index + 1}`,
      [...values, limit, offset]
    );

    return res.json({
      success: true,
      users: usersResult.rows,
      pagination: {
        page,
        limit,
        total_users: totalUsers,
        total_pages: totalPages
      }
    });

  } catch (error) {
    console.error("Admin users error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not load users."
    });
  }
});

// SUSPEND STUDENT
router.patch("/users/:id/suspend", async (req, res) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    if (req.params.id === req.user.id) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "You cannot suspend your own account."
      });
    }

    const result = await client.query(
      `UPDATE users
       SET status = 'suspended', updated_at = NOW()
       WHERE id = $1
         AND role = 'student'
         AND status = 'active'
       RETURNING id, full_name, username, status`,
      [req.params.id]
    );

    if (result.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        success: false,
        message: "Active student not found."
      });
    }

    await client.query(
      `INSERT INTO admin_logs
       (admin_id, action, target_user_id, details)
       VALUES ($1, $2, $3, $4)`,
      [
        req.user.id,
        "suspend_user",
        req.params.id,
        "Student account suspended."
      ]
    );

    await client.query("COMMIT");

    return res.json({
      success: true,
      message: "Student suspended successfully.",
      user: result.rows[0]
    });

  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Suspend user error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not suspend student."
    });

  } finally {
    client.release();
  }
});

// ACTIVATE STUDENT
router.patch("/users/:id/activate", async (req, res) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query(
      `UPDATE users
       SET status = 'active', updated_at = NOW()
       WHERE id = $1
         AND role = 'student'
         AND status = 'suspended'
       RETURNING id, full_name, username, status`,
      [req.params.id]
    );

    if (result.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        success: false,
        message: "Suspended student not found."
      });
    }

    await client.query(
      `INSERT INTO admin_logs
       (admin_id, action, target_user_id, details)
       VALUES ($1, $2, $3, $4)`,
      [
        req.user.id,
        "activate_user",
        req.params.id,
        "Student account activated."
      ]
    );

    await client.query("COMMIT");

    return res.json({
      success: true,
      message: "Student activated successfully.",
      user: result.rows[0]
    });

  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Activate user error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not activate student."
    });

  } finally {
    client.release();
  }
});

module.exports = router;
