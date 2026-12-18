const { default: mongoose } = require("mongoose");
const MispunchForm = require("../models/MispunchForm");
const EmployeeAttendance = require("../models/EmployeeAttendance");
const User = require("../models/User");

const VALID_STATUSES = ["PENDING", "APPROVED", "REJECTED"];

exports.createMispunchRequest = async (req, res) => {
  try {
    const {
      emp_id,
      dateOfApplication,
      dateOfmisPunch,
      inTime,
      outTime,
      reason,
    } = req.body;

    const EMP_ID = emp_id?.trim()?.toLowerCase();

    const DATE_OF_APPLICATION = new Date(dateOfApplication);
    // DATE_OF_APPLICATION.setHours(0, 0, 0, 0);

    const DATE_OF_MIS_PUNCH = new Date(dateOfmisPunch);
    // DATE_OF_MIS_PUNCH.setHours(0, 0, 0, 0);

    if (
      !EMP_ID ||
      !reason ||
      isNaN(DATE_OF_APPLICATION.getTime()) ||
      isNaN(DATE_OF_MIS_PUNCH.getTime())
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid input data",
      });
    }

    if (
      !inTime?.time ||
      !inTime?.meridiem ||
      !outTime?.time ||
      !outTime?.meridiem
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid time format",
      });
    }

    inTime.meridiem = inTime.meridiem.toUpperCase();
    outTime.meridiem = outTime.meridiem.toUpperCase();

    const isEmployee = await User.findOne({ emp_id: EMP_ID });
    if (!isEmployee) {
      return res.status(400).json({
        success: false,
        message: "Employee not found",
      });
    }

    const existing = await MispunchForm.findOne({
      emp_id: EMP_ID,
      dateOfmisPunch: DATE_OF_MIS_PUNCH,
    });

    if (existing) {
      return res.status(400).json({
        success: false,
        message: "Request already exists for this date",
      });
    }

    const MISPUNCH_REQUEST = await MispunchForm.create({
      emp_id: EMP_ID,
      dateOfApplication: DATE_OF_APPLICATION,
      dateOfmisPunch: DATE_OF_MIS_PUNCH,
      inTime,
      outTime,
      reason,
    });
    //  send message
    const TEXT_MESSAGE = ``;

    return res.status(200).json({
      success: true,
      message: "Mispunch Request Created Successfully",
      data: MISPUNCH_REQUEST,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error creating mispunch request",
      error: error.message,
    });
  }
};

exports.updateMispunchRequest = async (req, res) => {
  try {
    const { emp_id, remark, status, presentStatus } = req.body;
    const { mispunchId } = req.params;

    const EMP_ID = emp_id?.trim()?.toLowerCase();
    const STATUS = status?.trim()?.toUpperCase();
    const PRESENT_STATUS = presentStatus?.trim()?.toUpperCase();

    if (!mongoose.Types.ObjectId.isValid(mispunchId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Mispunch ID",
      });
    }

    const employee = await User.findOne({ emp_id: EMP_ID });
    if (!employee) {
      return res.status(400).json({
        success: false,
        message: "Employee not found",
      });
    }

    const mispunch = await MispunchForm.findById(mispunchId);
    if (!mispunch) {
      return res.status(400).json({
        success: false,
        message: "Mispunch not found",
      });
    }

    if (["APPROVED", "REJECTED"].includes(mispunch.status)) {
      return res.status(400).json({
        success: false,
        message: "Already processed",
      });
    }

    // Date range
    const start = new Date(mispunch.dateOfmisPunch);
    start.setHours(0, 0, 0, 0);

    const end = new Date(mispunch.dateOfmisPunch);
    end.setHours(23, 59, 59, 999);

    // console.log(start);
    // console.log(end);
    // console.log(EMP_ID);
    console.log(mispunch.emp_id);

    const attendance = await EmployeeAttendance.findOne({
      emp_id: mispunch.emp_id,
      date: {
        $gte: start,
        $lte: end,
      },
    });

    // console.log(attendance);

    if (!attendance) {
      return res.status(400).json({
        success: false,
        message: "Attendance not found",
        data: attendance,
      });
    }

    // Update times
    attendance.inTime = `${mispunch.inTime.time} ${mispunch.inTime.meridiem}`;
    attendance.outTime = `${mispunch.outTime.time} ${mispunch.outTime.meridiem}`;

    // Convert to minutes
    const convertToMinutes = (time, meridiem) => {
      let [hours, minutes] = time.split(":").map(Number);

      if (meridiem === "PM" && hours !== 12) hours += 12;
      if (meridiem === "AM" && hours === 12) hours = 0;

      return hours * 60 + minutes;
    };

    const inMinutes = convertToMinutes(
      mispunch.inTime.time,
      mispunch.inTime.meridiem,
    );

    const outMinutes = convertToMinutes(
      mispunch.outTime.time,
      mispunch.outTime.meridiem,
    );

    attendance.workingHours = outMinutes - inMinutes;
    attendance.presentStatus = PRESENT_STATUS;

    await attendance.save();

    // Update mispunch
    mispunch.status = STATUS;
    mispunch.remark = remark || "N/A";
    await mispunch.save();

    return res.status(200).json({
      success: true,
      message: "Mispunch updated successfully",
      date: {
        attendance,
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error updating mispunch",
      error: error.message,
    });
  }
};

exports.getAllMispunchRequestsByEmpId = async (req, res) => {
  try {
    const { emp_id } = req.params;
    const { status, page = 1, limit = 10 } = req.query;

    const EMP_ID = emp_id?.trim()?.toLowerCase();

    if (!EMP_ID)
      return res.status(400).json({
        success: false,
        message: "Invalid input data",
      });

    const employee = await User.findOne({ emp_id: EMP_ID });
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "No Employee Found",
      });
    }

    // build filter
    const filter = { emp_id: EMP_ID };
    if (status) {
      const STATUS = status.trim().toUpperCase();
      if (!VALID_STATUSES.includes(STATUS)) {
        return res.status(400).json({
          success: false,
          message: `Invalid status value. Allowed values: ${VALID_STATUSES.join(", ")}.`,
        });
      }
      filter.status = STATUS;
    }

    const PAGE = Math.max(1, parseInt(page) || 1);
    const LIMIT = Math.min(100, Math.max(1, parseInt(limit) || 10));
    const SKIP = (PAGE - 1) * LIMIT;

    const [mispunchData, total] = await Promise.all([
      MispunchForm.find(filter)
        .sort({ dateOfmisPunch: -1 })
        .skip(SKIP)
        .limit(LIMIT)
        .populate("emp_id"),
      MispunchForm.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      message: "Mispunch Data Fetched Successfully",
      data: {
        mispunchData,
        pagination: {
          total,
          page: PAGE,
          limit: LIMIT,
          totalPages: Math.ceil(total / LIMIT),
        },
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! fetching employee mispunch data ",
      error: error.message,
    });
  }
};

exports.getAllPendingMispunchRequestsOfReportingManager = async (req, res) => {
  try {
    const { managerID } = req.params;
    const { status, page = 1, limit = 10 } = req.query;

    if (!managerID || !mongoose.Types.ObjectId.isValid(managerID)) {
      return res.status(400).json({
        success: false,
        message: `Invalid reporting manager ID`,
      });
    }
    const REPORTING_MANGER = await User.findById(managerID);

    if (!REPORTING_MANGER) {
      return res.status(404).json({
        success: false,
        message: "No User Found ",
      });
    }

    // default to PENDING if no status provided (preserve existing behaviour)
    const STATUS_FILTER = status ? status.trim().toUpperCase() : "PENDING";

    if (status && !VALID_STATUSES.includes(STATUS_FILTER)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status value. Allowed values: ${VALID_STATUSES.join(", ")}.`,
      });
    }

    const PAGE = Math.max(1, parseInt(page) || 1);
    const LIMIT = Math.min(100, Math.max(1, parseInt(limit) || 10));
    const SKIP = (PAGE - 1) * LIMIT;

    // fetch all of my employees mispunch reports filtered by status
    const pipeline = [
      {
        $match: {
          reportingManager: new mongoose.Types.ObjectId(String(managerID)),
        },
      },
      {
        $lookup: {
          from: "mispunchforms",
          localField: "emp_id",
          foreignField: "emp_id",
          as: "misspunches",
        },
      },
      {
        $unwind: {
          path: "$misspunches",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $match: {
          "misspunches.status": STATUS_FILTER,
        },
      },
      {
        $project: {
          _id: 1,
          username: 1,
          role: 1,
          designation: 1,
          email: 1,
          phone: 1,
          emp_id: 1,
          misspunches: 1,
        },
      },
    ];

    const [misspunches, countResult] = await Promise.all([
      User.aggregate([...pipeline, { $skip: SKIP }, { $limit: LIMIT }]),
      User.aggregate([...pipeline, { $count: "total" }]),
    ]);

    const total = countResult[0]?.total ?? 0;

    return res.status(200).json({
      success: true,
      message: "successfully fetched the mispunch requests",
      data: {
        misspunches,
        pagination: {
          total,
          page: PAGE,
          limit: LIMIT,
          totalPages: Math.ceil(total / LIMIT),
        },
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

exports.getMispunchDataOfEmployeeByDateRange = async (req, res) => {
  try {
    const {
      startDate,
      endDate,
      emp_id,
      status,
      page = 1,
      limit = 10,
    } = req.query;

    if (!startDate || !endDate || !emp_id) {
      return res.status(400).json({
        success: false,
        message: `invalid values`,
      });
    }

    const EMP_ID = emp_id?.trim()?.toLowerCase();

    if (!EMP_ID) {
      return res.status(400).json({
        success: false,
        message: `Invalid employee id`,
      });
    }

    const START_DATE = new Date(startDate);
    START_DATE.setHours(0, 0, 0, 0);
    const END_DATE = new Date(endDate);
    END_DATE.setHours(23, 59, 59, 999);

    if (isNaN(START_DATE.getTime()) || isNaN(END_DATE.getTime())) {
      return res.status(400).json({
        success: false,
        message: `invalid start and end dates`,
      });
    }

    const filter = {
      emp_id: EMP_ID,
      dateOfmisPunch: { $gte: START_DATE, $lte: END_DATE },
    };

    if (status) {
      const STATUS = status.trim().toUpperCase();
      if (!VALID_STATUSES.includes(STATUS)) {
        return res.status(400).json({
          success: false,
          message: `Invalid status value. Allowed values: ${VALID_STATUSES.join(", ")}.`,
        });
      }
      filter.status = STATUS;
    }

    const PAGE = Math.max(1, parseInt(page) || 1);
    const LIMIT = Math.min(100, Math.max(1, parseInt(limit) || 10));
    const SKIP = (PAGE - 1) * LIMIT;

    const [MISPUNCH_SUMMERY, MISPUNCH_DATA, total] = await Promise.all([
      MispunchForm.aggregate([
        { $match: filter },
        {
          $group: {
            _id: "$status",
            totalMisspunch: { $sum: 1 },
          },
        },
      ]),
      MispunchForm.find(filter)
        .sort({ dateOfmisPunch: -1 })
        .skip(SKIP)
        .limit(LIMIT),
      MispunchForm.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      message: "successfully fetched the mispunch data",
      data: {
        summery: MISPUNCH_SUMMERY,
        mispunchData: MISPUNCH_DATA,
        pagination: {
          total,
          page: PAGE,
          limit: LIMIT,
          totalPages: Math.ceil(total / LIMIT),
        },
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
