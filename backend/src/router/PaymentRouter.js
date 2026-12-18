const {
  basicLimiter,
  slowLimiter,
  bulkLimiter,
} = require("../config/ratelimiters");
const {
  createCWSATPaymentOrder,
  verifyCWSATPayment,
} = require("../controller/CWSATController");
const {
  createPaymentRequest,
  verifyFormFeesPayment,
  createPaymentRequestForFessSubmission,
  verifyFeesPayment,
  createQrCodeForPayment,
  createQrCodeForAdministrativePayment,
  getAdminChargesPaginated,
  createPaymentForAdminChargesOffline,
  updateAdminChargesPayment,
  exportAdminChargesExcel,
  exportACReceiptPayments,
  exportReceiptPayments,
  createQRForAdmissionFormPayment,
  verifyMyFormFeesPayment,
  fetchQRIDByAmountRollNoAndDate,
  fetchPaymentByPaymentID,
  fetchReceiptData,
  fetchPaymentByOrderID,
  fetchPaymentDetailsByUTRAndDate,
  fetchPaymentDetailsByAmountRollNoAndDateRange,
  createPaymentLink,
  createPaymentLinkForNTSEnrollment,
  admissionConfirmationByFromNumber,
} = require("../controller/payment/PaymentController");
const { verifyToken } = require("../middleware/jwt");
const router = require("express").Router();

router.post("/create-payment-order", createPaymentRequest);
router.post(
  "/create-payment-order-admission-form",
  createQRForAdmissionFormPayment,
);

router.post(
  "/create-payment-order/class-room-form",
  bulkLimiter,
  createPaymentRequest,
);
router.get("/verify-payment-of-admission-form", verifyMyFormFeesPayment);
router.post("/create-payment-order-cwsat", createCWSATPaymentOrder);
router.post(
  "/fees/create-payment-order",
  createPaymentRequestForFessSubmission,
);
router.post("/verify-form-payment-order", verifyFormFeesPayment);
router.post("/verify-form-payment-order-cwsat", verifyCWSATPayment);
router.post("/fees/verify-installment-payment", verifyFeesPayment);
router.post("/fees/generate-qr", createQrCodeForPayment);
router.post(
  "/fees/generate-qr-admin-charges",
  createQrCodeForAdministrativePayment,
);

router.get(
  "/fees/get-administrative-charges",
  verifyToken,
  getAdminChargesPaginated,
);

router.post(
  "/fees/submit-administrative-charges",
  verifyToken,
  createPaymentForAdminChargesOffline,
);

router.put(
  "/fees/update-administrative-charges",
  verifyToken,
  updateAdminChargesPayment,
);
router.get(
  "/fees/export-administrative-charges",
  verifyToken,
  exportAdminChargesExcel,
);

// Export AC Receipt Payments
router.get("/fees/export-ac-receipts", verifyToken, exportReceiptPayments);
router.post(
  "/fetch-qr-payment/by-date-amount-rollno",
  verifyToken,
  fetchQRIDByAmountRollNoAndDate,
);
router.get(
  "/fetch-qr-payment/by-payment-id/:payId",
  verifyToken,
  fetchPaymentByPaymentID,
);
router.get(
  "/fetch-qr-payment/by-order-id/:orderId",
  verifyToken,
  fetchPaymentByOrderID,
);
router.post(
  "/fetch-payments/by-utr-and-date",
  verifyToken,
  fetchPaymentDetailsByUTRAndDate,
);
router.post(
  "/fetch-payments/by-rollnumber-amount-date",
  verifyToken,
  fetchPaymentDetailsByAmountRollNoAndDateRange,
);
router.post("/fetch-receipt-number-details", verifyToken, fetchReceiptData);

router.post("/create-payment-link", verifyToken, createPaymentLink);
router.post(
  "/create-payment-for-nts-enrollmnent",
  basicLimiter,
  createPaymentLinkForNTSEnrollment,
);
router.get(
  "/confirm-enrollment-status",
  basicLimiter,
  admissionConfirmationByFromNumber,
);

module.exports = router;
