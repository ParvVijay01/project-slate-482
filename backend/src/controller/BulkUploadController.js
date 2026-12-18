const xlsx = require("xlsx");
const mongoose = require("mongoose");
const { getAllSubjects } = require("../helper/Subject");
const TestScore = require("../models/TestScore");
const Fee = require("../models/Fee");
const Student = require("../models/Student");
const Attendance = require("../models/Attendance");
const { parseDate } = require("../helper/RollNumber");
const Kit = require("../models/Kit");
const ReceiptCounter = require("../models/ReceiptCounter");
const { syncBatchesFunct } = require("./BatchController");
const ExcelJS = require("exceljs");
const fs = require("fs");
const Test = require("../models/Test");
const StudentResponse = require("../models/StudentResponse");
const EmployeeAttendance = require("../models/EmployeeAttendance");
const User = require("../models/User");
const LeaveForm = require("../models/LeaveForm");
const { sendTextMessage } = require("../helper/textMessage");
const { TEMPLATE_IDS } = require("../helper/template_ids");
const { ROLES, DESIGNATIONS } = require("../helper/batchsuffixmapper");
const ShiftChange = require("../models/ShiftChange");
const OutDuty = require("../models/OutDuty");
const TestServiceTracker = require("../models/TestServiceTracker");

exports.uploadTestScores = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "No file uploaded." });
  }

  // Use a session for transactional integrity
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // --- 1. Parse the Excel File ---
    const { date, name, questionMarkings } = req.body;
    const workbook = xlsx.read(req.file.buffer, { type: "buffer" });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const data = xlsx.utils.sheet_to_json(sheet);

    // console.log(questionMarkings);

    if (!date || !name) {
      return res.status(400).json({ message: "Date and Name are required." });
    }

    const nameExists = await TestScore.findOne({ name });
    if (nameExists) {
      return res
        .status(400)
        .json({ message: "A test score with this name already exists." });
    }

    if (data.length === 0) {
      return res
        .status(400)
        .json({ message: "The uploaded Excel file is empty." });
    }

    const scoresToInsert = [];
    // const processedStudents = new Map(); // Cache to avoid duplicate DB lookups

    const DATE = parseDate(date) ? parseDate(date).toISOString() : null;
    // console.log(DATE);

    let parsedQuestionMarkings = [];
    if (questionMarkings) {
      try {
        parsedQuestionMarkings = JSON.parse(questionMarkings);
      } catch (err) {
        return res
          .status(400)
          .json({ message: "Invalid questionMarkings JSON" });
      }
    }

    for (const row of data) {
      const scoreObject = {
        rollNumber: row["Roll No"],
        student: row["Student Name"] || "N/A",
        father: row["Father Name"] || "N/A",
        batch: row["Batch"] || "N/A",
        percentile: row["Percentile"] || 0,
        total: row["Total"] || 0,
        rank: row["Test Rank"] || 0,
        subjects: [],
        date: DATE,
        name: name,
        questionMarkings: parsedQuestionMarkings,
      };
      // create subjects array from the row
      const subjects = getAllSubjects();
      for (const prop in row) {
        if (subjects.includes(`${prop}`)) {
          // console.log(prop);
          const subjectName = prop ?? "N/A";
          const marks = row[prop];
          if (marks !== undefined && marks !== null) {
            scoreObject.subjects.push({
              name: subjectName,
              marks: parseFloat(marks),
            });
          }
        }
      }
      // console.log("Processing row:", { ...row });
      const testScore = new TestScore(scoreObject);

      scoresToInsert.push(testScore);
    }
    // console.dir(scoresToInsert);
    // --- 2. Process Each Row from the Excel File ---

    // console.log("Processing uploaded test scores...", data);

    // --- 3. Bulk Insert the Data ---
    await TestScore.insertMany(scoresToInsert, { session });

    // --- 4. Commit the Transaction ---
    await session.commitTransaction();
    res.status(201).json({
      message: `Successfully uploaded and processed ${scoresToInsert.length} test scores.`,
    });
  } catch (error) {
    // --- 5. Abort Transaction on Error ---
    await session.abortTransaction();
    console.error("Upload processing error:", error);
    res.status(500).json({
      message: "An error occurred during file processing.",
      error: error.message,
    });
  } finally {
    session.endSession();
  }
};

exports.bulkUploadStudents = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    if (!req.file) return res.status(400).json({ error: "No file uploaded" });

    const workbook = xlsx.read(req.file.buffer, {
      type: "buffer",
      cellDates: true,
    });
    const sheetName = workbook.SheetNames[0];
    const sheetData = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]);

    const insertedStudents = [];

    for (const row of sheetData) {
      // console.log(row[`student mobile no`]);
      if (!row[`student mobile no`] || !row[`Parents Contact No.`]) {
        console.log(row[`student mobile no`]);
        await session.abortTransaction();
        return res.status(400).json({
          error: "Mobile numbers are required for both student and parent.",
        });
      }

      if (!row[`FINAL FEE`] || !row[`Mode of Payment`]) {
        await session.abortTransaction();
        return res.status(400).json({
          error: "Fee details are required.",
        });
      }
      const rollNoUsed = await Student.findOne({
        rollNo: row[`ROLL NO.`],
      });
      if (rollNoUsed) {
        await session.abortTransaction();
        return res.status(400).json({
          error: "Roll number already exists.",
        });
      }
      // console.log(row[`WhatsAppNumber`]);

      const newStudent = new Student({
        rollNo: row[`ROLL NO.`],
        name: row["Student Name"] || "N/A",
        class: row[`Class`],
        previousSchoolName: row[`Previous School Name`] || "",
        medium: row[`Medium`] || "",
        DOB: row[`DOB`] || "",
        gender: row[`Gender`],
        category: row[`Category`] || "",
        state: row[`State`] || "",
        city: row[`City`] || "",
        district: row[`District`] || "",
        currentAddress: row[`CurrentAddress`] || "",
        whatsAppNumber: row[`WhatsAppNumber`] ?? "9999999999",
        course: row[`Course`] || "",
        formNumber: row[`FormNumber`] || null,
        CWSAT: {
          isGiven: row[`CWSAT_Given`] || false,
          percentage: row[`Percentage`] || 0,
          scholarship: row[`Scholarship`] || 0,
        },
        idCard: false,
        sessionYear: "2025-2026",
        pinCode: row[`Pincode`] || "",
        permanentAddress: row[`Permanent Address`] || "",
        mobileNumber: row[`student mobile no`],
        tShirtSize: row[`T-SHIRT SIZE`] || "",
        howDidYouHearAboutUs: row[`How did you know about career will`] || "",
        programmeName: row[`Programme Name`] || "",
        emergencyContact: row[`Emergency Local Contact No`],
        email: row[`Email ID`] || "",
        phone: row[`student mobile no`],
        parent: {
          occupation: row[`Parents Occupation`] || "",
          fatherName: row[`Father's Name`] || "",
          motherName: row[`Mother's Name`] || "",
          parentContact: row[`Parents Contact No.`] || "9999999999",
          parentWhatsapp: row[`ParentWhatsapp`] || "9999999999",
          email: row[`Parents Email`] || "", // assuming there's an email column
        },
        batch: row[`BATCH NAME`],
      });

      const savedStudent = await newStudent.save({ session });

      const fee = new Fee({
        studentRollNo: savedStudent.rollNo,
        totalFees: row[`Total Fees`],
        discount: row[`Discount`] || 0,
        finalFees: row[`FINAL FEE`],
        approvedBy: row[`Approved By`] || "",
        paidAmount: row[`Received Amount`] || 0,
        pendingAmount:
          row[`Pending Fees`] ||
          Number(row[`FINAL FEE`]) - Number(row[`Received Amount`]),
        dueDate: parseDate(row[`Expected Date of Receipt of Pending Fees`])
          ? parseDate(
              row[`Expected Date of Receipt of Pending Fees`],
            ).toISOString()
          : null,
        status:
          Number(row[`FINAL FEE`]) === Number(row[`Received Amount`])
            ? "PAID"
            : "PARTIAL",
        submissions: [
          {
            amount: row[`Received Amount`] || 0,
            mode: row[`Mode of Payment`] || "N/A",
            dateOfReceipt: parseDate(row[`Date of Receipt`])
              ? parseDate(row[`Date of Receipt`]).toISOString()
              : null,
            receiptNumber: row[`Receipt No.`] || "",
            UTR: row[`UTR NO.`] || "",
            date: parseDate(row[`Date of Receipt`])
              ? parseDate(row[`Date of Receipt`])
              : null, // required in schema
          },
        ],
      });

      const savedFee = await fee.save({ session });

      savedStudent.fee = savedFee._id;
      await savedStudent.save({ session });

      insertedStudents.push(savedStudent);
    }

    await session.commitTransaction();
    await syncBatchesFunct();
    res.status(201).json({
      message: "Bulk upload successful",
      insertedCount: insertedStudents.length,
    });
  } catch (err) {
    console.error("Error in bulk upload:", err);
    await session.abortTransaction();
    res.status(500).json({ error: "Bulk upload failed", details: err.message });
  } finally {
    session.endSession();
  }
};

exports.bulkUploadAttendence = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  if (!req.file) return res.status(400).json({ error: "No file uploaded" });

  try {
    const { date } = req.body;

    if (!date) {
      return res.status(400).json({ error: "Date is required" });
    }

    const DATE = parseDate(date) ? parseDate(date).toISOString() : null;
    if (!DATE) {
      return res.status(400).json({ error: "Invalid date format" });
    }

    const workbook = xlsx.read(req.file.buffer, {
      cellDates: true,
      type: "buffer",
    });

    const sheetName = workbook.SheetNames[0];
    const sheetData = xlsx.utils
      .sheet_to_json(workbook.Sheets[sheetName])
      .slice(5); // Skip first 5 rows (header)

    const attendenceData = sheetData.map((row) => ({
      rollNo: row[`Career Will Information Centre Pvt LTD`] || "N/A",
      name: row[`__EMPTY`] || "N/A",
      inTime: row[`__EMPTY_2`] || "N/A",
      outTime: row[`__EMPTY_3`] || "N/A",
      lateArrival: row[`__EMPTY_4`] || "N/A",
      earlyDeparture: row[`__EMPTY_5`] || "N/A",
      workingHours: row[`__EMPTY_6`] || "N/A",
      otDuration: row[`__EMPTY_7`] || "N/A",
      presentStatus: row[`__EMPTY_8`] || "N/A",
      date: DATE,
    }));

    const insertedAttendences = await Attendance.insertMany(attendenceData, {
      session,
    });

    await session.commitTransaction();

    res.status(201).json({
      message: "Bulk upload successful",
      insertedCount: insertedAttendences.length,
      data: insertedAttendences,
    });
  } catch (err) {
    console.error("Error in bulk upload:", err);
    await session.abortTransaction();
    res.status(500).json({ error: "Bulk upload failed", details: err.message });
  } finally {
    session.endSession();
  }
};

exports.bulkUploadStudentsSecond = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    // Ensure a file is uploaded
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });

    const workbook = xlsx.read(req.file.buffer, {
      type: "buffer",
      cellDates: true,
    });
    const sheetName = workbook.SheetNames[0];
    const sheetData = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]);

    // Roll numbers for validation
    const rollNumbers = sheetData.map((row) => row[`ROLL NO.`]).filter(Boolean);

    if (rollNumbers.length === 0) {
      return res
        .status(400)
        .json({ error: "Roll number is required for each student." });
    }

    // Check if any of the roll numbers already exist
    const existingStudents = await Student.find({
      rollNo: { $in: rollNumbers },
    }).session(session);
    if (existingStudents.length > 0) {
      return res.status(400).json({ error: "Roll number already exists." });
    }

    // Prepare students and fees data
    const students = [];
    // const fees = [];
    let insertedCount = 0;
    const RECEPT_COUNTER = await ReceiptCounter.findOne({ id: 1 }).session(
      session,
    );
    let COUNTER_NUMBER = RECEPT_COUNTER ? RECEPT_COUNTER.counter : 1000;

    for (const row of sheetData) {
      // Validate mobile numbers and fee details
      if (!row[`student mobile no`] || !row[`Parents Contact No.`]) {
        await session.abortTransaction();
        return res.status(400).json({
          error: "Mobile numbers are required for both student and parent.",
        });
      }

      // if (!row[`FINAL FEE`] || !row[`Mode of Payment`]) {
      //   console.log(row[`Mode of Payment`]);
      //   console.log(row[`FINAL FEE`]);

      //   await session.abortTransaction();
      //   return res.status(400).json({
      //     error: "Fee details are required.",
      //   });
      // }

      // Create student document
      const newStudent = new Student({
        rollNo: row[`ROLL NO.`],
        name: row["Student Name"] || "N/A",
        class: row[`Class`],
        previousSchoolName: row[`Previous School Name`] || "",
        medium: row[`Medium`] || "",
        DOB: row[`DOB`] || "",
        gender: row[`Gender`],
        category: row[`Category`] || "",
        state: row[`State`] || "",
        city: row[`City`] || "",
        district: row[`District`] || "",
        currentAddress: row[`CurrentAddress`] || "",
        whatsAppNumber: row[`WhatsAppNumber`] ?? "9999999999",
        course: row[`Programme Name`] || "",
        formNumber: row[`FormNumber`] || 0,
        CWSAT: {
          isGiven: row[`CWSAT_Given`] || false,
          percentage: row[`Percentage`] || 0,
          scholarship: row[`Scholarship`] || 0,
        },
        idCard: false,
        sessionYear: "2025-2026",
        pinCode: row[`Pincode`] || "",
        permanentAddress: row[`Permanent Address`] || "",
        mobileNumber: row[`student mobile no`],
        tShirtSize: row[`T-SHIRT SIZE`] || "",
        howDidYouHearAboutUs: row[`How did you know about career will`] || "",
        programmeName: row[`Programme Name`] || "",
        emergencyContact: row[`Emergency Local Contact No`],
        email: row[`Email ID`] || "",
        phone: row[`student mobile no`],
        parent: {
          occupation: row[`Parents Occupation`] || "",
          fatherName: row[`Father's Name`] || "",
          motherName: row[`Mother's Name`] || "",
          parentContact: row[`Parents Contact No.`] || "9999999999",
          parentWhatsapp: row[`ParentWhatsapp`] || "9999999999",
          email: row[`Parents Email`] || "", // assuming there's an email column
        },
        batch: row[`BATCH NAME`],
      });

      // Create fee document
      // const fee = new Fee({
      //   studentRollNo: row[`ROLL NO.`],
      //   totalFees: row[`Total Fees`],
      //   discount: row[`Discount`] || 0,
      //   finalFees: row[`FINAL FEE`],
      //   approvedBy: row[`Approved By`] || "",
      //   paidAmount: row[`Received Amount`] || 0,
      //   pendingAmount:
      //     Number(row[`FINAL FEE`]) - Number(row[`Received Amount`]),
      //   dueDate: parseDate(row[`Expected Date of Receipt of Pending Fees`])
      //     ? parseDate(
      //         row[`Expected Date of Receipt of Pending Fees`]
      //       ).toISOString()
      //     : null,
      //   status:
      //     Number(row[`FINAL FEE`]) === Number(row[`Received Amount`])
      //       ? "PAID"
      //       : "PARTIAL",
      //   submissions: [
      //     {
      //       amount: row[`Received Amount`] || 0,
      //       mode: row[`Mode of Payment`] || "N/A",
      //       dateOfReceipt: parseDate(row[`Date of Receipt`])
      //         ? parseDate(row[`Date of Receipt`]).toISOString()
      //         : null,
      //       receiptNumber: row[`Receipt No.`] || ++COUNTER_NUMBER,
      //       UTR: row[`UTR NO.`] || "",
      //       date: parseDate(row[`Date of Receipt`])
      //         ? parseDate(row[`Date of Receipt`])
      //         : null, // required in schema
      //     },
      //   ],
      // });

      students.push(newStudent);
      // fees.push(fee);
    }

    // Insert students and fees in bulk
    await Student.insertMany(students, { session });
    // await Fee.insertMany(fees, { session });
    await ReceiptCounter.findOneAndUpdate(
      { id: 1 },
      { counter: COUNTER_NUMBER },
      { session },
    );

    // Commit transaction if everything is successful
    await session.commitTransaction();

    res.status(201).json({
      message: "Bulk upload successful",
      insertedCount: students.length,
    });
  } catch (err) {
    console.error("Error in bulk upload:", err);
    await session.abortTransaction();
    res.status(500).json({ error: "Bulk upload failed", details: err.message });
  } finally {
    session.endSession();
  }
};

exports.bulkUploadKits = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const workbook = xlsx.read(req.file.buffer, { type: "buffer" });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const data = xlsx.utils.sheet_to_json(sheet);

    if (data.length === 0) {
      return res
        .status(400)
        .json({ error: "The uploaded Excel file is empty." });
    }

    // cache existing kits
    let EXISTED_KITS = await Kit.find();
    let NOT_FOUND_ROLL_NUMBERS = [];

    // --- Build KIT_TO_ASSIGN only once from first row ---
    const NEW_KITS = data[0]["kits"]
      ? data[0]["kits"].split(",").map((k) => k.trim())
      : [];

    let KIT_TO_ASSIGN = [];

    // Ensure all kits exist (atomic find-or-create)
    const createdOrFoundKits = await Promise.all(
      NEW_KITS.map(async (kit) => {
        const normalizedName = kit.trim().toLowerCase();

        // Try to find existing kit
        let existingKit = EXISTED_KITS.find((k) => k.name === normalizedName);

        if (existingKit) {
          return existingKit;
        }

        // Create new if not exists
        let newKit = await Kit.findOneAndUpdate(
          { name: normalizedName },
          { $setOnInsert: { description: data[0]["description"] || "" } },
          { new: true, upsert: true },
        );

        EXISTED_KITS.push(newKit);
        return newKit;
      }),
    );

    KIT_TO_ASSIGN = createdOrFoundKits.map((k) => k._id);

    // --- Assign kits to students ---
    // let STUDENT_ARRAY = [];
    // Extract all roll numbers from Excel
    const BULK_ROLL_NUMBERS = data
      .map((row) => Number(row["rollnum"]))
      .filter((rn) => !isNaN(rn));

    // find all matching roll numbers in one query
    const EXISTED_STUDENTS = await Student.find({
      rollNo: { $in: BULK_ROLL_NUMBERS },
    });

    // track missing roll numbers
    const FOUND_ROLL_NUMBERS = EXISTED_STUDENTS.map((s) => s.rollNo);
    const MISSING_ROLL_NUMBERS = BULK_ROLL_NUMBERS.filter(
      (rn) => !FOUND_ROLL_NUMBERS.includes(rn),
    );
    NOT_FOUND_ROLL_NUMBERS.push(...MISSING_ROLL_NUMBERS);
    await Student.updateMany(
      { _id: { $in: EXISTED_STUDENTS.map((s) => s._id) } },
      { $addToSet: { kit: { $each: KIT_TO_ASSIGN } } },
    );

    console.log(
      `Kits assigned to ${EXISTED_STUDENTS.length} students. Not found roll numbers:`,
      NOT_FOUND_ROLL_NUMBERS,
    );

    return res.status(200).json({
      message: "Bulk upload kits successful",
      EXISTED_KITS: EXISTED_KITS.map((k) => ({ id: k._id, name: k.name })),
      NOT_FOUND_ROLL_NUMBERS,
    });
  } catch (error) {
    console.error("Error in bulk upload kits:", error);
    res.status(500).json({
      error: "Bulk upload kits failed",
      details: error.message,
    });
  }
};

exports.bulkUploadInstallements = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const workbook = xlsx.read(req.file.buffer, { type: "buffer" });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const data = xlsx.utils.sheet_to_json(sheet);

    if (data.length === 0) {
      return res
        .status(400)
        .json({ error: "The uploaded Excel file is empty." });
    }

    const ROLL_NUMBERS = data
      .map((row) => Number(row["rollNumber"]))
      .filter((rn) => !isNaN(rn));

    if (ROLL_NUMBERS.length === 0) {
      return res
        .status(400)
        .json({ error: "No valid roll numbers found in the file." });
    }

    const FEES = await Fee.find({ studentRollNo: { $in: ROLL_NUMBERS } });

    // not found roll numbers
    const FOUND_ROLL_NUMBERS = FEES.map((f) => f.studentRollNo);
    const NOT_FOUND_ROLL_NUMBERS = ROLL_NUMBERS.filter(
      (rn) => !FOUND_ROLL_NUMBERS.includes(rn),
    );

    let updatedDocs = new Set();

    for (const row of data) {
      const rollNumber = Number(row["rollNumber"]);
      const feeDoc = FEES.find((f) => Number(f.studentRollNo) === rollNumber);
      if (!feeDoc) continue;

      const parsedDate = parseDate(row["dateOfReceipt"]);

      const newSubmission = {
        amount: Number(row["amount"]) || 0,
        mode: row["mode"] || "N/A",
        dateOfReceipt:
          parsedDate && !isNaN(new Date(parsedDate))
            ? new Date(parsedDate)
            : null,
        receiptNumber: row["receiptNumber"] || "",
        UTR: row["UTR"] || "",
      };

      // Push submission into Fee model
      feeDoc.submissions.push(newSubmission);
      feeDoc.markModified("submissions");

      // Update fee amounts
      // if (feeDoc.status !== "PAID") {
      feeDoc.paidAmount += newSubmission.amount;
      feeDoc.pendingAmount = feeDoc.finalFees - feeDoc.paidAmount;
      if (feeDoc.pendingAmount === 0) {
        feeDoc.status = "PAID";
      } else if (feeDoc.paidAmount === 0) {
        feeDoc.status = "UNPAID";
      } else {
        feeDoc.status = "PARTIAL";
        // }
        // } else {
        // console.log({
        //   RN: feeDoc.studentRollNo,
        //   PA: feeDoc.paidAmount,
        //   FF: feeDoc.finalFees,
        //   ST: feeDoc.status,
        // });
      }

      updatedDocs.add(feeDoc._id.toString());
    }

    await Fee.bulkSave(FEES);

    return res.status(200).json({
      message: "Bulk upload submissions successful",
      updatedCount: updatedDocs.size,
      NOT_FOUND_ROLL_NUMBERS,
    });
  } catch (error) {
    console.error("Error in bulk upload installments:", error);
    res.status(500).json({
      error: "Bulk upload installments failed",
      details: error.message,
    });
  }
};

exports.bulkUploadFirstInstallment = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });

    const workbook = xlsx.read(req.file.buffer, {
      type: "buffer",
      cellDates: true,
    });
    const sheetName = workbook.SheetNames[0];
    const sheetData = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]);

    const rollNumbers = sheetData
      .map((row) => String(row["ROLL NO."]).trim())
      .filter(Boolean);

    if (rollNumbers.length === 0) {
      return res
        .status(400)
        .json({ error: "Roll number is required for each student." });
    }

    const STUDENTS = await Student.find({ rollNo: { $in: rollNumbers } });
    const EXISTED_FIRST_INSTALLMETS = await Fee.find({
      studentRollNo: { $in: rollNumbers },
    });

    let EXISTED_INSTALLMENT_ROLLNUMBERS = [];
    if (EXISTED_FIRST_INSTALLMETS.length > 0) {
      EXISTED_INSTALLMENT_ROLLNUMBERS = EXISTED_FIRST_INSTALLMETS.map((ins) =>
        String(ins.studentRollNo),
      );
    }

    const NON_EXISTED_INSTALLMENT_ROLLNUMBERS = rollNumbers.filter(
      (roll) => !EXISTED_INSTALLMENT_ROLLNUMBERS.includes(roll),
    );

    const NOT_FOUND_STUDENTS = rollNumbers.filter(
      (roll) =>
        !STUDENTS.some(
          (stu) => String(stu.rollNo).trim() === String(roll).trim(),
        ),
    );

    // console.log(NON_EXISTED_INSTALLMENT_ROLLNUMBERS);
    const NOT_EXISTED_INSTALLMENTS = sheetData
      .filter(
        (row) =>
          NON_EXISTED_INSTALLMENT_ROLLNUMBERS.includes(
            String(row["ROLL NO."]),
          ) &&
          STUDENTS.some(
            (stu) => String(stu.rollNo) === String(row["ROLL NO."]),
          ),
      )
      .map((row) => ({
        studentRollNo: row[`ROLL NO.`],
        totalFees: row[`Total Fees`],
        discount: row[`Discount`] || 0,
        finalFees: row[`FINAL FEE`],
        approvedBy: row[`Approved By`] || "",
        paidAmount: row[`Received Amount`] || 0,
        pendingAmount:
          Number(row[`FINAL FEE`]) - Number(row[`Received Amount`]),
        dueDate: parseDate(row[`Expected Date of Receipt of Pending Fees`])
          ? parseDate(
              row[`Expected Date of Receipt of Pending Fees`],
            ).toISOString()
          : null,
        status:
          Number(row[`FINAL FEE`]) === Number(row[`Received Amount`])
            ? "PAID"
            : "PARTIAL",
        submissions: [
          {
            amount: row[`Received Amount`] || 0,
            mode: row[`Mode of Payment`] || "N/A",
            dateOfReceipt: parseDate(row[`Date of Receipt`])
              ? parseDate(row[`Date of Receipt`]).toISOString()
              : null,
            receiptNumber: row[`Receipt No.`],
            UTR: row[`UTR NO.`] || "",
            date: parseDate(row[`Date of Receipt`])
              ? parseDate(row[`Date of Receipt`])
              : null,
          },
        ],
      }));

    console.log(NOT_EXISTED_INSTALLMENTS.length);

    if (NOT_EXISTED_INSTALLMENTS.length > 0) {
      const feeDocs = NOT_EXISTED_INSTALLMENTS.map((fee) => new Fee(fee));
      await Fee.bulkSave(feeDocs);
    }

    res.status(200).json({
      total: rollNumbers.length,
      existed: EXISTED_INSTALLMENT_ROLLNUMBERS,
      newInstallments: NOT_EXISTED_INSTALLMENTS.length,
      notFoundStudents: NOT_FOUND_STUDENTS,
      saved: NOT_EXISTED_INSTALLMENTS.length,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Something went wrong" });
  }
};

exports.updateExamCenterFromExcel = async (req, res) => {
  try {
    if (!req.file?.buffer) {
      return res.status(400).json({
        success: false,
        message: "Excel file is required",
      });
    }

    const workbook = xlsx.read(req.file.buffer, { type: "buffer" });
    const sheetName = workbook.SheetNames[0];
    const rows = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName], {
      defval: "",
    });

    if (!rows.length) {
      return res.status(400).json({
        success: false,
        message: "Excel sheet is empty",
      });
    }

    const bulkOps = [];
    const invalidRows = [];
    const processedRollNos = [];

    for (const row of rows) {
      // 🔑 HARD sanitize rollNo
      const rollNoRaw = row["ROLL NO"];
      const rollNo = parseInt(String(rollNoRaw).trim(), 10);

      const address = String(row["CENTER"]).trim();
      const city = String(row["CITY"]).trim().toLowerCase();

      if (!Number.isInteger(rollNo) || !address || !city) {
        invalidRows.push(rollNoRaw);
        continue;
      }

      processedRollNos.push(rollNo);

      bulkOps.push({
        updateOne: {
          filter: { rollNo: rollNo },
          update: {
            $set: {
              "examCenter.address": address,
              "examCenter.city": city,
              sessionYear: "2026-2027",
            },
          },
        },
      });
    }

    if (!bulkOps.length) {
      return res.status(400).json({
        success: false,
        message: "No valid rows found",
      });
    }

    const result = await Student.bulkWrite(bulkOps, {
      ordered: false,
    });

    return res.status(200).json({
      success: true,
      totalRows: rows.length,
      processed: bulkOps.length,
      matched: result.matchedCount,
      modified: result.modifiedCount,
      invalidRows,
      message:
        result.matchedCount === 0
          ? "No roll numbers matched database records"
          : "Exam centers updated successfully",
    });
  } catch (error) {
    console.error("Bulk update error:", error);
    return res.status(500).json({
      success: false,
      message: "Bulk update failed",
      error: error.message,
    });
  }
};

exports.bulkUploadNewAttendenceSheet = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  if (!req.file) return res.status(400).json({ error: "No file uploaded" });

  try {
    const { date } = req.body;

    if (!date) {
      return res.status(400).json({ error: "Date is required" });
    }

    const DATE = parseDate(date) ? parseDate(date).toISOString() : null;
    if (!DATE) {
      return res.status(400).json({ error: "Invalid date format" });
    }

    const workbook = xlsx.read(req.file.buffer, {
      cellDates: true,
      type: "buffer",
    });

    const sheetName = workbook.SheetNames[0];
    const sheetData = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]);
    // .slice(1); // Skip first 5 rows (header)

    // console.log(sheetData);

    const attendenceData = sheetData.map((row) => ({
      rollNo: row[`UserID`] || "N/A",
      name: row[`UserName`] || "N/A",
      inTime: row[`Punch1_Time`] || "N/A",
      outTime: row[`OutPunch_Time`] || "N/A",
      lateArrival: "N/A",
      earlyDeparture: "N/A",
      workingHours: "N/A",
      otDuration: "N/A",
      presentStatus: row[`Status`] || "N/A",
      date: DATE,
    }));

    const insertedAttendences = await Attendance.insertMany(attendenceData, {
      session,
    });

    await session.commitTransaction();

    res.status(201).json({
      message: "Bulk upload successful",
      insertedCount: insertedAttendences.length,
      data: insertedAttendences,
    });
  } catch (err) {
    console.error("Error in bulk upload:", err);
    await session.abortTransaction();
    res.status(500).json({ error: "Bulk upload failed", details: err.message });
  } finally {
    session.endSession();
  }
};

exports.uploadTestResultDetailedAnalysis = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const { testName, testNo, totalQuestions } = req.body;

    if (!testName) {
      return res.status(400).json({ message: "testName required" });
    }

    const TEST_NAME = testName?.trim()?.toLowerCase();

    // prevent duplicate test
    let testDoc = await Test.findOne({ testName: TEST_NAME });
    let isDocExists = true;
    if (!testDoc) {
      isDocExists = false;
      testDoc = await Test.create({
        testName,
        testNo,
        totalQuestions,
        answerKey: [],
      });
    }
    // console.log(testDoc);

    const testId = testDoc._id;

    // STREAM READER (IMPORTANT)
    const workbook = new ExcelJS.stream.xlsx.WorkbookReader(req.file.path);

    // console.log(workbook);

    let questionStartIndex = null;
    let headerParsed = false;

    let answerKey = [];
    let answerKeyMap = new Map();

    let batch = [];
    const BATCH_SIZE = 200;

    let totalStudents = 0;

    const mapOption = (val) => {
      if (!val) return "";

      val = String(val).trim().toLowerCase();

      const map = { 1: "a", 2: "b", 3: "c", 4: "d" };

      return map[val] || val; // fallback
    };

    // validate length loop
    let length = 0;
    for await (const worksheet of workbook) {
      for await (const row of worksheet) {
        if (length >= 4009) {
          throw new Error("Max Row Limit Of 5000 Breached");
        } else {
          length++;
        }
      }
    }

    let row_index = 0;
    for await (const worksheet of workbook) {
      for await (const row of worksheet) {
        const values = row.values;
        ++row_index;

        // console.log(row);

        // HEADER
        if (!headerParsed) {
          headerParsed = true;

          for (let i = 1; i < values.length; i++) {
            if (values[i] && String(values[i]).toLowerCase().includes("q1")) {
              questionStartIndex = i;
              break;
            }
          }

          if (!questionStartIndex) {
            throw new Error("Q1 column not found");
          }

          continue;
        }

        // ANSWER KEY ROW
        if (
          !isDocExists &&
          values[2] &&
          String(values[2]).toLowerCase().includes("answer")
        ) {
          for (let i = questionStartIndex; i < values.length; i++) {
            const qNo = i - questionStartIndex + 1;
            const option = mapOption(values[i]);

            answerKey.push({
              questionNo: qNo,
              option,
              subject: "-",
              selections: {
                A: "-",
                B: "-",
                C: "-",
                D: "-",
                BLANK: "-",
                CORRECT: "-",
                INCORRECT: "-",
              },
            });
            answerKeyMap.set(qNo, option);
          }

          continue;
        }

        // Subject Row
        if (
          !isDocExists &&
          values[1] &&
          String(values[1]).toLowerCase().includes("subjects")
        ) {
          for (let i = questionStartIndex; i < values.length; i++) {
            // console.log(worksheet[row_index]);

            // const SUBJECT_ROW = worksheet[row_index].values;
            const qNo = i - questionStartIndex + 1;
            // const option = mapOption(values[i]);

            answerKey.forEach((ans) => {
              if (ans.questionNo === qNo) {
                ans.subject = values[i];
              }
            });

            // answerKey.push({
            //   questionNo: qNo,
            //   option,
            //   subject: SUBJECT_ROW[i] ? SUBJECT_ROW[i] : "-",
            // });
            // answerKeyMap.set(qNo, option);
          }

          continue;
        }

        // option A row
        if (
          !isDocExists &&
          values[1] &&
          String(values[1]).toLowerCase() === "a"
        ) {
          for (let i = questionStartIndex; i < values.length; i++) {
            const qNo = i - questionStartIndex + 1;

            answerKey.forEach((ans) => {
              if (ans.questionNo === qNo) {
                ans.selections.A = values[i];
              }
            });
          }
          continue;
        }
        // option B row
        if (
          !isDocExists &&
          values[1] &&
          String(values[1]).toLowerCase() === "b"
        ) {
          for (let i = questionStartIndex; i < values.length; i++) {
            const qNo = i - questionStartIndex + 1;
            answerKey.forEach((ans) => {
              if (ans.questionNo === qNo) {
                ans.selections.B = values[i];
              }
            });
          }
          continue;
        }
        // option c row
        if (
          !isDocExists &&
          values[1] &&
          String(values[1]).toLowerCase() === "c"
        ) {
          for (let i = questionStartIndex; i < values.length; i++) {
            const qNo = i - questionStartIndex + 1;
            answerKey.forEach((ans) => {
              if (ans.questionNo === qNo) {
                ans.selections.C = values[i];
              }
            });
          }
          continue;
        }
        // option d row
        // console.log("is DOC Exists", isDocExists);
        // console.log("is DOC Exists", values[1]);
        // console.log(
        //   "is DOC Exists",
        //   String(values[1]).toLowerCase() === "blank",
        // );
        if (
          !isDocExists &&
          values[1] &&
          String(values[1]).toLowerCase() === "d"
        ) {
          for (let i = questionStartIndex; i < values.length; i++) {
            const qNo = i - questionStartIndex + 1;
            answerKey.forEach((ans) => {
              if (ans.questionNo === qNo) {
                ans.selections.D = values[i];
              }
            });
          }
          continue;
        }

        // blank row
        console.log("is DOC Exists", isDocExists);
        console.log("is DOC Exists", values[1]);
        console.log(
          "is DOC Exists",
          String(values[1]).toLowerCase() === "blank",
        );

        if (
          !isDocExists &&
          values[1] &&
          String(values[1]).toLowerCase() === "blank"
        ) {
          for (let i = questionStartIndex; i < values.length; i++) {
            const qNo = i - questionStartIndex + 1;
            // console.log(values[i]);
            answerKey.forEach((ans) => {
              if (ans.questionNo === qNo) {
                ans.selections.BLANK = values[i];
              }
            });
          }
          continue;
        }

        // correct row

        if (
          !isDocExists &&
          values[1] &&
          String(values[1]).toLowerCase() === "correct"
        ) {
          for (let i = questionStartIndex; i < values.length; i++) {
            const qNo = i - questionStartIndex + 1;
            answerKey.forEach((ans) => {
              if (ans.questionNo === qNo) {
                ans.selections.CORRECT = values[i];
              }
            });
          }
          continue;
        }

        // incorrect row

        if (
          // !isDocExists &&
          values[1] &&
          String(values[1]).toLowerCase() === "incorrect"
        ) {
          for (let i = questionStartIndex; i < values.length; i++) {
            const qNo = i - questionStartIndex + 1;
            answerKey.forEach((ans) => {
              if (ans.questionNo === qNo) {
                ans.selections.INCORRECT = values[i];
              }
            });
          }
          continue;
        }

        // STUDENT ROW
        const rollNo = Number(values[1]);
        if (!rollNo) continue;

        let answers = [];
        let TOTR = 0;
        let TOTW = 0;
        let TOTL = 0;

        for (let i = questionStartIndex; i < values.length - 3; i++) {
          const qNo = i - questionStartIndex + 1;

          // let ans = mapOption(values[i]);
          let ans = values[i];

          // 🚨 FIX BAD VALUES LIKE "121"
          if (!ans) ans = "";

          // console.log(row["TOTR"]);
          // console.log(row["TOTW"]);
          // console.log(row["TOTL"]);

          answers.push({
            questionNo: qNo,
            answer: ans,
          });

          // const correct = answerKeyMap.get(qNo);

          // if (!ans) continue;

          // if (ans === correct) {
          TOTR = values[values.length - 3];
          // } else {
          TOTW = values[values.length - 2];
          TOTL = values[values.length - 1];
          // }
        }

        batch.push({
          testId,
          rollNo,
          answers,
          TOTR,
          TOTW,
          TOTL,
        });

        if (batch.length >= BATCH_SIZE) {
          await StudentResponse.insertMany(batch);
          totalStudents += batch.length;
          batch = [];
        }
      }
    }

    await TestServiceTracker.findOneAndUpdate(
      {
        testName: TEST_NAME,
      },
      {
        $set: {
          testName: TEST_NAME,
          detailedAnalysisUploaded: true,
        },
      },
      {
        upsert: true,
      },
    );

    // FINAL INSERT
    if (batch.length > 0) {
      await StudentResponse.insertMany(batch);
      totalStudents += batch.length;
    }

    // SAVE ANSWER KEY
    if (!isDocExists)
      await Test.updateOne({ _id: testId }, { $set: { answerKey } });

    // DELETE FILE
    try {
      fs.unlinkSync(req.file.path);
    } catch (err) {}

    return res.status(201).json({
      message: "Upload successful",
      totalStudents,
      testId,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Upload failed",
      error: error.message,
    });
  }
};

exports.uploadEmployeeAttendance = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "No file uploaded.",
    });
  }

  // console.log("Hello");

  const session = await mongoose.startSession();
  // sendTextMessage();

  try {
    session.startTransaction();

    const { date } = req.body;

    if (!date) {
      return res.status(400).json({
        success: false,
        message: "Invalid date",
      });
    }

    // Parse Excel
    const workbook = xlsx.read(req.file.buffer, {
      type: "buffer",
    });

    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];

    const data = xlsx.utils.sheet_to_json(sheet);

    if (!Array.isArray(data) || data.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No attendance data found",
      });
    }

    const EMP_ATTENDANCE = [];
    const INVALID_ATTENDANCES = [];

    const START_DATE = new Date(date);
    START_DATE.setHours(0, 0, 0, 0);

    const END_DATE = new Date(date);
    END_DATE.setHours(23, 59, 59, 999);

    for (const row of data) {
      try {
        const {
          UserID,
          UserName,
          WorkingShift,
          Punch1_Time,
          OutPunch_Time,
          WorkTime_HHMM,
          Status,
        } = row;

        // Validation
        if (
          !UserID ||
          !UserName ||
          !Punch1_Time ||
          !OutPunch_Time ||
          !WorkTime_HHMM ||
          !Status
        ) {
          INVALID_ATTENDANCES.push({
            row,
            reason: "Missing required fields",
          });
          continue;
        }

        // Convert HH:MM -> minutes
        const [hours, minutes] = WorkTime_HHMM.split(":");

        const WORK_MINUTES = Number(hours || 0) * 60 + Number(minutes || 0);

        const ATTENDANCE = {
          emp_id: UserID.trim(),
          emp_name: UserName.trim(),
          inTime: Punch1_Time,
          outTime: OutPunch_Time,
          workingHours: WORK_MINUTES,
          presentStatus: Status,
          attendanceDate: START_DATE,
          date: new Date(date),
        };

        // Handle non-present cases
        if (Status !== "P") {
          const EMP = await User.findOne({
            emp_id: UserID.trim().toLowerCase(),
          });

          // console.log(EMP);

          if (!EMP) {
            INVALID_ATTENDANCES.push({
              row,
              reason: "Employee not found",
            });
            continue;
          }

          // Absent / Half Day
          if (["A", "HDUPL"].includes(Status)) {
            const isApprovedLeaveExists = await LeaveForm.findOne({
              user: EMP._id,
              leaveStatus: "PENDING",
              leaveFrom: { $lte: END_DATE },
              leaveTo: { $gte: START_DATE },
            });

            if (isApprovedLeaveExists) {
              const isFullLeave = [
                "FULL_DAY_LEAVE",
                "MULTI_DAY_LEAVE",
              ].includes(isApprovedLeaveExists.leaveTiming);

              if (isApprovedLeaveExists.leaveFlag === "PAID_LEAVE") {
                ATTENDANCE.presentStatus = isFullLeave ? "PL" : "HDPL";
              } else {
                ATTENDANCE.presentStatus = isFullLeave ? "UPL" : "HDUPL";
              }
            } else {
              // Send absent/half-day SMS
              // console.log("sending message");
              const STATUS = Status === "A" ? "Absent" : "Half Day";
              const DATE = new Date(date).toDateString();
              const TEXT_MESSAGE = `Dear Sir/Ma'am, Your attendance status is ${STATUS} for ${DATE}. Kindly regularize the same by today. CareerWill HR`;

              await sendTextMessage(
                TEXT_MESSAGE,
                TEMPLATE_IDS.mispunchandleave,
                EMP.phone,
              );
            }
          }

          // Mispunch
          else if (Status === "MIS") {
            const TEXT_MESSAGE = `Dear Sir/Ma'am, Your attendance status is MISPUNCH for ${date}. Kindly regularize the same by today. CareerWill HR`;

            await sendTextMessage(
              TEXT_MESSAGE,
              TEMPLATE_IDS.mispunchandleave,
              EMP.phone,
            );
          }

          // Invalid status
          else {
            INVALID_ATTENDANCES.push({
              row,
              reason: "Invalid status",
            });

            continue;
          }
        }

        EMP_ATTENDANCE.push(ATTENDANCE);
      } catch (err) {
        INVALID_ATTENDANCES.push({
          row,
          reason: err.message,
        });
      }
    }

    // Insert all attendance
    if (EMP_ATTENDANCE.length > 0) {
      await EmployeeAttendance.insertMany(EMP_ATTENDANCE, { session });
    }

    await session.commitTransaction();

    return res.status(200).json({
      success: true,
      message: "Employee attendance uploaded successfully",
      insertedCount: EMP_ATTENDANCE.length,
      invalidCount: INVALID_ATTENDANCES.length,
      data: {
        INVALID_ATTENDANCES,
      },
    });
  } catch (error) {
    await session.abortTransaction();

    console.log(error);

    return res.status(500).json({
      success: false,
      message: "Error while uploading employee attendance",
      error: error.message,
    });
  } finally {
    session.endSession();
  }
};

exports.uploadEmployee = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "No file uploaded.",
    });
  }

  // console.log("Hello");
  const session = await mongoose.startSession();
  // sendTextMessage();

  try {
    session.startTransaction();

    // Parse Excel
    const workbook = xlsx.read(req.file.buffer, {
      type: "buffer",
    });

    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];

    const data = xlsx.utils.sheet_to_json(sheet);

    if (!Array.isArray(data) || data.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No attendance data found",
      });
    }

    const EMP_DETAILS = await User.find().select("email emp_id phone").lean();

    const EMP_UPLOAD = [];
    const INVALID_EMPS = [];

    for (const row of data) {
      try {
        const { username, email, phone, role, empid, designation } = row;

        // Validation
        if (!username || !email || !phone || !role || !empid) {
          INVALID_EMPS.push({
            row,
            reason: "Missing required fields",
          });
          continue;
        }

        if (!ROLES.includes(role?.toUpperCase())) {
          INVALID_EMPS.push({
            row,
            reason: "Invalid role",
          });
          continue;
        }

        const isEmpIDExists = EMP_DETAILS.some(
          (emp) => emp.emp_id === empid?.toLowerCase(),
        );
        const isPhoneExists = EMP_DETAILS.some(
          (emp) => String(emp.phone) === String(phone),
        );
        const isEmailExists = EMP_DETAILS.some(
          (emp) => emp.email?.toLowerCase() === email?.toLowerCase(),
        );

        if (isEmailExists || isPhoneExists || isEmpIDExists) {
          INVALID_EMPS.push({
            row,
            reason: "Employee already exists",
          });
          continue;
        }
        // if (!isEmpIDExists

        const EMP = {
          emp_id: empid.trim().toLowerCase(),
          username: username.trim(),
          email: email.trim().toLowerCase(),
          phone: String(phone).trim(),
          role: role.trim().toUpperCase(),
          designation: designation?.trim()?.toUpperCase() ?? "EMPLOYEE",
          password: email.trim().toLowerCase(),
        };

        // Handle non-present cases
        // const EMPLOYEE = new User(EMP);

        EMP_UPLOAD.push(EMP);
      } catch (err) {
        INVALID_EMPS.push({
          row,
          reason: err.message,
        });
      }
    }

    // Insert all attendance
    if (EMP_UPLOAD.length > 0) {
      await User.insertMany(EMP_UPLOAD, {
        session,
        ordered: false,
      });
    }

    await session.commitTransaction();

    return res.status(200).json({
      success: true,
      message: "Employee attendance uploaded successfully",
      insertedCount: EMP_UPLOAD.length,
      invalidCount: INVALID_EMPS.length,
      data: {
        INVALID_EMPS,
      },
    });
  } catch (error) {
    await session.abortTransaction();

    // console.log(error);

    return res.status(500).json({
      success: false,
      message: "Error while uploading employee attendance",
      error: error.message,
    });
  } finally {
    session.endSession();
  }
};

exports.uploadEmployeeAttendanceV2 = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "No file uploaded.",
    });
  }

  // console.log("Hello");

  const session = await mongoose.startSession();
  // sendTextMessage();

  try {
    session.startTransaction();

    const { date } = req.body;

    if (!date) {
      return res.status(400).json({
        success: false,
        message: "Invalid date",
      });
    }

    // Parse Excel
    const workbook = xlsx.read(req.file.buffer, {
      type: "buffer",
    });

    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];

    const data = xlsx.utils.sheet_to_json(sheet);

    // console.log(data.length);

    if (!Array.isArray(data) || data.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No attendance data found",
      });
    }

    // console.log(data.length);

    const EMP_ATTENDANCE = [];
    const INVALID_ATTENDANCES = [];
    const [year, month, day] = date.split("-").map(Number);

    const START_DATE = new Date(date);
    START_DATE.setHours(0, 0, 0, 0);

    const END_DATE = new Date(date);
    END_DATE.setHours(23, 59, 59, 999);

    // console.log(START_DATE);
    // console.log(END_DATE);

    const START_OF_MONTH = new Date(
      new Date().getFullYear(),
      new Date().getMonth(),
      1,
    );

    const TODAYS_DATE = new Date();
    TODAYS_DATE.setHours(23, 59, 59, 999);

    // fetch all leaves, and shift details
    // fetch all leaves and out duties
    // fetch all out duties
    // console.log(END_DATE, START_DATE, date);

    const [shift, leaves, out_duties, employees] = await Promise.allSettled([
      ShiftChange.find({
        "shiftDetails.startDate": { $lte: END_DATE },
        "shiftDetails.endDate": { $gte: START_DATE },
      }),
      LeaveForm.find({
        leaveFrom: { $lte: END_DATE },
        leaveTo: { $gte: START_DATE },
        leaveStatus: "APPROVED",
      }).populate("user"),
      OutDuty.find({
        outDutyFrom: { $lte: END_DATE },
        outDutyTo: { $gte: START_DATE },
        out_duty_status: "APPROVED",
      }),
      User.find(),
    ]);
    // console.log(leaves);

    let SHIFT_CHANGE_DETAILS = [];
    if (shift.status === "fulfilled" || Array.isArray(shift.value)) {
      SHIFT_CHANGE_DETAILS = shift.value;
    }
    let LEAVE_FORMS = [];
    if (leaves.status === "fulfilled" || Array.isArray(leaves.value)) {
      LEAVE_FORMS = leaves.value;
    }
    let OUT_DUTIES = [];
    if (out_duties.status === "fulfilled" || Array.isArray(out_duties.value)) {
      OUT_DUTIES = out_duties.value;
    }
    let EMPLOYEES = [];
    if (employees.status === "fulfilled" || Array.isArray(employees.value)) {
      EMPLOYEES = employees.value;
    }

    // console.log("Leave Forms");

    for (const row of data) {
      try {
        const { UserID, Punch1_Time, OutPunch_Time, WorkTime_HHMM, Status } =
          row;

        // Validation
        console.log(row);

        if (!UserID) {
          INVALID_ATTENDANCES.push({
            row,
            reason: "Missing required fields",
          });
          continue;
        }

        // Convert HH:MM -> minutes
        const [hours, minutes] = WorkTime_HHMM.split(":");
        // console.log("1 -", hours, minutes);

        const WORK_MINUTES = Number(hours || 0) * 60 + Number(minutes || 0);

        // filter out employee
        const EMP_ID = UserID?.trim()?.toLowerCase();
        const EMP = EMPLOYEES.find(
          (emp) => emp.emp_id.trim().toLowerCase() === EMP_ID,
        );

        if (!EMP) {
          continue;
        }

        const EMP_LEAVE = LEAVE_FORMS.find(
          (leave) => EMP_ID === leave.user.emp_id,
        );

        // console.log("EMP_LEAVE", EMP_LEAVE);

        const OUT_DUTY = OUT_DUTIES.find(
          (od) => EMP_ID === od.emp_id?.trim().toLowerCase(),
        );

        const EMP_SHIFT = SHIFT_CHANGE_DETAILS.find(
          (scd) => EMP_ID === scd.emp_id,
        );

        // check the WO very fist
        if (Status === "WO" || Status === "HO") {
          let ATTENDANCE = {
            emp_id: UserID.trim(),
            emp_name: EMP.username.trim(),
            inTime: Punch1_Time || "n/a",
            outTime: OutPunch_Time || "n/a",
            workingHours: WORK_MINUTES || 0,
            attendanceDate: 0,
            date: new Date(date),
            presentStatus: Status,
          };
          // console.log(ATTENDANCE);

          EMP_ATTENDANCE.push(ATTENDANCE);
          continue;
        }

        if (
          Punch1_Time === "n/a" &&
          OutPunch_Time === "n/a" &&
          !EMP_LEAVE &&
          !OUT_DUTY
        ) {
          let ATTENDANCE = {
            emp_id: UserID.trim(),
            emp_name: EMP.username.trim(),
            inTime: "",
            outTime: "",
            workingHours: 0,
            attendanceDate: 0,
            date: new Date(date),
            presentStatus: "A",
          };
          EMP_ATTENDANCE.push(ATTENDANCE);
          continue;
        }

        // week off tracking
        // console.log(EMP_LEAVE);
        if (Punch1_Time === "n/a" && OutPunch_Time === "n/a" && EMP_LEAVE) {
          let leave = "";
          if (EMP_LEAVE?.typeOfLeave === "WEEK_OFF_LEAVE") {
            leave = "WO";
          } else if (EMP_LEAVE?.leaveFlag === "PAID_LEAVE") {
            leave = EMP_LEAVE?.numberOfDays > 0.5 ? "PL" : "HDPL";
          } else {
            leave = EMP_LEAVE?.numberOfDays > 0.5 ? "UPL" : "HDUPL";
          }

          let ATTENDANCE = {
            emp_id: UserID.trim(),
            emp_name: EMP.username.trim(),
            inTime: "",
            outTime: "",
            workingHours: 0,
            attendanceDate: 0,
            date: new Date(date),
            presentStatus: leave,
          };
          EMP_ATTENDANCE.push(ATTENDANCE);
          continue;
        }

        // console.log(EMP_LEAVE);
        if (Punch1_Time === "n/a" && OutPunch_Time === "n/a" && OUT_DUTY) {
          let ATTENDANCE = {
            emp_id: UserID.trim(),
            emp_name: EMP.username.trim(),
            inTime: "",
            outTime: "",
            workingHours: 0,
            attendanceDate: 0,
            date: new Date(date),
            presentStatus: "OD",
          };
          EMP_ATTENDANCE.push(ATTENDANCE);
          continue;
        }
        if (Punch1_Time === "n/a" || OutPunch_Time === "n/a") {
          let ATTENDANCE = {
            emp_id: UserID.trim(),
            emp_name: EMP.username.trim(),
            inTime: Punch1_Time ? Punch1_Time : "",
            outTime: OutPunch_Time ? OutPunch_Time : "",
            workingHours: 0,
            attendanceDate: 0,
            date: new Date(date),
            presentStatus: "MIS",
          };
          // console.log(ATTENDANCE);

          EMP_ATTENDANCE.push(ATTENDANCE);
        } else {
          let ATTENDANCE = {
            emp_id: UserID.trim(),
            emp_name: EMP.username.trim(),
            inTime: Punch1_Time,
            outTime: OutPunch_Time,
            workingHours: WORK_MINUTES,
            attendanceDate: START_DATE,
            date: new Date(date),
            // presentStatus: Status,
          };
          // console.log(Punch1_Time, OutPunch_Time);
          // console.log(ATTENDANCE);

          const [EMP_ARRIVAL_HR, EMP_ARRIVAL_MIN] = Punch1_Time.split(":");
          // console.log("2 -", EMP_ARRIVAL_HR, EMP_ARRIVAL_MIN);
          const [EMP_DEPARTURE_HR, EMP_DEPARTURE_MIN] =
            OutPunch_Time.split(":");
          // console.log("3 -", EMP_DEPARTURE_HR, EMP_DEPARTURE_MIN);
          const EMP_ARRIVAL_TIME =
            Math.abs(Number(EMP_ARRIVAL_HR)) * 60 +
            Math.abs(Number(EMP_ARRIVAL_MIN));

          const EMP_DEPARTURE_TIME =
            Math.abs(Number(EMP_DEPARTURE_HR)) * 60 +
            Math.abs(Number(EMP_DEPARTURE_MIN));

          const EMP_TD_WORK_MINS = EMP_DEPARTURE_TIME - EMP_ARRIVAL_TIME;
          // console.log(
          //   "4 -",
          //   EMP_ARRIVAL_TIME,
          //   EMP_DEPARTURE_TIME,
          //   EMP_TD_WORK_MINS,
          // );
          // console.log(ATTENDANCE);
          // calculate eary comming/departure and late departure/comming

          // console.log(EMP);

          // res.send(EMP?.shiftDetails?.shiftTiming === "VS");
          // console.log(EMP_SHIFT);

          if (EMP_LEAVE) {
            if (EMP_LEAVE.leaveFlag === "PAID_LEAVE") {
              ATTENDANCE.presentStatus = [
                "FIRST_HALF_LEAVE",
                "SECOND_HALF_LEAVE",
              ].includes(EMP_LEAVE.leaveTiming)
                ? "HDPL"
                : "PL";
            } else {
              ATTENDANCE.presentStatus = [
                "FIRST_HALF_LEAVE",
                "SECOND_HALF_LEAVE",
              ].includes(EMP_LEAVE.leaveTiming)
                ? "HDUPL"
                : "UPL";
            }
            ATTENDANCE.lateComming = 0;
            ATTENDANCE.earlyComming = 0;
            ATTENDANCE.lateDeparture = 0;
            ATTENDANCE.earlyDeparture = 0;
          } else if (OUT_DUTY) {
            ATTENDANCE.presentStatus = "OD";
            ATTENDANCE.lateComming = 0;
            ATTENDANCE.earlyComming = 0;
            ATTENDANCE.lateDeparture = 0;
            ATTENDANCE.earlyDeparture = 0;
          } else if (EMP_SHIFT) {
            const [SHIFT_START_HR, SHIFT_START_MIN] =
              EMP_SHIFT?.shiftDetails?.shiftStart?.split(":");
            const [SHIFT_DEPARTURE_HR, SHIFT_DEPARTURE_MIN] =
              EMP_SHIFT?.shiftDetails?.shiftEnd?.split(":");

            console.log(EMP_SHIFT);

            const SHIFT_ARRIVAL_TIME =
              Math.abs(Number(SHIFT_START_HR)) * 60 +
              Math.abs(Number(SHIFT_START_MIN));

            const SHIFT_DEPARTURE_TIME =
              Math.abs(Number(SHIFT_DEPARTURE_HR)) * 60 +
              Math.abs(Number(SHIFT_DEPARTURE_MIN));
            const LATE_COMMING = Math.abs(
              SHIFT_ARRIVAL_TIME - EMP_ARRIVAL_TIME,
            );
            const DEPARTURE = Math.abs(
              SHIFT_DEPARTURE_TIME - EMP_DEPARTURE_TIME,
            );

            console.log("Hello 4");

            // CHECK EMP ARRIVED LATE OR EARLY
            // Early
            if (SHIFT_ARRIVAL_TIME >= EMP_ARRIVAL_TIME) {
              ATTENDANCE.lateComming = 0;
              ATTENDANCE.earlyComming = Math.abs(
                SHIFT_ARRIVAL_TIME - EMP_ARRIVAL_TIME,
              );

              // check departure time
              if (SHIFT_DEPARTURE_TIME <= EMP_DEPARTURE_TIME) {
                ATTENDANCE.presentStatus = "P";
                ATTENDANCE.lateDeparture = DEPARTURE;
                ATTENDANCE.earlyDeparture = 0;
              } else {
                ATTENDANCE.presentStatus = "HD";
                ATTENDANCE.earlyDeparture = DEPARTURE;
                ATTENDANCE.lateDeparture = 0;
              }
            } else {
              // check late comming and

              const LATE_COMMING = Math.abs(
                SHIFT_ARRIVAL_TIME - EMP_ARRIVAL_TIME,
              );
              const EMP_LATE_ATTENDANCES =
                await EmployeeAttendance.countDocuments({
                  emp_id: EMP_ID,
                  date: { $gte: START_OF_MONTH, $lte: TODAYS_DATE },
                  lateComming: { $gt: 0 },
                }).session(session);
              // check if emp is late more than 3 days or 15 min

              if (EMP_LATE_ATTENDANCES > 3 || LATE_COMMING > 15) {
                // yes: then mark presentStatus to HD
                ATTENDANCE.presentStatus = "HD";
                ATTENDANCE.lateComming = LATE_COMMING;
                ATTENDANCE.earlyComming = 0;

                // check departure timing
                if (EMP_DEPARTURE_TIME >= SHIFT_DEPARTURE_TIME) {
                  ATTENDANCE.lateDeparture = DEPARTURE;
                  ATTENDANCE.earlyDeparture = 0;
                } else {
                  ATTENDANCE.lateDeparture = 0;
                  ATTENDANCE.earlyDeparture = DEPARTURE;
                }
              } else {
                // no: if late by less than 3 days and max upto 15 min
                // yes: then check he completes his work hours or not

                if (EMP_DEPARTURE_TIME >= SHIFT_DEPARTURE_TIME) {
                  ATTENDANCE.presentStatus = "P";
                  ATTENDANCE.lateComming = LATE_COMMING;
                  ATTENDANCE.earlyComming = 0;
                  ATTENDANCE.lateDeparture = DEPARTURE;
                  ATTENDANCE.earlyDeparture = 0;
                } else {
                  ATTENDANCE.presentStatus = "HD";
                  ATTENDANCE.lateComming = LATE_COMMING;
                  ATTENDANCE.earlyComming = 0;
                  ATTENDANCE.lateDeparture = 0;
                  ATTENDANCE.earlyDeparture = DEPARTURE;
                }
              }

              // yes: then mark present status P
              // no: mark the status HD
            }
          } else if (EMP?.shiftDetails?.shiftTiming === "WFH") {
            ATTENDANCE.presentStatus = "WFH";
            ATTENDANCE.lateComming = 0;
            ATTENDANCE.earlyComming = 0;
            ATTENDANCE.lateDeparture = 0;
            ATTENDANCE.earlyDeparture = 0;
            // EMP_ATTENDANCE.push(ATTENDANCE);
          } else if (EMP?.shiftDetails?.shiftTiming === "VS") {
            const TOTAL_EMP_WORKING_TIME = Math.abs(
              EMP_DEPARTURE_TIME - EMP_ARRIVAL_TIME,
            );
            const NEEDED_WORK_MINS =
              Number(EMP?.shiftDetails?.workingHours ?? 9) * 60;

            // console.log(NEEDED_WORK_MINS);
            // console.log(TOTAL_EMP_WORKING_TIME);

            if (TOTAL_EMP_WORKING_TIME > NEEDED_WORK_MINS) {
              ATTENDANCE.presentStatus = "P";
            } else {
              ATTENDANCE.presentStatus = "HD";
            }
            ATTENDANCE.workingHours = TOTAL_EMP_WORKING_TIME;
            ATTENDANCE.lateComming = 0;
            ATTENDANCE.earlyComming = 0;
            ATTENDANCE.lateDeparture = 0;
            ATTENDANCE.earlyDeparture = 0;
            // EMP_ATTENDANCE.push(ATTENDANCE);
          } else {
            // console.log("hello 2");
            // console.log("hello 3", EMP);

            // general shift arrival and departure time
            const [G_SHIFT_START_HR, G_SHIFT_START_MIN] =
              EMP?.shiftDetails?.shiftStart?.split(":");
            const [G_SHIFT_DEPARTURE_HR, G_SHIFT_DEPARTURE_MIN] =
              EMP?.shiftDetails?.shiftEnd?.split(":");

            // console.log("5 -", G_SHIFT_START_HR, G_SHIFT_DEPARTURE_MIN);

            const SHIFT_ARRIVAL_TIME =
              Math.abs(Number(G_SHIFT_START_HR)) * 60 +
              Math.abs(Number(G_SHIFT_START_MIN));

            const SHIFT_DEPARTURE_TIME =
              Math.abs(Number(G_SHIFT_DEPARTURE_HR)) * 60 +
              Math.abs(Number(G_SHIFT_DEPARTURE_MIN));

            console.log("6 -", SHIFT_ARRIVAL_TIME, SHIFT_DEPARTURE_TIME);

            const LATE_COMMING = Math.abs(
              SHIFT_ARRIVAL_TIME - EMP_ARRIVAL_TIME,
            );
            const DEPARTURE = Math.abs(
              SHIFT_DEPARTURE_TIME - EMP_DEPARTURE_TIME,
            );
            // console.log("7 -", LATE_COMMING, DEPARTURE);

            // check is employee work from home or not ?

            if (SHIFT_ARRIVAL_TIME >= EMP_ARRIVAL_TIME) {
              // CHECK EMP ARRIVED LATE OR EARLY
              // Early
              ATTENDANCE.lateComming = 0;
              ATTENDANCE.earlyComming = Math.abs(
                SHIFT_ARRIVAL_TIME - EMP_ARRIVAL_TIME,
              );

              // check departure time
              if (SHIFT_DEPARTURE_TIME <= EMP_DEPARTURE_TIME) {
                ATTENDANCE.presentStatus = "P";
                ATTENDANCE.lateDeparture = DEPARTURE;
                ATTENDANCE.earlyDeparture = 0;
              } else {
                ATTENDANCE.presentStatus = "HD";
                ATTENDANCE.earlyDeparture = DEPARTURE;
                ATTENDANCE.lateDeparture = 0;
              }
            } else {
              // check late comming and
              const LATE_COMMING = Math.abs(
                SHIFT_ARRIVAL_TIME - EMP_ARRIVAL_TIME,
              );
              const EMP_LATE_ATTENDANCES =
                await EmployeeAttendance.countDocuments({
                  emp_id: EMP_ID,
                  date: { $gte: START_OF_MONTH, $lte: TODAYS_DATE },
                  lateComming: { $gt: 0 },
                }).session(session);

              // console.log(EMP_LATE_ATTENDANCES);

              // check if emp is late more than 3 days or 15 min

              if (EMP_LATE_ATTENDANCES > 2 || LATE_COMMING > 15) {
                // yes: then mark presentStatus to HD
                ATTENDANCE.presentStatus = "HD";
                ATTENDANCE.lateComming = LATE_COMMING;
                ATTENDANCE.earlyComming = 0;
                // check departure time
                if (SHIFT_DEPARTURE_TIME <= EMP_DEPARTURE_TIME) {
                  ATTENDANCE.lateDeparture = DEPARTURE;
                  ATTENDANCE.earlyDeparture = 0;
                } else {
                  ATTENDANCE.earlyDeparture = DEPARTURE;
                  ATTENDANCE.lateDeparture = 0;
                }
                // departure time

                // check departure timing
              } else {
                // no: if late by less than 3 days and max upto 15 min
                // yes: then check he completes his work hours or not

                if (EMP_DEPARTURE_TIME >= SHIFT_DEPARTURE_TIME) {
                  ATTENDANCE.presentStatus = "P";
                  ATTENDANCE.lateComming = LATE_COMMING;
                  ATTENDANCE.earlyComming = 0;
                  ATTENDANCE.lateDeparture = DEPARTURE;
                  ATTENDANCE.earlyDeparture = 0;
                } else {
                  ATTENDANCE.presentStatus = "HD";
                  ATTENDANCE.lateComming = LATE_COMMING;
                  ATTENDANCE.earlyComming = 0;
                  ATTENDANCE.lateDeparture = 0;
                  ATTENDANCE.earlyDeparture = DEPARTURE;
                }
              }
            }
          }

          // handle present status

          EMP_ATTENDANCE.push(ATTENDANCE);
        }
      } catch (err) {
        INVALID_ATTENDANCES.push({
          row,
          reason: err.message,
        });
      }
    }

    // Insert all attendance
    if (EMP_ATTENDANCE.length > 0) {
      await EmployeeAttendance.insertMany(EMP_ATTENDANCE, { session });
    }

    await session.commitTransaction();
    // send messages from here
    // send messsage to half day and absend guys
    const MESSAGES = [];
    for (const attendance of EMP_ATTENDANCE) {
      // console.log(attendance);

      let TEXT_MESSAGE = "";

      const TEXT_DATE = new Date(date).toDateString();

      if (attendance.presentStatus === "A") {
        TEXT_MESSAGE = `Dear Sir/Ma'am, Your attendance status is ABSENT for ${TEXT_DATE}. Kindly regularize the same by today. CareerWill HR`;
      } else if (attendance.presentStatus === "MIS") {
        TEXT_MESSAGE = `Dear Sir/Ma'am, Your attendance status is MIS-PUNCH for ${TEXT_DATE}. Kindly regularize the same by today. CareerWill HR`;
      } else if (attendance.presentStatus === "HD") {
        TEXT_MESSAGE = `Dear Sir/Ma'am, Your attendance status is HALF DAY for ${TEXT_DATE}. Kindly regularize the same by today. CareerWill HR`;
      }
      const employee = EMPLOYEES.find(
        (emp) =>
          emp.emp_id.trim().toLowerCase() ===
          attendance.emp_id.trim().toLowerCase(),
      );

      const EMP_NUMBER = employee?.phone;
      const msg = {
        message: TEXT_MESSAGE,
        template_id: TEMPLATE_IDS.mispunchandleave,
        phone: EMP_NUMBER,
      };
      MESSAGES.push(msg);
    }

    await Promise.allSettled(
      MESSAGES.map((send_message) =>
        sendTextMessage(
          send_message.message,
          send_message.template_id,
          send_message?.phone || "9079018358",
        ),
      ),
    );

    return res.status(200).json({
      success: true,
      message: "Employee attendance uploaded successfully",
      insertedCount: EMP_ATTENDANCE.length,
      invalidCount: INVALID_ATTENDANCES.length,
      data: {
        INVALID_ATTENDANCES,
      },
    });
  } catch (error) {
    await session.abortTransaction();

    console.log(error);

    return res.status(500).json({
      success: false,
      message: "Error while uploading employee attendance",
      error: error.message,
    });
  } finally {
    session.endSession();
  }
};
