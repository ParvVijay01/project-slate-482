const { getMySuffixChar } = require("../helper/batchsuffixmapper");
const AdmissionCancellations = require("../models/AdmissionCancellations");
const Batch = require("../models/Batch");
const GreenCards = require("../models/GreenCards");
const Refund = require("../models/Refund");
const Student = require("../models/Student");

exports.createNewRefundAndUpdateBatch = async (req, res) => {
  try {
    const { rollNumber, batch } = req.body;
    const isStudent = await Student.findOne({ rollNo: rollNumber });

    // validate student
    if (!isStudent) {
      return res.status(404).json({
        message: `Roll Number ${rollNumber} Not Exists`,
      });
    }

    // Update batch
    if (
      batch &&
      batch.trim().length > 0 &&
      isStudent.batch?.toUpperCase() !== batch?.trim().toUpperCase()
    ) {
      const NEW_BATCH = batch.trim().toUpperCase();

      // count the number of students enro
      // const STUDENTS_ENROLLED = await Student.countDocuments({
      //   batch: NEW_BATCH,
      //   sessionYear: isStudent.sessionYear,
      // });
      const STUDENTS_INACTIVE = await AdmissionCancellations.countDocuments({
        batch: NEW_BATCH,
        sessionYear: isStudent.sessionYear,
      });
      const BATCH = await Batch.findOne({ name: NEW_BATCH?.toLowerCase() });

      if (!BATCH) {
        return res.status(404).json({
          success: false,
          message: "No Batch Found",
        });
      }

      if (BATCH.currentStrength >= BATCH.capacity) {
        return res.status(400).json({ message: "Batch is full" });
      }

      // increment new batch currentStrength
      const current_student_number_nb = await Batch.findOneAndUpdate(
        {
          name: NEW_BATCH?.toLowerCase(),
        },

        {
          $inc: { currentStrength: 1 },
        },
        {
          new: true,
          // upsert: true,
        },
      );
      // decrement old batch currentStrength
      const current_student_number_ob = await Batch.findOneAndUpdate(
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
        },
      );

      const TOTAL_STUDENTS =
        current_student_number_nb.currentStrength + (STUDENTS_INACTIVE || 0);

      let rollNoSuffix = getMySuffixChar(TOTAL_STUDENTS / 90, TOTAL_STUDENTS);
      // console.log(isStudent.course !== "cw-nts");

      if (isStudent.course !== "cw-nts") {
        if (TOTAL_STUDENTS < BATCH.capacity) {
          const STD = await Student.findOneAndUpdate(
            { rollNo: rollNumber },
            { $set: { batch: NEW_BATCH, rollNoSuffix } },
            { new: true },
          );

          if (STD && STD.idCard) {
            const card = new GreenCards({
              rollNo: rollNumber,
              reason: "Batch Change",
            });
            await card.save();
          }
        } else {
          return res.status(400).json({ message: "Batch is full" });
        }
      } else {
        // means the course is nts
        await Student.findOneAndUpdate(
          { rollNo: rollNumber },
          { batch: NEW_BATCH, rollNoSuffix },
          { new: true },
        );
      }
    } else {
      return res
        .status(400)
        .json({ message: "Please provide a valid batch", success: false });
    }

    return res
      .status(200)
      .json({ message: "Batch updated successfully ", success: true });
  } catch (err) {
    // console.log(err);

    return res.status(500).json({
      message: "Unable to create a refund request",
      success: true,
    });
  }
};
exports.getRefundsData = async (req, res) => {
  try {
    const { status } = req.params;
    const { page = 1, limit = 50 } = req.query;

    if (!status) {
      return res.status(400).json({
        success: false,
        message: "Invalid status value",
      });
    }

    const numericLimit = parseInt(limit);
    const numericPage = parseInt(page);

    // ✅ Fetch paginated results
    if (status === "ALL") {
      // ✅ Count only documents with the requested status
      const TOTAL_DOCS = await Refund.countDocuments();

      // ✅ Calculate total pages properly
      const TOTAL_PAGES = Math.ceil(TOTAL_DOCS / numericLimit);
      const data = await Refund.find()
        .sort({ createdAt: -1 }) // use createdAt if timestamps enabled
        .limit(numericLimit)
        .skip((numericPage - 1) * numericLimit);

      return res.status(200).json({
        success: true,
        message: "Data fetched successfully",
        data: {
          totalPages: TOTAL_PAGES,
          totalItems: TOTAL_DOCS,
          currentPage: numericPage,
          itemsPerPage: numericLimit,
          DATA: data,
        },
      });
    } else {
      // ✅ Count only documents with the requested status
      const TOTAL_DOCS = await Refund.countDocuments({ status });

      // ✅ Calculate total pages properly
      const TOTAL_PAGES = Math.ceil(TOTAL_DOCS / numericLimit);
      const data = await Refund.find({ status })
        .sort({ createdAt: -1 }) // use createdAt if timestamps enabled
        .limit(numericLimit)
        .skip((numericPage - 1) * numericLimit);

      return res.status(200).json({
        success: true,
        message: "Data fetched successfully",
        data: {
          totalPages: TOTAL_PAGES,
          totalItems: TOTAL_DOCS,
          currentPage: numericPage,
          itemsPerPage: numericLimit,
          DATA: data,
        },
      });
    }
  } catch (err) {
    console.error("❌ Error in getRefundsData:", err);
    return res.status(500).json({
      success: false,
      message: "Something went wrong",
      error: err?.message,
    });
  }
};

exports.processRefundRequest = async (req, res) => {
  try {
    const { rollNumber } = req.params;
    const { approverName, refundAmount, status } = req.body;

    if (!rollNumber) {
      return res.status(400).json({
        success: false,
        message: `Please provide a valid roll number`,
      });
    }

    if (!status) {
      return res.status(400).json({
        success: false,
        message: `Please provide a valid status ${status} is invalid`,
      });
    }

    const REFUND = await Refund.findOne({ rollNumber });
    if (!REFUND) {
      return res.status(400).json({
        success: false,
        message: `Refund details not found`,
      });
    }

    // ✅ Step 3: Update fields
    if (refundAmount && Number(REFUND.refundAmount) !== Number(refundAmount)) {
      REFUND.refundAmount = refundAmount;
    }
    REFUND.approverName = approverName ? approverName : "N/A";
    REFUND.status = status.toUpperCase();

    await REFUND.save();

    return res.status(200).json({
      success: true,
      message: `Refund processed for rollNo ${rollNumber} and set to ${status}`,
    });
  } catch (err) {
    console.log(err);
    return res.status(500).json({
      success: true,
      message: "Unable to process the refund",
    });
  }
};

exports.processRefundPayment = async (req, res) => {
  try {
    const { rollNumber } = req.params;
    // console.log(rollNumber);

    const { approverName, refundAmount, status, submission } = req.body;

    if (!rollNumber) {
      return res.status(400).json({
        success: false,
        message: `Please provide a valid roll number`,
      });
    }

    if (!status) {
      return res.status(400).json({
        success: false,
        message: `Please provide a valid status ${status} is invalid`,
      });
    }

    const REFUND = await Refund.findOne({ rollNumber });
    if (!REFUND) {
      return res.status(400).json({
        success: false,
        message: `Refund details not found`,
      });
    }

    // ✅ Step 3: Update fields
    if (refundAmount && Number(REFUND.refundAmount) !== Number(refundAmount)) {
      REFUND.refundAmount = refundAmount;
    }
    REFUND.approverName = approverName ? approverName : "N/A";
    REFUND.status = status.toUpperCase();
    REFUND.submission = {
      ...submission,
      refundDate: submission.refundDate,
    };

    await REFUND.save();

    return res.status(200).json({
      success: true,
      message: `Refund processed for rollNo ${rollNumber} and set to ${status}`,
    });
  } catch (err) {
    console.log(err);
    return res.status(500).json({
      success: false,
      message: "Unable to process the refund",
    });
  }
};

exports.getRefundsDataByRollNumberAndStatus = async (req, res) => {
  try {
    const { rollNumber, status } = req.params;

    // ✅ Typo fixed: 'rollNumberm' → 'rollNumber'
    if (!rollNumber) {
      return res.status(400).json({
        success: false,
        message: "Invalid roll number",
      });
    }

    if (!status) {
      return res.status(400).json({
        success: false,
        message: "Invalid status",
      });
    }

    // 🔍 Use find() instead of findOne() to handle multiple records
    let data = null;

    if (status === "ALL") {
      data = await Refund.find({ rollNumber }).sort({
        createdAt: -1,
      });
    } else {
      data = await Refund.find({ rollNumber, status }).sort({
        createdAt: -1,
      });
    }

    // 🧮 Add pagination metadata dynamically
    const totalItems = data.length;

    return res.status(200).json({
      success: true,
      message: "Data fetched successfully",
      data: {
        totalPages: 1,
        totalItems,
        currentPage: 1,
        itemsPerPage: totalItems,
        DATA: data,
      },
    });
  } catch (err) {
    console.error(err); // log the error
    return res.status(500).json({
      success: false,
      message: "Something went wrong while fetching data",
    });
  }
};

exports.deleteRefundByRollNumber = async (req, res) => {
  try {
    const { rollNumber } = req.params;

    // ✅ Typo fixed: 'rollNumberm' → 'rollNumber'
    if (!rollNumber) {
      return res.status(400).json({
        success: false,
        message: "Invalid roll number",
      });
    }

    // 🔍 Use find() instead of findOne() to handle multiple records
    let data = await Refund.findOneAndDelete({ rollNumber });

    // 🧮 Add pagination metadata dynamically
    const totalItems = data.length;

    return res.status(200).json({
      success: true,
      message: "Data Deleted successfully",
    });
  } catch (err) {
    console.error(err); // log the error
    return res.status(500).json({
      success: false,
      message: "Something went wrong while deleting data",
    });
  }
};

exports.updateBatch = async (req, res) => {
  try {
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Updating Batch ",
      error: error.message,
    });
  }
};
