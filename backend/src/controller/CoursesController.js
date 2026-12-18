const mongoose = require("mongoose");
const Courses = require("../models/Courses");
const Batch = require("../models/Batch");
const SessionYears = require("../models/SessionYears");

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

/**
 * Validates that each batchId in the array exists in the Batch collection
 * and belongs to this course (or is unassigned). Returns the first error
 * string found, or null if all are valid.
 */
const validateBatches = async (batchIds) => {
  for (const id of batchIds) {
    if (!isValidObjectId(id)) {
      return `Invalid batch id: ${id}`;
    }
    const exists = await Batch.exists({ _id: id });
    if (!exists) {
      return `Batch not found: ${id}`;
    }
  }
  return null;
};

// ─────────────────────────────────────────────
// CREATE  POST /api/courses/create
// ─────────────────────────────────────────────
exports.createCourse = async (req, res) => {
  try {
    const {
      name,
      description,
      enrollmentYear,
      rollNoStart,
      medium,
      isMediumSpecific,
      boardSpecific,
      batches,
    } = req.body;

    // Required field
    if (!name || typeof name !== "string" || name.trim().length < 2) {
      return res.status(400).json({
        message: "Course name is required and must be at least 2 characters.",
      });
    }

    // Duplicate check
    const duplicate = await Courses.findOne({
      name: name.trim().toLowerCase(),
    });
    if (duplicate) {
      return res
        .status(409)
        .json({ message: "A course with this name already exists." });
    }

    // Validate enrollmentYear if provided
    if (enrollmentYear !== undefined && enrollmentYear !== null) {
      if (!isValidObjectId(enrollmentYear)) {
        return res
          .status(400)
          .json({ message: "enrollmentYear must be a valid ObjectId." });
      }
      const sessionExists = await SessionYears.exists({ _id: enrollmentYear });
      if (!sessionExists) {
        return res.status(404).json({
          message: `Enrollment year not found: ${enrollmentYear}`,
        });
      }
    }

    // Validate batches array if provided
    if (batches && batches.length > 0) {
      const batchError = await validateBatches(batches);
      if (batchError) {
        return res.status(400).json({ message: batchError });
      }
    }

    // Validate medium enum
    const VALID_MEDIUMS = ["english", "hindi", "english + hindi"];
    if (medium && !VALID_MEDIUMS.includes(medium)) {
      return res.status(400).json({
        message: `medium must be one of: ${VALID_MEDIUMS.join(", ")}`,
      });
    }

    const course = await Courses.create({
      name: name.trim(),
      description,
      enrollmentYear: enrollmentYear || null,
      rollNoStart,
      medium,
      isMediumSpecific,
      boardSpecific,
      batches: batches || [],
    });

    return res
      .status(201)
      .json({ message: "Course created successfully.", course });
  } catch (err) {
    console.error("Error creating course:", err);
    return res.status(500).json({ message: "Internal server error." });
  }
};

// ─────────────────────────────────────────────
// READ ALL  GET /api/courses/get-all
// ─────────────────────────────────────────────
exports.getAllCourses = async (req, res) => {
  try {
    const courses = await Courses.find()
      .populate("enrollmentYear", "sessionYear rollNumberPrefix")
      .populate("batches", "name class timing medium isAdmissionOpen")
      .sort({ createdAt: -1 });

    return res.status(200).json(courses);
  } catch (err) {
    console.error("Error fetching courses:", err);
    return res.status(500).json({ message: "Internal server error." });
  }
};

// ─────────────────────────────────────────────
// READ ONE  GET /api/courses/get/:id
// ─────────────────────────────────────────────
exports.getCourseById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid course id." });
    }

    const course = await Courses.findById(id)
      .populate("enrollmentYear", "sessionYear rollNumberPrefix")
      .populate(
        "batches",
        "name class timing medium isAdmissionOpen startDate endDate",
      );

    if (!course) {
      return res.status(404).json({ message: "Course not found." });
    }

    return res.status(200).json(course);
  } catch (err) {
    console.error("Error fetching course:", err);
    return res.status(500).json({ message: "Internal server error." });
  }
};

// ─────────────────────────────────────────────
// UPDATE  PUT /api/courses/update/:id
// ─────────────────────────────────────────────
exports.updateCourse = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid course id." });
    }

    const existing = await Courses.findById(id);
    if (!existing) {
      return res.status(404).json({ message: "Course not found." });
    }

    const {
      name,
      description,
      enrollmentYear,
      rollNoStart,
      medium,
      isMediumSpecific,
      boardSpecific,
      batches,
    } = req.body;

    // Validate name if being updated
    if (name !== undefined) {
      if (typeof name !== "string" || name.trim().length < 2) {
        return res.status(400).json({
          message: "Course name must be at least 2 characters.",
        });
      }
      // Unique check (exclude current doc)
      const duplicate = await Courses.findOne({
        name: name.trim().toLowerCase(),
        _id: { $ne: id },
      });
      if (duplicate) {
        return res
          .status(409)
          .json({ message: "Another course with this name already exists." });
      }
    }

    // Validate enrollmentYear if being updated
    if (enrollmentYear !== undefined) {
      if (enrollmentYear !== null) {
        if (!isValidObjectId(enrollmentYear)) {
          return res
            .status(400)
            .json({ message: "enrollmentYear must be a valid ObjectId." });
        }
        const sessionExists = await SessionYears.exists({
          _id: enrollmentYear,
        });
        if (!sessionExists) {
          return res.status(404).json({
            message: `Enrollment year not found: ${enrollmentYear}`,
          });
        }
      }
    }

    // Validate batches if being updated
    if (batches !== undefined && batches.length > 0) {
      const batchError = await validateBatches(batches);
      if (batchError) {
        return res.status(400).json({ message: batchError });
      }
    }

    // Validate medium enum
    const VALID_MEDIUMS = ["english", "hindi", "english + hindi"];
    if (medium !== undefined && !VALID_MEDIUMS.includes(medium)) {
      return res.status(400).json({
        message: `medium must be one of: ${VALID_MEDIUMS.join(", ")}`,
      });
    }

    // Build update payload with only provided fields
    const updatePayload = {};
    if (name !== undefined) updatePayload.name = name.trim();
    if (description !== undefined) updatePayload.description = description;
    if (enrollmentYear !== undefined)
      updatePayload.enrollmentYear = enrollmentYear;
    if (rollNoStart !== undefined) updatePayload.rollNoStart = rollNoStart;
    if (medium !== undefined) updatePayload.medium = medium;
    if (isMediumSpecific !== undefined)
      updatePayload.isMediumSpecific = isMediumSpecific;
    if (boardSpecific !== undefined)
      updatePayload.boardSpecific = boardSpecific;
    if (batches !== undefined) updatePayload.batches = batches;

    const updated = await Courses.findByIdAndUpdate(id, updatePayload, {
      new: true,
      runValidators: true,
    })
      .populate("enrollmentYear", "sessionYear rollNumberPrefix")
      .populate("batches", "name class timing medium isAdmissionOpen");

    return res
      .status(200)
      .json({ message: "Course updated successfully.", course: updated });
  } catch (err) {
    console.error("Error updating course:", err);
    return res.status(500).json({ message: "Internal server error." });
  }
};

// ─────────────────────────────────────────────
// DELETE  DELETE /api/courses/delete/:id
// ─────────────────────────────────────────────
exports.deleteCourse = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid course id." });
    }

    const course = await Courses.findById(id);
    if (!course) {
      return res.status(404).json({ message: "Course not found." });
    }

    // Prevent deletion if batches are still linked to this course
    const linkedBatchCount = await Batch.countDocuments({ course: id });
    if (linkedBatchCount > 0) {
      return res.status(400).json({
        message: `Cannot delete course. ${linkedBatchCount} batch(es) are still linked to it. Remove or reassign them first.`,
      });
    }

    await Courses.findByIdAndDelete(id);

    return res.status(200).json({ message: "Course deleted successfully." });
  } catch (err) {
    console.error("Error deleting course:", err);
    return res.status(500).json({ message: "Internal server error." });
  }
};
