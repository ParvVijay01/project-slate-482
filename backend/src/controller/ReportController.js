const Student = require("../models/Student");
const Fee = require("../models/Fee");
const Batch = require("../models/Batch");
const Attendance = require("../models/Attendance");
const TestScore = require("../models/TestScore");
const XLSX = require("xlsx");
const SessionYears = require("../models/SessionYears");
const AdmissionRequests = require("../models/AdmissionRequests");
const CWSAT = require("../models/CWSAT");
const { parseDateRange } = require("../helper/RollNumber");
const AdmissionCancellations = require("../models/AdmissionCancellations");

// Utility: simple JSON -> CSV (no external lib)
function toCSV(rows, fields) {
  const esc = (v) => {
    if (v === null || v === undefined) return "";
    const s = String(v);
    if (/[",\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  };
  const header = fields.join(",");
  const body = rows
    .map((r) => fields.map((f) => esc(r[f])).join(","))
    .join("\n");
  return header + "\n" + body;
}

// GET /api/report/summary
exports.getSummaryReport = async (req, res) => {
  try {
    const { sessionYear } = req.query;

    if (!sessionYear) {
      return res.status(400).json({
        success: false,
        message: `Invalid session year`,
      });
    }

    const SESSION = await SessionYears.findOne({ sessionYear: sessionYear });

    if (!SESSION) {
      return res.status(400).json({
        success: false,
        message: `Session not found ${sessionYear}`,
      });
    }

    // 1. Total number of students
    const PROMISE = await Promise.allSettled([
      Student.countDocuments({
        sessionYear: sessionYear,
        course: { $not: /cw-nts/i },
      }),
      Student.countDocuments({
        sessionYear,
        status: "ACTIVE",
        course: { $not: /cw-nts/i },
      }),
      Student.countDocuments({
        sessionYear,
        status: "ADMISSION_CANCELLED",
        course: { $not: /cw-nts/i },
      }),
      AdmissionCancellations.countDocuments({
        sessionYear,
      }),
      AdmissionCancellations.countDocuments({
        sessionYear,
        admissionCancelled: true,
      }),
      AdmissionCancellations.countDocuments({
        sessionYear,
        "refundDetails.refundAmount": { $gt: 0 },
      }),
      AdmissionCancellations.countDocuments({
        sessionYear,
        "refundDetails.refundProcessed": true,
      }),
      Student.countDocuments({
        sessionYear: sessionYear,
        course: { $regex: /cw-nts/i },
      }),
      Student.countDocuments({
        sessionYear,
        status: "ACTIVE",
        course: { $regex: /cw-nts/i },
      }),
      Student.countDocuments({
        sessionYear,
        status: "ADMISSION_CANCELLED",
        course: { $regex: /cw-nts/i },
      }),
      Student.countDocuments({
        sessionYear,
      }),
    ]);

    const totalStudents =
      PROMISE[0].status === "fulfilled" ? PROMISE[0].value : 0;

    const activeStudents =
      PROMISE[1].status === "fulfilled" ? PROMISE[1].value : 0;

    const inactiveStudents =
      PROMISE[2].status === "fulfilled" ? PROMISE[2].value : 0;

    const totalAdmissionCancellations =
      PROMISE[3].status === "fulfilled" ? PROMISE[3].value : 0;

    const totalAdmissionCancelled =
      PROMISE[4].status === "fulfilled" ? PROMISE[4].value : 0;

    const totalRefunded =
      PROMISE[5].status === "fulfilled" ? PROMISE[5].value : 0;

    const totalRefundProcessed =
      PROMISE[6].status === "fulfilled" ? PROMISE[6].value : 0;

    const TOTAL_NTS = PROMISE[7].status === "fulfilled" ? PROMISE[7].value : 0;
    const TOTAL_NTS_ACTIVE =
      PROMISE[8].status === "fulfilled" ? PROMISE[8].value : 0;
    const TOTAL_NTS_CANCELLED =
      PROMISE[9].status === "fulfilled" ? PROMISE[9].value : 0;
    const TOTAL_CW_ENROLLMENTS =
      PROMISE[10].status === "fulfilled" ? PROMISE[10].value : 0;

    const REFUND = await AdmissionCancellations.aggregate([
      {
        $match: { sessionYear },
      },
      {
        $group: {
          _id: null,

          totalRefundRequested: {
            $sum: "$refundDetails.refundAmount",
          },

          totalRefundProcessed: {
            $sum: {
              $cond: [
                { $eq: ["$refundDetails.refundProcessed", true] },
                "$refundDetails.refundAmount",
                0,
              ],
            },
          },

          totalRefundPending: {
            $sum: {
              $cond: [
                { $eq: ["$refundDetails.refundProcessed", false] },
                "$refundDetails.refundAmount",
                0,
              ],
            },
          },
        },
      },
    ]);

    const ADM_CAN_REFUND = REFUND[0] || {
      totalRefundRequested: 0,
      totalRefundProcessed: 0,
      totalRefundPending: 0,
    };

    // //Active students
    // const activeStudents = await Student.countDocuments({
    //   sessionYear,
    //   status: "ACTIVE",
    // });
    // // inactive students
    // const inactiveStudents = await Student.countDocuments({
    //   sessionYear,
    //   status: { $ne: "ACTIVE" },
    // });

    // 2. Total students batch-wise
    const [
      enthuseRes,
      nurtureRes,
      achieverRes,
      batchWiseRes,
      ntsP1Res,
      ntsP2Res,
    ] = await Promise.allSettled([
      Student.aggregate([
        {
          $match: {
            sessionYear,
            course: "enthuse",
            batch: { $regex: "MEP" }, // ❗ removed "/" (regex fix)
          },
        },
        { $group: { _id: "$batch", count: { $sum: 1 } } },
      ]),

      Student.aggregate([
        {
          $match: {
            sessionYear,
            course: "nurture",
            batch: { $regex: "MNP" },
          },
        },
        { $group: { _id: "$batch", count: { $sum: 1 } } },
      ]),

      Student.aggregate([
        {
          $match: {
            sessionYear,
            course: "achiever",
            batch: { $regex: "^MAZ" },
          },
        },
        { $group: { _id: "$batch", count: { $sum: 1 } } },
      ]),

      Student.aggregate([
        {
          $match: { sessionYear },
        },
        { $group: { _id: "$batch", count: { $sum: 1 } } },
      ]),

      Student.aggregate([
        {
          $match: {
            sessionYear,
            batch: "CW-NTS P1",
          },
        },
        { $group: { _id: "$examCenter.address", count: { $sum: 1 } } },
      ]),

      Student.aggregate([
        {
          $match: {
            sessionYear,
            batch: "CW-NTS P2",
          },
        },
        { $group: { _id: "$examCenter.address", count: { $sum: 1 } } },
      ]),
    ]);

    const batchWiseEnthuse =
      enthuseRes.status === "fulfilled" ? enthuseRes.value : [];

    const batchWiseNurture =
      nurtureRes.status === "fulfilled" ? nurtureRes.value : [];

    const batchWiseAchiever =
      achieverRes.status === "fulfilled" ? achieverRes.value : [];

    const batchWise =
      batchWiseRes.status === "fulfilled" ? batchWiseRes.value : [];

    const NTS_P1_CENTER = ntsP1Res.status === "fulfilled" ? ntsP1Res.value : [];

    const NTS_P2_CENTER = ntsP2Res.status === "fulfilled" ? ntsP2Res.value : [];

    // 3. Total revenue (sum of all finalFees)
    const totalRevenueAgg = await Fee.aggregate([
      { $match: { sessionYear } },
      { $group: { _id: null, total: { $sum: "$finalFees" } } },
    ]);
    const totalRevenue = totalRevenueAgg[0]?.total || 0;

    // 4. Total collected (sum of all paidAmount)
    const totalCollectedAgg = await Fee.aggregate([
      { $match: { sessionYear } },
      { $group: { _id: null, total: { $sum: "$paidAmount" } } },
    ]);
    const totalCollected = totalCollectedAgg[0]?.total || 0;

    // 4. Total collected (sum of all paidAmount)
    const totalPendingAgg = await Fee.aggregate([
      { $match: { sessionYear } },
      { $group: { _id: null, total: { $sum: "$pendingAmount" } } },
    ]);
    const totalPending = totalPendingAgg[0]?.total || 0;

    const centerData = await Student.aggregate([
      {
        $match: {
          batch: { $regex: "CW-NTS P1", $options: "i" },
          sessionYear: "2026-2027",
          course: "cw-nts",
        },
      },
      {
        $group: {
          _id: "$examCenter.address",
          total: { $sum: 1 },
          hindi: {
            $sum: { $cond: [{ $eq: ["$medium", "hindi"] }, 1, 0] },
          },
          english: {
            $sum: { $cond: [{ $eq: ["$medium", "english"] }, 1, 0] },
          },
          otherMedium: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $ne: ["$medium", "hindi"] },
                    { $ne: ["$medium", "english"] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          boys: {
            $sum: { $cond: [{ $eq: ["$gender", "MALE"] }, 1, 0] },
          },
          girls: {
            $sum: { $cond: [{ $eq: ["$gender", "FEMALE"] }, 1, 0] },
          },
          others: {
            $sum: { $cond: [{ $eq: ["$gender", "OTHER"] }, 1, 0] },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // (Removed) Roll no wise fee deposit and due status per request.

    // 6 & 7. Attendance: present/absent students date-wise (and weekly)
    // const attendanceAgg = await Attendance.aggregate([
    //   {
    //     $group: {
    //       _id: { date: "$date", presentStatus: "$presentStatus" },
    //       count: { $sum: 1 },
    //     },
    //   },
    // ]).limit(10);
    // Format attendance by date
    // const attendanceByDate = {};
    // attendanceAgg.forEach((rec) => {
    //   const date = rec._id.date.toISOString().slice(0, 10);
    //   if (!attendanceByDate[date])
    //     attendanceByDate[date] = { present: 0, absent: 0 };
    //   if (rec._id.presentStatus === "P")
    //     attendanceByDate[date].present += rec.count;
    //   else attendanceByDate[date].absent += rec.count;
    // });
    // // Weekly summary
    // const weekAttendance = {};
    // Object.entries(attendanceByDate).forEach(([date, val]) => {
    //   const week = new Date(date);
    //   const weekKey = `${week.getFullYear()}-W${Math.ceil(
    //     (week.getDate() + 6 - week.getDay()) / 7,
    //   )}`;
    //   if (!weekAttendance[weekKey])
    //     weekAttendance[weekKey] = { present: 0, absent: 0 };
    //   weekAttendance[weekKey].present += val.present;
    //   weekAttendance[weekKey].absent += val.absent;
    // });

    // 9. Test attendance (present/absent in test)
    // Assumption: A student is 'present' if a TestScore record exists for that date (optionally filtered by batch).
    // Absent = total students (or batch students) - present count for that date.
    // const batchFilter = req.query.batch
    //   ? { batch: req.query.batch.toLowerCase() }
    //   : {};

    // Count students for reference (overall or within batch if provided)
    // const totalStudentsRef = req.query.batch
    //   ? await Student.countDocuments({ batch: req.query.batch })
    //   : totalStudents;

    // const testAttendanceSummary = await TestScore.aggregate([
    //   { $match: batchFilter },
    //   {
    //     $group: {
    //       _id: {
    //         date: { $dateToString: { format: "%Y-%m-%d", date: "$date" } },
    //         testName: "$name",
    //       },
    //       presentRolls: { $addToSet: "$rollNumber" },
    //     },
    //   },
    //   {
    //     $project: {
    //       _id: 0,
    //       date: "$_id.date",
    //       testName: "$_id.testName",
    //       present: { $size: "$presentRolls" },
    //     },
    //   },
    //   { $sort: { date: 1, testName: 1 } },
    // ]);

    // testAttendanceSummary.forEach((d) => {
    //   d.absent = Math.max(totalStudentsRef - d.present, 0);
    // });

    // 8. Report download option (CSV / Excel) now exports summary only
    // if (req.query.download === "csv" || req.query.download === "excel") {
    //   const summaryRows = [];
    //   batchWise.forEach((b) => {
    //     summaryRows.push({
    //       section: "batch",
    //       batch: b._id || "N/A",
    //       students: b.count,
    //     });
    //   });
    //   summaryRows.push({
    //     section: "financial",
    //     metric: "totalRevenue",
    //     value: totalRevenue,
    //   });
    //   summaryRows.push({
    //     section: "financial",
    //     metric: "totalCollected",
    //     value: totalCollected,
    //   });
    //   // Simple attendance totals (sum across all dates)
    //   const totalPresent = Object.values(attendanceByDate).reduce(
    //     (a, v) => a + v.present,
    //     0,
    //   );
    //   const totalAbsent = Object.values(attendanceByDate).reduce(
    //     (a, v) => a + v.absent,
    //     0,
    //   );
    //   summaryRows.push({
    //     section: "attendance",
    //     metric: "present",
    //     value: totalPresent,
    //   });
    //   summaryRows.push({
    //     section: "attendance",
    //     metric: "absent",
    //     value: totalAbsent,
    //   });

    //   if (req.query.download === "csv") {
    //     const csv = toCSV(
    //       summaryRows,
    //       Object.keys(summaryRows[0] || { section: "info" }),
    //     );
    //     res.header("Content-Type", "text/csv");
    //     res.attachment("reportSummary.csv");
    //     return res.send(csv);
    //   } else {
    //     const ws = XLSX.utils.json_to_sheet(summaryRows);
    //     const wb = XLSX.utils.book_new();
    //     XLSX.utils.book_append_sheet(wb, ws, "Summary");
    //     const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
    //     res.header(
    //       "Content-Disposition",
    //       "attachment; filename=reportSummary.xlsx",
    //     );
    //     res.header(
    //       "Content-Type",
    //       "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    //     );
    //     return res.send(buf);
    //   }
    // }

    res.status(200).json({
      totalStudents,
      batchWise,
      totalRevenue,
      totalCollected,
      totalPending,
      attendanceByDate: [],
      activeStudents,
      inactiveStudents,
      totalAdmissionCancellations,
      totalAdmissionCancelled,
      totalRefunded,
      totalRefundProcessed,
      ADM_CAN_REFUND,
      TOTAL_NTS,
      TOTAL_NTS_ACTIVE,
      TOTAL_NTS_CANCELLED,
      TOTAL_CW_ENROLLMENTS,

      batchWiseEnthuse,
      batchWiseNurture,
      batchWiseAchiever,
      NTS_P1_CENTER,
      NTS_P2_CENTER,
      centerData,
      weekAttendance: [],
      testAttendance: [],
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /api/report/nts-center-report
exports.exportNtsCenterReport = async (req, res) => {
  try {
    const ExcelJS = require("exceljs");

    const centerData = await Student.aggregate([
      {
        $match: {
          batch: { $regex: "CW-NTS", $options: "i" },
          sessionYear: "2026-2027",
          course: "cw-nts",
        },
      },
      {
        $group: {
          _id: "$examCenter.address",
          total: { $sum: 1 },
          hindi: {
            $sum: { $cond: [{ $eq: ["$medium", "hindi"] }, 1, 0] },
          },
          english: {
            $sum: { $cond: [{ $eq: ["$medium", "english"] }, 1, 0] },
          },
          otherMedium: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $ne: ["$medium", "hindi"] },
                    { $ne: ["$medium", "english"] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          boys: {
            $sum: { $cond: [{ $eq: ["$gender", "MALE"] }, 1, 0] },
          },
          girls: {
            $sum: { $cond: [{ $eq: ["$gender", "FEMALE"] }, 1, 0] },
          },
          others: {
            $sum: { $cond: [{ $eq: ["$gender", "OTHER"] }, 1, 0] },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("NTS Center Report");

    sheet.columns = [
      { header: "Center Name", key: "center", width: 40 },
      { header: "Hindi Medium", key: "hindi", width: 14 },
      { header: "English Medium", key: "english", width: 16 },
      { header: "Other Medium", key: "otherMedium", width: 14 },
      { header: "Boys", key: "boys", width: 10 },
      { header: "Girls", key: "girls", width: 10 },
      { header: "Others (Gender)", key: "others", width: 16 },
      { header: "Total", key: "total", width: 10 },
    ];

    // Bold header row
    sheet.getRow(1).font = { bold: true };

    centerData.forEach((row) => {
      sheet.addRow({
        center: row._id || "Not Assigned",
        hindi: row.hindi,
        english: row.english,
        otherMedium: row.otherMedium,
        boys: row.boys,
        girls: row.girls,
        others: row.others,
        total: row.total,
      });
    });

    // Grand total row
    const totals = centerData.reduce(
      (acc, r) => {
        acc.hindi += r.hindi;
        acc.english += r.english;
        acc.otherMedium += r.otherMedium;
        acc.boys += r.boys;
        acc.girls += r.girls;
        acc.others += r.others;
        acc.total += r.total;
        return acc;
      },
      {
        hindi: 0,
        english: 0,
        otherMedium: 0,
        boys: 0,
        girls: 0,
        others: 0,
        total: 0,
      },
    );

    const totalRow = sheet.addRow({
      center: "GRAND TOTAL",
      ...totals,
    });
    totalRow.font = { bold: true };

    const filename = `NTS_Center_Report_2026-2027.xlsx`;
    res.setHeader("Content-Disposition", `attachment; filename=${filename}`);
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error("Error generating NTS center report:", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong while generating NTS center report",
      error: error.message,
    });
  }
};

// GET /api/report/receipts-by-date
exports.getReceiptsByDate = async (req, res) => {
  try {
    const { startDate, endDate, sessionYear } = req.query;

    // Validate required parameters
    if (!startDate || !endDate || !sessionYear) {
      return res.status(400).json({
        success: false,
        message: "startDate, endDate, and sessionYear are required",
      });
    }

    // Parse date range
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

    // Array to collect all receipts
    const allReceipts = [];

    // 1. Get receipts from AdmissionRequests
    const admissionReceipts = await AdmissionRequests.find({
      "payment.dateOfReceipt": dateFilter,
      "payment.receiptNumber": { $regex: "^CWN/", $options: "i" },
      feesStatus: { $in: ["PAID", "CANCELED"] },
    })
      .populate("sessionYear", "sessionYear")
      .lean();

    for (const admission of admissionReceipts) {
      if (admission.sessionYear?.sessionYear === sessionYear) {
        allReceipts.push({
          formNumber: admission.formNumber || "",
          rollNumber: "",
          mobileNumber: admission.mobileNumber || "",
          name: admission.name || "",
          receiptNumber: admission.payment?.receiptNumber || "",
          amount: admission.payment?.amount || 0,
          dateOfReceipt: admission.payment?.dateOfReceipt || "",
          feesStatus: admission.feesStatus || "",
          class: admission.class || "",
          fatherName: admission.parent?.fatherName || "",
          state: admission.state || "",
          source: "AdmissionRequests",
          mode: admission?.payment?.mode,
          UTR: admission?.payment?.UTR,
          orderId:
            admission?.payment?.razorpay?.orderId ||
            admission?.payment?.orderId ||
            "",
          paymentId:
            admission?.payment?.razorpay?.paymentId ||
            admission?.payment?.paymentId ||
            "",
          CGST: admission?.payment?.GST_INFO?.CGST || 0,
          SGST: admission?.payment?.GST_INFO?.SGST || 0,
          IGST: admission?.payment?.GST_INFO?.IGST || 0,
          TAXABLE_VALUE: admission?.payment?.GST_INFO?.TAXABLE_VALUE || 0,
        });
      }
    }

    // 2. Get receipts from CWSAT
    const cwsatReceipts = await CWSAT.find({
      "payment.dateOfReceipt": dateFilter,
      "payment.receiptNumber": { $regex: "^CWN/", $options: "i" },
      feesStatus: "PAID",
      sessionYear: sessionYear,
    }).lean();

    for (const cwsat of cwsatReceipts) {
      allReceipts.push({
        formNumber: cwsat.cwsatFormNumber || "",
        rollNumber: "",
        mobileNumber: cwsat.mobileNumber || "",
        name: cwsat.name || "",
        receiptNumber: cwsat.payment?.receiptNumber || "",
        amount: cwsat.payment?.amount || 0,
        dateOfReceipt: cwsat.payment?.dateOfReceipt || "",
        feesStatus: cwsat.feesStatus || "",
        class: cwsat.targetClass || "",
        fatherName: cwsat.fatherName || "",
        state: "",
        mode: cwsat?.payment?.mode,
        UTR: cwsat?.payment?.UTR,
        orderId:
          cwsat?.payment?.razorpay?.orderId || cwsat?.payment?.orderId || "",
        paymentId:
          cwsat?.payment?.razorpay?.paymentId ||
          cwsat?.payment?.paymentId ||
          "",
        source: "CWSAT",
        CGST: cwsat?.payment?.GST_INFO?.CGST || 0,
        SGST: cwsat?.payment?.GST_INFO?.SGST || 0,
        IGST: cwsat?.payment?.GST_INFO?.IGST || 0,
        TAXABLE_VALUE: cwsat?.payment?.GST_INFO?.TAXABLE_VALUE || 0,
      });
    }

    // 3. Get receipts from Fee submissions
    const feeReceipts = await Fee.aggregate([
      {
        $match: {
          sessionYear: sessionYear,
        },
      },
      {
        $unwind: {
          path: "$submissions",
          preserveNullAndEmptyArrays: false,
        },
      },
      {
        $match: {
          "submissions.dateOfReceipt": dateFilter,
          "submissions.receiptNumber": { $regex: "^CWN/", $options: "i" },
        },
      },
      {
        $lookup: {
          from: "students",
          localField: "studentRollNo",
          foreignField: "rollNo",
          as: "studentInfo",
        },
      },
      {
        $unwind: {
          path: "$studentInfo",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          studentRollNo: 1,
          studentName: "$studentInfo.name",
          studentMobile: "$studentInfo.mobileNumber",
          studentClass: "$studentInfo.class",
          studentFatherName: "$studentInfo.parent.fatherName",
          studentState: "$studentInfo.state",
          batch: "$studentInfo.batch",
          studentFormNumber: "$studentInfo.formNumber",
          amount: "$submissions.amount",
          receiptNumber: "$submissions.receiptNumber",
          dateOfReceipt: "$submissions.dateOfReceipt",
          mode: "$submissions.mode",
          UTR: "$submissions.UTR",
          orderId: "$submissions.orderId",
          paymentId: "$submissions.paymentId",
          razorpayOrderId: "$submissions.razorpay.orderId",
          razorpayPaymentId: "$submissions.razorpay.paymentId",
          status: "$status",
          GST: "$submissions.GST_INFO",
        },
      },
    ]);

    for (const fee of feeReceipts) {
      allReceipts.push({
        formNumber: fee.studentFormNumber || "",
        rollNumber: fee.studentRollNo || "",
        mobileNumber: fee.studentMobile || "",
        batch: fee?.batch || "",
        name: fee.studentName || "",
        receiptNumber: fee.receiptNumber || "",
        amount: fee.amount || 0,
        dateOfReceipt: fee.dateOfReceipt || "",
        feesStatus: fee.status || "",
        class: fee.studentClass || "",
        fatherName: fee.studentFatherName || "",
        state: fee.studentState || "",
        mode: fee.mode || "",
        UTR: fee.UTR || "",
        orderId: fee.orderId || fee.razorpayOrderId || "",
        paymentId: fee.paymentId || fee.razorpayPaymentId || "",
        source: "Fee",
        CGST: fee?.GST?.CGST || 0,
        SGST: fee?.GST?.SGST || 0,
        IGST: fee?.GST?.IGST || 0,
        TAXABLE_VALUE: fee?.GST?.TAXABLE_VALUE || 0,
      });
    }

    // Sort all receipts by receipt number in ascending order
    allReceipts.sort((a, b) => {
      const getNumber = (receipt) => {
        const match = receipt.match(/CWN\/(\d+)/i);
        return match ? parseInt(match[1], 10) : 0;
      };
      return getNumber(a.receiptNumber) - getNumber(b.receiptNumber);
    });

    // Generate Excel file
    const excelData = allReceipts.map((receipt) => ({
      "Form Number": receipt.formNumber,
      "Roll Number": receipt.rollNumber,
      Batch: receipt?.batch ?? "",
      "Mobile Number": receipt.mobileNumber,
      Name: receipt.name,
      "Receipt Number": receipt.receiptNumber,
      Amount: receipt.amount,
      "Date of Receipt": receipt.dateOfReceipt
        ? new Date(receipt.dateOfReceipt)
        : "",
      "Fees Status": receipt.feesStatus,
      Class: receipt.class,
      "Father Name": receipt.fatherName,
      State: receipt.state,
      Source: receipt.source,
      mode: receipt.mode,
      UTR: receipt.UTR,
      "Order ID": receipt.orderId,
      "Payment ID": receipt.paymentId,
      CGST: receipt?.CGST || 0,
      SGST: receipt?.SGST || 0,
      IGST: receipt?.IGST || 0,
      TAXABLE_VALUE: receipt?.TAXABLE_VALUE || 0,
    }));

    const worksheet = XLSX.utils.json_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Receipts");

    const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

    res.setHeader(
      "Content-Disposition",
      `attachment; filename=receipts_${startDate}_to_${endDate}.xlsx`,
    );
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );

    return res.send(buffer);
  } catch (error) {
    console.error("Error generating receipts report:", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong while generating receipts report",
      error: error.message,
    });
  }
};
