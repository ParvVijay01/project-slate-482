const mongoose = require("mongoose");
const User = require("../models/User");
const Student = require("../models/Student");
const {
  uploadFileToS3Bucket,
  deleteFileFromS3Bucket,
  uploadDocumentFileToS3Bucket,
} = require("../middleware/cloudinary");
const TestScore = require("../models/TestScore");
const Kit = require("../models/Kit");
const Fee = require("../models/Fee");
const Batch = require("../models/Batch");
const ExcelJS = require("exceljs");
const { getNumericRollNumbers, parseDate } = require("../helper/RollNumber");
const Attendance = require("../models/Attendance");
const Refund = require("../models/Refund");
const SessionDatabaseManager = require("../models/SessionDatabaseManager");
const RollNumberCounter = require("../models/RollNumberCounter");
const AdmissionRequests = require("../models/AdmissionRequests");

exports.createStudent = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const {
      rollNo,
      name,
      className,
      previousSchoolName,
      medium,
      DOB,
      gender,
      category,
      state,
      city,
      district,
      pinCode,
      permanentAddress,
      currentAddress,
      tShirtSize,
      mobileNumber,
      whatsAppNumber,
      CWSAT,
      howDidYouHearAboutUs,
      programmeName,
      emergencyContact,
      email,
      batch,
      phone,
      parent,
      kit,
    } = req.body;

    const rollNoUsed = await Student.findOne({ rollNo });
    if (rollNoUsed) {
      await session.abortTransaction();
      return res.status(400).json({ error: "Roll number already exists." });
    }

    // Validate required fields
    if (!name || !batch || !mobileNumber || !whatsAppNumber) {
      await session.abortTransaction();
      return res
        .status(400)
        .json({ message: "Name/Batch/Mobile/Whatsapp number required" });
    }

    if (parent) {
      if (
        !parent.parentContact ||
        !emergencyContact ||
        !parent.parentWhatsapp
      ) {
        await session.abortTransaction();
        return res.status(400).json({
          message: "Parent Contact/Emergency/Parent Whatsapp Contact required",
        });
      }
    }

    if (kit && !Array.isArray(kit)) {
      await session.abortTransaction();
      return res.status(400).json({ message: "Kit must be an array" });
    }

    if (kit && Array.isArray(kit)) {
      for (const kitId of kit) {
        if (!mongoose.Types.ObjectId.isValid(kitId)) {
          await session.abortTransaction();
          return res.status(400).json({ message: `Invalid kit id: ${kitId}` });
        }
      }
    }

    // if (!image || !image.url || image.url.trim() === "") {
    //   await session.abortTransaction();
    //   return res.status(400).json({ message: "Image URL is required" });
    // }

    const sessionAndDBManager = await SessionDatabaseManager.findOne();
    const rollNumber = await RollNumberCounter.findOne();
    let ROLL_NUMBER;
    // console.log(sessionAndDBManager);

    // console.log(sessionAndDBManager.sessionYearForFormSubmissions);

    if (!rollNumber) {
      ROLL_NUMBER = `${sessionAndDBManager.rollNumberPrefix}10001`;
      await RollNumberCounter.create({ counter: 10001 });
    } else {
      ROLL_NUMBER = `${
        sessionAndDBManager.rollNumberPrefix
      }${++rollNumber.counter}`;
      await rollNumber.save();
    }

    const newStudent = new Student({
      rollNo: ROLL_NUMBER,
      name: name || "N/A",
      class: className || "N/A",
      previousSchoolName: previousSchoolName || "",
      medium: medium || "",
      DOB: DOB || "",
      gender,
      category: category || "",
      state: state || "",
      district: district || "",
      city: city || "",
      pinCode: pinCode || "",
      permanentAddress: permanentAddress || "",
      currentAddress: currentAddress || "",
      mobileNumber,
      whatsAppNumber: whatsAppNumber || "",
      tShirtSize: tShirtSize || "",
      howDidYouHearAboutUs: howDidYouHearAboutUs || "",
      programmeName: programmeName || "",
      emergencyContact: emergencyContact || "",
      email: email || "",
      phone: mobileNumber,
      kit: kit || [],
      batch,
      CWSAT: CWSAT,
      sessionYear: sessionAndDBManager.sessionYearForFormSubmissions,
      parent: {
        occupation: parent?.occupation || "",
        fatherName: parent?.fatherName || "",
        motherName: parent?.motherName || "",
        parentContact: parent?.parentContact || "",
        parentWhatsapp: parent?.parentWhatsapp || "",
        email: parent?.email || "",
      },
    });

    await newStudent.save({ session });

    await session.commitTransaction();

    await newStudent.populate("kit");

    res.status(201).json({
      message: "Student created successfully",
      student: newStudent,
    });
  } catch (err) {
    await session.abortTransaction();
    console.error("Error creating student:", err);
    res.status(500).json({ message: "Internal server error" });
  } finally {
    session.endSession();
  }
};

exports.uploadImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const fileBuffer = req.file.buffer;
    const fileName = Date.now() + "-" + req.file.originalname;
    const mimeType = req.file.mimetype;

    const fileUrl = await uploadFileToS3Bucket(fileBuffer, fileName, mimeType);

    res.status(200).json({
      message: "Image uploaded successfully",
      image: fileUrl,
    });
  } catch (error) {
    console.error("Error uploading image:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

exports.uploadDocumentImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const { filetype, emp_id } = req.body;

    if (!filetype || !emp_id) {
      return res.status(400).json({
        success: false,
        message: `File Type Or EmpID is Required`,
      });
    }

    const fileBuffer = req.file.buffer;
    const fileName = Date.now() + "-" + req.file.originalname;
    const mimeType = req.file.mimetype;

    const fileUrl = await uploadDocumentFileToS3Bucket(
      fileBuffer,
      fileName,
      filetype,
      emp_id,
      mimeType,
    );

    res.status(200).json({
      message: "Image uploaded successfully",
      image: fileUrl,
    });
  } catch (error) {
    console.error("Error uploading image:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

exports.getAllStudents = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1; // Current page number
    const limit = parseInt(req.query.limit) || 10; // Number of items per page
    const skip = (page - 1) * limit;

    const totalStudents = await Student.countDocuments();
    const students = await Student.find()
      .populate("parent")
      .populate("kit")
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 }); // Optional: sort by latest created

    res.status(200).json({
      total: totalStudents,
      page,
      limit,
      totalPages: Math.ceil(totalStudents / limit),
      students,
    });
  } catch (err) {
    console.error("Error fetching students:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

exports.getStudentById = async (req, res) => {
  try {
    const student = await Student.findById(req.params.id)
      .populate({
        path: "kits._id",
        select: "name",
      })
      .populate({
        path: "kits.SUBKITS._id",
        select: "name ",
      });

    if (!student) return res.status(404).json({ message: "Student not found" });
    // fetch is refund requested
    const isRefund = await Refund.findOne({ rollNumber: student.rollNo });

    if (isRefund) {
      return res.status(200).json({ student, refund: isRefund });
    } else {
      res.status(200).json({ student });
    }
  } catch (err) {
    console.error("Error fetching student:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

exports.findParentByEmail = async (req, res) => {
  try {
    const { email } = req.params;
    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    const parent = await User.findOne({ email, role: "PARENT" });
    if (!parent) {
      return res.status(404).json({ message: "Parent not found" });
    }

    res.status(200).json(parent);
  } catch (err) {
    console.error("Error finding parent:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

exports.getStudentTestScores = async (req, res) => {
  try {
    const rollNumber = req.params.rollNumber;
    if (!rollNumber) {
      return res.status(400).json({ message: "Student ID is required" });
    }

    const student = await Student.findOne({ rollNo: rollNumber });
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    const results = await TestScore.find({
      rollNumber: rollNumber,
    });

    if (!results) {
      return res.status(404).json({ message: "Results not found" });
    }

    res.status(200).json(results);
  } catch (err) {
    console.error("Error fetching student test scores:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

exports.getStudentWithIncompleteKit = async (req, res) => {
  try {
    const batchId = req.params.batchId;
    if (!batchId) {
      return res.status(400).json({ message: "Batch ID is required" });
    }

    // Fetch all kits
    const allKits = await Kit.find({}, "_id");
    const allKitIds = allKits.map((kit) => kit._id.toString());

    // Fetch all students in the batch
    const students = await Student.find({
      batch: batchId,
    })
      .populate("parent")
      .populate("kit");

    // Filter students who do not have all kits
    const incompleteStudents = students.filter((student) => {
      const studentKitIds = (student.kit || []).map((k) =>
        k._id ? k._id.toString() : k.toString(),
      );
      // If student is missing at least one kit
      return allKitIds.some((kitId) => !studentKitIds.includes(kitId));
    });

    res.status(200).json(incompleteStudents);
  } catch (err) {
    console.error("Error fetching students with incomplete kit:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

exports.updateStudentKit = async (req, res) => {
  try {
    const studentId = req.params.id;
    const { kit } = req.body;

    if (!kit || !Array.isArray(kit)) {
      return res.status(400).json({ message: "Kit must be an array" });
    }
    // Validate kit ObjectIds
    for (const kitId of kit) {
      if (!mongoose.Types.ObjectId.isValid(kitId)) {
        return res.status(400).json({ message: `Invalid kit id: ${kitId}` });
      }
    }

    const student = await Student.findById(studentId).populate("parent");

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    // Merge kits (avoid duplicates if needed)
    student.kit = [...(student.kit || []), ...kit.map((id) => id.toString())];

    // Remove duplicates
    student.kit = [...new Set(student.kit.map((id) => id.toString()))];

    await student.save();
    await student.populate("kit");

    res.status(200).json({
      message: "Student kit updated successfully",
      student,
    });
  } catch (err) {
    console.error("Error updating student kit:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

exports.getAllStudentFees = async (req, res) => {
  try {
    const fees = await Fee.find();
    res.status(200).json(fees);
  } catch (err) {
    console.error("Error fetching all student fees:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

exports.searchStudents = async (req, res) => {
  const { query } = req.query;
  if (!query) {
    return res.status(400).json({ message: "Query parameter is required" });
  }

  try {
    const regex = new RegExp(query, "i");
    let batchIds = [];
    if (Batch) {
      const batches = await Batch.find({ name: regex }, "_id");
      batchIds = batches.map((b) => b._id);
    }
    const orConditions = [{ name: regex }];
    // Only add rollNo if query is a valid number
    if (!isNaN(query)) {
      orConditions.push({ rollNo: Number(query) });
    }
    if (batchIds.length > 0) {
      orConditions.push({ batch: { $in: batchIds } });
    }
    const students = await Student.find({ $or: orConditions })
      .populate("parent")
      .populate("kit");
    res.status(200).json(students);
  } catch (err) {
    console.error("Error searching students:", err);
    return res
      .status(500)
      .json({ message: "Internal server error", error: err.message });
  }
};

exports.checkRollNumberExists = async (req, res) => {
  try {
    const { rollNumber } = req.params;
    if (!rollNumber) {
      return res.status(400).json({ message: "Roll number is required" });
    }
    const student = await Student.findOne({ rollNo: rollNumber });
    if (student) {
      const rollNumbers = await getNumericRollNumbers();
      return res
        .status(200)
        .json({ exists: true, rollNumbers: Array.from(rollNumbers) });
    } else {
      return res.status(200).json({ exists: false });
    }
  } catch (err) {
    console.error("Error checking roll number:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

exports.getStudentsByParentMobileNumber = async (req, res) => {
  try {
    const { mobileNumber } = req.params;
    if (!mobileNumber) {
      return res.status(400).json({ message: "Mobile number is required" });
    }
    const students = await Student.find({
      "parent.parentContact": mobileNumber,
    });
    if (!students) {
      return res
        .status(404)
        .json({ message: "No student found", status: false });
    }
    res.status(200).json({ data: students, status: true });
  } catch (err) {
    console.error("Error fetching students by parent mobile number:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

exports.getAttendenceByRollNumber = async (req, res) => {
  try {
    const { rollNumber } = req.params;
    const page = parseInt(req.query.page) || 1; // Current page number
    const limit = parseInt(req.query.limit) || 10; // Number of items per page
    const skip = (page - 1) * limit;

    if (!rollNumber) {
      return res.status(400).json({ message: "Roll number is required" });
    }

    // Get total count for pagination info
    const totalRecords = await Attendance.countDocuments({
      rollNo: rollNumber,
    });

    // Get paginated attendance data
    const data = await Attendance.find({ rollNo: rollNumber })
      .sort({ date: -1 }) // Sort by date, newest first
      .skip(skip)
      .limit(limit);

    res.status(200).json({
      data: data,
      status: true,
      pagination: {
        total: totalRecords,
        page: page,
        limit: limit,
        totalPages: Math.ceil(totalRecords / limit),
        hasNext: page < Math.ceil(totalRecords / limit),
        hasPrev: page > 1,
      },
    });
  } catch (err) {
    console.error("Error fetching attendence by roll number:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

// controllers/attendanceController.js
// const Attendance = require("../models/Attendance");

exports.getAttendanceByDate = async (req, res) => {
  try {
    const { date, page = 1, limit = 10 } = req.query;

    const PAGE = Number(page);
    const LIMIT = Number(limit);
    const SKIP = (PAGE - 1) * LIMIT;

    if (isNaN(PAGE) || isNaN(LIMIT) || PAGE < 1 || LIMIT < 1) {
      return res.status(400).json({
        success: false,
        message: "Invalid page or limit",
      });
    }

    if (!date) {
      return res.status(400).json({
        success: false,
        message: "Date query parameter is required in YYYY-MM-DD format",
      });
    }

    const start = parseDate(date); // must return UTC start of day
    if (!start) {
      return res.status(400).json({
        success: false,
        message: "Invalid date format. Use YYYY-MM-DD.",
      });
    }

    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 1); // exclusive end

    const matchQuery = {
      date: { $gte: start, $lt: end },
    };

    const [records, total] = await Promise.all([
      Attendance.find(matchQuery).sort({ rollNo: 1 }).skip(SKIP).limit(LIMIT),

      Attendance.countDocuments(matchQuery),
    ]);

    res.status(200).json({
      success: true,
      data: records,
      pagination: {
        page: PAGE,
        limit: LIMIT,
        total,
        totalPages: Math.ceil(total / LIMIT),
      },
    });
  } catch (err) {
    console.error("Error fetching attendance by date:", err);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: err.message,
    });
  }
};

exports.updateStudentBatch = async (req, res) => {
  try {
    const { studentId, newBatchId } = req.body;

    if (!studentId || !newBatchId) {
      return res
        .status(400)
        .json({ message: "Student ID and Batch ID are required" });
    }

    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    // Update the student's batch
    student.batch = newBatchId;
    await student.save();

    res.status(200).json({
      message: "Student batch updated successfully",
      student,
    });
  } catch (err) {
    console.error("Error updating student batch:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

exports.updateStudent = async (req, res) => {
  try {
    const { id } = req.params;
    const updatedData = req.body;

    // Validate incoming data
    if (!id || !updatedData) {
      return res.status(400).json({ message: "Invalid data" });
    }

    const student = await Student.findById(id);
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    // Update student fields
    Object.assign(student, updatedData);
    await student.save();

    res.status(200).json({
      message: "Student updated successfully",
      student,
    });
  } catch (err) {
    console.error("Error updating student:", err);
    return res.status(500).json({ message: "Error in updating student" });
  }
};

// Add a new attendance record
exports.addAttendance = async (req, res) => {
  try {
    const {
      rollNo,
      name,
      inTime,
      outTime,
      lateArrival,
      earlyDeparture,
      workingHours,
      otDuration,
      presentStatus,
      date,
    } = req.body;

    // Basic validation
    if (!rollNo || !name || !date) {
      return res.status(400).json({
        success: false,
        message: "rollNo, name, and date are required fields.",
      });
    }

    const newAttendance = new Attendance({
      rollNo,
      name,
      inTime,
      outTime,
      lateArrival,
      earlyDeparture,
      workingHours,
      otDuration,
      presentStatus,
      date,
    });

    const savedRecord = await newAttendance.save();

    res.status(201).json({
      success: true,
      message: "Attendance record added successfully",
      data: savedRecord,
    });
  } catch (error) {
    console.error("Error adding attendance record:", error);
    res.status(500).json({
      success: false,
      message: "Server error, unable to add attendance record",
    });
  }
};

exports.deleteStudentByRollNumber = async (req, res) => {
  try {
    const { rollNumber } = req.params;
    if (!rollNumber) {
      return res.status(400).json({ message: "Roll number is required" });
    }

    const student = await Student.findOneAndDelete({ rollNo: rollNumber });
    // delete fee
    await Fee.deleteMany({ studentRollNo: rollNumber });
    // delete attendance
    await Attendance.deleteMany({ rollNo: rollNumber });
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    res.status(200).json({ message: "Student deleted successfully" });
  } catch (err) {
    console.error("Error deleting student:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

// @desc    Get filtered and paginated students
exports.getFilteredStudents = async (req, res) => {
  try {
    const { batch, rollStart, rollEnd, page = 1, limit = 100 } = req.query;

    // Convert page and limit to integers
    const pageNumber = parseInt(page);
    const limitNumber = parseInt(limit);
    const skip = (pageNumber - 1) * limitNumber;

    // Build query object
    let query = {};

    // Handle batch filtering
    if (batch && batch !== "ALL") {
      query.batch = batch;
    }

    // Handle roll number range filtering
    const rollStartNum = rollStart ? parseInt(rollStart) : null;
    const rollEndNum = rollEnd ? parseInt(rollEnd) : null;

    if (rollStartNum && rollEndNum) {
      query.rollNo = { $gte: rollStartNum, $lte: rollEndNum };
    } else if (rollStartNum) {
      query.rollNo = { $gte: rollStartNum };
    } else if (rollEndNum) {
      query.rollNo = { $lte: rollEndNum };
    }

    // Get total count for pagination info
    const totalRecords = await Student.countDocuments(query);

    // Get paginated students
    const students = await Student.find(query)
      .sort({ rollNo: 1 }) // Sort by roll number ascending
      .skip(skip)
      .limit(limitNumber)
      .lean(); // Use lean for better performance

    // Calculate pagination info
    const totalPages = Math.ceil(totalRecords / limitNumber);
    const hasNext = pageNumber < totalPages;
    const hasPrev = pageNumber > 1;

    res.status(200).json({
      success: true,
      data: students,
      pagination: {
        total: totalRecords,
        page: pageNumber,
        limit: limitNumber,
        totalPages: totalPages,
        hasNext: hasNext,
        hasPrev: hasPrev,
      },
      filters: {
        batch: batch || "ALL",
        rollStart: rollStartNum,
        rollEnd: rollEndNum,
      },
    });
  } catch (err) {
    console.error("Error fetching filtered students:", err);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: err.message,
    });
  }
};

// @desc    Search students by name with pagination
exports.searchStudentsByName = async (req, res) => {
  try {
    const { name, page = 1, limit = 10 } = req.body;

    // Validate required parameter
    if (!name || name.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Name parameter is required and cannot be empty",
      });
    }

    // Convert page and limit to integers
    const pageNumber = parseInt(page);
    const limitNumber = parseInt(limit);
    const skip = (pageNumber - 1) * limitNumber;

    // Validate pagination parameters
    if (pageNumber < 1 || limitNumber < 1) {
      return res.status(400).json({
        success: false,
        message: "Page and limit must be positive integers",
      });
    }

    // Build query with case-insensitive regex search
    const query = {
      name: { $regex: name.trim(), $options: "i" },
    };

    // Get total count
    const totalRecords = await Student.countDocuments(query);

    // Get paginated results
    const students = await Student.find(query)
      .sort({ rollNo: 1 })
      .skip(skip)
      .limit(limitNumber)
      .lean();

    // Calculate pagination info
    const totalPages = Math.ceil(totalRecords / limitNumber);

    res.status(200).json({
      success: true,
      data: students,
      pagination: {
        total: totalRecords,
        page: pageNumber,
        limit: limitNumber,
        totalPages: totalPages,
        hasNext: pageNumber < totalPages,
        hasPrev: pageNumber > 1,
      },
      searchTerm: name.trim(),
    });
  } catch (err) {
    console.error("Error searching students by name:", err);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: err.message,
    });
  }
};

// @desc    Search students by father's name with pagination
exports.searchStudentsByFatherName = async (req, res) => {
  try {
    const { fatherName, page = 1, limit = 10 } = req.body;

    // Validate required parameter
    if (!fatherName || fatherName.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "fatherName parameter is required and cannot be empty",
      });
    }

    // Convert page and limit to integers
    const pageNumber = parseInt(page);
    const limitNumber = parseInt(limit);
    const skip = (pageNumber - 1) * limitNumber;

    // Validate pagination parameters
    if (pageNumber < 1 || limitNumber < 1) {
      return res.status(400).json({
        success: false,
        message: "Page and limit must be positive integers",
      });
    }

    // Build query with case-insensitive regex search
    const query = {
      "parent.fatherName": { $regex: fatherName.trim(), $options: "i" },
    };

    // Get total count
    const totalRecords = await Student.countDocuments(query);

    // Get paginated results
    const students = await Student.find(query)
      .sort({ rollNo: 1 })
      .skip(skip)
      .limit(limitNumber)
      .lean();

    // Calculate pagination info
    const totalPages = Math.ceil(totalRecords / limitNumber);

    res.status(200).json({
      success: true,
      data: students,
      pagination: {
        total: totalRecords,
        page: pageNumber,
        limit: limitNumber,
        totalPages: totalPages,
        hasNext: pageNumber < totalPages,
        hasPrev: pageNumber > 1,
      },
      searchTerm: fatherName.trim(),
    });
  } catch (err) {
    console.error("Error searching students by father name:", err);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: err.message,
    });
  }
};

// @desc    Search students by parent contact with pagination
exports.searchStudentsByParentContact = async (req, res) => {
  try {
    const { parentContact, page = 1, limit = 10 } = req.body;

    // Validate required parameter
    if (!parentContact || parentContact.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "parentContact parameter is required and cannot be empty",
      });
    }

    // Convert page and limit to integers
    const pageNumber = parseInt(page);
    const limitNumber = parseInt(limit);
    const skip = (pageNumber - 1) * limitNumber;

    // Validate pagination parameters
    if (pageNumber < 1 || limitNumber < 1) {
      return res.status(400).json({
        success: false,
        message: "Page and limit must be positive integers",
      });
    }

    // Build query with exact match or partial match for contact
    const query = {
      "parent.parentContact": { $regex: parentContact.trim(), $options: "i" },
    };

    // Get total count
    const totalRecords = await Student.countDocuments(query);

    // Get paginated results
    const students = await Student.find(query)
      .sort({ rollNo: 1 })
      .skip(skip)
      .limit(limitNumber)
      .lean();

    // Calculate pagination info
    const totalPages = Math.ceil(totalRecords / limitNumber);

    res.status(200).json({
      success: true,
      data: students,
      pagination: {
        total: totalRecords,
        page: pageNumber,
        limit: limitNumber,
        totalPages: totalPages,
        hasNext: pageNumber < totalPages,
        hasPrev: pageNumber > 1,
      },
      searchTerm: parentContact.trim(),
    });
  } catch (err) {
    console.error("Error searching students by parent contact:", err);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: err.message,
    });
  }
};

exports.updateStudentImageAndName = async (req, res) => {
  try {
    const { rollNo, name } = req.body;

    if (!rollNo) {
      return res.status(400).json({
        success: false,
        message: `Roll Number Not Provided or Invalid`,
      });
    }
    if (!name) {
      return res.status(400).json({
        success: false,
        message: `Name Not Provided or Invalid`,
      });
    }

    const student = await Student.findOne({ rollNo: Number(rollNo) });

    if (!student) {
      return res.status(400).json({
        success: false,
        message: `No Student Found With this roll number`,
      });
    }

    if (req.file) {
      // update image and name
      const fileBuffer = req.file.buffer;
      const fileName = Date.now() + "-" + req.file.originalname;
      const mimeType = req.file.mimetype;

      const fileUrl = await uploadFileToS3Bucket(
        fileBuffer,
        fileName,
        mimeType,
      );

      const oldId = student?.image?.public_id;

      student.image = fileUrl;
      student.name = name;
      if (!Number(student.formNumber)) {
        student.formNumber = `${rollNo}${new Date().getTime()}`;
      }
      await student.save();
      // delete the old image from bucket
      if (oldId) {
        try {
          await deleteFileFromS3Bucket(oldId);
        } catch (error) {
          return res.status(200).json({
            success: true,
            message: "Student Details Updated, failed to delete old image",
            data: student,
          });
        }
      }

      return res.status(200).json({
        success: true,
        message: "Student Image and name Updated",
        data: student,
      });
    } else {
      // update name only
      student.name = name;
      if (!Number(student.formNumber)) {
        student.formNumber = `${rollNo}${new Date().getTime()}`;
      }
      await student.save();
      return res.status(200).json({
        success: true,
        message: "Student name Updated",
        data: student,
      });
    }
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Something went wrong: while updating student image",
      error: error?.message || undefined,
    });
  }
};
exports.updateStudentCenter = async (req, res) => {
  try {
    const { rollNo, centerAddress, city } = req.body;

    if (!rollNo) {
      return res.status(400).json({
        success: false,
        message: `Roll Number Not Provided or Invalid`,
      });
    }
    if (!centerAddress) {
      return res.status(400).json({
        success: false,
        message: `Name Not Provided or Invalid`,
      });
    }

    const student = await Student.findOne({ rollNo: Number(rollNo) });

    if (!student) {
      return res.status(400).json({
        success: false,
        message: `No Student Found With this roll number`,
      });
    }

    student.examCenter.address = centerAddress;
    student.examCenter.city = city;

    if (!Number(student.formNumber)) {
      student.formNumber = `${rollNo}${new Date().getTime()}`;
      await student.save();
      return res.status(200).json({
        success: true,
        message: "Student Center Updated Successfully",
      });
    }

    await AdmissionRequests.findOneAndUpdate(
      {
        formNumber: student.formNumber,
      },
      {
        $set: {
          "examCenter.address": centerAddress,
          "student.examCenter.city": centerAddress
            .toLowerCase()
            .includes("/patna/")
            ? "patna"
            : "kota",
        },
      },
    );

    await student.save();
    return res.status(200).json({
      success: true,
      message: "Student Center Updated Successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Something went wrong: while updating student image",
      error: error?.message || undefined,
    });
  }
};

exports.getBulkIdCardsBySessionYear = async (req, res) => {
  try {
    const { sessionYear } = req.params;
    const { cards } = req.body;
    const { page = 1, limit = 10 } = req.query;
    let CARDS = cards;
    if (!sessionYear) {
      return res.status(400).json({
        success: false,
        message: "Invalid session year",
      });
    }

    console.log(CARDS);

    if (!cards) {
      return res.status(400).json({
        success: false,
        message: `invalid cards`,
      });
    }

    if (!CARDS.course) {
      return res.status(400).json({
        success: false,
        message: `invalid course`,
      });
    }

    const PAGE = parseInt(page);
    const LIMIT = parseInt(limit);

    if (isNaN(PAGE) || isNaN(LIMIT)) {
      return res.status(400).json({
        success: false,
        message: "Invalid page or limit",
      });
    }

    const matchStage = {
      sessionYear,
      $expr: {
        $gte: ["$paidAmount", { $multiply: ["$finalFees", 0.5] }],
      },
    };

    let cardMatch = {
      "student.status": "ACTIVE",
      "student.course": CARDS?.course,
    };
    if (CARDS?.printStatus && CARDS?.printStatus === "PRINTED") {
      cardMatch["student.idCard"] = true;
    } else if (CARDS?.printStatus && CARDS?.printStatus === "NOT_PRINTED") {
      cardMatch["student.idCard"] = false;
    }
    if (CARDS.batch && CARDS.batch.trim() !== "" && CARDS.batch !== "all") {
      cardMatch["student.batch"] = CARDS.batch.trim().toUpperCase();
    }

    // console.log(cardMatch);

    // console.log(cardMatch);

    // ✅ COUNT ONLY ELIGIBLE STUDENTS
    // const totalEligible = await Fee.countDocuments(matchStage);

    // console.dir(matchStage);

    const studentsWith50PercentFees = await Fee.aggregate([
      { $match: matchStage },

      {
        $lookup: {
          from: "students",
          localField: "studentRollNo",
          foreignField: "rollNo",
          as: "student",
        },
      },
      { $unwind: "$student" },

      // Optional safety filter
      {
        $match: cardMatch,
      },

      { $sort: { "student.rollNo": 1 } },

      { $skip: (PAGE - 1) * LIMIT },
      { $limit: LIMIT },

      {
        $project: {
          _id: 0,
          student: 1,
          paidAmount: 1,
          finalFees: 1,
          pendingAmount: 1,
          status: 1,
        },
      },
    ]);

    const CHARS = [
      "A",
      "B",
      "C",
      "D",
      "E",
      "F",
      "G",
      "H",
      "I",
      "J",
      "K",
      "L",
      "M",
      "N",
      "O",
      "P",
      "Q",
      "R",
      "S",
      "T",
      "U",
      "V",
      "W",
      "X",
      "Y",
      "Z",
    ];

    for (const item of studentsWith50PercentFees) {
      const student = item.student;
      let rollNoPrefix = "";
      let PHASE = "";

      if (!student.course) {
        rollNoPrefix = "";
        PHASE = "";
      } else {
        const STUDENTS = await Student.countDocuments({
          sessionYear: student.sessionYear,
          course: student.course,
          rollNo: { $lte: student.rollNo },
        });

        const BATCH_POS = await Student.countDocuments({
          sessionYear: student.sessionYear,
          batch: student.batch,
          rollNo: { $lte: student.rollNo },
        });

        if (STUDENTS > 0) {
          PHASE = student.batch.charAt(student.batch.length - 1);

          if (BATCH_POS <= 90) {
            rollNoPrefix = `${CHARS[0]}${
              BATCH_POS < 10 ? `0${BATCH_POS}` : BATCH_POS
            }`;
          } else {
            rollNoPrefix = `${CHARS[1]}${BATCH_POS - 90}`;
          }
        }
      }

      // ✅ attach to student object
      item.student.rollNoPrefix = rollNoPrefix;
      item.student.phase = PHASE;
    }

    const totalCountAgg = await Fee.aggregate([
      { $match: matchStage },
      {
        $lookup: {
          from: "students",
          localField: "studentRollNo",
          foreignField: "rollNo",
          as: "student",
        },
      },
      { $unwind: "$student" },
      { $match: cardMatch },
      { $count: "total" },
    ]);

    const TOTAL = totalCountAgg[0]?.total || 0;

    return res.status(200).json({
      success: true,
      data: {
        students: studentsWith50PercentFees,
        pagination: {
          totalStudents: TOTAL,
          totalPages: Math.ceil(TOTAL / LIMIT),
          currentPage: PAGE,
        },
      },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Error while getting ID cards",
      error: error.message,
    });
  }
};

exports.exportBulkIdCardsExcel = async (req, res) => {
  try {
    const { sessionYear } = req.params;
    const { cards } = req.body;

    if (!sessionYear) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid session year" });
    }

    if (!cards || !cards.course) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid cards or course" });
    }

    /* ===============================
       MATCH CONDITIONS
    =============================== */
    const matchStage = {
      sessionYear,
      $expr: {
        $gte: ["$paidAmount", { $multiply: ["$finalFees", 0.5] }],
      },
    };

    let cardMatch = {
      "student.status": "ACTIVE",
      "student.course": cards.course,
    };

    if (cards.printStatus === "PRINTED") {
      cardMatch["student.idCard"] = true;
    } else if (cards.printStatus === "NOT_PRINTED") {
      cardMatch["student.idCard"] = false;
    }

    if (cards.batch && cards.batch.trim() !== "" && cards.batch !== "all") {
      cardMatch["student.batch"] = cards.batch.trim().toUpperCase();
    }

    /* ===============================
       FETCH DATA
    =============================== */
    const students = await Fee.aggregate([
      { $match: matchStage },
      {
        $lookup: {
          from: "students",
          localField: "studentRollNo",
          foreignField: "rollNo",
          as: "student",
        },
      },
      { $unwind: "$student" },
      { $match: cardMatch },
      { $sort: { "student.rollNo": 1 } },
      {
        $project: {
          _id: 0,
          rollNo: "$student.rollNo",
          name: "$student.name",
          course: "$student.course",
          idCard: "$student.idCard",
          batch: "$student.batch",
          mobileNumber: "$student.mobileNumber",
          fatherName: "$student.parent.fatherName",
          currentAddress: "$student.currentAddress",
          permanentAddress: "$student.permanentAddress",
          finalFees: 1,
          paidAmount: 1,
          pendingAmount: 1,
        },
      },
    ]);

    /* ===============================
       EXCEL GENERATION
    =============================== */
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("ID Cards");

    sheet.columns = [
      { header: "Roll No", key: "rollNo", width: 12 },
      { header: "Name", key: "name", width: 25 },
      { header: "Course", key: "course", width: 15 },
      { header: "ID Card Printed", key: "idCard", width: 18 },
      { header: "Contact No.", key: "mobileNumber", width: 18 },
      { header: "Batch", key: "batch", width: 12 },
      { header: "Roll No Suffix", key: "rollNoSuffix", width: 18 },
      { header: "Father Name", key: "fatherName", width: 25 },
      { header: "Current Address", key: "currentAddress", width: 30 },
      { header: "Permanent Address", key: "permanentAddress", width: 30 },
      { header: "Final Fees", key: "finalFees", width: 15 },
      { header: "Pending Amount", key: "pendingAmount", width: 18 },
      { header: "Paid Amount", key: "paidAmount", width: 15 },
    ];

    students.forEach((s) => {
      // console.log(s);

      sheet.addRow({
        rollNo: s.rollNo,
        name: s.name,
        course: s.course,
        idCard: s.idCard ? "YES" : "NO",
        mobileNumber: s.mobileNumber,
        batch: s.batch,
        rollNoSuffix: s?.rollNoSuffix ?? "", // optional: compute if needed later
        fatherName: s?.fatherName,
        currentAddress: s.currentAddress,
        permanentAddress: s.permanentAddress,
        finalFees: s.finalFees,
        pendingAmount: s.pendingAmount,
        paidAmount: s.paidAmount,
      });
    });

    sheet.getRow(1).font = { bold: true };

    /* ===============================
       RESPONSE
    =============================== */
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=ID_CARDS_${sessionYear}.xlsx`,
    );

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Error generating Excel file",
      error: error.message,
    });
  }
};
