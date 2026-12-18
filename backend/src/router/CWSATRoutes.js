const { basicLimiter, bulkLimiter } = require("../config/ratelimiters");
const {
  submitAdmissionRequestForCWSAT,
} = require("../controller/admission/admissionController");
const {
  createCWSATPaymentOrder,
  verifyCWSATPayment,
  verifyCWSATPaymentOffline,
  generateOTPForOfflineFormFee,
  generateOTPForOfflineCWSATFormFee,
  verifyOfflineFormFeeSubmissionCWSAT,
  getCWSATForms,
  getCWSATStatistics,
  updateCWSATPaymentDetails,
  verifyCWSATFormOwnership,
  verifyCWSATFormOwnershipOTP,
  verifyCWSATRollNumberAndSendOTP,
  verifyCWSATAdmissionFormVerificationOTP,
  exportCWSATDetailsByDateRange,
  searchCWSATStudents,
} = require("../controller/CWSATController");
const { verifyToken } = require("../middleware/jwt");

const router = require("express").Router();

// Create Razorpay payment order for CWSAT form (₹100)
router.post("/create-payment-order", basicLimiter, createCWSATPaymentOrder);

// // Verify CWSAT payment
// router.post("/verify-payment", verifyCWSATPayment);

// Verify CWSAT payment
router.post(
  "/cwsat-form-submission-offline",
  basicLimiter,
  verifyCWSATPaymentOffline,
);
// Verify CWSAT payment
router.get(
  "/cwsat-otp-generation",
  basicLimiter,
  generateOTPForOfflineCWSATFormFee,
);

router.post(
  "/cwsat-form-confirmation",
  basicLimiter,
  verifyOfflineFormFeeSubmissionCWSAT,
);

// Get CWSAT forms with pagination and filtering
router.get("/get-cwsat-forms", basicLimiter, verifyToken, getCWSATForms);

// Get CWSAT statistics for session year
router.get(
  "/get-cwsat-statistics",
  basicLimiter,
  verifyToken,
  getCWSATStatistics,
);

router.put(
  "/update-cwsat-payment",
  basicLimiter,
  verifyToken,
  updateCWSATPaymentDetails,
);

router.get("/verify-cwsat-form", basicLimiter, verifyCWSATFormOwnership);
router.get(
  "/verify-cwsat-form-payment",
  basicLimiter,
  verifyCWSATFormOwnership,
);
router.get("/verify-cwsat-form-otp", basicLimiter, verifyCWSATFormOwnershipOTP);
router.post(
  "/confirm-reg-form-submit-by-cwsat",
  basicLimiter,
  submitAdmissionRequestForCWSAT,
);

//
router.get(
  "/send-cwsat-form-verifiaction-otp",
  bulkLimiter,
  verifyCWSATRollNumberAndSendOTP,
);

router.post(
  "/verify-cwsat-form-verifiaction-otp",
  bulkLimiter,
  verifyCWSATAdmissionFormVerificationOTP,
);

// Export CWSAT details to Excel by date range
router.get(
  "/export-cwsat-details",
  basicLimiter,
  verifyToken,
  exportCWSATDetailsByDateRange,
);

// Search CWSAT students by formNumber, mobileNumber, fatherName, motherName, studentName
router.get(
  "/search-cwsat-students",
  basicLimiter,
  verifyToken,
  searchCWSATStudents,
);

module.exports = router;
