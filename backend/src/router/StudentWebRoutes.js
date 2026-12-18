const {
  verifyRollNumber,
  sendOTPToTheSelectedNumberForLogin,
  varifyWebLoginOTP,
  getStudentAttendance,
} = require("../controller/student-web/StudentWebController");
const { paramNumberValidator } = require("../helper/ValidationChains");
const { verifyToken } = require("../middleware/jwt");
const { validateRequests } = require("../middleware/validateRequests.config");
const { slowLimiter } = require("../config/ratelimiters");

const router = require("express").Router();

router.post(
  "/verify-roll-number-for-login/:rollNumber",
  [paramNumberValidator("rollNumber")],
  slowLimiter,
  validateRequests,
  verifyRollNumber,
);
router.post(
  "/send-otp-for-login",
  slowLimiter,
  sendOTPToTheSelectedNumberForLogin,
);
router.post("/verify-login-otp", slowLimiter, varifyWebLoginOTP);

router.get(
  "/attendance/:rollNumber",
  slowLimiter,
  [paramNumberValidator("rollNumber")],
  validateRequests,
  getStudentAttendance,
);

module.exports = router;
