const express = require("express");
const router = express.Router();
const kitController = require("../controller/kit-management/KitController");
const Student = require("../models/Student");
const { verifyToken } = require("../middleware/jwt");
const Fee = require("../models/Fee");
const GreenCards = require("../models/GreenCards");
const {
  createModule,
  updateAllNewFieldsToKits,
  updateModule,
  getStudentAndDistributableKits,
  assignKitManualy,
  createModuleKitSet,
  getStudentAndDistributableSets,
  assignSetToStudent,
  returnKitItem,
  updateSetQuantity,
} = require("../controller/kit-management/moduleManagementController");
const {
  getKitLogEntries,
  exportKitLogEntries,
} = require("../controller/kit-management/KitController");
const Kit = require("../models/Kit");
const {
  createChallanForKit,
  getChallanData,
  downloadChallanExcel,
} = require("../controller/kit-management/challan.controller");
const { basicLimiter, bulkLimiter } = require("../config/ratelimiters");

// POST /kits - create new kit
// router.post("/create-kit", verifyToken, kitController.createKit);
router.post("/create-kit", basicLimiter, verifyToken, createModule);

// GET /kits - fetch all kits
router.get("/get-all-kits", bulkLimiter, kitController.getAllKits);
router.get(
  "/v2/hoodie-and-tshirt/get-all-kits",
  bulkLimiter,
  kitController.getAllKitsHoodieAndThisrtOnly,
);

router.get(
  "/v2/get-all-kits-with-no-subkits",
  bulkLimiter,
  kitController.getAllKitsWithNoSubkits,
);

router.get(
  "/v2/get-all-kits-for-set-creation",
  bulkLimiter,
  kitController.getAllKitsForSetCreation,
);

// GET /kits/:id - get kit by ID
router.get(
  "/get-kit-by-id/:id",
  bulkLimiter,
  verifyToken,
  kitController.getKitById,
);

// PUT /kits/:id - update kit
router.put("/update-kit-by-id/:id", bulkLimiter, verifyToken, updateModule);

// DELETE /kits/:id - delete kit
router.delete(
  "/delete-kit-by-id/:id",
  bulkLimiter,
  verifyToken,
  kitController.deleteKit,
);

router.get("/search-by-roll", bulkLimiter, verifyToken, async (req, res) => {
  try {
    const { rollNo } = req.query;

    if (!rollNo) {
      return res.status(400).json({ message: "Roll number is required" });
    }

    const [student, fees] = await Promise.all([
      Student.findOne({
        rollNo: rollNo,
        status: "ACTIVE",
        batch: { $ne: "NONE" },
      }).populate("kit"),
      Fee.findOne({ studentRollNo: rollNo }),
    ]);

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    if (!fees) {
      return res.status(404).json({
        message: "Student fee details not found",
      });
    }

    const paid = Number(fees.paidAmount);
    const total = Number(fees.finalFees);

    // If paid < 50%, check green card permission
    if (paid < total * 0.5) {
      const isGreen = await GreenCards.findOne({
        rollNo: student.rollNo,
        allowedFor: "KITS",
      });

      if (!isGreen) {
        return res.status(400).json({
          message:
            "Student has paid less than 50% of fees and is not eligible for kit.",
        });
      }
    }

    return res.status(200).json({ student });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      message: "Server error",
    });
  }
});

router.post(
  "/update-kits/:studentId/:email",
  bulkLimiter,
  verifyToken,
  kitController.assignKitToStudentV2,
);

router.post(
  "/manage-subkits",
  bulkLimiter,
  verifyToken,
  kitController.createSubkits,
);
router.delete(
  "/delete-subkits/:subkitId",
  bulkLimiter,
  verifyToken,
  kitController.deleteSubkit,
);
router.put(
  "/update-subkits/:subkitId",
  bulkLimiter,
  verifyToken,
  kitController.updateSubkit,
);

router.post(
  "/extra-kit-assignment/:askedBy/:reason/:date",
  bulkLimiter,
  verifyToken,
  kitController.extraKitAssignment,
);
router.put(
  "/return-and-reasign/:rollNo",
  bulkLimiter,
  verifyToken,
  kitController.returnKit,
);
router.put(
  "/re-assign-kit/:rollNo",
  bulkLimiter,
  verifyToken,
  kitController.assignKit,
);

router.get(
  "/distribution-count/:sessionYear",
  bulkLimiter,
  verifyToken,
  kitController.getKitDistributionBySessionYear,
);

router.get(
  "/extra-distribution-count",
  bulkLimiter,
  verifyToken,
  kitController.getExtraKitAssignments,
);
router.delete(
  "/delete-extra-assignment/:id",
  bulkLimiter,
  verifyToken,
  kitController.deleteExtraKitAssignment,
);

router.get(
  "/extra-assignment-totals",
  bulkLimiter,
  verifyToken,
  kitController.getExtraKitAssignmentTotals,
);

router.get(
  "/export-extra-assignments-by-kit/:kitId",
  bulkLimiter,
  verifyToken,
  kitController.exportExtraKitAssignmentsByKitId,
);
router.put(
  "/update-kit-qty",
  bulkLimiter,
  verifyToken,
  kitController.updateKitQuantity,
);
router.post(
  "/add-kit-demand",
  bulkLimiter,
  verifyToken,
  kitController.addKitDemand,
);
router.get(
  "/get-kit-demand",
  bulkLimiter,
  verifyToken,
  kitController.getDemandData,
);
router.get(
  "/get-kits-of-students-by-session-year/:sessionYear",
  bulkLimiter,
  verifyToken,
  kitController.getStudentKitsBySessionYear,
);

// Export kit inventory to Excel
router.get(
  "/export-inventory",
  bulkLimiter,
  verifyToken,
  kitController.exportKitInventory,
);

// Export extra kit assignments to Excel
router.get(
  "/export-extra-assignments",
  bulkLimiter,
  verifyToken,
  kitController.exportExtraKitAssignments,
);

// Export kit demand logs to Excel
router.get(
  "/export-demand-logs",
  bulkLimiter,
  verifyToken,
  kitController.exportKitDemandLogs,
);

// Export distributed kits by session year and kit ID to Excel
router.get(
  "/export-distributed-kits-by-session-and-kit-id",
  bulkLimiter,
  verifyToken,
  kitController.exportDistributedKitsBySessionAndKitId,
);

// Export distributed kits by session year and batch to Excel
// router.get(
//   "/export-distributed-kits-by-session-and-batch",
//   verifyToken,
//   kitController.exportDistributedKitsBySessionAndBatch,
// );

// Export distributed kits/subkits by batch and session year to Excel
router.get(
  "/export-distributed-kits-by-batch",
  bulkLimiter,
  verifyToken,
  kitController.exportDistributedKitsByBatch,
);

router.put(
  "/update-invalid-kit-assignments",
  bulkLimiter,
  kitController.fixInvalidKitAssignments,
);

router.get(
  "/update-subkit-priority",
  bulkLimiter,
  kitController.updateSubkitPriority,
);

// new kit routes

router.get("/update-new-fields", bulkLimiter, updateAllNewFieldsToKits);
router.put(
  "/update-module-qty",
  bulkLimiter,
  verifyToken,
  kitController.updateKitQuantity,
);

router.get(
  "/search-student-for-kit-distribution",
  bulkLimiter,
  verifyToken,
  getStudentAndDistributableKits,
);
router.get(
  "/search-student-for-set-distribution",
  bulkLimiter,
  verifyToken,
  getStudentAndDistributableSets,
);

router.post(
  "/v2/assign-kits-to-student",
  bulkLimiter,
  verifyToken,
  assignKitManualy,
);
router.post(
  "/v2/assign-sets-to-student",
  bulkLimiter,
  verifyToken,
  assignSetToStudent,
);
router.post("/v2/create-set", bulkLimiter, verifyToken, createModuleKitSet);
router.post("/v2/return-kit", bulkLimiter, returnKitItem);
router.post("/v2/update-set-quantity", bulkLimiter, updateSetQuantity);

// Kit log entries: summary + paginated history
// GET /kits/v2/kit-log-entries?startDate=&endDate=&kitName=&page=&limit=
router.get("/v2/kit-log-entries", bulkLimiter, getKitLogEntries);

// Export kit log entries to Excel
// GET /kits/v2/export-kit-log-entries?startDate=&endDate=
router.get("/v2/export-kit-log-entries", bulkLimiter, exportKitLogEntries);

// Challan routes
router.post("/challan/create", bulkLimiter, verifyToken, createChallanForKit);
router.post("/challan/data", bulkLimiter, verifyToken, getChallanData);
router.post(
  "/challan/download-excel",
  bulkLimiter,
  verifyToken,
  downloadChallanExcel,
);

module.exports = router;
