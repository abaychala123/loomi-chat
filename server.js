
require("dotenv").config();

const express = require("express");
const http = require("http");
const path = require("path");
const cookieParser = require("cookie-parser");
const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");

const { pool, testDatabaseConnection } =
  require("./config/database");

const requireAuth = require("./middleware/auth");

const authRoutes = require("./routes/auth");
const userRoutes = require("./routes/users");
const adminRoutes = require("./routes/admin");

const app = express();
const server = http.createServer(app);

// =====================================
// ENVIRONMENT VALIDATION
// =====================================

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error(
    "JWT_SECRET must be configured with at least 32 characters."
  );
}

const PORT = Number(process.env.PORT) || 3000;

if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

// =====================================
// SOCKET.IO CONFIGURATION
// =====================================

const allowedOrigin = process.env.APP_URL
  ? process.env.APP_URL.replace(/\/$/, "")
  : undefined;

const io = new Server(server, {
  cors: allowedOrigin
    ? {
        origin: allowedOrigin,
        credentials: true
      }
    : undefined
});

// =====================================
// SOCKET AUTHENTICATION
// =====================================

io.use(async (socket, next) => {
  try {
    const cookieHeader = socket.handshake.headers.cookie || "";

    const cookies = Object.fromEntries(
      cookieHeader.split(";").filter(Boolean).map(cookie => {
        const index = cookie.indexOf("=");

        return [
          cookie.slice(0, index).trim(),
          decodeURIComponent(cookie.slice(index + 1).trim())
        ];
      })
    );

    const token = cookies.loomii_token;

    if (!token) {
      return next(new Error("Authentication required."));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const result = await pool.query(
      `SELECT id, email, role, status
       FROM users
       WHERE id = $1`,
      [decoded.id]
    );

    const user = result.rows[0];

    if (!user || user.status !== "active") {
      return next(new Error("Account is unavailable."));
    }

    socket.user = {
      id: user.id,
      email: user.email,
      role: user.role
    };

    next();

  } catch (error) {
    next(new Error("Invalid or expired session."));
  }
});

// =====================================
// SOCKET CONNECTION
// =====================================

io.on("connection", async (socket) => {
  console.log("User connected:", socket.user.id);

  try {
    await pool.query(
      `UPDATE users
       SET is_online = TRUE
       WHERE id = $1`,
      [socket.user.id]
    );
  } catch (error) {
    console.error("Online status error:", error.message);
  }

  socket.on("disconnect", async () => {
    console.log("User disconnected:", socket.user.id);

    try {
      await pool.query(
        `UPDATE users
         SET
           is_online = FALSE,
           last_seen = NOW()
         WHERE id = $1`,
        [socket.user.id]
      );
    } catch (error) {
      console.error("Offline status error:", error.message);
    }
  });
});

app.set("io", io);

// =====================================
// SECURITY HEADERS
// =====================================

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=()");

  next();
});

// =====================================
// MIDDLEWARE
// =====================================

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({
  extended: true,
  limit: "1mb"
}));

app.use(cookieParser());

// =====================================
// API ROUTES
// =====================================

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/admin", adminRoutes);

// =====================================
// HEALTH CHECK
// GET /api/health
// =====================================

app.get("/api/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");

    res.json({
      success: true,
      message: "LOOMII CHAT server is running.",
      database: "connected",
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    res.status(503).json({
      success: false,
      message: "Database connection unavailable."
    });
  }
});

// =====================================
// PROTECTED CHAT PAGE
// =====================================

app.get("/chat.html", requireAuth, async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT role, status
       FROM users
       WHERE id = $1`,
      [req.user.id]
    );

    const user = result.rows[0];

    if (!user || user.status !== "active") {
      res.clearCookie("loomii_token");
      return res.redirect("/login.html");
    }

    if (user.role === "admin") {
      return res.redirect("/admin.html");
    }

    res.sendFile(path.join(__dirname, "public", "chat.html"));

  } catch (error) {
    next(error);
  }
});

// =====================================
// PROTECTED ADMIN PAGE
// =====================================

app.get("/admin.html", requireAuth, async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT role, status
       FROM users
       WHERE id = $1`,
      [req.user.id]
    );

    const user = result.rows[0];

    if (!user || user.status !== "active") {
      res.clearCookie("loomii_token");
      return res.redirect("/login.html");
    }

    if (user.role !== "admin") {
      return res.redirect("/chat.html");
    }

    res.sendFile(path.join(__dirname, "public", "admin.html"));

  } catch (error) {
    next(error);
  }
});

// =====================================
// STATIC FILES
// =====================================

app.use(express.static(
  path.join(__dirname, "public"),
  {
    index: "index.html"
  }
));

// =====================================
// 404 HANDLER
// =====================================

app.use((req, res) => {
  if (req.originalUrl.startsWith("/api/")) {
    return res.status(404).json({
      success: false,
      message: "API endpoint not found."
    });
  }

  res.status(404).send("Page not found.");
});

// =====================================
// ERROR HANDLER
// =====================================

app.use((error, req, res, next) => {
  console.error("Server error:", error);

  if (res.headersSent) {
    return next(error);
  }

  res.status(500).json({
    success: false,
    message: "An internal server error occurred."
  });
});

// =====================================
// START SERVER
// =====================================

async function startServer() {
  try {
    await testDatabaseConnection();

    server.listen(PORT, () => {
      console.log("----------------------------------");
      console.log("       LOOMII CHAT SERVER");
      console.log("----------------------------------");
      console.log(`Server: http://localhost:${PORT}`);
      console.log("Database: Connected");
      console.log("Socket.IO: Ready");
      console.log("----------------------------------");
    });

  } catch (error) {
    console.error("Unable to start server:", error.message);
    process.exit(1);
  }
}

// =====================================
// GRACEFUL SHUTDOWN
// =====================================

async function shutdown() {
  console.log("Shutting down LOOMII CHAT...");

  server.close(async () => {
    try {
      await pool.end();
      console.log("Database connection closed.");
      process.exit(0);
    } catch (error) {
      console.error(error);
      process.exit(1);
    }
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

startServer();
