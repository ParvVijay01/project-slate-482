// const { comparePassword } = require("../middleware/bcrypt");
const jwt = require("jsonwebtoken");
const express = require("express");
const router = express.Router();
const {
  login,
  signUp,
  getUsers,
  generateCode,
  confirmCode,
  resetPassword,
  numberLoginForParent,
  varifyLoginOTP,
  confirmSuperAdminPassword,
  logOut,
  exportCwsatExcel,
  exportAdmissionRegistrationExcel,
  updateSessionYearInFees,
  updateCounterNumbers,
  sendPromterDisplayData,
} = require("../controller/AuthController");
const { createNewBatchDB } = require("../helper/createDefaultSessionYear");
const {
  createDefaultSessionData,
  addMissingStudentFields,
  addDefaultBatchQuantities,
} = require("../controller/direct/directQueries");
const {
  addRazorpayKeys,
  updateRazrpayDetails,
  getRazorpayDetails,
} = require("../controller/settings/UpdateSettings");
const User = require("../models/User");
const { verifyToken } = require("../middleware/jwt");
const {
  getAdmissionFormStatistics,
  getAdmissionFormsBySessionYearAndDate,
  getStudentStatsByRollNumber,
  getStudentStatsBySessionYear,
  getAdmissionFormsByDateRange,
} = require("../controller/admission/admissionController");
const {
  updateAdmissionPaymentDetails,
} = require("../controller/CWSATController");
const { loginLimiter, basicLimiter } = require("../config/ratelimiters");

const requireSuperAdmin = async (req, res, next) => {
  const user = await User.findById(req.userId).select("role");
  if (user?.role !== "SUPER_ADMIN") {
    return res.status(403).json({ message: "Super admin access required" });
  }
  next();
};

router.post("/login", loginLimiter, login);
router.post("/logout", basicLimiter, logOut);
router.post("/signup", loginLimiter, verifyToken, requireSuperAdmin, signUp);
router.get("/getUsers", basicLimiter, verifyToken, requireSuperAdmin, getUsers);

router.post("/verify-token", basicLimiter, async (req, res) => {
  try {
    const token = req.cookies?.auth_token;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "No token found",
      });
    }

    // Decode JWT
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Fetch user
    const user = await User.findById(decoded.userId).select("-password");
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Valid token",
      user,
    });
  } catch (error) {
    console.error("Error verifying token:", error);
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
  }
});

router.post("/parent-login", loginLimiter, numberLoginForParent);
router.post("/verify-login-otp", loginLimiter, varifyLoginOTP);
router.post("/generate-reset-code", loginLimiter, generateCode);
router.post("/confirm-reset-code", loginLimiter, confirmCode);
router.post("/reset-password", basicLimiter, resetPassword);
router.post(
  "/verify-password/super-admin",
  basicLimiter,
  verifyToken,
  confirmSuperAdminPassword,
);
router.get("/sync-sessions", basicLimiter, verifyToken, async (req, res) => {
  try {
    await createNewBatchDB();
    return res.status(200).json({ message: "session adding done " });
  } catch (err) {
    console.log(err);

    return res.status(500).json({ message: "Something went wrong" });
  }
});

// routes to handle default data

router.get(
  "/default-data/session-data",
  basicLimiter,
  verifyToken,
  createDefaultSessionData,
);
router.get(
  "/default-data/update/new-props/student",
  basicLimiter,
  verifyToken,
  addMissingStudentFields,
);
router.delete(
  "/default-data/delete/new-props/student",
  basicLimiter,
  verifyToken,
  addMissingStudentFields,
);
router.get(
  "/default-data/settings/razorpay",
  basicLimiter,
  verifyToken,
  addRazorpayKeys,
);
router.put(
  "/default-data/settings/update/razorpay",
  basicLimiter,
  verifyToken,
  updateRazrpayDetails,
);
router.get(
  "/default-data/settings/get-secret/razorpay",
  basicLimiter,
  verifyToken,
  getRazorpayDetails,
);

router.get(
  "/get-admission-form-stats/by-session-year",
  basicLimiter,
  verifyToken,
  getAdmissionFormStatistics,
);
router.get(
  "/get-admission-form-stats/by-session-year-date",
  basicLimiter,
  verifyToken,
  getAdmissionFormsBySessionYearAndDate,
);
router.get(
  "/get-admission-form-stats/by-date-range",
  basicLimiter,
  verifyToken,
  getAdmissionFormsByDateRange,
);
router.put(
  "/update-admission-fees",
  basicLimiter,
  verifyToken,
  updateAdmissionPaymentDetails,
);
router.get("/cwsat/export/excel", basicLimiter, verifyToken, exportCwsatExcel);
router.get(
  "/admission-registration/export/excel",
  basicLimiter,
  verifyToken,
  exportAdmissionRegistrationExcel,
);

// Get student statistics for roll numbers greater than specified value
router.get(
  "/get-student-stats-by-sessionYear",
  basicLimiter,
  verifyToken,
  getStudentStatsBySessionYear,
);
// Get student statistics for roll numbers greater than specified value
router.get(
  "/add-session-year-in-fee",
  basicLimiter,
  verifyToken,
  updateSessionYearInFees,
);

router.get(
  "/update-counter-number",
  basicLimiter,
  verifyToken,
  updateCounterNumbers,
);

router.post(
  "/send-promter-data",
  basicLimiter,
  verifyToken,
  sendPromterDisplayData,
);

module.exports = router;
