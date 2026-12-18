const router = require("express").Router();
const { basicLimiter, slowLimiter } = require("../config/ratelimiters");
const {
  getStudentByFormNumber,
  getGreenIDCards,
  updateGreenIDCardStatus,
  getIDCardByRequest,
  allowForKits,
} = require("../controller/FeeController");
const {
  createStudent,
  uploadImage,
  getAllStudents,
  getStudentById,
  findParentByEmail,
  getStudentTestScores,
  getStudentWithIncompleteKit,
  updateStudentKit,
  searchStudents,
  checkRollNumberExists,
  getStudentsByParentMobileNumber,
  getAttendenceByRollNumber,
  getAttendanceByDate,
  updateStudentBatch,
  updateStudent,
  addAttendance,
  deleteStudentByRollNumber,
  getFilteredStudents,
  searchStudentsByName,
  searchStudentsByFatherName,
  searchStudentsByParentContact,
  updateStudentImageAndName,
  getBulkIdCardsBySessionYear,
  exportBulkIdCardsExcel,
  updateStudentCenter,
  uploadDocumentImage,
} = require("../controller/StudentController");
const {
  updateStudentInfo,
  updateStudentsMetaInformation,
  updateStudentsAddressDetails,
  updateStudentParentInfo,
  updateStudentImage,
} = require("../controller/UpdateStudentController");
const { verifyToken } = require("../middleware/jwt");
const { upload } = require("../middleware/multer");

router.post("/create-student", basicLimiter, createStudent);

router.post("/upload-image", slowLimiter, upload, uploadImage);
router.post("/upload-doc-image", basicLimiter, upload, uploadDocumentImage);

router.get("/get-all-students", basicLimiter, getAllStudents);

router.get(
  "/incomplete-kit/:batchId",
  basicLimiter,
  getStudentWithIncompleteKit,
);

router.get("/get-student-by-id/:id", basicLimiter, getStudentById);

router.put("/update-student-kit/:id", basicLimiter, updateStudentKit);

router.get("/find-parent-by-email/:email", basicLimiter, findParentByEmail);

router.get(
  "/get-student-test-scores/:rollNumber",
  basicLimiter,
  getStudentTestScores,
);

router.get("/search-students", basicLimiter, searchStudents);

router.get(
  "/check-roll-number/:rollNumber",
  basicLimiter,
  checkRollNumberExists,
);

router.get(
  "/get-students-from-parents-number/:mobileNumber",
  basicLimiter,
  getStudentsByParentMobileNumber,
);
router.get(
  "/get-attendence-by-rollnumber/:rollNumber",
  basicLimiter,
  getAttendenceByRollNumber,
);

router.get("/get-attendence-by-date", basicLimiter, getAttendanceByDate);
router.post("/add-attendance", basicLimiter, addAttendance);

router.put("/update-student-batch", basicLimiter, updateStudentBatch);
router.put("/update-student/:id", basicLimiter, updateStudent);
router.delete(
  "/delete-student/:rollNumber",
  basicLimiter,
  deleteStudentByRollNumber,
);

// Paginated and filtered student fetch
router.get("/filter", basicLimiter, getFilteredStudents);

// Search APIs with pagination
router.post("/search-by-name", basicLimiter, searchStudentsByName);
router.post("/search-by-father-name", basicLimiter, searchStudentsByFatherName);
router.post(
  "/search-by-parent-contact",
  basicLimiter,
  searchStudentsByParentContact,
);

// ! Update Student routes

router.put(
  "/update-student-info/:id",
  basicLimiter,
  verifyToken,
  updateStudentInfo,
);
router.put(
  "/update-student-meta-info/:id",
  basicLimiter,
  verifyToken,
  updateStudentsMetaInformation,
);
router.put(
  "/update-student-address-info/:id",
  basicLimiter,
  verifyToken,
  updateStudentsAddressDetails,
);
router.put(
  "/update-student-parent-info/:id",
  basicLimiter,
  verifyToken,
  updateStudentParentInfo,
);
router.put(
  "/update-student-image/:rollNo",
  basicLimiter,
  verifyToken,
  updateStudentImage,
);
router.put(
  "/update-student-for-id/image-name",
  basicLimiter,
  verifyToken,
  upload,
  updateStudentImageAndName,
);
router.put(
  "/update-student-center",
  basicLimiter,
  verifyToken,
  updateStudentCenter,
);

router.post(
  "/get-bulk-ids/:sessionYear",
  basicLimiter,
  verifyToken,
  getBulkIdCardsBySessionYear,
);
router.post(
  "/download-bulk-ids/:sessionYear",
  basicLimiter,
  verifyToken,
  exportBulkIdCardsExcel,
);

router.get(
  "/get-student-by-form-number/:formNumber",
  basicLimiter,
  verifyToken,
  getStudentByFormNumber,
);

router.get("/get-green-id-cards", basicLimiter, verifyToken, getGreenIDCards);
router.put(
  "/update-green-id-cards",
  basicLimiter,
  verifyToken,
  updateGreenIDCardStatus,
);
router.post(
  "/get-id-cards-by-request",
  basicLimiter,
  verifyToken,
  getIDCardByRequest,
);
router.post("/allow-for-kits", basicLimiter, verifyToken, allowForKits);

module.exports = router;
