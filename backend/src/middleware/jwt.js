const jwt = require("jsonwebtoken");
const dotenv = require("dotenv").config();

const generateToken = async (user) => {
  const token = await jwt.sign({ userId: user._id }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
  return token;
};

const verifyToken = (req, res, next) => {
  try {
    let token = null;

    // 1. Cookie-based auth (web)
    if (req.cookies?.auth_token) {
      token = req.cookies.auth_token;
    }
    // console.log(req.cookies);

    // console.log(token);
    // 2. Header-based auth (mobile)
    if (req.headers.authorization) {
      token = req.headers.authorization.replace("Bearer ", "").trim();
    }
    // console.log(token);

    // If no token found at all
    if (!token) {
      return res
        .status(401)
        .json({ error: "Access denied. No token provided" });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.userId = decoded.userId; // Attach user ID
    next(); // Continue to route
  } catch (error) {
    console.error("Token verification failed:", error.message);
    return res.status(401).json({ error: "Invalid or expired token" });
  }
};

// export default verifyToken;

module.exports = { generateToken, verifyToken };
