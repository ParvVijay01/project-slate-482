const mongoose = require("mongoose");
const Phases = require("../models/Phases");
const Courses = require("../models/Courses");
const Batch = require("../models/Batch");

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const validateBatchIds = async (batchIds, courseId) => {
  for (const id of batchIds) {
    if (!isValidObjectId(id)) return `Invalid batch id: ${id}`;
    const batch = await Batch.findById(id).select("course").lean();
    if (!batch) return `Batch not found: ${id}`;
    if (batch.course && batch.course.toString() !== courseId.toString()) {
      return `Batch ${id} does not belong to the specified course.`;
    }
  }
  return null;
};

/**
 * If isActive is true, deactivate all other phases of the same course
 * (excluding the given phaseId if updating).
 */
const deactivateOtherPhases = async (courseId, excludePhaseId = null) => {
  const filter = { course: courseId, isActive: true };
  if (excludePhaseId) filter._id = { $ne: excludePhaseId };
  await Phases.updateMany(filter, { $set: { isActive: false } });
};

// ─────────────────────────────────────────────
// CREATE  POST /api/phases/create
// ─────────────────────────────────────────────
exports.createPhase = async (req, res) => {
  try {
    const {
      name,
      course,
      batches,
      isActive,
      startDate,
      feeDueDateMaxLimit,
      sessionYear,
      code,
    } = req.body;

    if (!startDate || !feeDueDateMaxLimit || !sessionYear) {
      return res.status(400).json({
        success: false,
        message: `Invalid Dates/Session Year`,
      });
    }

    const START_DATE = new Date(startDate);
    const FEE_DUE_DATE_MAX_LIMIT = new Date(feeDueDateMaxLimit);

    if (
      isNaN(START_DATE.getTime()) ||
      isNaN(FEE_DUE_DATE_MAX_LIMIT.getTime())
    ) {
      return res.status(400).json({
        success: false,
        message: `Invalid Dates`,
      });
    }
    if (!name || typeof name !== "string" || name.trim().length < 2) {
      // Required fields
      return res.status(400).json({
        message: "Phase name is required and must be at least 2 characters.",
      });
    }
    if (!course) {
      return res.status(400).json({ message: "course (id) is required." });
    }
    if (!isValidObjectId(course)) {
      return res
        .status(400)
        .json({ message: "course must be a valid ObjectId." });
    }

    // Verify course exists
    const courseExists = await Courses.exists({ _id: course });
    if (!courseExists) {
      return res.status(404).json({ message: `Course not found: ${course}` });
    }

    // Duplicate name within the same course
    const duplicate = await Phases.findOne({
      name: name.trim().toLowerCase(),
      course,
    });
    if (duplicate) {
      return res.status(409).json({
        message: "A phase with this name already exists for this course.",
      });
    }

    // Validate batches
    if (batches && batches.length > 0) {
      const batchError = await validateBatchIds(batches, course);
      if (batchError) return res.status(400).json({ message: batchError });
    }

    // If setting this phase active, deactivate all other phases of the same course
    if (isActive === true) {
      await deactivateOtherPhases(course);
    }

    const phase = await Phases.create({
      name: name.trim(),
      course,
      batches: batches || [],
      isActive: isActive === true,
      startDate: START_DATE,
      feeDueDateMaxLimit: FEE_DUE_DATE_MAX_LIMIT,
      sessionYear,
      code,
    });

    const populated = await phase.populate([
      { path: "course", select: "name" },
      { path: "batches", select: "name class timing medium" },
    ]);

    return res
      .status(201)
      .json({ message: "Phase created successfully.", phase: populated });
  } catch (err) {
    console.error("Error creating phase:", err);
    return res.status(500).json({ message: "Internal server error." });
  }
};

// ─────────────────────────────────────────────
// READ ALL  GET /api/phases/get-all
// Query param: ?course=<courseId>  (optional filter)
// ─────────────────────────────────────────────
exports.getAllPhases = async (req, res) => {
  try {
    const filter = {};
    if (req.query.course) {
      if (!isValidObjectId(req.query.course)) {
        return res.status(400).json({ message: "Invalid course id in query." });
      }
      filter.course = req.query.course;
    }

    const phases = await Phases.find(filter)
      .populate("course", "name")
      .populate("batches", "name class timing medium")
      .sort({ createdAt: -1 });

    return res.status(200).json(phases);
  } catch (err) {
    console.error("Error fetching phases:", err);
    return res.status(500).json({ message: "Internal server error." });
  }
};

// ─────────────────────────────────────────────
// READ ONE  GET /api/phases/get/:id
// ─────────────────────────────────────────────
exports.getPhaseById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid phase id." });
    }

    const phase = await Phases.findById(id)
      .populate("course", "name")
      .populate("batches", "name class timing medium startDate endDate");

    if (!phase) return res.status(404).json({ message: "Phase not found." });

    return res.status(200).json(phase);
  } catch (err) {
    console.error("Error fetching phase:", err);
    return res.status(500).json({ message: "Internal server error." });
  }
};

// ─────────────────────────────────────────────
// UPDATE  PUT /api/phases/update/:id
// ─────────────────────────────────────────────
exports.updatePhase = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid phase id." });
    }

    const existing = await Phases.findById(id);
    if (!existing) return res.status(404).json({ message: "Phase not found." });

    const {
      name,
      course,
      batches,
      isActive,
      startDate,
      feeDueDateMaxLimit,
      sessionYear,
      code,
    } = req.body;

    if (!startDate || !feeDueDateMaxLimit || !sessionYear) {
      return res.status(400).json({
        success: false,
        message: `Invalid Dates/Session Year`,
      });
    }

    const START_DATE = new Date(startDate);
    const FEE_DUE_DATE_MAX_LIMIT = new Date(feeDueDateMaxLimit);

    if (
      isNaN(START_DATE.getTime()) ||
      isNaN(FEE_DUE_DATE_MAX_LIMIT.getTime())
    ) {
      return res.status(400).json({
        success: false,
        message: `Invalid Dates`,
      });
    }

    // Validate new course if being changed
    let targetCourse = existing.course.toString();
    if (course !== undefined) {
      if (!isValidObjectId(course)) {
        return res
          .status(400)
          .json({ message: "course must be a valid ObjectId." });
      }
      const courseExists = await Courses.exists({ _id: course });
      if (!courseExists) {
        return res.status(404).json({ message: `Course not found: ${course}` });
      }
      targetCourse = course;
    }

    // Validate name uniqueness within the course (excluding current doc)
    if (name !== undefined) {
      if (typeof name !== "string" || name.trim().length < 2) {
        return res.status(400).json({
          message: "Phase name must be at least 2 characters.",
        });
      }
      const duplicate = await Phases.findOne({
        name: name.trim().toLowerCase(),
        course: targetCourse,
        _id: { $ne: id },
      });
      if (duplicate) {
        return res.status(409).json({
          message:
            "Another phase with this name already exists for this course.",
        });
      }
    }

    // Validate batches
    if (batches !== undefined && batches.length > 0) {
      const batchError = await validateBatchIds(batches, targetCourse);
      if (batchError) return res.status(400).json({ message: batchError });
    }

    // If activating, deactivate all other phases of the target course
    // if (isActive === true) {
    //   await deactivateOtherPhases(targetCourse, id);
    // }

    const updatePayload = {};
    if (name !== undefined) updatePayload.name = name.trim();
    if (course !== undefined) updatePayload.course = course;
    if (batches !== undefined) updatePayload.batches = batches;
    if (isActive !== undefined) updatePayload.isActive = isActive;

    updatePayload.sessionYear = sessionYear;
    updatePayload.startDate = START_DATE;
    updatePayload.feeDueDateMaxLimit = FEE_DUE_DATE_MAX_LIMIT;
    updatePayload.code = code;

    if (Object.keys(updatePayload).length === 0) {
      return res.status(400).json({ message: "No updatable fields provided." });
    }

    const updated = await Phases.findByIdAndUpdate(id, updatePayload, {
      new: true,
      runValidators: true,
    })
      .populate("course", "name")
      .populate("batches", "name class timing medium");

    // update all batches also
    const updated_batches = await Batch.updateMany(
      {
        _id: { $in: [...updated.batches] },
      },
      {
        $set: {
          startDate: updated?.startDate,
          feeDueDateMaxLimit: FEE_DUE_DATE_MAX_LIMIT,
          currentStrength: 0,
        },
      },
    );

    return res.status(200).json({
      message: "Phase updated successfully.",
      phase: updated,
      batches: updated_batches,
    });
  } catch (err) {
    console.error("Error updating phase:", err);
    return res.status(500).json({ message: "Internal server error." });
  }
};

// ─────────────────────────────────────────────
// DELETE  DELETE /api/phases/delete/:id
// ─────────────────────────────────────────────
exports.deletePhase = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid phase id." });
    }

    const phase = await Phases.findById(id);
    if (!phase) return res.status(404).json({ message: "Phase not found." });

    await Phases.findByIdAndDelete(id);

    return res.status(200).json({ message: "Phase deleted successfully." });
  } catch (err) {
    console.error("Error deleting phase:", err);
    return res.status(500).json({ message: "Internal server error." });
  }
};

exports.getAdmissionPhases = async (req, res) => {
  try {
    const phases = await Phases.find({ isActive: true })
      .populate("course batches")
      .sort({ code: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      message: "Fetched...",
      data: phases,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Fetching admission phases  ",
      error: error.message,
    });
  }
};
exports.getAdmissionPhasesForOfflineAdmissions = async (req, res) => {
  try {
    const phases = await Phases.find({ isActive: true })
      .populate("course batches")
      .sort({ code: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      message: "Fetched...",
      data: phases,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Fetching admission phases  ",
      error: error.message,
    });
  }
};
