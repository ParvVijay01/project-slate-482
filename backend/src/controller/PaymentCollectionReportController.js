const Fee = require("../models/Fee");
const AdmissionRequests = require("../models/AdmissionRequests");
const AdministrativeCharges = require("../models/AdministrativeCharges");
const Student = require("../models/Student");
const { parseDateRange } = require("../helper/RollNumber");

const NTS_COURSES = ["cw-nts"];
const CLASSROOM_COURSES = ["achiever", "nurture", "enthuse"];

// Merges an array of { _id: mode, totalAmount, count } groups into an accumulator map keyed by mode
function mergeModeGroups(accumulator, groups) {
  for (const group of groups) {
    const mode = group._id || "UNKNOWN";
    if (!accumulator[mode]) {
      accumulator[mode] = { mode, totalAmount: 0, count: 0 };
    }
    accumulator[mode].totalAmount += group.totalAmount || 0;
    accumulator[mode].count += group.count || 0;
  }
}

function sumGroups(groups) {
  return groups.reduce(
    (acc, g) => ({
      totalAmount: acc.totalAmount + (g.totalAmount || 0),
      count: acc.count + (g.count || 0),
    }),
    { totalAmount: 0, count: 0 },
  );
}

// GET /api/report/total-collection?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD
const getTotalCollectionByDateRange = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: "startDate and endDate are required",
      });
    }

    const startDateRange = parseDateRange(startDate);
    const endDateRange = parseDateRange(endDate);

    if (!startDateRange || !endDateRange) {
      return res.status(400).json({
        success: false,
        message: "Invalid date format. Please provide valid dates (YYYY-MM-DD)",
      });
    }

    if (startDateRange.startOfDay > endDateRange.endOfDay) {
      return res.status(400).json({
        success: false,
        message: "startDate cannot be after endDate",
      });
    }

    const dateFilter = {
      $gte: startDateRange.startOfDay,
      $lte: endDateRange.endOfDay,
    };

    const [
      feeGroups,
      admissionGroups,
      administrativeGroups,
      studentCourseGroups,
    ] = await Promise.all([
      Fee.aggregate([
        { $unwind: "$submissions" },
        { $match: { "submissions.dateOfReceipt": dateFilter } },
        {
          $group: {
            _id: "$submissions.mode",
            totalAmount: { $sum: "$submissions.amount" },
            count: { $sum: 1 },
          },
        },
      ]),
      AdmissionRequests.aggregate([
        {
          $match: {
            "payment.dateOfReceipt": dateFilter,
            feesStatus: "PAID",
          },
        },
        {
          $group: {
            _id: "$payment.mode",
            totalAmount: { $sum: "$payment.amount" },
            count: { $sum: 1 },
          },
        },
      ]),
      AdministrativeCharges.aggregate([
        {
          $match: {
            "payment.dateOfReceipt": dateFilter,
            paymentStatus: "PAID",
          },
        },
        {
          $group: {
            _id: "$payment.mode",
            totalAmount: { $sum: "$payment.amount" },
            count: { $sum: 1 },
          },
        },
      ]),
      Student.aggregate([
        { $match: { createdAt: dateFilter } },
        {
          $group: {
            _id: "$course",
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const feeTotals = sumGroups(feeGroups);
    const admissionTotals = sumGroups(admissionGroups);
    const administrativeTotals = sumGroups(administrativeGroups);

    const paymentModeMap = {};
    mergeModeGroups(paymentModeMap, feeGroups);
    mergeModeGroups(paymentModeMap, admissionGroups);
    mergeModeGroups(paymentModeMap, administrativeGroups);

    const paymentModeSummary = Object.values(paymentModeMap).sort(
      (a, b) => b.totalAmount - a.totalAmount,
    );

    let ntsStudentsCount = 0;
    let classroomStudentsCount = 0;
    let otherStudentsCount = 0;
    for (const group of studentCourseGroups) {
      const course = (group._id || "").toLowerCase().trim();
      if (NTS_COURSES.includes(course)) {
        ntsStudentsCount += group.count;
      } else if (CLASSROOM_COURSES.includes(course)) {
        classroomStudentsCount += group.count;
      } else {
        otherStudentsCount += group.count;
      }
    }
    const totalStudentsEnrolled =
      ntsStudentsCount + classroomStudentsCount + otherStudentsCount;

    const totalAmountCollected =
      feeTotals.totalAmount +
      admissionTotals.totalAmount +
      administrativeTotals.totalAmount;

    const totalTransactions =
      feeTotals.count + admissionTotals.count + administrativeTotals.count;

    return res.status(200).json({
      success: true,
      dateRange: { startDate, endDate },
      totalAmountCollected,
      totalTransactions,
      breakdown: {
        fees: feeTotals,
        admissionRequests: admissionTotals,
        administrativeCharges: administrativeTotals,
      },
      paymentModeSummary,
      studentEnrollment: {
        totalStudentsEnrolled,
        nts: { count: ntsStudentsCount },
        classroom: { count: classroomStudentsCount },
        others: { count: otherStudentsCount },
      },
    });
  } catch (error) {
    console.error("Error generating total collection report:", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong while generating total collection report",
      error: error.message,
    });
  }
};

// GET /api/report/fee-summary?sessionYear=2025-26&batch=ALL
const getFeeSummaryByBatch = async (req, res) => {
  try {
    const { sessionYear, batch } = req.query;

    if (!sessionYear) {
      return res.status(400).json({
        success: false,
        message: "sessionYear is required",
      });
    }

    const batchInput = batch ? String(batch).trim() : "ALL";
    const isAllBatches = batchInput.toUpperCase() === "ALL";

    const studentMatch = {
      "student.sessionYear": String(sessionYear).toLowerCase().trim(),
    };
    if (!isAllBatches) {
      studentMatch["student.batch"] = batchInput.toUpperCase();
    }

    const [result] = await Fee.aggregate([
      {
        $lookup: {
          from: "students",
          localField: "studentRollNo",
          foreignField: "rollNo",
          as: "student",
        },
      },
      { $unwind: "$student" },
      { $match: studentMatch },
      {
        $project: {
          studentRollNo: 1,
          finalFees: 1,
          paidAmount: 1,
          pendingAmount: 1,
          batch: "$student.batch",
        },
      },
      {
        $facet: {
          overallTotals: [
            {
              $group: {
                _id: null,
                totalAmountToBeCollected: { $sum: "$finalFees" },
                totalAmountCollected: { $sum: "$paidAmount" },
                totalPendingAmount: { $sum: "$pendingAmount" },
                totalStudents: { $sum: 1 },
              },
            },
          ],
          batchWiseSummary: [
            {
              $group: {
                _id: "$batch",
                totalAmountToBeCollected: { $sum: "$finalFees" },
                totalAmountCollected: { $sum: "$paidAmount" },
                totalPendingAmount: { $sum: "$pendingAmount" },
                totalStudents: { $sum: 1 },
              },
            },
            { $sort: { _id: 1 } },
          ],
        },
      },
    ]);

    const overall = result?.overallTotals?.[0] || {
      totalAmountToBeCollected: 0,
      totalAmountCollected: 0,
      totalPendingAmount: 0,
      totalStudents: 0,
    };

    const batchWiseSummary = (result?.batchWiseSummary || []).map((b) => ({
      batch: b._id || "N/A",
      totalAmountToBeCollected: b.totalAmountToBeCollected,
      totalAmountCollected: b.totalAmountCollected,
      totalPendingAmount: b.totalPendingAmount,
      totalStudents: b.totalStudents,
    }));

    return res.status(200).json({
      success: true,
      sessionYear,
      batch: isAllBatches ? "ALL" : batchInput.toUpperCase(),
      totals: {
        totalAmountToBeCollected: overall.totalAmountToBeCollected,
        totalAmountCollected: overall.totalAmountCollected,
        totalPendingAmount: overall.totalPendingAmount,
        totalStudents: overall.totalStudents,
      },
      batchWiseSummary,
    });
  } catch (error) {
    console.error("Error generating fee summary by batch:", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong while generating fee summary",
      error: error.message,
    });
  }
};

module.exports = {
  mergeModeGroups,
  sumGroups,
  getTotalCollectionByDateRange,
  getFeeSummaryByBatch,
};
