
require("dotenv").config();

const bcrypt = require("bcryptjs");
const { pool } = require("../config/database");

async function resetAdminPassword() {
  const email = process.env.ADMIN_EMAIL?.toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD are required in .env");
  }

  if (password.length < 12) {
    throw new Error("Password must be at least 12 characters.");
  }

  const result = await pool.query(
    "SELECT id, role FROM users WHERE email = $1",
    [email]
  );

  if (result.rows.length === 0) {
    throw new Error("Admin account not found: " + email);
  }

  if (result.rows[0].role !== "admin") {
    throw new Error("This account is not an administrator.");
  }

  const passwordHash = await bcrypt.hash(password, 12);

  await pool.query(
    `UPDATE users
     SET password_hash = $1, status = 'active'
     WHERE id = $2`,
    [passwordHash, result.rows[0].id]
  );

  console.log("Admin password reset successfully.");
  console.log("Admin email:", email);
}

resetAdminPassword()
  .catch((error) => {
    console.error("Admin password reset failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
