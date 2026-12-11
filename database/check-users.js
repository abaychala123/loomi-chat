

require("dotenv").config();
const { pool } = require("../config/database");

async function checkUsers() {
  try {
    const result = await pool.query(`
      SELECT full_name, email, username, role, status
      FROM users
      ORDER BY created_at DESC
    `);

    console.table(result.rows);
    console.log("Total registered users:", result.rowCount);
  } catch (error) {
    console.error("Database error:", error.message);
  } finally {
    await pool.end();
  }
}

checkUsers();
