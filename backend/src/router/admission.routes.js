const {
  getOTPFormNTSFormVerification,
  verifyOTPForFormRefetch,
  getFormNumberByMobileNumber,
  sendVerificationOTPToCWSATForm,
  verifyCWSATFormOTP,
} = require("../controller/NTSExamController");
const { basicLimiter, bulkLimiter } = require("../config/ratelimiters");
const {
  verfiClassRoomFormNumber,
} = require("../controller/admission/admission_controller_second");

const ROUTER = require("express").Router();

ROUTER.get(
  "/refetch-admission-form/:form_number",
  basicLimiter,
  getOTPFormNTSFormVerification,
);

ROUTER.get(
  "/verify-otp/refetch-admission-form",
  basicLimiter,
  verifyOTPForFormRefetch,
);

ROUTER.get("/download/id-card", basicLimiter, getFormNumberByMobileNumber);

ROUTER.get(
  "/download/cwsat-invoice",
  basicLimiter,
  sendVerificationOTPToCWSATForm,
);

ROUTER.get("/verify-otp/cwsat-form", basicLimiter, verifyCWSATFormOTP);

module.exports = ROUTER;
