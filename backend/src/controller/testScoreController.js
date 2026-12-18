const { default: mongoose } = require("mongoose");
const { parseDate, parseDateRange } = require("../helper/RollNumber");
const TestScore = require("../models/TestScore");
const Test = require("../models/Test");
const StudentResponse = require("../models/StudentResponse");
const { sendTextMessage } = require("../helper/textMessage");
const { TEMPLATE_IDS } = require("../helper/template_ids");
const TestServiceTracker = require("../models/TestServiceTracker");
const Student = require("../models/Student");

exports.createTestScore = async (req, res) => {
  try {
    const {
      rollNumber,
      // student,
      // father,
      // batch,
      subjects,
      questionMarkings,
      percentile,
      total,
      rank,
      date,
      name,
    } = req.body;

    // Basic validation
    if (!rollNumber || typeof rollNumber !== "number") {
      return res
        .status(400)
        .json({ message: "rollNumber is required and must be a number" });
    }

    const STUDENT = await Student.findOne({
      rollNo: rollNumber,
    });

    if (!STUDENT) {
      return res.status(404).json({
        success: false,
        message: "Student Not Found",
      });
    }

    // if (!batch || typeof batch !== "string") {
    //   return res
    //     .status(400)
    //     .json({ message: "batch is required and must be a string" });
    // }

    if (!subjects || !Array.isArray(subjects) || subjects.length === 0) {
      return res
        .status(400)
        .json({ message: "At least one subject is required" });
    }
    if (
      !questionMarkings ||
      !Array.isArray(questionMarkings) ||
      questionMarkings.length === 0
    ) {
      return res
        .status(400)
        .json({ message: "At least one subject is required" });
    }

    // Validate subjects array
    for (let sub of subjects) {
      if (!sub.name || typeof sub.name !== "string") {
        return res
          .status(400)
          .json({ message: "Each subject must have a valid name" });
      }
      if (typeof sub.marks !== "number") {
        return res
          .status(400)
          .json({ message: "Each subject must have marks as a number" });
      }
    }

    // Auto-calc total if not provided
    // const calculatedTotal = subjects.reduce((sum, sub) => sum + sub.marks, 0);
    // const finalTotal = total ?? calculatedTotal;

    const newScore = await TestScore.create({
      rollNumber,
      student: STUDENT.name,
      father: STUDENT.parent.fatherName,
      batch: STUDENT.batch,
      subjects,
      percentile,
      questionMarkings,
      total,
      rank,
      date: parseDate(date) || new Date(),
      name,
    });

    res.status(201).json(newScore);
  } catch (err) {
    res
      .status(500)
      .json({ message: "Error creating test score", error: err.message });
  }
};

// Get all test scores
exports.getAllTestScores = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1; // Default to page 1
    const limit = parseInt(req.query.limit) || 10; // Default to 10 items per page
    const skip = (page - 1) * limit;

    const total = await TestScore.countDocuments();
    const scores = await TestScore.find()
      .populate("batch")
      .skip(skip)
      .limit(limit);

    res.status(200).json({
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalItems: total,
      itemsPerPage: limit,
      data: scores,
    });
  } catch (err) {
    res.status(500).json({
      message: "Error fetching test scores",
      error: err.message,
    });
  }
};

// Get single test score by ID
exports.getTestScoreById = async (req, res) => {
  try {
    const score = await TestScore.findById(req.params.id).populate("batch");
    if (!score) return res.status(404).json({ message: "Score not found" });
    res.status(200).json(score);
  } catch (err) {
    res
      .status(500)
      .json({ message: "Error fetching score", error: err.message });
  }
};

// Get all scores by student name
exports.getScoresByStudent = async (req, res) => {
  try {
    const studentName = req.params.student.toLowerCase().trim();
    const scores = await TestScore.find({ student: studentName }).populate(
      "batch",
    );
    res.status(200).json(scores);
  } catch (err) {
    res
      .status(500)
      .json({ message: "Error fetching scores", error: err.message });
  }
};

// Update a test score
exports.updateTestScore = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = {};

    // Validate ID
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Test score ID is required",
      });
    }

    // Validate request body is not empty
    if (!req.body || Object.keys(req.body).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No update data provided",
      });
    }

    // Validate and process rollNumber
    if (req.body.rollNumber !== undefined) {
      if (typeof req.body.rollNumber !== "number") {
        return res.status(400).json({
          success: false,
          message: "rollNumber must be a number",
        });
      }
      updateData.rollNumber = req.body.rollNumber;
    }

    // Validate and process student (lowercase, trim handled by schema)
    if (req.body.student !== undefined) {
      if (typeof req.body.student !== "string" || !req.body.student.trim()) {
        return res.status(400).json({
          success: false,
          message: "student must be a non-empty string",
        });
      }
      updateData.student = req.body.student;
    }

    // Validate and process father (lowercase, trim handled by schema)
    if (req.body.father !== undefined) {
      if (typeof req.body.father !== "string") {
        return res.status(400).json({
          success: false,
          message: "father must be a string",
        });
      }
      updateData.father = req.body.father;
    }

    // Validate and process batch (lowercase, trim handled by schema)
    if (req.body.batch !== undefined) {
      if (typeof req.body.batch !== "string" || !req.body.batch.trim()) {
        return res.status(400).json({
          success: false,
          message: "batch must be a non-empty string",
        });
      }
      updateData.batch = req.body.batch;
    }

    // Validate and process subjects
    if (req.body.subjects !== undefined) {
      if (!Array.isArray(req.body.subjects) || req.body.subjects.length === 0) {
        return res.status(400).json({
          success: false,
          message: "subjects must be a non-empty array",
        });
      }

      // Validate each subject
      for (let sub of req.body.subjects) {
        if (!sub.name || typeof sub.name !== "string") {
          return res.status(400).json({
            success: false,
            message: "Each subject must have a valid name (string)",
          });
        }
        if (typeof sub.marks !== "number") {
          return res.status(400).json({
            success: false,
            message: "Each subject must have marks as a number",
          });
        }
      }

      updateData.subjects = req.body.subjects;

      // Auto-recalculate total if subjects are updated
      updateData.total = req.body.subjects.reduce(
        (sum, subject) => sum + subject.marks,
        0,
      );
    }

    // Validate and process percentile
    if (req.body.percentile !== undefined) {
      if (typeof req.body.percentile !== "number") {
        return res.status(400).json({
          success: false,
          message: "percentile must be a number",
        });
      }
      updateData.percentile = req.body.percentile;
    }

    // Validate and process total (only if subjects not provided)
    if (req.body.total !== undefined && req.body.subjects === undefined) {
      if (typeof req.body.total !== "number") {
        return res.status(400).json({
          success: false,
          message: "total must be a number",
        });
      }
      updateData.total = req.body.total;
    }

    // Validate and process rank
    if (req.body.rank !== undefined) {
      if (typeof req.body.rank !== "number") {
        return res.status(400).json({
          success: false,
          message: "rank must be a number",
        });
      }
      updateData.rank = req.body.rank;
    }

    // Validate and process date
    if (req.body.date !== undefined) {
      const dateValue = new Date(req.body.date);
      if (isNaN(dateValue.getTime())) {
        return res.status(400).json({
          success: false,
          message: "date must be a valid date",
        });
      }
      updateData.date = dateValue;
    }

    // Validate and process name (test name - lowercase, trim handled by schema)
    if (req.body.name !== undefined) {
      if (typeof req.body.name !== "string") {
        return res.status(400).json({
          success: false,
          message: "name must be a string",
        });
      }
      updateData.name = req.body.name;
    }

    // Perform the update
    const updated = await TestScore.findByIdAndUpdate(id, updateData, {
      new: true, // Return the updated document
      runValidators: true, // Run schema validators
    });

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "Test score not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Test score updated successfully",
      data: updated,
    });
  } catch (err) {
    console.error("Error updating test score:", err);
    res.status(500).json({
      success: false,
      message: "Error updating score",
      error: err.message,
    });
  }
};

// Delete a test score
exports.deleteTestScore = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate ID
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Test score ID is required",
      });
    }

    // Find and delete the test score
    const deleted = await TestScore.findByIdAndDelete(id);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Test score not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Test score deleted successfully",
      data: deleted, // Return the deleted document for reference
    });
  } catch (err) {
    console.error("Error deleting test score:", err);
    res.status(500).json({
      success: false,
      message: "Error deleting score",
      error: err.message,
    });
  }
};

exports.searchTestScore = async (req, res) => {
  try {
    const { query } = req.query;
    if (!query) {
      return res.status(400).json({ message: "Search query is required" });
    }

    const regex = new RegExp(query, "i");
    const orConditions = [{ student: regex }, { batch: regex }];
    // Only add rollNumber if query is a valid number
    if (!isNaN(query)) {
      orConditions.push({ rollNumber: Number(query) });
    }
    // For date, try to match if query is a valid date string
    const dateQuery = new Date(query);
    if (!isNaN(dateQuery.getTime())) {
      // Search for exact date (ignoring time)
      const start = new Date(dateQuery.setHours(0, 0, 0, 0));
      const end = new Date(dateQuery.setHours(23, 59, 59, 999));
      orConditions.push({ date: { $gte: start, $lte: end } });
    }
    const scores = await TestScore.find({ $or: orConditions });
    if (scores.length === 0) {
      return res.status(404).json({ message: "No test scores found" });
    }
    res.status(200).json(scores);
  } catch (err) {
    console.error("Error searching test scores:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};

exports.getNumberOfStudentsAttendedTheTest = async (req, res) => {
  try {
    const { testName, date } = req.query;
    // console.log("testName:", testName, "date:", date);

    if (!testName || !date) {
      return res.status(400).json({
        message: "testName and date query parameters are required",
      });
    }

    const range = parseDateRange(date);
    if (!range) {
      return res.status(400).json({ message: "Invalid date format" });
    }

    const count = await TestScore.countDocuments({
      name: testName.toLowerCase().trim(),
      date: { $gte: range.startOfDay, $lte: range.endOfDay },
    });

    res.status(200).json({ numberOfStudents: count });
  } catch (err) {
    res.status(500).json({
      message: "Error fetching number of students",
      error: err.message,
    });
  }
};

exports.getAllTestScoresByRollNumber = async (req, res) => {
  try {
    const rollNumber = parseInt(req.params.rollNumber, 10);

    if (isNaN(rollNumber)) {
      return res
        .status(400)
        .json({ message: "Roll number must be a valid number" });
    }

    const scores = await TestScore.find({ rollNumber }).sort({
      date: 1,
    });

    if (!scores || scores.length === 0) {
      return res
        .status(404)
        .json({ message: "No scores found for this roll number" });
    }

    res.status(200).json(scores);
  } catch (err) {
    res.status(500).json({
      message: "Error fetching scores by roll number",
      error: err.message,
    });
  }
};

// @desc    Get all distinct test names with count (paginated)
exports.getDistinctTestNames = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Validate pagination parameters
    if (page < 1 || limit < 1) {
      return res.status(400).json({
        success: false,
        message: "Page and limit must be positive integers",
      });
    }

    // Use aggregation to get distinct test names and their counts
    const testStats = await TestScore.aggregate([
      {
        $match: {
          name: { $exists: true, $ne: null, $ne: "" },
        },
      },
      {
        $group: {
          _id: "$name",
          totalTests: { $sum: 1 },
          latestDate: { $max: "$date" }, // get the most recent test date
        },
      },
      {
        $project: {
          _id: 0,
          testName: "$_id",
          totalTests: 1,
          date: "$latestDate",
        },
      },
      {
        $sort: { date: -1 },
      },
    ]);

    // Calculate total distinct test names
    const totalDistinctTests = testStats.length;
    const totalPages = Math.ceil(totalDistinctTests / limit);

    // Apply pagination manually after aggregation
    const paginatedTests = testStats.slice(skip, skip + limit);

    res.status(200).json({
      success: true,
      data: paginatedTests,
      pagination: {
        total: totalDistinctTests,
        page: page,
        limit: limit,
        totalPages: totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    });
  } catch (err) {
    console.error("Error fetching distinct test names:", err);
    res.status(500).json({
      success: false,
      message: "Error fetching distinct test names",
      error: err.message,
    });
  }
};

// @desc    Get all tests by name (paginated)
exports.getTestsByName = async (req, res) => {
  try {
    const { testName, page = 1, limit = 100, onlyAbsent = false } = req.body;

    // Validate required parameter
    if (!testName || testName.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "testName parameter is required and cannot be empty",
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

    // Build query with case-insensitive match
    const query = {
      name: testName.toLowerCase().trim(),
      rank: onlyAbsent ? 0 : { $gt: 0 },
    };

    // Get total count
    const totalRecords = await TestScore.countDocuments(query);

    // Get paginated results
    const tests = await TestScore.find(query)
      .sort({ date: -1, rank: 1 }) // Sort by date (newest first), then roll number
      .skip(skip)
      .limit(limitNumber)
      .lean();

    // Calculate pagination info
    const totalPages = Math.ceil(totalRecords / limitNumber);

    res.status(200).json({
      success: true,
      testName: testName.trim(),
      data: tests,
      pagination: {
        total: totalRecords,
        page: pageNumber,
        limit: limitNumber,
        totalPages: totalPages,
        hasNext: pageNumber < totalPages,
        hasPrev: pageNumber > 1,
      },
    });
  } catch (err) {
    console.error("Error fetching tests by name:", err);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: err.message,
    });
  }
};

// Delete all test reports by test name
exports.deleteTestsByName = async (req, res) => {
  try {
    const { testName } = req.body;

    // Validation
    if (!testName || typeof testName !== "string" || !testName.trim()) {
      return res.status(400).json({
        success: false,
        message: "testName is required and must be a non-empty string",
      });
    }

    // Build query with case-insensitive match
    const query = {
      name: testName.toLowerCase().trim(),
    };

    // Get count before deletion for response
    const countBeforeDelete = await TestScore.countDocuments(query);

    if (countBeforeDelete === 0) {
      return res.status(404).json({
        success: false,
        message: `No test reports found with name: ${testName.trim()}`,
      });
    }

    // Delete all matching test reports
    const result = await TestScore.deleteMany(query);

    res.status(200).json({
      success: true,
      message: `Successfully deleted all test reports for: ${testName.trim()}`,
      deletedCount: result.deletedCount,
    });
  } catch (err) {
    console.error("Error deleting tests by name:", err);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: err.message,
    });
  }
};

exports.getRankerAndStudentCountByName = async (req, res) => {
  try {
    const { testName } = req.body;
    if (!testName || testName.length == 0) {
      return res.status(401).json({
        message: "TestName must not be empty",
      });
    }

    const [TEST_BY_TEST_NAME, totalTests] = await Promise.all([
      TestScore.findOne({
        name: testName.trim().toLowerCase(),
        rank: 1,
      }),
      TestScore.countDocuments({
        name: testName.trim().toLowerCase(),
        rank: { $gt: 0 },
      }),
    ]);

    if (!TEST_BY_TEST_NAME) {
      return res.status(401).json({
        message: "No Data Found",
      });
    }

    return res.status(200).json({
      message: "Ranker found",
      numberOfRecords: totalTests || 0,
      topper: TEST_BY_TEST_NAME || "N/A",
    });
  } catch (err) {
    console.error("Error getting ranker:", err);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: err.message,
    });
  }
};

exports.searchTestScoreFromRollNo = async (req, res) => {
  try {
    const { testName, rollNo } = req.body;
    if (!testName || !rollNo) {
      return res.status(400).json({ message: "Missing required fields" });
    }
    const test = await TestScore.find({ name: testName });
    if (test.length === 0) {
      return res.status(400).json({ message: "No test found" });
    }

    const result = await TestScore.findOne({
      name: testName.trim().toLowerCase(),
      rollNumber: rollNo,
    });
    if (!result) {
      return res.status(400).json({ message: "No result found" });
    }

    return res
      .status(200)
      .json({ message: "Test score fetched successfully", data: result });
  } catch (error) {
    console.error("Error in fetching result");
    return res
      .status(500)
      .json({ message: `Error in fetching result: ${error.message}` });
  }
};

exports.deleteDetailExamAnalysisByID = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: `Invalid MongoID`,
      });
    }

    const [TEST, STUDENT_RESPONSE] = await Promise.all([
      Test.findByIdAndDelete(id),
      StudentResponse.deleteMany({
        testId: new mongoose.Types.ObjectId(String(id)),
      }),
    ]);

    return res.status(200).json({
      success: true,
      message: "Detail Analysis Deleted",
      data: {
        TEST,
        STUDENT_RESPONSE,
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Delete Bulk Analysis ",
      error: error.message,
    });
  }
};

exports.getMyDetailAnalysisByRollNumberAndTestName = async (req, res) => {
  try {
    const { testname, rollNumber } = req.body;
    const TEST_NAME = testname?.trim()?.toLowerCase();
    const ROLL_NUMBER = Number(rollNumber);

    if (!TEST_NAME || isNaN(ROLL_NUMBER)) {
      return res.status(400).json({
        success: false,
        message: `invalid roll number or test name`,
      });
    }

    const test = await Test.findOne({
      testName: TEST_NAME,
    });

    if (!test) {
      return res.status(404).json({
        success: false,
        message: "Test Not Found With This Test Name",
      });
    }

    const student_analysis = await StudentResponse.findOne({
      rollNo: ROLL_NUMBER,
      testId: test._id,
    }).lean();

    if (!student_analysis) {
      return res.status(400).json({
        success: false,
        message: `Student Analysis Not Found !!!`,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Student Analysis Found",
      data: {
        test,
        student_analysis,
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While!  ",
      error: error.message,
    });
  }
};

exports.deleteDetailExamAnalysisByIDANdRollNumber = async (req, res) => {
  try {
    const { id, rollNumber } = req.params;
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: `Invalid MongoID`,
      });
    }

    const ROLL_NUMBER = Number(rollNumber);

    if (isNaN(ROLL_NUMBER)) {
      return res.status(400).json({
        success: false,
        message: `invalid roll number`,
      });
    }

    const STUDENT_RESPONSE = await StudentResponse.deleteMany({
      testId: new mongoose.Types.ObjectId(String(id)),
      rollNo: ROLL_NUMBER,
    });

    return res.status(200).json({
      success: true,
      message: "Detail Analysis Deleted",
      data: {
        TEST,
        STUDENT_RESPONSE,
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Delete Bulk Analysis ",
      error: error.message,
    });
  }
};

exports.sendTestResultSMS = async (req, res) => {
  try {
    const { test_name } = req.body;
    const TEST_NAME = test_name?.trim()?.toLowerCase();

    if (!TEST_NAME) {
      return res.status(400).json({
        success: false,
        message: `Invalid Test Name`,
      });
    }

    const [TEST, TEST_MESSAGE_DATA] = await Promise.all([
      TestScore.findOne({ name: TEST_NAME }),
      TestScore.aggregate([
        {
          $match: {
            name: TEST_NAME,
          },
        },
        {
          $lookup: {
            from: "students",
            localField: "rollNumber",
            foreignField: "rollNo",
            as: "student",
          },
        },
        {
          $unwind: "$student",
        },
        {
          $project: {
            _id: 0,
            rollNumber: 1,
            subjects: 1,
            percentile: 1,
            total: 1,
            rank: 1,
            studentMobileNumber: "$student.mobileNumber",
            studentParentNumber: "$student.parent.parentContact",
          },
        },
      ]),
    ]);

    if (!TEST || TEST_MESSAGE_DATA.length < 1) {
      return res.status(404).json({
        success: false,
        message: "No Test Found with This Name",
      });
    }

    const TEST_DATE = new Date(TEST.date).toDateString();
    let TEXT_MESSAGE_COLLECTION = [];

    // const TEST_MESSAGE_DATA = await TestScore.aggregate([
    //   {
    //     $match: {
    //       name: TEST_NAME,
    //     },
    //   },
    //   {
    //     $lookup: {
    //       from: "students",
    //       localField: "rollNumber",
    //       foreignField: "rollNo",
    //       as: "student",
    //     },
    //   },
    //   {
    //     $unwind: "$student",
    //   },
    //   {
    //     $project: {
    //       _id: 0,
    //       rollNumber: 1,
    //       subjects: 1,
    //       percentile: 1,
    //       total: 1,
    //       rank: 1,
    //       studentMobileNumber: "$student.mobileNumber",
    //       studentParentNumber: "$student.parent.parentContact",
    //     },
    //   },
    // ]);

    for (const MARKS of TEST_MESSAGE_DATA) {
      let PHYSISC = "-";
      let CHEMISTRY = "-";
      let BIOLOGY = "-";
      const SUBJECT_WISE_MARKS = MARKS.subjects;

      if (Array.isArray(SUBJECT_WISE_MARKS) && SUBJECT_WISE_MARKS.length > 0) {
        for (SUBJ of SUBJECT_WISE_MARKS) {
          switch (SUBJ?.name?.toLowerCase()) {
            case "physics": {
              PHYSISC = SUBJ?.marks ?? "-";
              break;
            }
            case "chemistry": {
              CHEMISTRY = SUBJ?.marks ?? "-";
              break;
            }
            case "biology": {
              BIOLOGY = SUBJ?.marks ?? "-";
              break;
            }
            default: {
              PHYSISC = "-";
              CHEMISTRY = "-";
              BIOLOGY = "-";
            }
          }
        }
      }

      let MESSAGE_TEXT = `
Dear Student,
Your ${TEST_DATE} Test Result is here.
Total Percentile:${MARKS?.percentile ?? "-"}
Physics: ${PHYSISC}
Chemistry: ${CHEMISTRY}
Biology: ${BIOLOGY}

Keep Working Hard.
Careerwill NEET Kota
      `;

      TEXT_MESSAGE_COLLECTION.push({
        message: MESSAGE_TEXT,
        mobile_1: MARKS.studentMobileNumber,
        mobile_2: MARKS.studentParentNumber,
      });
    }

    // console.log(TEXT_MESSAGE_COLLECTION);

    const SMS_PROMISES = TEXT_MESSAGE_COLLECTION.map((MESSAGE) => {
      return Promise.all([
        MESSAGE.mobile_1
          ? sendTextMessage(
              MESSAGE.message,
              TEMPLATE_IDS.TEST_RESULT_MESSAGE,
              MESSAGE.mobile_1,
            )
          : Promise.resolve(),

        MESSAGE.mobile_2
          ? sendTextMessage(
              MESSAGE.message,
              TEMPLATE_IDS.TEST_RESULT_MESSAGE,
              MESSAGE.mobile_2,
            )
          : Promise.resolve(),
      ]);
    });

    await Promise.allSettled(SMS_PROMISES);

    await TestServiceTracker.findOneAndUpdate(
      {
        testName: TEST_NAME,
      },
      {
        $set: {
          testName: TEST_NAME,
          smsSent: true,
        },
      },
      {
        upsert: true,
      },
    );

    return res.status(200).json({
      success: true,
      message: "Message sent",
      data: {
        test_message_data: TEXT_MESSAGE_COLLECTION,
        TEST_MESSAGE_DATA,
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Sending Message ",
      error: error.message,
    });
  }
};
exports.fetchTestServiceCompletions = async (req, res) => {
  try {
    const { test_name } = req.body;
    const TEST_NAME = test_name?.trim()?.toLowerCase();

    if (!TEST_NAME) {
      return res.status(400).json({
        success: false,
        message: `Invalid Test Name`,
      });
    }

    const SERVICE = await TestServiceTracker.findOne({
      testName: TEST_NAME,
    });

    if (!SERVICE) {
      return res.status(404).json({
        success: false,
        message: `Service completion status not found`,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Message sent",
      data: {
        service: SERVICE,
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Sending Message ",
      error: error.message,
    });
  }
};
