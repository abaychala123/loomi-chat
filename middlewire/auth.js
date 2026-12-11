

const jwt = require("jsonwebtoken");

function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.loomii_token;

    if (!token) {
      if (req.originalUrl.startsWith("/api/")) {
        return res.status(401).json({
          success: false,
          message: "Please log in first."
        });
      }

      return res.redirect("/login.html");
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    req.user = {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role
    };

    next();
  } catch (error) {
    res.clearCookie("loomii_token");

    if (req.originalUrl.startsWith("/api/")) {
      return res.status(401).json({
        success: false,
        message: "Your session is invalid or expired."
      });
    }

    return res.redirect("/login.html");
  }
}

module.exports = requireAuth;
