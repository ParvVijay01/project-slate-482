const { default: mongoose } = require("mongoose");
const { parseDateRange } = require("../../helper/RollNumber");
const Attendance = require("../../models/Attendance");
const AttendanceRegularization = require("../../models/AttendanceRegularization");
const EmployeeAttendance = require("../../models/EmployeeAttendance");
const LeaveForm = require("../../models/LeaveForm");
const Student = require("../../models/Student");
const User = require("../../models/User");
const ExcelJS = require("exceljs");

exports.getAttendenceGroupsByDateAndCount = async (req, res) => {
  const { page, limit, startDate, endDate, searchmode, isDateRange, rollno } =
    req.query;

  // console.log(isDateRange, typeof isDateRange);
  console.log(startDate);
  console.log(endDate);

  const PAGE = Number(page);
  const LIMIT = Number(limit);
  const SKIP = (PAGE - 1) * LIMIT;

  if (isNaN(PAGE) || isNaN(LIMIT)) {
    return res.status(400).json({
      success: false,
      message: "Invalid page or Limit",
    });
  }

  if (isDateRange === "true" && !startDate && !endDate) {
    return res.status(400).json({
      success: false,
      message: `invalid date ranges`,
    });
  }

  let searchCriteria = {};
  let STUDENT = {};
  if (searchmode === "STUDENT") {
    // if(!roll)
    // console.log(rollno);

    if (!rollno || isNaN(Number(rollno))) {
      return res.status(400).json({
        success: false,
        message: `invalid roll number`,
      });
    }

    const isStudentFound = await Student.findOne({ rollNo: rollno }).select(
      "name rollNo batch parent image mobileNumber status sessionYear",
    );
    if (!isStudentFound) {
      return res.status(404).json({
        success: false,
        message: `student not found
        `,
      });
    }

    STUDENT = isStudentFound;

    searchCriteria["rollNo"] = `${rollno}`;
  }

  if (isDateRange === "true" && startDate && endDate) {
    const dateRange_1 = parseDateRange(startDate);
    const dateRange_2 = parseDateRange(endDate);
    searchCriteria["date"] = {
      $gte: dateRange_1.startOfDay,
      $lte: dateRange_2.endOfDay,
    };
  }
  // parseDateRange
  // console.log(searchCriteria);

  try {
    const attendence = await Attendance.aggregate([
      { $match: searchCriteria },
      {
        $group: {
          _id: "$date",
          count: { $sum: 1 },
          inTime: { $first: "$inTime" },
          outTime: { $first: "$outTime" },
          presentStatus: { $first: "$presentStatus" },
        },
      },
      {
        $sort: { _id: -1 },
      },
      {
        $skip: SKIP,
      },
      {
        $limit: LIMIT,
      },
      {
        $project: {
          _id: 0,
          date: "$_id",
          count: 1,
          inTime: "$inTime",
          outTime: "$outTime",
          presentStatus: "$presentStatus",
        },
      },
    ]);

    const totalAttendences = await Attendance.aggregate([
      { $match: searchCriteria },
      {
        $group: {
          _id: "$date",
          count: { $sum: 1 },
        },
      },
      {
        $count: "total",
      },
    ]);

    // console.log(totalAttendences[0]?.total);
    const total = totalAttendences[0]?.total || 0;

    return res.status(200).json({
      success: true,
      message: "attendance fetched",
      data: {
        attendence,
        student: STUDENT,
        pagination: {
          page: PAGE,
          limit: LIMIT,
          total: total,
          totalPages: Math.ceil(total / LIMIT),
        },
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! getting attendence details ",
      error: error.message,
    });
  }
};

// Delete attendance by date
exports.deleteAttendanceByDate = async (req, res) => {
  try {
    const { date } = req.query;

    if (!date) {
      return res.status(400).json({
        success: false,
        message: "Date is required as a query parameter",
      });
    }

    const { parseDateRange } = require("../../helper/RollNumber");
    const dateRange = parseDateRange(date);

    // Delete all attendance records for the given date
    const result = await Attendance.deleteMany({
      date: {
        $gte: dateRange.startOfDay,
        $lte: dateRange.endOfDay,
      },
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({
        success: false,
        message: `No attendance records found for date: ${date}`,
      });
    }

    return res.status(200).json({
      success: true,
      message: `Successfully deleted ${result.deletedCount} attendance record(s) for date: ${date}`,
      deletedCount: result.deletedCount,
    });
  } catch (error) {
    console.error("Error deleting attendance by date:", error);
    res.status(500).json({
      success: false,
      message: "Error while deleting attendance",
      error: error.message,
    });
  }
};

exports.getEmployeeAttendanceReport = async (req, res) => {
  try {
    const { employeeId, startDate, endDate } = req.query;

    // Validation
    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: "startDate and endDate are required",
      });
    }

    // Date Range
    const START_DATE = new Date(startDate);
    START_DATE.setHours(0, 0, 0, 0);

    const END_DATE = new Date(endDate);
    END_DATE.setHours(23, 59, 59, 999);

    // Attendance Filter
    const attendanceFilter = {
      date: {
        $gte: START_DATE,
        $lte: END_DATE,
      },
    };

    // Leave Filter
    const leaveFilter = {
      leaveStatus: "APPROVED",
      leaveFrom: {
        $lte: END_DATE,
      },
      leaveTo: {
        $gte: START_DATE,
      },
    };

    // Employee Specific Filter
    if (employeeId) {
      attendanceFilter.emp_id = employeeId.trim()?.toLowerCase();

      const EMPLOYEE = await User.findOne({
        emp_id: employeeId.trim().toLowerCase(),
      }).select("_id name emp_id email");

      if (!EMPLOYEE) {
        return res.status(404).json({
          success: false,
          message: "Employee not found",
        });
      }

      leaveFilter.user = EMPLOYEE._id;
    }

    // Fetch Attendance
    const attendance = await EmployeeAttendance.find(attendanceFilter).sort({
      date: 1,
    });

    // Aggregate Attendance Statuses
    const attendanceAggregation = await EmployeeAttendance.aggregate([
      {
        $match: attendanceFilter,
      },
      {
        $group: {
          _id: "$presentStatus",
          total: {
            $sum: 1,
          },
        },
      },
    ]);

    // Full Status Names
    const attendanceSummary = {
      PRESENT: 0,
      ABSENT: 0,
      OUT_DUTY: 0,
      WEEK_OFF: 0,
      HOLIDAY: 0,
      HALF_DAY_PAID_LEAVE: 0,
      HALF_DAY_UNPAID_LEAVE: 0,
      PAID_LEAVE: 0,
      UNPAID_LEAVE: 0,
      ABSENT_SECOND_HALF: 0,
      ABSENT_FIRST_HALF: 0,
      MIS_PUNCH: 0,
    };

    // Mapping
    const STATUS_MAP = {
      P: "PRESENT",
      A: "ABSENT",
      OD: "OUT_DUTY",
      WO: "WEEK_OFF",
      HO: "HOLIDAY",
      HDPL: "HALF_DAY_PAID_LEAVE",
      HDUPL: "HALF_DAY_UNPAID_LEAVE",
      PL: "PAID_LEAVE",
      UPL: "UNPAID_LEAVE",
      "AB/SH": "ABSENT_SECOND_HALF",
      "AB/FH": "ABSENT_FIRST_HALF",
      MIS: "MIS_PUNCH",
    };

    // Convert Aggregation
    attendanceAggregation.forEach((item) => {
      const FULL_STATUS_NAME = STATUS_MAP[item._id];

      if (FULL_STATUS_NAME) {
        attendanceSummary[FULL_STATUS_NAME] = item.total;
      }
    });

    // Fetch Approved Leaves
    const approvedLeaves = await LeaveForm.find(leaveFilter)
      .populate("user", "name emp_id email")
      .sort({ leaveFrom: 1 });

    // Totals
    const totalAttendanceRecords = attendance.length;

    const totalPresentDays =
      attendanceSummary.PRESENT +
      attendanceSummary.PAID_LEAVE +
      attendanceSummary.HALF_DAY_PAID_LEAVE +
      attendanceSummary.OUT_DUTY;

    const totalAbsentDays =
      attendanceSummary.ABSENT +
      attendanceSummary.UNPAID_LEAVE +
      attendanceSummary.HALF_DAY_UNPAID_LEAVE +
      attendanceSummary.ABSENT_FIRST_HALF +
      attendanceSummary.ABSENT_SECOND_HALF;

    return res.status(200).json({
      success: true,
      message: "Employee attendance report fetched successfully",

      filters: {
        employeeId: employeeId || null,
        startDate: START_DATE,
        endDate: END_DATE,
      },

      attendanceSummary: {
        totalAttendanceRecords,
        totalPresentDays,
        totalAbsentDays,
        allAttendanceStatuses: attendanceSummary,
      },

      attendanceRecords: attendance,

      approvedLeaves,
    });
  } catch (error) {
    console.log(error);

    return res.status(500).json({
      success: false,
      message: "Error while fetching employee attendance report",
      error: error.message,
    });
  }
};

exports.regularizeAttendance = async (req, res) => {
  try {
    const { emp_id, date, reason, updatedby, startTime, endTime, status } =
      req.body;

    const EMP_ID = emp_id?.trim()?.toLowerCase();
    const STATUS = status?.trim()?.toUpperCase();

    if (!startTime || !endTime) {
      return res.status(400).json({
        success: false,
        message: `Invalid Emp Arrival/Departure Time`,
      });
    }

    if (!date || !reason || !updatedby || !EMP_ID) {
      return res.status(400).json({
        success: false,
        message: `invalid date/reason/updated by`,
      });
    }

    if (
      ![
        "P", // present
        "A", // absent
        "OD", // out duty
        "WO", // week off
        "HO", // holyday
        "HD", // undefined half day yet to regularize
        "HDPL", // halfday paid leave
        "HDUPL", // halday unpaid leave
        "PL", // paid leave
        "UPL", // unpaid leave
        "AB/SH", // absent second half
        "AB/FH", // absend first half
        "MIS", // absend first half
        "WFH", // absend first half
      ].includes(STATUS)
    ) {
      return res.status(400).json({
        success: false,
        message: `Invalid Present Status`,
      });
    }

    const START_DATE = new Date(date);
    START_DATE.setHours(0, 0, 0, 0);
    const END_DATE = new Date(date);
    END_DATE.setHours(23, 59, 59, 999);

    // EMP NEW WORK HOURS
    const [EMP_ARRIVAL_TIME_HR, EMP_ARRIVAL_MIN] = startTime
      ?.split(":")
      .map(Number);
    const [EMP_DEPARTURE_TIME_HR, EMP_DEPARTURE_MIN] = endTime
      ?.split(":")
      .map(Number);

    const EMP_WORK_HOURS = Math.abs(
      EMP_DEPARTURE_TIME_HR * 60 +
        EMP_DEPARTURE_MIN -
        (EMP_ARRIVAL_TIME_HR * 60 + EMP_ARRIVAL_MIN),
    );

    // find employee
    const employee = await User.findOne({ emp_id: EMP_ID });

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found",
      });
    }
    const EMPLOYEE = employee.toObject();

    const EMP_BASE_WORK_HOUR = EMPLOYEE.shiftDetails.workingHours * 60;
    const [EMP_BASE_ARRIVAL_TIME_HR, EMP_BASE_ARRIVAL_TIME_MIN] =
      EMPLOYEE?.shiftDetails?.shiftStart?.split(":").map(Number);

    const [EMP_BASE_DEPARTURE_TIME_HR, EMP_BASE_DEPARTURE_TIME_MIN] =
      EMPLOYEE?.shiftDetails?.shiftEnd?.split(":").map(Number);

    const EMP_ATTENDANCE = await EmployeeAttendance.findOne({
      emp_id: EMP_ID,
      date: {
        $gte: START_DATE,
        $lte: END_DATE,
      },
    });

    if (!EMP_ATTENDANCE) {
      return res.status(404).json({
        success: false,
        message: "Employee Attendance not found",
      });
    }
    const EMP_ATT = EMP_ATTENDANCE.toObject();

    if (
      [
        "WO",
        "PL", // paid leave
        "UPL", // unpaid leave
        "WFH", // absend first half
      ].includes(STATUS)
    ) {
      EMP_ATTENDANCE.presentStatus = STATUS;
      EMP_ATTENDANCE.inTime = "";
      EMP_ATTENDANCE.outTime = "";
      EMP_ATTENDANCE.earlyComming = 0;
      EMP_ATTENDANCE.lateComming = 0;
      EMP_ATTENDANCE.lateDeparture = 0;
      EMP_ATTENDANCE.earlyDeparture = 0;

      const ATTENDANCE_REGULARIZATION = new AttendanceRegularization({
        ...EMP_ATT,
        reason,
        updatedby,
      });

      await Promise.all([
        EMP_ATTENDANCE.save(),
        ATTENDANCE_REGULARIZATION.save(),
      ]);

      return res.status(200).json({
        success: true,
        message: "Attendance Updated",
      });
    }

    EMP_ATTENDANCE.presentStatus = STATUS;
    EMP_ATTENDANCE.inTime = startTime;
    EMP_ATTENDANCE.outTime = endTime;

    // base timing
    const EMP_BASE_ARRIVAL_TIME =
      EMP_BASE_ARRIVAL_TIME_HR * 60 + EMP_BASE_ARRIVAL_TIME_MIN;
    const EMP_BASE_DEPARTURE_TIME =
      EMP_BASE_DEPARTURE_TIME_HR * 60 + EMP_BASE_DEPARTURE_TIME_MIN;

    // new timing
    const EMP_ARRIVED_AT = EMP_ARRIVAL_TIME_HR * 60 + EMP_ARRIVAL_MIN;
    const EMP_DEPARTED_AT = EMP_DEPARTURE_TIME_HR * 60 + EMP_DEPARTURE_MIN;

    const ARRIVAL_TIME_DIFFERENCE = Math.abs(
      EMP_ARRIVED_AT - EMP_BASE_ARRIVAL_TIME,
    );

    const DEPARTURE_TIME_DIFFERENCE = Math.abs(
      EMP_DEPARTED_AT - EMP_BASE_DEPARTURE_TIME,
    );

    EMP_ATTENDANCE.workingHours = EMP_DEPARTED_AT - EMP_ARRIVED_AT;
    if (EMP_ARRIVED_AT < EMP_BASE_ARRIVAL_TIME) {
      // eearly comming
      EMP_ATTENDANCE.earlyComming = ARRIVAL_TIME_DIFFERENCE;
      EMP_ATTENDANCE.lateComming = 0;
    } else {
      // late comming
      EMP_ATTENDANCE.earlyComming = 0;
      EMP_ATTENDANCE.lateComming = ARRIVAL_TIME_DIFFERENCE;
    }

    if (EMP_DEPARTED_AT > EMP_BASE_DEPARTURE_TIME) {
      // late departure
      EMP_ATTENDANCE.lateDeparture = DEPARTURE_TIME_DIFFERENCE;
      EMP_ATTENDANCE.earlyDeparture = 0;
    } else {
      // early departure
      EMP_ATTENDANCE.lateDeparture = 0;
      EMP_ATTENDANCE.earlyDeparture = DEPARTURE_TIME_DIFFERENCE;
    }
    //

    const ATTENDANCE_REGULARIZATION = new AttendanceRegularization({
      ...EMP_ATT,
      reason,
      updatedby,
    });

    await Promise.all([
      EMP_ATTENDANCE.save(),
      ATTENDANCE_REGULARIZATION.save(),
    ]);

    return res.status(200).json({
      success: true,
      message: "Attendance Updated",
      // data:
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Updating Attendance ",
      error: error.message,
    });
  }
};
exports.regularizeAttendanceV2 = async (req, res) => {
  try {
    const { emp_id, attendance_id, shift, status, reason, updatedby } =
      req.body;

    const EMP_ID = emp_id?.trim()?.toLowerCase();
    const STATUS = status?.trim()?.toUpperCase();

    if (!shift || !shift.startTime || !shift.endTime) {
      return res.status(400).json({
        success: false,
        message: `Invalid Emp Arrival/Departure Time`,
      });
    }

    if (!mongoose.Types.ObjectId.isValid(attendance_id)) {
      return res.status(400).json({
        success: false,
        message: `Invalid Attendance ID`,
      });
    }

    if (!reason || !updatedby || !EMP_ID) {
      return res.status(400).json({
        success: false,
        message: `invalid date/reason/updated by`,
      });
    }

    if (
      ![
        "P", // present
        "A", // absent
        "OD", // out duty
        "WO", // week off
        "HO", // holyday
        "HD", // undefined half day yet to regularize
        "HDPL", // halfday paid leave
        "HDUPL", // halday unpaid leave
        "PL", // paid leave
        "UPL", // unpaid leave
        "AB/SH", // absent second half
        "AB/FH", // absend first half
        "MIS", // absend first half
        "WFH", // absend first half
        "WO/W", // absend first half
        "HO/W", // absend first half
      ].includes(STATUS)
    ) {
      return res.status(400).json({
        success: false,
        message: `Invalid Present Status`,
      });
    }

    // const START_DATE = new Date(date);
    // START_DATE.setHours(0, 0, 0, 0);
    // const END_DATE = new Date(date);
    // END_DATE.setHours(23, 59, 59, 999);

    //^ EMP NEW Shift WORK HOURS
    const [EMP_SHIFT_IN_TIME_HR, EMP_SHIFT_IN_TIME_MIN] = shift.startTime
      ?.split(":")
      .map(Number);
    const [EMP_SHIFT_OUT_TIME_HR, EMP_SHIFT_OUT_TIME_MIN] = shift.endTime
      ?.split(":")
      .map(Number);

    const EMP_SHIFT_WORK_HOURS = Math.abs(
      EMP_SHIFT_OUT_TIME_HR * 60 +
        EMP_SHIFT_OUT_TIME_MIN -
        (EMP_SHIFT_IN_TIME_HR * 60 + EMP_SHIFT_IN_TIME_MIN),
    );

    // find employee and attendacne of that day
    const [employee, EMP_ATTENDANCE] = await Promise.all([
      User.findOne({ emp_id: EMP_ID }),
      EmployeeAttendance.findOne({
        _id: new mongoose.Types.ObjectId(attendance_id),
      }),
    ]);

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found",
      });
    }

    if (!EMP_ATTENDANCE) {
      return res.status(404).json({
        success: false,
        message: "Attendance not found",
      });
    }

    const EMPLOYEE = employee.toObject();

    //^ Employee Current Work Timings
    // const EMP_BASE_WORK_HOUR = attendance.inTime * 60;
    const [EMP_BASE_ARRIVAL_TIME_HR, EMP_BASE_ARRIVAL_TIME_MIN] =
      EMP_ATTENDANCE?.inTime?.split(":").map(Number);

    const [EMP_BASE_DEPARTURE_TIME_HR, EMP_BASE_DEPARTURE_TIME_MIN] =
      EMP_ATTENDANCE?.outTime?.split(":").map(Number);

    if (
      [
        "WO",
        // "OD",
        "WFH", // absend first half
        "HO", // absend first half
      ].includes(STATUS)
    ) {
      EMP_ATTENDANCE.presentStatus = STATUS;
      EMP_ATTENDANCE.inTime = "";
      EMP_ATTENDANCE.outTime = "";
      EMP_ATTENDANCE.earlyComming = 0;
      EMP_ATTENDANCE.lateComming = 0;
      EMP_ATTENDANCE.lateDeparture = 0;
      EMP_ATTENDANCE.earlyDeparture = 0;

      const ATTENDANCE_REGULARIZATION = new AttendanceRegularization({
        ...EMP_ATTENDANCE,
        inTime: "-",
        outTime: "",
        emp_id: EMP_ID,
        date: EMP_ATTENDANCE.date,
        emp_name: EMPLOYEE.username,
        reason,
        updatedby,
      });

      await Promise.all([
        EMP_ATTENDANCE.save(),
        ATTENDANCE_REGULARIZATION.save(),
      ]);

      return res.status(200).json({
        success: true,
        message: "Attendance Updated",
      });
    }

    EMP_ATTENDANCE.presentStatus = STATUS;
    let IN_OUT_UNAVAILABLE = false;
    if (!EMP_ATTENDANCE.inTime && !EMP_ATTENDANCE.outTime) {
      EMP_ATTENDANCE.inTime = shift.startTime;
      EMP_ATTENDANCE.outTime = shift.endTime;
      IN_OUT_UNAVAILABLE = true;
    }

    const SHIFT_ARRIVAL =
      (EMP_SHIFT_IN_TIME_HR * 60 ?? 0) + (EMP_SHIFT_IN_TIME_MIN ?? 0);
    const EMP_ARRIVAL =
      (EMP_BASE_ARRIVAL_TIME_HR * 60 ?? 0) + (EMP_BASE_ARRIVAL_TIME_MIN ?? 0);
    const SHIFT_DEPARTURE =
      (EMP_SHIFT_OUT_TIME_HR * 60 ?? 0) + (EMP_SHIFT_OUT_TIME_MIN ?? 0);
    const EMP_DEPARTURE =
      (EMP_BASE_DEPARTURE_TIME_HR * 60 ?? 0) +
      (EMP_BASE_DEPARTURE_TIME_MIN ?? 0);

    // early comming , early departure , late comming , late departure

    if (IN_OUT_UNAVAILABLE) {
      EMP_ATTENDANCE.lateComming = 0;
      EMP_ATTENDANCE.earlyComming = 0;
      EMP_ATTENDANCE.lateDeparture = 0;
      EMP_ATTENDANCE.earlyDeparture = 0;
      EMP_ATTENDANCE.workingHours = Math.abs(SHIFT_DEPARTURE - SHIFT_ARRIVAL);
    } else {
      if (EMP_ARRIVAL > SHIFT_ARRIVAL) {
        EMP_ATTENDANCE.lateComming = Math.abs(SHIFT_ARRIVAL - EMP_ARRIVAL) ?? 0;
        EMP_ATTENDANCE.earlyComming = 0;
      } else {
        EMP_ATTENDANCE.lateComming = 0;
        EMP_ATTENDANCE.earlyComming =
          Math.abs(EMP_ARRIVAL - SHIFT_ARRIVAL) ?? 0;
      }

      if (EMP_DEPARTURE > SHIFT_DEPARTURE) {
        EMP_ATTENDANCE.lateDeparture =
          Math.abs(SHIFT_DEPARTURE - EMP_DEPARTURE) ?? 0;
        EMP_ATTENDANCE.earlyDeparture = 0;
      } else {
        EMP_ATTENDANCE.lateDeparture = 0;
        EMP_ATTENDANCE.earlyDeparture =
          Math.abs(EMP_DEPARTURE - SHIFT_DEPARTURE) ?? 0;
      }
    }

    const ATTENDANCE_REGULARIZATION = new AttendanceRegularization({
      ...EMP_ATTENDANCE,
      inTime: EMP_ATTENDANCE?.inTime ?? "-",
      outTime: EMP_ATTENDANCE?.outTime ?? "",
      emp_id: EMP_ID,
      date: EMP_ATTENDANCE.date,
      emp_name: EMPLOYEE.username,
      reason,
      updatedby,
    });

    await Promise.all([
      EMP_ATTENDANCE.save(),
      ATTENDANCE_REGULARIZATION.save(),
    ]);

    return res.status(200).json({
      success: true,
      message: "Attendance Updated",
      // data:
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Updating Attendance ",
      error: error.message,
    });
  }
};

exports.getAttendaceReportSheet = async (req, res) => {
  try {
    const { start_date, end_date } = req.query;

    const START_DATE = new Date(start_date);
    START_DATE.setHours(0, 0, 0, 0);

    const END_DATE = new Date(end_date);
    END_DATE.setHours(23, 59, 59, 999);

    // attendance here
    // const ATTENDANCE = await EmployeeAttendance.find({
    //   isEmployee: true,
    //   date: {
    //     $gte: START_DATE,
    //     $lte: END_DATE,
    //   },
    // }).sort({ date: 1 });

    const USER_ATTENDANCE = await User.aggregate([
      {
        $match: {
          isEmployee: true,
        },
      },
      {
        $lookup: {
          from: "employeeattendances",
          let: {
            empId: "$emp_id",
          },
          pipeline: [
            {
              $match: {
                $expr: {
                  $eq: ["$emp_id", "$$empId"],
                },
                date: {
                  $gte: START_DATE,
                  $lte: END_DATE,
                },
              },
            },
            {
              $facet: {
                attendance: [
                  {
                    $sort: {
                      date: 1,
                    },
                  },
                ],
                summary: [
                  {
                    $group: {
                      _id: "$presentStatus",
                      count: {
                        $sum: 1,
                      },
                    },
                  },
                ],
              },
            },
          ],
          as: "attendanceData",
        },
      },
      {
        $unwind: {
          path: "$attendanceData",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $addFields: {
          attendance: "$attendanceData.attendance",

          attendanceSummary: {
            $mergeObjects: [
              {
                P: 0,
                A: 0,
                OD: 0,
                WO: 0,
                HO: 0,
                HD: 0,
                HDPL: 0,
                HDUPL: 0,
                PL: 0,
                UPL: 0,
                "AB/SH": 0,
                "AB/FH": 0,
                MIS: 0,
                WFH: 0,
                "WO/W": 0, // week off
                "HO/W": 0, // holyday
              },
              {
                $arrayToObject: {
                  $map: {
                    input: "$attendanceData.summary",
                    as: "item",
                    in: {
                      k: "$$item._id",
                      v: "$$item.count",
                    },
                  },
                },
              },
            ],
          },
        },
      },
      {
        $project: {
          attendanceData: 0,
        },
      },
    ]);

    return res.status(200).json({
      success: true,
      message: "Attendance fetched successfully",
      data: {
        attendances: USER_ATTENDANCE,
      },
    });

    // fetch leaves and mispunches
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! fetchig attendace report sheet ",
      error: error.message,
    });
  }
};

/**
 * GET /api/attendance/get-team-attendance-by-reporting-manager?managerId=<emp_id>&startDate=YYYY-MM-DD&endDate=YYYY-MM-DD
 * Fetches attendance of all employees reporting to the given manager,
 * with a per-employee status count summary (missing statuses default to 0).
 */
exports.getTeamAttendanceByReportingManager = async (req, res) => {
  try {
    const { managerId, startDate, endDate } = req.query;

    if (!managerId || !managerId.trim()) {
      return res.status(400).json({
        success: false,
        message: "managerId is required",
      });
    }

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: "startDate and endDate are required",
      });
    }

    const START_DATE = new Date(startDate);
    START_DATE.setHours(0, 0, 0, 0);

    const END_DATE = new Date(endDate);
    END_DATE.setHours(23, 59, 59, 999);

    if (isNaN(START_DATE.getTime()) || isNaN(END_DATE.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid date format",
      });
    }

    const MANAGER = await User.findOne({
      emp_id: managerId.trim().toLowerCase(),
    }).select("_id emp_id username designation");

    if (!MANAGER) {
      return res.status(404).json({
        success: false,
        message: "Reporting manager not found",
      });
    }

    const TEAM_ATTENDANCE = await User.aggregate([
      {
        $match: {
          reportingManager: MANAGER._id,
        },
      },
      {
        $lookup: {
          from: "employeeattendances",
          let: {
            empId: "$emp_id",
          },
          pipeline: [
            {
              $match: {
                $expr: {
                  $eq: ["$emp_id", "$$empId"],
                },
                date: {
                  $gte: START_DATE,
                  $lte: END_DATE,
                },
              },
            },
            {
              $facet: {
                attendance: [
                  {
                    $sort: {
                      date: 1,
                    },
                  },
                ],
                summary: [
                  {
                    $group: {
                      _id: "$presentStatus",
                      count: {
                        $sum: 1,
                      },
                    },
                  },
                ],
              },
            },
          ],
          as: "attendanceData",
        },
      },
      {
        $unwind: {
          path: "$attendanceData",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $addFields: {
          attendance: { $ifNull: ["$attendanceData.attendance", []] },

          // every possible presentStatus defaults to 0, overwritten by actual counts
          attendanceSummary: {
            $mergeObjects: [
              {
                P: 0,
                A: 0,
                OD: 0,
                WO: 0,
                "WO/W": 0,
                "HO/W": 0,
                HO: 0,
                HD: 0,
                HDPL: 0,
                HDUPL: 0,
                PL: 0,
                UPL: 0,
                "AB/SH": 0,
                "AB/FH": 0,
                MIS: 0,
                WFH: 0,
              },
              {
                $arrayToObject: {
                  $map: {
                    input: { $ifNull: ["$attendanceData.summary", []] },
                    as: "item",
                    in: {
                      k: "$$item._id",
                      v: "$$item.count",
                    },
                  },
                },
              },
            ],
          },
        },
      },
      {
        $project: {
          emp_id: 1,
          username: 1,
          designation: 1,
          role: 1,
          shiftDetails: 1,
          attendance: 1,
          attendanceSummary: 1,
        },
      },
    ]);

    return res.status(200).json({
      success: true,
      message: "Team attendance fetched successfully",
      data: {
        reportingManager: {
          emp_id: MANAGER.emp_id,
          username: MANAGER.username,
          designation: MANAGER.designation,
        },
        filters: {
          startDate: START_DATE,
          endDate: END_DATE,
        },
        totalEmployees: TEAM_ATTENDANCE.length,
        employees: TEAM_ATTENDANCE,
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! fetching team attendance by reporting manager",
      error: error.message,
    });
  }
};

// Delete attendance by date
exports.deleteEmpAttendanceByDate = async (req, res) => {
  try {
    const { date } = req.query;

    if (!date) {
      return res.status(400).json({
        success: false,
        message: "Date is required as a query parameter",
      });
    }

    const { parseDateRange } = require("../../helper/RollNumber");
    const dateRange = parseDateRange(date);

    // Delete all attendance records for the given date
    const result = await EmployeeAttendance.deleteMany({
      date: {
        $gte: dateRange.startOfDay,
        $lte: dateRange.endOfDay,
      },
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({
        success: false,
        message: `No attendance records found for date: ${date}`,
      });
    }

    return res.status(200).json({
      success: true,
      message: `Successfully deleted ${result.deletedCount} attendance record(s) for date: ${date}`,
      deletedCount: result.deletedCount,
    });
  } catch (error) {
    console.error("Error deleting attendance by date:", error);
    res.status(500).json({
      success: false,
      message: "Error while deleting attendance",
      error: error.message,
    });
  }
};

exports.exportStudentAttendanceinExcel = async (req, res) => {
  try {
    const { date } = req.query;

    if (!date) {
      return res.status(400).json({
        success: false,
        message: `No Date Provided`,
      });
    }

    const START_OF_DATE = new Date(date);
    START_OF_DATE.setHours(0, 0, 0, 0);
    const END_OF_DATE = new Date(date);
    END_OF_DATE.setHours(23, 59, 59, 999);

    const STUDENT_ATTENDANCE = await Attendance.find({
      date: {
        $gte: START_OF_DATE,
        $lte: END_OF_DATE,
      },
    }).lean();

    if (STUDENT_ATTENDANCE.length <= 0) {
      return res.status(404).json({
        success: false,
        message: "No Attendance Found...",
      });
    }

    // convert data into excel
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet(
      `Student Attendance ${new Date().toDateString()}`,
    );
    worksheet.columns = [
      { header: "Roll Number", key: "rollNo", width: 14 },
      { header: "Student Name", key: "name", width: 25 },
      { header: "Date", key: "date", width: 14 },
      { header: "Status", key: "presentStatus", width: 10 },
      { header: "In Time", key: "inTime", width: 12 },
      { header: "Out Time", key: "outTime", width: 12 },
    ];

    STUDENT_ATTENDANCE.forEach((attendance) => {
      worksheet.addRow({
        rollNo: attendance?.rollNo ?? "-",
        name: attendance?.name ?? "-",
        date: attendance?.date ?? "-",
        presentStatus: attendance?.presentStatus ?? "-",
        inTime: attendance?.inTime ?? "-",
        outTime: attendance?.outTime ?? "-",
      });
    });

    // Style header row
    worksheet.getRow(1).eachCell((cell) => {
      cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF1F4E78" },
      };
    });

    worksheet.views = [{ state: "frozen", xSplit: 0, ySplit: 1 }];

    const FILE_NAME = "STUDENT_ATTENDANCE.xlsx";

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader("Content-Disposition", `attachment; filename="${FILE_NAME}"`);

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Fetching Attendance Excel ",
      error: error,
    });
  }
};
