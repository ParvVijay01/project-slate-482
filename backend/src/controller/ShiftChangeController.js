const { default: mongoose } = require("mongoose");
const { TEMPLATE_IDS } = require("../helper/template_ids");
const { sendTextMessage } = require("../helper/textMessage");
const ShiftChange = require("../models/ShiftChange");
const User = require("../models/User");

// -------------------------------------------------------------------
// Helper: parse "HH:MM" time string into total minutes since midnight
// -------------------------------------------------------------------
const timeToMinutes = (timeStr) => {
  if (!timeStr || typeof timeStr !== "string") return null;
  const [hStr, mStr] = timeStr.trim().split(":");
  const h = parseInt(hStr, 10);
  const m = parseInt(mStr, 10);
  if (isNaN(h) || isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
};

// -------------------------------------------------------------------
// Helper: compute working hours difference (handles overnight shifts)
// -------------------------------------------------------------------
const calcWorkingHours = (startMinutes, endMinutes) => {
  let diff = endMinutes - startMinutes;
  if (diff <= 0) diff += 24 * 60; // overnight shift
  return diff / 60; // convert to hours
};

// -------------------------------------------------------------------
// 1. Create / Update a single ShiftChange record for an employee
//    POST /api/shift-change/upsert
// -------------------------------------------------------------------
exports.upsertShiftChange = async (req, res) => {
  try {
    const { emp_id, shiftTiming, shiftStart, shiftEnd, startDate, endDate } =
      req.body;

    // console.log(req.body);

    // ---------- validate emp_id ----------
    if (!emp_id || typeof emp_id !== "string" || !emp_id.trim()) {
      return res.status(400).json({
        success: false,
        message: "emp_id is required",
      });
    }

    const EMP_ID = emp_id.trim().toLowerCase();

    // ---------- employee existence check ----------
    const employee = await User.findOne({ emp_id: EMP_ID });
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: `No employee found with emp_id: ${EMP_ID}`,
      });
    }

    // ---------- validate shiftTiming ----------
    const VALID_SHIFT_TIMINGS = ["MS", "ES", "GS", "AS", "NS", "VS", "OTHER"];
    const SHIFT_TIMING = shiftTiming?.trim()?.toUpperCase();
    if (!SHIFT_TIMING || !VALID_SHIFT_TIMINGS.includes(SHIFT_TIMING)) {
      return res.status(400).json({
        success: false,
        message: `shiftTiming is required and must be one of: ${VALID_SHIFT_TIMINGS.join(", ")}`,
      });
    }

    // ---------- validate shiftStart & shiftEnd (format HH:MM, 24-hr) ----------
    if (!shiftStart || !shiftEnd) {
      return res.status(400).json({
        success: false,
        message:
          "shiftStart and shiftEnd are required (format: HH:MM in 24-hour)",
      });
    }

    const startMinutes = timeToMinutes(shiftStart);
    const endMinutes = timeToMinutes(shiftEnd);

    if (startMinutes === null) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid shiftStart. Expected HH:MM in 24-hour format (e.g. 09:00)",
      });
    }

    if (endMinutes === null) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid shiftEnd. Expected HH:MM in 24-hour format (e.g. 17:00)",
      });
    }

    const workingHours = calcWorkingHours(startMinutes, endMinutes);

    if (workingHours < 7) {
      return res.status(400).json({
        success: false,
        message: `The difference between shiftStart and shiftEnd must be at least 8 hours. Current difference: ${workingHours.toFixed(2)} hour(s)`,
      });
    }

    // ---------- validate startDate & endDate ----------
    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: "startDate and endDate are required",
      });
    }

    const START_DATE = new Date(`${startDate}T00:00:00.000+05:30`);

    const END_DATE = new Date(`${endDate}T23:59:59.999+05:30`);
    // END_DATE.setHours(23, 59, 59, 999);

    if (isNaN(START_DATE.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid startDate",
      });
    }

    if (isNaN(END_DATE.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid endDate",
      });
    }

    if (START_DATE > END_DATE) {
      return res.status(400).json({
        success: false,
        message: "startDate must be before or equal to endDate",
      });
    }

    // check is there already a shift exists in the system or not
    // const isShiftExists = await ShiftChange.findOne({
    //   emp_id: EMP_ID,
    //   "shiftDetails.startDate": { $lte: END_DATE },
    //   "shiftDetails.endDate": { $gte: START_DATE },
    // });

    const TODAY = new Date();

    TODAY.setHours(0, 0, 0, 0);

    const TOMORROW = new Date(TODAY);
    TOMORROW.setDate(TOMORROW.getDate() + 1);

    const [isShiftExists, upcomming_shifts] = await Promise.all([
      ShiftChange.findOne({
        emp_id: EMP_ID,
        "shiftDetails.startDate": { $lte: END_DATE },
        "shiftDetails.endDate": { $gte: START_DATE },
      }),
      ShiftChange.find({
        emp_id: EMP_ID,
        "shiftDetails.startDate": { $gte: TOMORROW },
      }).sort({ "shiftDetails.startDate": 1 }),
    ]);

    if (upcomming_shifts.length >= 7) {
      return res.status(400).json({
        success: false,
        message: `Upcomming Shift limit Exceed`,
      });
    }

    let result;
    if (isShiftExists) {
      return res.status(400).json({
        success: false,
        message: `Shift From ${START_DATE.toDateString()} to ${END_DATE.toDateString()} Already Exists!!!`,
      });
    } else {
      const newShift = new ShiftChange({
        emp_id: EMP_ID,
        shiftDetails: {
          shiftTiming: SHIFT_TIMING,
          shiftStart: shiftStart.trim(),
          shiftEnd: shiftEnd.trim(),
          workingHours: parseFloat(workingHours.toFixed(2)),
          startDate: START_DATE,
          endDate: END_DATE,
        },
      });

      result = await newShift.save();
    }

    // ---------- upsert (create or update) ----------

    // const isNew = result.createdAt.getTime() === result.updatedAt.getTime();
    const TEXT_MESSAGE = `Dear ${employee.username} Work shift assigned to you from ${shiftStart} to ${shiftEnd} will be ${shiftTiming}. CareerWill HR`;

    await sendTextMessage(
      TEXT_MESSAGE,
      TEMPLATE_IDS.shiftChange,
      employee.phone,
    );

    return res.status(201).json({
      success: true,
      message: "Shift details created successfully",
      data: result,
    });
  } catch (error) {
    console.error("upsertShiftChange error:", error);
    return res.status(500).json({
      success: false,
      message: "Error creating/updating shift details",
      error: error.message,
    });
  }
};

// -------------------------------------------------------------------
// 2. Get shift details for a single employee by emp_id
//    Only returns data if today falls within [startDate, endDate]
//    GET /api/shift-change/emp/:emp_id
// -------------------------------------------------------------------
exports.getShiftChangeByEmpId = async (req, res) => {
  try {
    const { emp_id } = req.params;

    if (!emp_id || !emp_id.trim()) {
      return res.status(400).json({
        success: false,
        message: "emp_id is required",
      });
    }

    const EMP_ID = emp_id.trim().toLowerCase();

    // employee existence check
    const employee = await User.findOne({ emp_id: EMP_ID });
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: `No employee found with emp_id: ${EMP_ID}`,
      });
    }

    const TODAY = new Date();

    TODAY.setHours(0, 0, 0, 0);

    const TOMORROW = new Date(TODAY);
    TOMORROW.setDate(TOMORROW.getDate() + 1);

    const [todays_shiftRecord, upcomming_shifts] = await Promise.all([
      ShiftChange.find({
        emp_id: EMP_ID,
        "shiftDetails.startDate": { $lte: TODAY },
        "shiftDetails.endDate": { $gte: TODAY },
      }),
      ShiftChange.find({
        emp_id: EMP_ID,
        "shiftDetails.startDate": { $gte: TOMORROW },
      }).sort({ "shiftDetails.startDate": 1 }),
    ]);

    if (todays_shiftRecord.length === 0 && upcomming_shifts.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No active shift details found for today",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Shift details fetched successfully",
      data: { today: todays_shiftRecord, upcomming: upcomming_shifts },
    });
  } catch (error) {
    console.error("getShiftChangeByEmpId error:", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching shift details",
      error: error.message,
    });
  }
};

// -------------------------------------------------------------------
// 3. Get shift details of ALL employees where today is within range
//    GET /api/shift-change/all
// -------------------------------------------------------------------
exports.getAllActiveShiftChanges = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // todaysDate >= startDate  AND  todaysDate <= endDate
    const activeShifts = await ShiftChange.find({
      "shiftDetails.startDate": { $lte: today },
      "shiftDetails.endDate": { $gte: today },
    }).sort({ updatedAt: -1 });

    return res.status(200).json({
      success: true,
      message: "Active shift details fetched successfully",
      total: activeShifts.length,
      data: activeShifts,
    });
  } catch (error) {
    console.error("getAllActiveShiftChanges error:", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching all active shift details",
      error: error.message,
    });
  }
};

exports.deleteShifts = async (req, res) => {
  try {
    const { shift_id } = req.params;
    if (!shift_id || !mongoose.Types.ObjectId.isValid(shift_id)) {
      return res.status(400).json({
        success: false,
        message: `Invalid Shift ID`,
      });
    }

    const deleted_shift = await ShiftChange.findByIdAndDelete(shift_id);

    if (!deleted_shift) {
      return res.status(404).json({
        success: false,
        message: "No Shift Found For Deletion",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Shift Deleted",
      data: deleted_shift,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Deleting shifts ",
      error: error.message,
    });
  }
};

exports.updateShift = async (req, res) => {
  try {
    const { shift_id, shiftTiming, shiftStart, shiftEnd } = req.body;

    // console.log(req.body);
    if (!shift_id || !mongoose.Types.ObjectId.isValid(shift_id)) {
      return res.status(400).json({
        success: false,
        message: `Invalid Shift ID`,
      });
    }

    // ---------- validate emp_id ----------
    const isShift = await ShiftChange.findById(shift_id);

    if (!isShift) {
      return res.status(404).json({
        success: false,
        message: "no shift found",
      });
    }

    // ---------- employee existence check ----------
    const employee = await User.findOne({ emp_id: isShift.emp_id });
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: `No employee found with emp_id: ${EMP_ID}`,
      });
    }

    // ---------- validate shiftTiming ----------
    const VALID_SHIFT_TIMINGS = ["MS", "ES", "GS", "AS", "NS", "VS", "OTHER"];
    const SHIFT_TIMING = shiftTiming?.trim()?.toUpperCase();
    if (!SHIFT_TIMING || !VALID_SHIFT_TIMINGS.includes(SHIFT_TIMING)) {
      return res.status(400).json({
        success: false,
        message: `shiftTiming is required and must be one of: ${VALID_SHIFT_TIMINGS.join(", ")}`,
      });
    }

    // ---------- validate shiftStart & shiftEnd (format HH:MM, 24-hr) ----------
    if (!shiftStart || !shiftEnd) {
      return res.status(400).json({
        success: false,
        message:
          "shiftStart and shiftEnd are required (format: HH:MM in 24-hour)",
      });
    }

    const startMinutes = timeToMinutes(shiftStart);
    const endMinutes = timeToMinutes(shiftEnd);

    if (startMinutes === null) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid shiftStart. Expected HH:MM in 24-hour format (e.g. 09:00)",
      });
    }

    if (endMinutes === null) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid shiftEnd. Expected HH:MM in 24-hour format (e.g. 17:00)",
      });
    }

    const workingHours = calcWorkingHours(startMinutes, endMinutes);

    if (workingHours < 7) {
      return res.status(400).json({
        success: false,
        message: `The difference between shiftStart and shiftEnd must be at least 8 hours. Current difference: ${workingHours.toFixed(2)} hour(s)`,
      });
    }

    // check is there already a shift exists in the system or not

    const result = await ShiftChange.findByIdAndUpdate(shift_id, {
      $set: {
        "shiftDetails.shiftTiming": SHIFT_TIMING,
        "shiftDetails.shiftStart": shiftStart.trim(),
        "shiftDetails.shiftEnd": shiftEnd.trim(),
        "shiftDetails.workingHours": parseFloat(workingHours.toFixed(2)),
      },
    });

    // ---------- upsert (create or update) ----------

    // const isNew = result.createdAt.getTime() === result.updatedAt.getTime();
    const TEXT_MESSAGE = `Dear ${employee.username} Work shift assigned to you from ${shiftStart} to ${shiftEnd} will be ${shiftTiming}. CareerWill HR`;

    await sendTextMessage(
      TEXT_MESSAGE,
      TEMPLATE_IDS.shiftChange,
      employee.phone,
    );

    return res.status(201).json({
      success: true,
      message: "Shift details created successfully",
      data: result,
    });
  } catch (error) {
    console.error("upsertShiftChange error:", error);
    return res.status(500).json({
      success: false,
      message: "Error creating/updating shift details",
      error: error.message,
    });
  }
};
