const { parseDate } = require("../helper/RollNumber");
const AdmissionCancellations = require("../models/AdmissionCancellations");
const Refund = require("../models/Refund");
const Student = require("../models/Student");
const Fee = require("../models/Fee");
const mongoose = require("mongoose");
const PushNotificationsDevices = require("../models/PushNotificationsDevices");
const Batch = require("../models/Batch");

exports.cancelAdmission = async (req, res) => {
  const SESSION = await mongoose.startSession();
  SESSION.startTransaction();

  try {
    // console.log(req.body);
    const {
      rollNumber,
      reason,
      cancellationRequesDate,
      cancellationProcessDate,
      admissionCancelled,
      cancellationRequestApprovedBy,
      bankDetails,
      refundDetails,
    } = req.body;

    // ✅ Step 1: Validate input
    if (!rollNumber) {
      throw new Error("Roll number is required");
    }

    const ROLL_NUMBER = Number(rollNumber);
    if (isNaN(ROLL_NUMBER)) {
      throw new Error("Invalid roll number format");
    }
    // console.log(rollNumber);

    const CANCELLATION_REQ_DATE = parseDate(cancellationRequesDate);
    const CANCELLATION_PRO_DATE = parseDate(cancellationProcessDate);

    if (!CANCELLATION_REQ_DATE || !CANCELLATION_PRO_DATE) {
      throw new Error("Invalid date format for admission cancellation dates");
    }
    // const CANCELLATION_REQ_DATE = parseDate(cancelationRequestDate);

    if (typeof admissionCancelled !== "boolean") {
      throw new Error("Invalid value for admissionCancelled");
    }

    if (!cancellationRequestApprovedBy) {
      throw new Error("Invalid value for cancellationRequestApprovedBy");
    }

    if (!refundDetails) {
      throw new Error("Invalid value for refundDetails");
    }

    if (typeof refundDetails.refundAccepted !== "boolean") {
      throw new Error("Invalid value for refundDetails.refundAccepted");
    }
    //^ fetch the student details
    // ✅ Step 2: Find student
    const isStudent = await Student.findOne({ rollNo: rollNumber }).session(
      SESSION,
    );
    if (!isStudent) {
      throw new Error("Student not found");
    }

    // ✅ Step 3: Prevent duplicate cancellations
    if (isStudent.status === "ADMISSION_CANCELLED") {
      throw new Error("Admission already cancelled");
    }

    // ✅ Step 4: Prepare data
    const finalReason = reason?.trim().length ? reason.trim() : "N/A";

    if (refundDetails.refundAccepted) {
      if (typeof refundDetails.refundProcessed !== "boolean") {
        throw new Error("Invalid value for refundDetails.refundProcessed");
      }

      if (
        typeof refundDetails.refundAmount !== "number" ||
        refundDetails.refundAmount <= 0
      ) {
        throw new Error("Invalid refundAmount");
      }
      if (!refundDetails.refundApprovedBy) {
        throw new Error("Invalid value for refundDetails.refundApprovedBy");
      }

      const REFUND_REQ_DATE = parseDate(refundDetails.refundRequestDate);
      const REFUND_ACCEPT_DATE = parseDate(refundDetails.refundAcceptenceDate);
      const REFUND_PRO_DATE = parseDate(refundDetails.refundProcessedDate);

      if (!REFUND_REQ_DATE || !REFUND_ACCEPT_DATE || !REFUND_PRO_DATE) {
        throw new Error("Invalid date format for refund dates");
      }

      if (!bankDetails) {
        throw new Error("Invalid value for bankDetails");
      }

      if (
        !bankDetails.accountNumber ||
        !bankDetails.ifscCode ||
        !bankDetails.accountHolderName ||
        !bankDetails.bankName
      ) {
        throw new Error("Invalid value for bankDetails");
      }
      // process the complete refund from here everthing is clear and perfect
      const ADMISSION_CANCELLED = new AdmissionCancellations({
        rollNumber: ROLL_NUMBER,
        name: isStudent.name,
        batch: isStudent.batch,
        sessionYear: isStudent.sessionYear,
        course: isStudent.course,
        reason: finalReason,
        cancellationRequesDate: CANCELLATION_REQ_DATE,
        cancellationProcessDate: CANCELLATION_PRO_DATE,
        admissionCancelled: true,
        cancellationRequestApprovedBy,
        bankDetails: {
          accountNumber: bankDetails.accountNumber,
          ifscCode: bankDetails.ifscCode,
          accountHolderName: bankDetails.accountHolderName,
          bankName: bankDetails.bankName,
        },
        refundDetails: {
          refundAmount: refundDetails.refundAmount,
          refundAccepted: refundDetails.refundAccepted,
          refundProcessed: refundDetails.refundProcessed,
          refundApprovedBy: refundDetails.refundApprovedBy,
          refundRequestDate: REFUND_REQ_DATE,
          refundAcceptenceDate: REFUND_ACCEPT_DATE,
          refundProcessedDate: REFUND_PRO_DATE,
        },
      });

      await ADMISSION_CANCELLED.save({ session: SESSION });

      // const TOTAL_STUDENTS = STUDENT_COUNT + (STUDENTS_INACTIVE || 0);
      const current_student_number = await Batch.findOneAndUpdate(
        {
          name: isStudent.batch?.toLowerCase(),
          currentStrength: { $gt: 0 },
        },

        {
          $inc: { currentStrength: -1 },
        },
        {
          new: true,
          // upsert: true,
          session: SESSION,
        },
      );
      isStudent.status = "ADMISSION_CANCELLED";
      isStudent.batch = "NONE";
      // here
      isStudent.formNumber = isStudent.formNumber ?? new Date().getTime();
      await isStudent.save({ session: SESSION });
      await PushNotificationsDevices.deleteOne(
        { rollNo: String(rollNumber) },
        { session: SESSION },
      );
      await Fee.findOneAndUpdate(
        {
          studentRollNo: ROLL_NUMBER,
        },
        [
          {
            $set: {
              pendingAmount: 0,
              finalFees: "$paidAmount",
              status: "REFUND",
            },
          },
        ],
        {
          new: true,
          session: SESSION,
        },
      );
      await SESSION.commitTransaction();
      return res.status(201).json({
        success: true,
        message:
          "Admission cancelled and refund request generated successfully.",
        data: {
          student: isStudent,
          admissionCancellation: ADMISSION_CANCELLED,
        },
      });

      //! Refund not accepted
    } else {
      const ADMISSION_CANCELLED = new AdmissionCancellations({
        rollNumber: ROLL_NUMBER,
        name: isStudent.name,
        batch: isStudent.batch,
        sessionYear: isStudent.sessionYear,
        course: isStudent.course,
        reason: finalReason,
        cancellationRequesDate: CANCELLATION_REQ_DATE,
        cancellationProcessDate: CANCELLATION_PRO_DATE,
        admissionCancelled: true,
        cancellationRequestApprovedBy,
        bankDetails: {
          accountNumber: "NA",
          ifscCode: "NA",
          accountHolderName: "NA",
          bankName: "NA",
        },
        refundDetails: {
          refundAmount: 0,
          refundAccepted: false,
          refundProcessed: false,
          refundApprovedBy: "N/A",
          refundRequestDate: null,
          refundAcceptenceDate: null,
          refundProcessedDate: null,
        },
      });

      await ADMISSION_CANCELLED.save({ session: SESSION });

      const current_student_number = await Batch.findOneAndUpdate(
        {
          name: isStudent.batch?.toLowerCase(),
          currentStrength: { $gt: 0 },
        },

        {
          $inc: { currentStrength: -1 },
        },
        {
          new: true,
          // upsert: true,
          session: SESSION,
        },
      );
      isStudent.status = "ADMISSION_CANCELLED";
      isStudent.batch = "NONE";
      isStudent.formNumber = isStudent.formNumber ?? new Date().getTime();
      await isStudent.save({ session: SESSION });
      await Fee.findOneAndUpdate(
        {
          studentRollNo: ROLL_NUMBER,
        },
        [
          {
            $set: {
              pendingAmount: 0,
              finalFees: "$paidAmount",
              status: "REFUND",
            },
          },
        ],
        {
          new: true,
          session: SESSION,
        },
      );
      await PushNotificationsDevices.deleteOne(
        { rollNo: String(rollNumber) },
        { session: SESSION },
      );
      await SESSION.commitTransaction();
      return res.status(201).json({
        success: true,
        message:
          "Admission canceled and refund request generated successfully.",
        data: {
          student: isStudent,
          admissionCancellation: ADMISSION_CANCELLED,
        },
      });
    }
  } catch (err) {
    console.error("❌ Error in cancelAdmission:", err);
    await SESSION.abortTransaction();

    return res.status(500).json({
      success: false,
      message: "Unable to cancel the admission",
      error: err.message,
    });
  } finally {
    SESSION.endSession();
  }
};

exports.getCancellationDataByRollNumber = async (req, res) => {
  try {
    const { rollNumber } = req.params;
    const CANCELLATION_DATA = await AdmissionCancellations.findOne({
      rollNumber,
    });

    if (!CANCELLATION_DATA) {
      return res.status(200).json({
        success: true,
        message: "No admission cancellation data found",
      });
    }

    let REFUND_DATA = null;
    if (CANCELLATION_DATA.refund.isRequested) {
      REFUND_DATA = await Refund.findOne({ rollNumber });
    }

    return res.status(200).json({
      success: true,
      message: "Cancellation data found",
      data: { CANCELLATION_DATA, REFUND_DATA },
    });
  } catch (err) {
    return res.status(200).json({
      success: true,
      message: "Unable to fetch cancellation details",
    });
  }
};

exports.getStudentDetailsForAdmissionCancellation = async (req, res) => {
  try {
    const { rollNumber } = req.params;

    const [STUDENT, FEES, ADMISSION_CANCELLED] = await Promise.all([
      Student.findOne({ rollNo: rollNumber }).select(
        "name rollNo batch mobileNumber status sessionYear image.url parent.fatherName parent.motherName parent.parentContact parent.parentWhatsapp",
      ),
      Fee.findOne({ studentRollNo: rollNumber }),
      AdmissionCancellations.findOne({ rollNumber }),
    ]);
    return res.status(200).json({
      success: true,
      message: "",
      data: {
        student: STUDENT,
        fees: FEES,
        admissionCancellation: ADMISSION_CANCELLED,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Unable to fetch cancellation details",
    });
  }
};

exports.getAdmissionCancellationsBySessionYearAndDateRange = async (
  req,
  res,
) => {
  try {
    const {
      sessionYear,
      startDate,
      endDate,
      page = 1,
      pageSize = 10,
    } = req.query;

    // Validate sessionYear
    if (!sessionYear) {
      return res.status(400).json({
        success: false,
        message: "sessionYear is required",
      });
    }

    // Parse pagination parameters
    const PAGE = Math.max(1, parseInt(page) || 1);
    const PAGE_SIZE = Math.max(1, parseInt(pageSize) || 10);
    const SKIP = (PAGE - 1) * PAGE_SIZE;

    // Build match stage
    const matchStage = {
      sessionYear: sessionYear,
    };

    // Add date range if both startDate and endDate are provided
    if (startDate && endDate) {
      const START_DATE = new Date(startDate);
      const END_DATE = new Date(endDate);

      // Validate dates
      if (isNaN(START_DATE.getTime()) || isNaN(END_DATE.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Invalid date format. Use ISO 8601 format (YYYY-MM-DD)",
        });
      }

      // Set end date to end of day
      END_DATE.setHours(23, 59, 59, 999);

      matchStage.cancellationProcessDate = {
        $gte: START_DATE,
        $lte: END_DATE,
      };
    }

    // Build aggregation pipeline
    const pipeline = [
      {
        $match: matchStage,
      },
      {
        $facet: {
          data: [
            {
              $sort: {
                cancellationProcessDate: -1,
              },
            },
            {
              $skip: SKIP,
            },
            {
              $limit: PAGE_SIZE,
            },
            {
              $project: {
                _id: 1,
                rollNumber: 1,
                name: 1,
                batch: 1,
                sessionYear: 1,
                course: 1,
                reason: 1,
                cancellationRequesDate: 1,
                cancellationProcessDate: 1,
                admissionCancelled: 1,
                cancellationRequestApprovedBy: 1,
                "refundDetails.refundAmount": 1,
                "refundDetails.refundAccepted": 1,
                "refundDetails.refundProcessed": 1,
                "refundDetails.refundApprovedBy": 1,
                "refundDetails.refundProcessedDate": 1,
                "bankDetails.bankName": 1,
                "bankDetails.accountNumber": 1,
                "bankDetails.ifscCode": 1,
                "bankDetails.accountHolderName": 1,
              },
            },
          ],
          metadata: [
            {
              $group: {
                _id: null,
                totalRecords: {
                  $sum: 1,
                },
                totalAmountRefunded: {
                  $sum: {
                    $cond: [
                      "$refundDetails.refundProcessed",
                      "$refundDetails.refundAmount",
                      0,
                    ],
                  },
                },
                totalRefundAccepted: {
                  $sum: {
                    $cond: ["$refundDetails.refundAccepted", 1, 0],
                  },
                },
                totalRefundProcessed: {
                  $sum: {
                    $cond: ["$refundDetails.refundProcessed", 1, 0],
                  },
                },
              },
            },
          ],
        },
      },
    ];

    const RESULT = await AdmissionCancellations.aggregate(pipeline);

    const data = RESULT[0].data || [];
    const metadata = RESULT[0].metadata[0] || {
      totalRecords: 0,
      totalAmountRefunded: 0,
      totalRefundAccepted: 0,
      totalRefundProcessed: 0,
    };

    const totalPages = Math.ceil(metadata.totalRecords / PAGE_SIZE);

    return res.status(200).json({
      success: true,
      message: "Admission cancellations fetched successfully",
      data: {
        records: data,
        pagination: {
          currentPage: PAGE,
          pageSize: PAGE_SIZE,
          totalRecords: metadata.totalRecords,
          totalPages: totalPages,
        },
        aggregations: {
          totalAmountRefunded: metadata.totalAmountRefunded,
          totalRefundAccepted: metadata.totalRefundAccepted,
          totalRefundProcessed: metadata.totalRefundProcessed,
        },
        filter: {
          sessionYear: sessionYear,
          dateRange:
            startDate && endDate ? { startDate, endDate } : "Full Session Year",
        },
      },
    });
  } catch (error) {
    console.error(
      "❌ Error in getAdmissionCancellationsBySessionYearAndDateRange:",
      error,
    );
    return res.status(500).json({
      success: false,
      message: "Unable to fetch admission cancellations",
      error: error.message,
    });
  }
};

exports.updateAdmissionCancellation = async (req, res) => {
  const SESSION = await mongoose.startSession();
  SESSION.startTransaction();

  try {
    // console.log(req.body);
    const { rollNumber, bankDetails, refundDetails } = req.body;

    // ✅ Step 1: Validate input
    if (!rollNumber) {
      throw new Error("Roll number is required");
    }

    const ROLL_NUMBER = Number(rollNumber);
    if (isNaN(ROLL_NUMBER)) {
      throw new Error("Invalid roll number format");
    }
    // console.log(rollNumber);

    if (!refundDetails) {
      throw new Error("Invalid value for refundDetails");
    }

    if (typeof refundDetails.refundAccepted !== "boolean") {
      throw new Error("Invalid value for refundDetails.refundAccepted");
    }
    //^ fetch the student details
    // ✅ Step 2: Find student
    const isStudent = await Student.findOne({ rollNo: ROLL_NUMBER }).session(
      SESSION,
    );

    const REFUND_DETAILS = await AdmissionCancellations.findOne({
      rollNumber: ROLL_NUMBER,
    }).session(SESSION);

    if (!isStudent || !REFUND_DETAILS) {
      throw new Error("Student/Admission Cancellation Details not found");
    }

    // ✅ Step 4: Prepare data
    // const finalReason = reason?.trim().length ? reason.trim() : "N/A";

    if (refundDetails.refundAccepted) {
      if (typeof refundDetails.refundProcessed !== "boolean") {
        throw new Error("Invalid value for refundDetails.refundProcessed");
      }

      if (
        typeof refundDetails.refundAmount !== "number" ||
        refundDetails.refundAmount <= 0
      ) {
        throw new Error("Invalid refundAmount");
      }
      if (!refundDetails.refundApprovedBy) {
        throw new Error("Invalid value for refundDetails.refundApprovedBy");
      }

      const REFUND_REQ_DATE = parseDate(refundDetails.refundRequestDate);
      const REFUND_ACCEPT_DATE = parseDate(refundDetails.refundAcceptenceDate);
      const REFUND_PRO_DATE = parseDate(refundDetails.refundProcessedDate);

      if (!REFUND_REQ_DATE || !REFUND_ACCEPT_DATE || !REFUND_PRO_DATE) {
        throw new Error("Invalid date format for refund dates");
      }

      if (!bankDetails) {
        throw new Error("Invalid value for bankDetails");
      }

      if (
        !bankDetails.accountNumber ||
        !bankDetails.ifscCode ||
        !bankDetails.accountHolderName ||
        !bankDetails.bankName
      ) {
        throw new Error("Invalid value for bankDetails");
      }

      REFUND_DETAILS.bankDetails = {
        accountNumber: bankDetails.accountNumber,
        ifscCode: bankDetails.ifscCode,
        accountHolderName: bankDetails.accountHolderName,
        bankName: bankDetails.bankName,
      };
      REFUND_DETAILS.refundDetails = {
        refundAmount: refundDetails.refundAmount,
        refundAccepted: refundDetails.refundAccepted,
        refundProcessed: refundDetails.refundProcessed,
        refundApprovedBy: refundDetails.refundApprovedBy,
        refundRequestDate: REFUND_REQ_DATE,
        refundAcceptenceDate: REFUND_ACCEPT_DATE,
        refundProcessedDate: REFUND_PRO_DATE,
      };
      // });

      await REFUND_DETAILS.save({ session: SESSION });
      await SESSION.commitTransaction();
      return res.status(201).json({
        success: true,
        message:
          "Admission cancelled and refund request generated successfully.",
        data: {
          student: isStudent,
          admissionCancellation: REFUND_DETAILS,
        },
      });

      //! Refund not accepted
    } else {
      REFUND_DETAILS.bankDetails = {
        accountNumber: "NA",
        ifscCode: "NA",
        accountHolderName: "NA",
        bankName: "NA",
      };
      REFUND_DETAILS.refundDetails = {
        refundAmount: 0,
        refundAccepted: false,
        refundProcessed: false,
        refundApprovedBy: "N/A",
        refundRequestDate: null,
        refundAcceptenceDate: null,
        refundProcessedDate: null,
      };

      await REFUND_DETAILS.save({ session: SESSION });
      await SESSION.commitTransaction();
      return res.status(201).json({
        success: true,
        message:
          "Admission canceled and refund request generated successfully.",
        data: {
          student: isStudent,
          admissionCancellation: REFUND_DETAILS,
        },
      });
    }
  } catch (err) {
    // console.error("❌ Error in cancelAdmission:", err);
    await SESSION.abortTransaction();

    return res.status(500).json({
      success: false,
      message: "Unable to cancel the admission",
      error: err.message,
    });
  } finally {
    SESSION.endSession();
  }
};
