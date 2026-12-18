const mongoose = require("mongoose");
const OutDuty = require("../models/OutDuty");
const User = require("../models/User");
const { sendTextMessage } = require("../helper/textMessage");
const { TEMPLATE_IDS } = require("../helper/template_ids");

// @desc    Create Out Duty (Punch)
// @route   POST /api/out-duty
// @access  Private / Public (as per your setup)
const createOutPunch = async (req, res) => {
  try {
    const {
      emp_id,
      outDutyFrom,
      outDutyTo,
      reason,
      locationDetails,
      avanceAmountRequired,
      avanceAmountRequirementReason,
    } = req.body;

    // 🔻 Validation
    if (!emp_id || !outDutyFrom || !outDutyTo || !reason || !locationDetails) {
      return res.status(400).json({
        success: false,
        message: "All required fields must be provided",
      });
    }

    const USER = await User.findOne({
      emp_id: emp_id.trim().toLowerCase(),
    }).populate([
      {
        path: "reportingManager",
        select: "emp_id phone username",
      },
    ]);

    // console.log(USER.reportingManager);

    if (!USER) {
      return res.status(404).json({
        success: false,
        message: "Employee not found",
      });
    }

    // 🔻 Parse dates
    const fromDate = new Date(outDutyFrom);
    const toDate = new Date(outDutyTo);

    // 🔻 Validate dates
    if (toDate < fromDate) {
      return res.status(400).json({
        success: false,
        message: "outDutyTo must be greater than or equal to outDutyFrom",
      });
    }

    // 🔻 Calculate noOfDays
    const diffTime = toDate - fromDate;
    const noOfDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

    // 🔻 Create record
    const outDuty = await OutDuty.create({
      emp_id,
      outDutyFrom: fromDate,
      outDutyTo: toDate,
      noOfDays,
      reason,
      locationDetails,
      avanceAmountRequired: avanceAmountRequired ?? 0,
      avanceAmountRequirementReason: avanceAmountRequirementReason ?? "-",
      totalExpense: 0, // since required in schema
    });

    // send outpunch requrest message to the reporting manager
    const MESSAGE_TEXT = `Dear ${USER?.reportingManager?.username}
${USER?.username} requested ${noOfDays} days OUT DUTY from ${fromDate.toDateString()} to ${toDate.toDateString()}.
Kindly take appropriate action.
CareerWill HR`;

    await sendTextMessage(
      MESSAGE_TEXT,
      TEMPLATE_IDS.outpunchandleave,
      USER?.reportingManager?.phone,
    );

    return res.status(201).json({
      success: true,
      message: "Out duty created successfully",
      data: outDuty,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};

const updateOutDutyStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { out_duty_status, remarks } = req.body;

    // 🔻 Validate MongoDB ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid OutDuty ID",
      });
    }

    // 🔻 Validate status value
    const allowedStatus = ["PENDING", "APPROVED", "REJECTED"];
    if (!out_duty_status || !allowedStatus.includes(out_duty_status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status value",
      });
    }

    // 🔻 Find and update
    const updatedOutDuty = await OutDuty.findByIdAndUpdate(
      id,
      {
        out_duty_status,
        ...(remarks && { remarks }),
      },
      { new: true, runValidators: true },
    );

    // 🔻 If not found
    if (!updatedOutDuty) {
      return res.status(404).json({
        success: false,
        message: "OutDuty not found",
      });
    }
    // get the user and reporting manger

    const USER = await User.findOne({
      emp_id: updatedOutDuty?.emp_id.trim().toLowerCase(),
    }).populate([
      {
        path: "reportingManager",
        select: "emp_id phone username",
      },
    ]);

    const MESSAGE_TEXT = `Dear ${USER?.username}, Your OUT DUTY request from ${new Date(
      updatedOutDuty?.outDutyFrom,
    ).toDateString()} to ${new Date(
      updatedOutDuty?.outDutyTo,
    ).toDateString()} is Status-${out_duty_status} by your reporting manager. CareerWill HR`;
    // console.log(MESSAGE_TEXT, USER);

    await sendTextMessage(
      MESSAGE_TEXT,
      TEMPLATE_IDS.actionOnLeaveAndOutDutyRequest,
      USER?.phone,
    );

    console.log(TEMPLATE_IDS.actionOnLeaveAndOutDutyRequest);

    return res.status(200).json({
      success: true,
      message: "Out duty status updated successfully",
      data: updatedOutDuty,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};

const updateOutDutyCompletionAndExpense = async (req, res) => {
  try {
    const { id } = req.params;
    const { outDutyCompletionDate, expense_details } = req.body;

    // 🔻 Validate Mongo ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid OutDuty ID",
      });
    }

    // 🔻 Validate completion dates
    let startDate = null;
    let endDate = null;

    if (outDutyCompletionDate) {
      const { start, end } = outDutyCompletionDate;

      if (!start || !end) {
        return res.status(400).json({
          success: false,
          message: "Both start and end dates are required",
        });
      }

      startDate = new Date(start);
      endDate = new Date(end);

      if (isNaN(startDate) || isNaN(endDate)) {
        return res.status(400).json({
          success: false,
          message: "Invalid date format",
        });
      }

      if (endDate < startDate) {
        return res.status(400).json({
          success: false,
          message: "End date must be greater than or equal to start date",
        });
      }
    }

    // 🔻 Validate expense details
    if (!Array.isArray(expense_details) || expense_details.length === 0) {
      return res.status(400).json({
        success: false,
        message: "expense_details must be a non-empty array",
      });
    }

    let totalExpense = 0;

    for (let i = 0; i < expense_details.length; i++) {
      const exp = expense_details[i];

      if (!exp.name || typeof exp.name !== "string") {
        return res.status(400).json({
          success: false,
          message: `Expense ${i + 1}: name is required`,
        });
      }

      if (
        exp.amount === undefined ||
        isNaN(exp.amount) ||
        Number(exp.amount) < 0
      ) {
        return res.status(400).json({
          success: false,
          message: `Expense ${i + 1}: valid amount is required`,
        });
      }

      const expDate = new Date(exp.date);
      if (!exp.date || isNaN(expDate)) {
        return res.status(400).json({
          success: false,
          message: `Expense ${i + 1}: valid date is required`,
        });
      }

      // normalize
      exp.amount = Number(exp.amount);
      exp.date = expDate;

      totalExpense += exp.amount;

      // optional invoice validation
      if (exp.invoice) {
        if (
          (exp.invoice.public_id &&
            typeof exp.invoice.public_id !== "string") ||
          (exp.invoice.url && typeof exp.invoice.url !== "string")
        ) {
          return res.status(400).json({
            success: false,
            message: `Expense ${i + 1}: invalid invoice format`,
          });
        }
      }
    }

    // 🔻 Update document
    const updated = await OutDuty.findByIdAndUpdate(
      id,
      {
        outDutyCompletionDate: {
          start: startDate,
          end: endDate,
        },
        expense_details,
        totalExpense,
      },
      { new: true, runValidators: true },
    );

    // 🔻 Not found
    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "OutDuty not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Out duty completion & expenses updated successfully",
      data: updated,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};

const updateExpenseStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { expense_status, remarks } = req.body;

    // 🔻 Validate MongoDB ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid OutDuty ID",
      });
    }

    // 🔻 Validate status enum
    const allowedStatus = ["PENDING", "APPROVED", "REJECTED"];
    if (!expense_status || !allowedStatus.includes(expense_status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid expense status value",
      });
    }

    // 🔻 Find and update
    const updated = await OutDuty.findByIdAndUpdate(
      id,
      {
        expense_status,
        ...(remarks && { remarks }),
      },
      { new: true, runValidators: true },
    );

    // 🔻 Not found case
    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "OutDuty not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Expense status updated successfully",
      data: updated,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @desc   Get all out duties for a given emp_id with optional filters + pagination
// @route  GET /api/out-duty/get-out-duties-by-emp-id/:emp_id
// @query  out_duty_status, expense_status, page (default 1), limit (default 10)
// ─────────────────────────────────────────────────────────────────────────────
const VALID_STATUSES = ["PENDING", "APPROVED", "REJECTED"];

const getOutDutiesByEmpId = async (req, res) => {
  try {
    const { emp_id } = req.params;
    const { out_duty_status, expense_status, page = 1, limit = 10 } = req.query;

    const EMP_ID = emp_id?.trim()?.toLowerCase();
    if (!EMP_ID) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid emp_id" });
    }

    // ── status validation ────────────────────────────────────────────────────
    if (
      out_duty_status &&
      !VALID_STATUSES.includes(out_duty_status.toUpperCase())
    ) {
      return res.status(400).json({
        success: false,
        message: `Invalid out_duty_status. Allowed: ${VALID_STATUSES.join(", ")}.`,
      });
    }
    if (
      expense_status &&
      !VALID_STATUSES.includes(expense_status.toUpperCase())
    ) {
      return res.status(400).json({
        success: false,
        message: `Invalid expense_status. Allowed: ${VALID_STATUSES.join(", ")}.`,
      });
    }

    // ── build filter ─────────────────────────────────────────────────────────
    const filter = { emp_id: EMP_ID };

    if (out_duty_status) filter.out_duty_status = out_duty_status.toUpperCase();
    if (expense_status) filter.expense_status = expense_status.toUpperCase();

    // ── pagination ───────────────────────────────────────────────────────────
    const PAGE = Math.max(1, parseInt(page) || 1);
    const LIMIT = Math.min(100, Math.max(1, parseInt(limit) || 10));
    const SKIP = (PAGE - 1) * LIMIT;

    // ── queries (parallel) ───────────────────────────────────────────────────
    const [outDuties, totalDocuments, statusCounts, expenseCounts, expenseSum] =
      await Promise.all([
        OutDuty.find(filter).sort({ outDutyFrom: -1 }).skip(SKIP).limit(LIMIT),
        OutDuty.countDocuments(filter),

        // out_duty_status breakdown
        OutDuty.aggregate([
          { $match: { emp_id: EMP_ID } },
          { $group: { _id: "$out_duty_status", count: { $sum: 1 } } },
        ]),

        // expense_status breakdown
        OutDuty.aggregate([
          { $match: { emp_id: EMP_ID } },
          { $group: { _id: "$expense_status", count: { $sum: 1 } } },
        ]),

        // total expense sum
        OutDuty.aggregate([
          { $match: { emp_id: EMP_ID } },
          { $group: { _id: null, totalExpense: { $sum: "$totalExpense" } } },
        ]),
      ]);

    // ── shape status summaries ───────────────────────────────────────────────
    const toStatusMap = (arr) =>
      VALID_STATUSES.reduce((acc, s) => {
        acc[s] = arr.find((x) => x._id === s)?.count ?? 0;
        return acc;
      }, {});

    return res.status(200).json({
      success: true,
      message: "Out duties fetched successfully",
      data: {
        outDuties,
        pagination: {
          total: totalDocuments,
          page: PAGE,
          limit: LIMIT,
          totalPages: Math.ceil(totalDocuments / LIMIT),
        },
        summary: {
          out_duty_status: toStatusMap(statusCounts),
          expense_status: toStatusMap(expenseCounts),
          totalExpense: expenseSum[0]?.totalExpense ?? 0,
        },
      },
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @desc   Get all PENDING out duties (out_duty_status OR expense_status)
//         for employees under a given reporting manager
// @route  GET /api/out-duty/get-pending-out-duties-of-reporting-manager/:managerId
// @query  status_type  → "out_duty" | "expense" | omit for both  (optional)
// ─────────────────────────────────────────────────────────────────────────────
const getPendingOutDutiesOfReportingManager = async (req, res) => {
  try {
    const { managerId } = req.params;

    if (!managerId || !mongoose.Types.ObjectId.isValid(managerId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid reporting manager ID",
      });
    }

    const manager = await User.findById(managerId);
    if (!manager) {
      return res
        .status(404)
        .json({ success: false, message: "Manager not found" });
    }

    // Find all subordinates' emp_ids
    const subordinates = await User.find(
      { reportingManager: new mongoose.Types.ObjectId(String(managerId)) },
      { emp_id: 1 },
    );

    if (!subordinates.length) {
      return res.status(200).json({
        success: true,
        message: "No employees found under this manager",
        data: [],
      });
    }

    const empIds = subordinates.map((u) => u.emp_id);

    // Fetch records where EITHER status is still PENDING
    const pendingOutDuties = await OutDuty.find({
      emp_id: { $in: empIds },
      $or: [{ out_duty_status: "PENDING" }, { expense_status: "PENDING" }],
    }).sort({ outDutyFrom: -1 });

    return res.status(200).json({
      success: true,
      message: "Pending out duties fetched successfully",
      data: pendingOutDuties,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};

module.exports = {
  createOutPunch,
  updateOutDutyStatus,
  updateOutDutyCompletionAndExpense,
  updateExpenseStatus,
  getOutDutiesByEmpId,
  getPendingOutDutiesOfReportingManager,
};
