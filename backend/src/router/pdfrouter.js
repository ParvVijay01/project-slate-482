const router = require("express").Router();
const { slowLimiter } = require("../config/ratelimiters");
const {
  uploadPDFToBucket,
  removeFileFromBucket,
  updatePDFVisibilityAndDate,
  fetchMyPDFs,
  getAllPDFs,
  addNewValuesToPDF,
} = require("../controller/pdfs/pdfupload.controller");
const { uploadPDFFileToS3Bucket } = require("../middleware/cloudinary");
const { verifyToken } = require("../middleware/jwt");
const { uploadPdf, exampdf } = require("../middleware/multer");

router.post(
  "/upload-pdf",
  slowLimiter, // rate limiter
  verifyToken, // token verification logic
  exampdf, // multer
  uploadPDFToBucket, // controller function
);

router.delete(
  "/remove-pdf",
  slowLimiter, // rate limiter
  verifyToken, // token verification logic
  removeFileFromBucket, // controller function
);

router.patch(
  "/update-pdf",
  slowLimiter, // rate limiter
  verifyToken, // token verification logic
  updatePDFVisibilityAndDate, // controller function
);

router.get(
  "/get-pdf-by-role",
  slowLimiter, // rate limiter
  verifyToken, // token verification logic
  fetchMyPDFs, // controller function
);

router.get(
  "/get-all-pdfs",
  slowLimiter, // rate limiter
  verifyToken, // token verification logic
  getAllPDFs, // controller function
);

router.get(
  "/update-new-values",
  slowLimiter, // rate limiter
  verifyToken, // token verification logic
  addNewValuesToPDF, // controller function
);

module.exports = router;
