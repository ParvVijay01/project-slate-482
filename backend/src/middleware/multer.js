const multer = require("multer");
const path = require("path");
const fs = require("fs");

// 🔹 ensure upload folder exists
const uploadDir = path.join(__dirname, "../uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// 🔹 DISK STORAGE (for large files like Excel)
const diskStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName =
      Date.now() + "-" + file.originalname.replace(/\s+/g, "_");
    cb(null, uniqueName);
  },
});

// 🔹 file filter (only Excel)
const excelFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();

  if (ext === ".xlsx") {
    cb(null, true);
  } else {
    cb(new Error("Only .xlsx files are allowed"), false);
  }
};

// 🔹 disk upload instance (for Excel)
const diskUpload = multer({
  storage: diskStorage,
  fileFilter: excelFilter,
  limits: {
    fileSize: 1024 * 1024 * 50, // 50MB
  },
});

// 🔹 memory upload (keep for small files if needed)
const memoryUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 1024 * 1024 * 10,
  },
});

module.exports = {
  // 🔹 existing (small files)
  upload: memoryUpload.single("image"),
  uploadPdf: memoryUpload.single("pdf"),
  exampdf: memoryUpload.fields([
    {
      name: "pdf",
      maxCount: 1,
    },
    {
      name: "solu",
      maxCount: 1,
    },
  ]),
  uploadMultiple: memoryUpload.array("images", 10),

  // 🔹 EXCEL (IMPORTANT - use this for your test upload)
  examExcelUpload: diskUpload.single("file"), // use key "file" in Postman

  // 🔹 other existing (can move to disk later if large)
  scoreUpload: memoryUpload.single("scoresFile"),
  empAttendanceUpload: memoryUpload.single("attendance"),
  empUpload: memoryUpload.single("employee"),
  studentUpload: memoryUpload.single("studentFile"),
  attendenceUpload: memoryUpload.single("attendenceFile"),
  kitUpload: memoryUpload.single("kitFile"),
  feeUpload: memoryUpload.single("feeFile"),
  updateExamCentre: memoryUpload.single("excel"),
  absentSheetUpload: memoryUpload.single("absentSheet"),

  // 🔹 rank predictor score ranges upload
  rankPredictorUpload: memoryUpload.single("rankPredictorFile"),
};
