const {
  slowLimiter,
  basicLimiter,
  bulkLimiter,
} = require("../config/ratelimiters");
const {
  verfiClassRoomFormNumber,
  verifyClassRoomFormOTP,
  getCWSATMarksAndScholarship,
  updateFormDiscount,
  verifyClassroomAdmissionFormPayment,
  createPaymentOrderForClassRoomAdmissionRegistration,
  verifyOfflineClassroomFeePayment,
} = require("../controller/admission/admission_controller_second");
const {
  verifyFormPaymentOffline,
  generateOTPForOfflineFormFee,
  verifyOfflineFromFeeSubmission,
  getFormDetailsByFormNumber,
  updateCWSAT,
  confirmAdmissionOffline,
  getIDCardInfoByFormNumber,
  getIDCardInfoByRollNumber,
  getFormDetailsByFormNumberBeforeOTP,
  getAdmissionRequestsByDate,
  getAdmissionRequestsByMobile,
  getAdmissionRequestByFormNumber,
  updateAdmissionRequestByFormNumber,
  getAdmissionRequestByReceiptNumber,
  getAdmissionsByDate,
  updateIDCardStatus,
  sendInvoice,
  getAdmissionFormStatistics,
  getStudentStatsByRollNumber,
  getSubmissionsByDate,
  getRegistrationCountByFormNumber,
  getAdmissionsIDCards,
  getGreenCardStatus,
  sendInvoiceByAccountant,
  updateAdmissionStatusOfAdmissionForms,
  updateSessionYearByBatch,
  sendOTPForMobileNumberVerificationBeforeFormSubmission,
  verifyOTPBeforeFormSubmission,
  updateDiscontByHODs,
  getEnrollmentDetails,
  checkAndUpdateRollNumberDiscount,
  deleteRollNoDiscount,
  exportAddtionalIDCardExcel,
} = require("../controller/admission/admissionController");
const {
  createNtsAdmissionForm,
} = require("../controller/nts-admission/nts_admission_contrtoller");
const { verifyToken } = require("../middleware/jwt");
const { upload, uploadPdf } = require("../middleware/multer");

const router = require("express").Router();

router.post("/admission-form-fee-offline", verifyFormPaymentOffline);

router.get(
  "/generate-adm-form-verification-otp/:formNumber",
  generateOTPForOfflineFormFee,
);

router.post("/verify-offline-adm-form-payment", verifyOfflineFromFeeSubmission);

router.get("/get-form-details-by/:formNumber", getFormDetailsByFormNumber);
router.get(
  "/get-form-details-before-otp/:formNumber",
  getFormDetailsByFormNumberBeforeOTP,
);

router.put("/update-cwsat/:formNumber", basicLimiter, verifyToken, updateCWSAT);
router.put(
  "/confirm-admission/offline/:formNumber/sub-type",
  verifyToken,
  confirmAdmissionOffline,
);
router.get(
  "/get-id-card/formnumber/:formNumber",
  verifyToken,
  getIDCardInfoByFormNumber,
);
router.get(
  "/get-id-card/rollNumber/:rollNumber",
  verifyToken,
  getIDCardInfoByRollNumber,
);

router.get(
  "/get-admission-requests-by-date",
  verifyToken,
  getAdmissionRequestsByDate,
);

router.get(
  "/get-admission-requests-by-mobile/:mobileNumber",
  verifyToken,
  getAdmissionRequestsByMobile,
);

router.get(
  "/get-admission-request-by-form-number/:formNumber",
  verifyToken,
  getAdmissionRequestByFormNumber,
);

router.put(
  "/update-admission-request-by-form-number/:formNumber",
  verifyToken,
  updateAdmissionRequestByFormNumber,
);

router.get(
  "/get-admission-request-by-receipt",
  basicLimiter,
  verifyToken,
  getAdmissionRequestByReceiptNumber,
);
router.get("/get-students-requests-by-date", verifyToken, getAdmissionsByDate);
router.get(
  "/get-students-ids-by-date",
  basicLimiter,
  verifyToken,
  getAdmissionsIDCards,
);
router.get(
  "/get-green-card-status/:rollNumber",
  basicLimiter,
  verifyToken,
  getGreenCardStatus,
);

router.put(
  "/update-student-id-card",
  basicLimiter,
  verifyToken,
  updateIDCardStatus,
);

router.post("/send-invoice", basicLimiter, uploadPdf, sendInvoice);
router.post(
  "/send-invoice-accountant",
  bulkLimiter,
  uploadPdf,
  sendInvoiceByAccountant,
);

// Get admission form statistics for a session year
router.get(
  "/get-admission-form-statistics",
  basicLimiter,
  verifyToken,
  getAdmissionFormStatistics,
);

// Get student statistics for roll numbers greater than specified value
// router.get(
//   "/get-student-stats-by-rollnumber",
//   verifyToken,
//   getStudentStatsByRollNumber
// );

// // Get submissions collected by a particular date
router.get(
  "/get-submissions-by-date",
  basicLimiter,
  verifyToken,
  getSubmissionsByDate,
);
router.get(
  "/get-reg-count-by-ccode",
  basicLimiter,
  verifyToken,
  getRegistrationCountByFormNumber,
);

router.get(
  "/update-admission-status",
  basicLimiter,
  verifyToken,
  updateAdmissionStatusOfAdmissionForms,
);

router.get(
  "/update-session-year-by-batch",
  basicLimiter,
  verifyToken,
  updateSessionYearByBatch,
);

router.get(
  "/generate-otp-to-verify-mobile-number-before-form-submission",
  basicLimiter,
  sendOTPForMobileNumberVerificationBeforeFormSubmission,
);

router.get(
  "/verify-mobile-number-before-form-submission",
  basicLimiter,
  verifyOTPBeforeFormSubmission,
);

router.post(
  "/update-discount-by-hods",
  basicLimiter,
  verifyToken,
  updateDiscontByHODs,
);

router.get(
  "/get-enrollment-details",
  basicLimiter,
  verifyToken,
  getEnrollmentDetails,
);

// check the  rollnumber discount routes
router.post(
  "/check-n-save-roll-number-discount",
  slowLimiter,
  verifyToken,
  checkAndUpdateRollNumberDiscount,
);
// check the  rollnumber discount routes
router.delete(
  "/delete-discount-by-form-roll-number",
  slowLimiter,
  verifyToken,
  deleteRollNoDiscount,
);

// new nts form submission changes
router.post("/submit-nts-form", basicLimiter, createNtsAdmissionForm);

router.get(
  "/export-additional-id-card-excel",
  basicLimiter,
  verifyToken,
  exportAddtionalIDCardExcel,
);

router.get(
  "/verify-classroom-admission-formnumber/:form",
  bulkLimiter,
  verfiClassRoomFormNumber,
);
router.post(
  "/verify-classroom-admission-formnumber-otp",
  bulkLimiter,
  verifyClassRoomFormOTP,
);

router.get(
  "/get-cwsat-discount-details/:form",
  bulkLimiter,
  getCWSATMarksAndScholarship,
);

router.post("/update-discont-in-form", bulkLimiter, updateFormDiscount);

router.post(
  "/verify-classroom-admission-form-payment",
  bulkLimiter,
  verifyClassroomAdmissionFormPayment,
);

router.post(
  "/create-payment-order-for-classroom-admission-registration",
  bulkLimiter,
  createPaymentOrderForClassRoomAdmissionRegistration,
);

router.get(
  "/get-admission-classroom-confirmation/:form_number",
  bulkLimiter,
  verifyOfflineClassroomFeePayment,
);

module.exports = router;
