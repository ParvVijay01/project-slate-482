const XLSX = require("xlsx");
const archiver = require("archiver");
const Student = require("../models/Student");
const Fee = require("../models/Fee");

const exportStudentData = async (req, res) => {
  try {
    const { rollstart, rollend, "fee-required": feeRequired } = req.query;

    // Validate required parameters
    if (!rollstart || !rollend) {
      return res.status(400).json({
        success: false,
        message: "rollstart and rollend parameters are required",
      });
    }

    const startRoll = parseInt(rollstart);
    const endRoll = parseInt(rollend);

    if (isNaN(startRoll) || isNaN(endRoll) || startRoll > endRoll) {
      return res.status(400).json({
        success: false,
        message: "Invalid roll number range",
      });
    }

    // Fetch students within roll number range
    const students = await Student.find({
      rollNo: { $gte: startRoll, $lte: endRoll },
    }).sort({ rollNo: 1 });

    if (students.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No students found in the specified roll number range",
      });
    }

    // Get roll numbers for fee lookup
    const rollNumbers = students.map((student) => student.rollNo);

    // Fetch fee data for these students
    const fees = await Fee.find({
      studentRollNo: { $in: rollNumbers },
    });

    // Create fee lookup map
    const feeMap = {};
    fees.forEach((fee) => {
      feeMap[fee.studentRollNo] = fee;
    });

    // Prepare student data for Excel (excluding submissions)
    const studentData = students.map((student) => {
      const fee = feeMap[student.rollNo] || {};

      return {
        "Roll No": student.rollNo,
        Name: student.name,
        Class: student.class,
        Course: student?.course ?? "",
        Batch: student.batch,
        Medium: student.medium,
        "Mobile Number": student.mobileNumber,
        "Parent Contact": student.parent?.parentContact || "",
        "Emergency Contact": student.emergencyContact,
        // "Total Fees": fee.totalFees || 0,
        // Discount: fee.discount || 0,

        // fee details
        "Total Fees": fee.totalFees || 0,
        // previous
        "Final Fees": fee.finalFees || 0,
        "Total Discount": fee.discount || 0,
        "Base Discount": fee.baseDiscount || 0,
        "CWSAT Discount RN/MARKS/AMT":
          `${fee?.cwsat?.rollNumber ?? "-"} | ${fee?.cwsat?.marks ?? "-"} | ${fee?.cwsat?.amount ?? "0"}` ||
          0,

        "One Time Payment Discount APV/AMT ":
          `${fee?.one_time_pay_discount?.approver ?? "-"} | ${fee?.one_time_pay_discount?.amount ?? 0}` ||
          0,

        "Extra Discount APV/AMT/RESON/REF":
          `${fee?.other_discount?.approver ?? "-"} | ${fee?.other_discount?.amount ?? "0"} | ${fee?.other_discount?.reason ?? "-"} | ${fee?.other_discount?.references ?? "-"} ` ||
          0,

        "Approved By": fee.approvedBy || "",
        "Paid Amount": fee.paidAmount || 0,
        "Pending Amount": fee.pendingAmount || 0,
        "Fee Status": fee.status || "UNPAID",
        "Created At": student.createdAt,
        "Updated At": student.updatedAt,
        "Due Date": fee.dueDate || "",
        DOB: student.DOB,
        Gender: student.gender,
        "T-Shirt Size": student.tShirtSize,
        "Student Email": student.email,
        "Father Name": student.parent?.fatherName || "",
        "Mother Name": student.parent?.motherName || "",
        "Parent Occupation": student.parent?.occupation || "",
        "Parent Email": student.parent?.email || "",
        "Permanent Address": student.permanentAddress,
        City: student.city,
        "Pin Code": student.pinCode,
        State: student.state,
        "Previous School": student.previousSchoolName,
        Category: student.category,
        "Enrollment Status": student.status,
        Phone: student.phone,
        "Programme Name": student.programmeName,
        "How Did You Hear About Us": student.howDidYouHearAboutUs,
        "Batch Suffix": student?.rollNoSuffix,
        "Exam Center": student?.examCenter?.address,
        // Fee information (excluding submissions)
      };
    });

    // Create main workbook with student data
    const workbook = XLSX.utils.book_new();
    const studentSheet = XLSX.utils.json_to_sheet(studentData);
    XLSX.utils.book_append_sheet(workbook, studentSheet, "Students");

    // If fee-required=true, create installment data
    let installmentData = [];
    if (feeRequired === "true") {
      fees.forEach((fee) => {
        if (fee.submissions && fee.submissions.length > 0) {
          fee.submissions.forEach((submission, index) => {
            installmentData.push({
              "Roll No": fee.studentRollNo,
              "Installment No": index + 1,
              Amount: submission.amount || 0,
              Mode: submission.mode || "",
              "Date of Receipt": submission.dateOfReceipt || "",
              "Receipt Number": submission.receiptNumber || "",
              UTR: submission.UTR || "",
            });
          });
        }
      });
    }

    // Set response headers for file download
    if (feeRequired === "true" && installmentData.length > 0) {
      // Create zip file with both Excel files
      res.setHeader("Content-Type", "application/zip");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="student_data_${startRoll}_to_${endRoll}.zip"`,
      );

      const archive = archiver("zip", { zlib: { level: 9 } });

      archive.on("error", (err) => {
        console.error("Archive error:", err);
        res
          .status(500)
          .json({ success: false, message: "Error creating zip file" });
      });

      archive.pipe(res);

      // Add main student data file
      const studentBuffer = XLSX.write(workbook, {
        type: "buffer",
        bookType: "xlsx",
      });
      archive.append(studentBuffer, {
        name: `students_${startRoll}_to_${endRoll}.xlsx`,
      });

      // Add installment data file
      const installmentWorkbook = XLSX.utils.book_new();
      const installmentSheet = XLSX.utils.json_to_sheet(installmentData);
      XLSX.utils.book_append_sheet(
        installmentWorkbook,
        installmentSheet,
        "Installments",
      );
      const installmentBuffer = XLSX.write(installmentWorkbook, {
        type: "buffer",
        bookType: "xlsx",
      });
      archive.append(installmentBuffer, {
        name: `installments_${startRoll}_to_${endRoll}.xlsx`,
      });

      archive.finalize();
    } else {
      // Return single Excel file
      res.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      );
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="students_${startRoll}_to_${endRoll}.xlsx"`,
      );

      const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
      res.send(buffer);
    }
  } catch (error) {
    console.error("Error exporting student data:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

// GET /api/data/export-fee-data-by-batch?sessionYear=2025-26&batch=ALL
const exportStudentFeeDataByBatch = async (req, res) => {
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

    const studentFilter = {
      sessionYear: String(sessionYear).toLowerCase().trim(),
    };
    if (!isAllBatches) {
      studentFilter.batch = batchInput.toUpperCase();
    }

    const students = await Student.find(studentFilter).sort({
      batch: 1,
      rollNo: 1,
    });

    if (students.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No students found for the specified sessionYear/batch",
      });
    }

    const rollNumbers = students.map((student) => student.rollNo);

    const fees = await Fee.find({
      studentRollNo: { $in: rollNumbers },
    });

    const feeMap = {};
    fees.forEach((fee) => {
      feeMap[fee.studentRollNo] = fee;
    });

    let totalFeesSum = 0;
    let totalCollected = 0;
    let totalPending = 0;

    const studentData = students.map((student) => {
      const fee = feeMap[student.rollNo] || {};

      totalFeesSum += fee.finalFees || 0;
      totalCollected += fee.paidAmount || 0;
      totalPending += fee.pendingAmount || 0;

      return {
        "Roll No": student.rollNo,
        Name: student.name,
        Class: student.class,
        Course: student?.course ?? "",
        Batch: student.batch,
        Medium: student.medium,
        "Mobile Number": student.mobileNumber,
        "Parent Contact": student.parent?.parentContact || "",
        "Emergency Contact": student.emergencyContact,
        "Total Fees": fee.totalFees || 0,
        Discount: fee.discount || 0,
        "Approved By": fee.approvedBy || "",
        "Final Fees": fee.finalFees || 0,
        "Paid Amount": fee.paidAmount || 0,
        "Pending Amount": fee.pendingAmount || 0,
        "Fee Status": fee.status || "UNPAID",
        "Created At": student.createdAt,
        "Updated At": student.updatedAt,
        "Due Date": fee.dueDate || "",
        DOB: student.DOB,
        Gender: student.gender,
        "T-Shirt Size": student.tShirtSize,
        "Student Email": student.email,
        "Father Name": student.parent?.fatherName || "",
        "Mother Name": student.parent?.motherName || "",
        "Parent Occupation": student.parent?.occupation || "",
        "Parent Email": student.parent?.email || "",
        "Permanent Address": student.permanentAddress,
        City: student.city,
        "Pin Code": student.pinCode,
        State: student.state,
        "Previous School": student.previousSchoolName,
        Category: student.category,
        "Enrollment Status": student.status,
        Phone: student.phone,
        "Programme Name": student.programmeName,
        "How Did You Hear About Us": student.howDidYouHearAboutUs,
        "Batch Suffix": student?.rollNoSuffix,
        "Exam Center": student?.examCenter?.address,
      };
    });

    // Blank row + summary rows appended below the student rows on the same sheet
    studentData.push({});
    studentData.push({ "Roll No": "TOTAL FINAL FEES", Name: totalFeesSum });
    studentData.push({ "Roll No": "TOTAL COLLECTED", Name: totalCollected });
    studentData.push({ "Roll No": "TOTAL PENDING", Name: totalPending });

    const workbook = XLSX.utils.book_new();
    const studentSheet = XLSX.utils.json_to_sheet(studentData);
    XLSX.utils.book_append_sheet(workbook, studentSheet, "Students");

    const fileNameSuffix = `${sessionYear}_${isAllBatches ? "ALL" : batchInput.toUpperCase()}`;

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="student_fee_data_${fileNameSuffix}.xlsx"`,
    );

    const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
    res.send(buffer);
  } catch (error) {
    console.error("Error exporting student fee data by batch:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

module.exports = {
  exportStudentData,
  exportStudentFeeDataByBatch,
};
