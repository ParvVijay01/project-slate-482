// controllers/batchController.js
const { default: mongoose } = require("mongoose");
const Batch = require("../models/Batch");
const Student = require("../models/Student");
const AdmissionCancellations = require("../models/AdmissionCancellations");
const { getMySuffixChar } = require("../helper/batchsuffixmapper");
const Fee = require("../models/Fee");
const Phases = require("../models/Phases");
const AdmissionRequests = require("../models/AdmissionRequests");
const WebsiteSetting = require("../models/WebsiteSetting");
const SessionDatabaseManager = require("../models/SessionDatabaseManager");

const VALID_MEDIUMS = ["ENGLISH", "HINDI", "COMBINED"];
const VALID_GENDERS = ["MALE", "FEMALE", "COMBINED"];

// @desc    Create a new batch
exports.createBatch = async (req, res) => {
  try {
    const {
      name,
      capacity,
      timing,
      isAdmissionOpen,
      medium,
      gender,
      startDate,
      endDate,
      feeDueDateMaxLimit,
      priority,
      class: className,
    } = req.body;

    // basic validation
    if (!name || !className || !startDate || !endDate || !feeDueDateMaxLimit) {
      return res.status(400).json({
        message:
          "name/class/startDate/feeDueDateMaxLimit/endDate are required.",
      });
    }

    // checking capacity and priority
    const CAPACITY = Number(capacity);
    const PRIORITY = Number(priority);

    if (isNaN(CAPACITY) || isNaN(PRIORITY)) {
      return res.status(400).json({
        success: false,
        message: `invalid capacity/priority`,
      });
    }

    // checking dates
    const START_DATE = new Date(startDate);
    const END_DATE = new Date(endDate);
    const FEE_DUE_DATE = new Date(feeDueDateMaxLimit);

    if (
      isNaN(START_DATE.getTime()) ||
      isNaN(END_DATE.getTime()) ||
      isNaN(FEE_DUE_DATE.getTime())
    ) {
      return res.status(400).json({
        success: false,
        message: `invalid dates`,
      });
    }
    if (
      medium !== undefined &&
      !VALID_MEDIUMS.includes(medium?.toUpperCase())
    ) {
      // medium validation
      return res.status(400).json({
        message: `medium must be one of: ${VALID_MEDIUMS.join(", ")}.`,
      });
    }

    // gender validation
    if (
      gender !== undefined &&
      !VALID_GENDERS.includes(gender?.toUpperCase())
    ) {
      return res.status(400).json({
        message: `gender must be one of: ${VALID_GENDERS.join(", ")}.`,
      });
    }

    // name duplicacy check
    const existing = await Batch.findOne({
      name: name.trim().toLowerCase(),
      class: className,
      startDate,
    });

    if (existing) {
      return res.status(409).json({
        message: "Batch with same name/class/startDate already exists.",
      });
    }

    const batch = await Batch.create({
      name,
      class: className,
      startDate: START_DATE,
      endDate: END_DATE,
      feeDueDateMaxLimit: FEE_DUE_DATE,
      priority: priority,
      ...(medium !== undefined && { medium: medium.toUpperCase() }),
      ...(gender !== undefined && { gender: gender.toUpperCase() }),
      ...(capacity !== undefined && { capacity }),
      ...(timing !== undefined && { timing }),
      ...(isAdmissionOpen !== undefined && { isAdmissionOpen }),
    });

    res.status(201).json({ message: "Batch created", batch });
  } catch (err) {
    console.error("Error creating batch:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};

// @desc    Get all batches
exports.getAllBatches = async (req, res) => {
  try {
    const batches = await Batch.find().sort({ startDate: -1 });
    res.status(200).json(batches);
  } catch (err) {
    console.error("Error fetching batches:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};

exports.getAllBatchesName = async (req, res) => {
  try {
    const batches = await Batch.find().sort({ startDate: -1 });

    const BATCH_NAMES = batches.map((b) => {
      if (b.name && b.name !== "") return b.name.toUpperCase();
    });
    res.status(200).json(["ALL", ...BATCH_NAMES]);
  } catch (err) {
    console.error("Error fetching batches:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};

exports.getAllBatchesNameForBatchUpdate = async (req, res) => {
  try {
    const { course } = req.query;

    if (!course) {
      return res.status(400).json({
        message: "Course is required",
      });
    }

    let filter = {};

    if (course === "nurture") {
      filter = { name: { $regex: `^mnp`, $options: "i" } };
    } else if (course === "enthuse") {
      filter = { name: { $regex: `^mep`, $options: "i" } };
    } else if (course === "achiever") {
      filter = { name: { $regex: `^maz`, $options: "i" } };
    } else if (course === "cw-nts") {
      filter = { name: { $regex: `^cw-nts`, $options: "i" } };
    } else if (course === "study-material") {
      return res.status(400).json({
        message: "cant change batch for study material",
      });
    } else {
      return res.status(400).json({
        message: "Invalid course",
      });
    }

    const batches = await Batch.find(filter).sort({ startDate: -1 });

    const BATCH_NAMES = batches.map((b) => {
      if (b.name && b.name !== "") return b.name.toUpperCase();
    });
    return res.status(200).json(["ALL", ...BATCH_NAMES]);
  } catch (err) {
    console.error("Error fetching batches:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

// @desc    Get single batch by ID
exports.getBatchById = async (req, res) => {
  try {
    const batch = await Batch.findById(req.params.id);
    if (!batch) return res.status(404).json({ message: "Batch not found" });

    res.status(200).json(batch);
  } catch (err) {
    console.error("Error fetching batch:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};

// @desc    Update batch
// const Batch = require("../models/Batch");
// const Student = require("../models/Student");

exports.updateBatch = async (req, res) => {
  try {
    const {
      batch,
      medium,
      gender,
      capacity,
      priority,
      timing,
      isAdmissionOpen,
      startDate,
      endDate,
      feeDueDateMaxLimit,
    } = req.body;

    // validate capacity and priority
    // checking capacity and priority
    const CAPACITY = Number(capacity);
    const PRIORITY = Number(priority);

    if (isNaN(CAPACITY) || isNaN(PRIORITY)) {
      return res.status(400).json({
        success: false,
        message: `invalid capacity/priority`,
      });
    }

    // checking dates
    const START_DATE = new Date(startDate);
    const END_DATE = new Date(endDate);
    const FEE_DUE_DATE = new Date(feeDueDateMaxLimit);

    if (
      isNaN(START_DATE.getTime()) ||
      isNaN(END_DATE.getTime()) ||
      isNaN(FEE_DUE_DATE.getTime())
    ) {
      return res.status(400).json({
        success: false,
        message: `invalid dates`,
      });
    }

    // validating timing
    const TIMING = timing?.trim()?.toUpperCase();

    if (!["MORNING", "EVENING"].includes(TIMING)) {
      return res.status(400).json({
        success: false,
        message: `Invalid Timings`,
      });
    }

    if (typeof isAdmissionOpen !== "boolean") {
      return res.status(400).json({
        success: false,
        message: `Invalid Admission Open status`,
      });
    }

    const isBatch = await Batch.findById(req.params.id);
    if (!isBatch) {
      return res.status(404).json({ message: "Batch not found" });
    }

    // Validate medium if provided
    if (
      medium !== undefined &&
      !VALID_MEDIUMS.includes(medium?.toUpperCase())
    ) {
      return res.status(400).json({
        message: `medium must be one of: ${VALID_MEDIUMS.join(", ")}.`,
      });
    }

    // Validate gender if provided
    if (
      gender !== undefined &&
      !VALID_GENDERS.includes(gender?.toUpperCase())
    ) {
      return res.status(400).json({
        message: `gender must be one of: ${VALID_GENDERS.join(", ")}.`,
      });
    }

    const updatePayload = {};
    let studentUpdateResult = { modifiedCount: 0 };

    // Handle batch name rename
    if (batch !== undefined) {
      if (!batch || batch.trim().length === 0) {
        return res
          .status(400)
          .json({ message: "Please provide a valid batch name" });
      }

      const isBatchNameExists = await Batch.findOne({
        name: batch.trim().toLowerCase(),
        _id: { $ne: req.params.id },
      });
      if (isBatchNameExists) {
        return res.status(409).json({ message: "Batch name already in use" });
      }

      // const NEW_BATCH_NAME = batch.trim().toUpperCase();
      // const OLD_BATCH_NAME = isBatch.name.toUpperCase();

      // Update all students with the old batch name
      // studentUpdateResult = await Student.updateMany(
      //   { batch: OLD_BATCH_NAME },
      //   { $set: { batch: NEW_BATCH_NAME } },
      // );

      updatePayload.name = batch.trim();
    }

    if (medium !== undefined) updatePayload.medium = medium.toUpperCase();
    if (gender !== undefined) updatePayload.gender = gender.toUpperCase();

    // update values
    updatePayload.capacity = CAPACITY;
    updatePayload.priority = PRIORITY;
    updatePayload.timing = TIMING;
    updatePayload.isAdmissionOpen = isAdmissionOpen;
    updatePayload.startDate = START_DATE;
    updatePayload.endDateE = END_DATE;
    updatePayload.feeDueDateMaxLimit = FEE_DUE_DATE;

    if (Object.keys(updatePayload).length === 0) {
      return res.status(400).json({ message: "No updatable fields provided." });
    }

    const updatedBatch = await Batch.findByIdAndUpdate(
      req.params.id,
      updatePayload,
      { new: true, runValidators: true },
    );

    return res.status(200).json({
      message: "Batch updated successfully",
      batch: updatedBatch,
      studentsUpdated: studentUpdateResult.modifiedCount,
    });
  } catch (err) {
    console.error("Error updating batch:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

// @desc    Delete batch
exports.deleteBatch = async (req, res) => {
  try {
    const deleted = await Batch.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Batch not found" });

    res.status(200).json({ message: "Batch deleted successfully" });
  } catch (err) {
    console.error("Error deleting batch:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};

// @desc    Get all unique batches from student collection
exports.getAllStudentBatches = async (req, res) => {
  try {
    const batches = await Student.distinct("batch");

    // Filter out null, undefined, empty strings and "N/A"
    const filteredBatches = batches.filter(
      (batch) => batch && batch !== "" && batch.toUpperCase() !== "N/A",
    );

    // Sort alphabetically
    filteredBatches.sort();

    res.status(200).json({
      success: true,
      count: filteredBatches.length,
      batches: filteredBatches,
    });
  } catch (err) {
    console.error("Error fetching student batches:", err);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// @desc    Sync batches from Student collection to Batch collection
exports.syncBatches = async (req, res) => {
  try {
    // 1. Fetch all distinct batches from Student collection
    const studentBatches = await Student.distinct("batch");

    // Filter out null, undefined, empty strings and "N/A"
    const filteredStudentBatches = studentBatches.filter(
      (batch) => batch && batch !== "" && batch.toUpperCase() !== "N/A",
    );

    // 2. Fetch all existing batch names from Batch collection
    const existingBatches = await Batch.find({}, "name").lean();
    const existingBatchNames = existingBatches.map((batch) =>
      batch.name.toLowerCase(),
    );

    // 3. Find batches that exist in Student but not in Batch collection
    const missingBatches = filteredStudentBatches.filter(
      (studentBatch) =>
        !existingBatchNames.includes(studentBatch.toLowerCase()),
    );

    // 4. Create new Batch objects for missing batches
    const newBatches = [];
    const createdBatches = [];

    if (missingBatches.length > 0) {
      for (const batchName of missingBatches) {
        const newBatch = {
          name: batchName.toLowerCase(),
          class: "N/A", // Default class since we don't have this info from Student
          startDate: new Date(), // Default to current date
          endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // Default to 1 year from now
        };
        newBatches.push(newBatch);
      }

      // Insert all new batches
      const insertedBatches = await Batch.insertMany(newBatches);
      createdBatches.push(...insertedBatches);
    }

    res.status(200).json({
      success: true,
      message: `Batch sync completed successfully`,
      summary: {
        totalStudentBatches: filteredStudentBatches.length,
        existingBatches: existingBatchNames.length,
        newBatchesCreated: createdBatches.length,
        studentBatches: filteredStudentBatches,
        missingBatches: missingBatches,
        createdBatches: createdBatches,
      },
    });
  } catch (err) {
    console.error("Error syncing batches:", err);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: err.message,
    });
  }
};

// @desc    Sync batches from Student collection to Batch collection
exports.syncBatchesFunct = async () => {
  try {
    // 1. Fetch all distinct batches from Student collection
    const studentBatches = await Student.distinct("batch");

    // Filter out null, undefined, empty strings and "N/A"
    const filteredStudentBatches = studentBatches.filter(
      (batch) => batch && batch !== "" && batch.toUpperCase() !== "N/A",
    );

    // 2. Fetch all existing batch names from Batch collection
    const existingBatches = await Batch.find({}, "name").lean();
    const existingBatchNames = existingBatches.map((batch) =>
      batch.name.toLowerCase(),
    );

    // 3. Find batches that exist in Student but not in Batch collection
    const missingBatches = filteredStudentBatches.filter(
      (studentBatch) =>
        !existingBatchNames.includes(studentBatch.toLowerCase()),
    );

    // 4. Create new Batch objects for missing batches
    const newBatches = [];
    const createdBatches = [];

    if (missingBatches.length > 0) {
      for (const batchName of missingBatches) {
        const newBatch = {
          name: batchName.toLowerCase(),
          class: "N/A", // Default class since we don't have this info from Student
          startDate: new Date(), // Default to current date
          endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // Default to 1 year from now
        };
        newBatches.push(newBatch);
      }

      // Insert all new batches
      const insertedBatches = await Batch.insertMany(newBatches);
      createdBatches.push(...insertedBatches);
    }

    return true;
  } catch (err) {
    console.error("Error syncing batches:", err);
    return false;
  }
};

exports.getStudentById = async (req, res) => {
  try {
    const { id } = req.params;

    const STUDENT = await Student.findById(id);

    if (!STUDENT) {
      return res.status(401).json({
        message: "student not exists",
        status: false,
      });
    }

    return res.status(201).message({
      message: "Student found",
      student: STUDENT,
      status: true,
    });
  } catch (err) {
    return res.status(500).json({
      message: "Getting error in the backend",
    });
  }
};

exports.updateBatchCapacity = async (req, res) => {
  try {
    const { batchId, capacity } = req.params;
    if (!batchId || !capacity) {
      return res.status(400).json({
        success: false,
        message: `invalid batch id or capacity number`,
      });
    }
    const isBatchExists = await Batch.findById(batchId);
    if (isBatchExists) {
      isBatchExists.capacity = Number(capacity);
      await isBatchExists.save();
      return res.status(200).json({
        success: true,
        message: `Batch capacity update:`,
        data: isBatchExists,
      });
    }

    return res.status(400).json({
      success: false,
      message: `No Batch found with this id`,
    });
  } catch (err) {}
};

exports.updateBulkTiming = async (req, res) => {
  try {
    const response = await Batch.updateMany(
      { name: { $regex: "^maz" } },
      {
        $set: {
          capacity: 1,
        },
      },
    );

    // console.log(response);

    return res.status(200).json({
      success: true,
      message: "Batches updated",
      data: response,
    });
  } catch (error) {
    // console.log(error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong: Unable to update batch details",
      error: error?.message || undefined,
    });
  }
};

exports.updateStudentBatchesByRollNoRange = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const { rollNoStart, rollNoEnd, batchName } = req.body;
    // console.log(!batchName);

    if (!rollNoStart || !rollNoEnd) {
      throw new Error("Invalid roll Numbers");
    }

    if (!batchName) {
      throw new Error("Invalid batch name");
    }

    const START = Number(rollNoStart);
    const END = Number(rollNoEnd);

    const BATCH = await Batch.findOne({ name: batchName });
    if (!BATCH) {
      throw new Error("Invalid not exists name");
    }

    const students = await Student.updateMany(
      {
        rollNo: { $gte: START, $lte: END },
      },
      {
        $set: {
          batch: batchName?.toUpperCase(),
        },
      },
    );

    await session.commitTransaction();
    return res.status(200).json({
      success: true,
      message: `Batch updated`,
      date: students,
    });
  } catch (error) {
    console.log(error);
    await session.abortTransaction();
    res.status(500).json({
      success: false,
      message: "Error While! updating batches ",
      error: error.message,
    });
  } finally {
    await session.endSession();
  }
};

exports.updateStudentBatchesByBatchName = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const { oldBatch, batchName } = req.body;
    if (!oldBatch) {
      throw new Error("Invalid roll Numbers");
    }

    if (!batchName) {
      throw new Error("Invalid batch name");
    }

    const BATCH = await Batch.findOne({ name: batchName });
    if (!BATCH) {
      throw new Error("Invalid batch name ? batch not exists");
    }

    const students = await Student.updateMany(
      {
        batch: oldBatch.toUpperCase(),
      },
      {
        $set: {
          batch: batchName?.toUpperCase(),
        },
      },
    );

    await session.commitTransaction();

    return res.status(200).json({
      success: true,
      message: `Batch updated`,
      date: students,
    });
  } catch (error) {
    console.log(error);
    await session.abortTransaction();
    res.status(500).json({
      success: false,
      message: "Error While! updating batches ",
      error: error.message,
    });
  } finally {
    await session.endSession();
  }
};

exports.updateNewValues = async (req, res) => {
  try {
    const batches = await Batch.updateMany(
      {},
      { $set: { feeDueDateMaxLimit: new Date(), machine_code: 1 } },
    );

    const P = await Phases.findOne({});

    if (!P) {
      return res.status(400).json({
        success: false,
        message: `No Phase Found`,
      });
    }

    const admission_forms = await AdmissionRequests.updateMany(
      {},
      {
        phaseid: P._id,
        batchTiming: "morning",
        one_time_pay_discount: {
          approver: "",
          amount: 0,
        },
      },
    );

    const fees = await Fee.updateMany(
      {},
      {
        $set: {
          cwsat: {
            rollNumber: "",
            marks: 0,
            amount: 0,
          },
          one_time_pay_discount: {
            approver: "-",
            amount: 0,
          },
          other_discount: {
            approver: "-",
            amount: 0,
            reason: "-",
            references: "-",
          },
        },
      },
    );

    const web_settings = await WebsiteSetting.updateMany(
      {},
      {
        $set: {
          cwsat_discounts: [
            {
              percentage: 90,
              amount: 8000,
            },
            {
              percentage: 80,
              amount: 6000,
            },
            {
              percentage: 70,
              amount: 5000,
            },
            {
              percentage: 60,
              amount: 4000,
            },
          ],
        },
      },
    );

    const S_DB = await SessionDatabaseManager.findOneAndUpdate(
      {},
      {
        one_time_pay: 5000,
        reg_time_pay: 25000,
      },
    );
    // await batches.save();

    return res.status(200).json({
      success: true,
      message: "Batch Default status updated",
      data: { batches, fees, admission_forms, web_settings },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Updatating a default strength ",
      error: error.message,
    });
  }
};

exports.updateBatchStrength = async (req, res) => {
  try {
    const { batch_name, sessionYear } = req.body;

    if (!batch_name || !sessionYear) {
      return res.status(400).json({
        success: false,
        message: "Invalid batch name or session year",
      });
    }

    const BATCH_NAME = batch_name.trim().toUpperCase();

    const [studentCount, cancellationCount, batch] = await Promise.all([
      Student.countDocuments({
        batch: BATCH_NAME,
        sessionYear,
      }),

      AdmissionCancellations.countDocuments({
        batch: BATCH_NAME,
        sessionYear,
      }),

      Batch.findOne({
        name: BATCH_NAME.toLowerCase(),
      }),
    ]);

    if (!batch) {
      return res.status(404).json({
        success: false,
        message: "Batch not found",
      });
    }

    const totalStudents = studentCount + cancellationCount;

    batch.currentStrength = totalStudents;

    await batch.save();

    return res.status(200).json({
      success: true,
      message: "Batch strength updated",
      data: {
        totalStudents,
        studentCount,
        cancellationCount,
      },
    });
  } catch (error) {
    console.log(error);

    return res.status(500).json({
      success: false,
      message: "Error while updating batch strength",
      error: error.message,
    });
  }
};

exports.updatePerstudentRollNoSuffix = async (req, res) => {
  try {
    const { batch, sessionYear } = req.body;

    // validate input
    if (!batch || !sessionYear) {
      return res.status(400).json({
        success: false,
        message: "Invalid batch/session year",
      });
    }

    // check batch exists
    const BATCH = await Batch.findOne({
      name: batch.toLowerCase(),
    });

    if (!BATCH) {
      return res.status(404).json({
        success: false,
        message: "No Batch Found",
      });
    }

    // get students
    const STUDENTS = await Student.find({
      batch: batch.toUpperCase(),
      sessionYear,
    }).sort({ createdAt: 1 });

    if (!Array.isArray(STUDENTS) || STUDENTS.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No students found",
      });
    }

    // assign suffix
    STUDENTS.forEach((student, index) => {
      // console.log(index);

      const suffix = getMySuffixChar((index + 1) / 90, index + 1);

      student.rollNoSuffix = suffix;
      student.formNumber = student.formNumber ?? new Date().getTime();
    });

    // bulk save
    await Student.bulkSave(STUDENTS);

    return res.status(200).json({
      success: true,
      message: "Roll number suffix updated successfully",
      totalStudents: STUDENTS.length,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Error while updating roll number suffix",
      error: error.message,
    });
  }
};
