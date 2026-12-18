const { default: mongoose, mongo } = require("mongoose");
const User = require("../models/User");
const Documents = require("../models/Documents");
const LeaveForm = require("../models/LeaveForm");
const LoginOPT = require("../models/LoginOPT");
const { generateToken } = require("../middleware/jwt");
const { deleteFileFromS3Bucket } = require("../middleware/cloudinary");
const PushNotificationsDevices = require("../models/PushNotificationsDevices");
const {
  sendMulticastNotifications,
} = require("../helper/send_push_notifications/sendNotifications");
const { sendTextMessage } = require("../helper/textMessage");
const { TEMPLATE_IDS } = require("../helper/template_ids");
const ShiftChange = require("../models/ShiftChange");
const { convertStringIntoCamelCase } = require("../helper/general");
const WeekOffIncreaseRequest = require("../models/WeekOffIncreaseRequest");
const EmployeeAttendance = require("../models/EmployeeAttendance");

const options = {
  weekday: "long",
  year: "numeric",
  month: "long",
  day: "numeric",
};

exports.createUser = async (req, res) => {
  const { username, email, password, phone, role } = req.body;

  try {
    // Validate input
    if (!username || !email || !phone || !role || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    // check username , email , phone number is already exist of not
    const existingUser = await User.findOne({
      $or: [{ username }, { email }, { phone }],
    });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    // Create user logic here
    const response = await User.create({
      username,
      email,
      phone,
      role,
      password,
    });
    if (!response) {
      return res.status(500).json({ message: "Failed to create user" });
    }
    return res
      .status(201)
      .json({ message: "User created successfully", User: response });
  } catch (error) {
    console.error("Error creating user:", error);
    return res
      .status(500)
      .json({ message: "Internal server error while creating user" });
  }
};

exports.getAllUsers = async (req, res) => {
  try {
    const { role } = req.params;
    if (
      !role ||
      ![
        "SUPER_ADMIN",
        "ALL",
        "ACCOUNTS",
        "ADMIN",
        "FRONTDESK",
        "TEACHER",
        "STORE",
        "STORE_ADMIN",
        "STORE_SUB_ADMIN",
        "SUB_ACCOUNTS",
        "ID_CARD",
        "TEST_ADMIN",
        "PDF",
      ].includes(role)
    ) {
      return res.status(400).json({ message: "Invalid role" });
    }

    if (role === "ALL") {
      const users = await User.find({
        role: { $nin: ["SUPER_ADMIN", "EMPLOYEE"] },
      }).select("-password");
      return res.status(200).json({ users });
    } else {
      const users = await User.find({ role }).select("-password");
      return res.status(200).json({ users });
    }
  } catch (error) {
    console.error("Error fetching users");
    res.status(500).json({ message: "Internal server error" });
  }
};

exports.getAllBDTeamMembers = async (req, res) => {
  try {
    const users = await User.find({ role: "BD_TEAM_MEMBER" })
      .select("username")
      .lean();

    const data = users.map((user) => ({
      id: user._id,
      name: user.username,
    }));

    return res.status(200).json({
      success: true,
      message: "BD team members fetched successfully",
      data,
    });
  } catch (error) {
    console.error("Error fetching BD team members:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

exports.getAllUsersForReportingManagerSelection = async (req, res) => {
  try {
    const USERS = await User.find().select("username role");
    return res.status(200).json({
      success: true,
      message: "Users Fetched Successfully",
      data: USERS,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! getting users ",
      error: error.message,
    });
  }
};

exports.updateUser = async (req, res) => {
  const { username, email, phone, role } = req.body;
  const { userId } = req.params;
  try {
    if (!userId) {
      return res.status(400).json({ message: "userId is required" });
    }

    if (!username || !email || !phone || !role) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.email !== email?.trim().toLowerCase()) {
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(400).json({ message: "Email already exists" });
      }
      user.email = email?.trim().toLowerCase();
    }

    user.username = username;
    user.phone = phone;
    user.role = role;

    const updatedUser = await user.save();
    return res
      .status(200)
      .json({ message: "User updated successfully", updatedUser });
  } catch (error) {
    console.error("Error creating user:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

exports.updatePassword = async (req, res) => {
  const { password } = req.body;
  const { userId } = req.params;
  try {
    if (!userId) {
      return res.status(400).json({
        success: false,
        message: `User ID required`,
      });
    }

    if (!password) {
      return res.status(400).json({
        success: false,
        message: `Password required`,
      });
    }

    const USER = await User.findById(userId);
    if (!USER) {
      return res.status(404).json({
        success: false,
        message: `User not found`,
      });
    }

    USER.password = password;
    await USER.save();
    return res.status(200).json({
      success: true,
      message: "Password updated successfully",
    });
  } catch (error) {
    console.error("Error creating user:", error);
    return res
      .status(500)
      .json({ message: "Internal server error while reseting password" });
  }
};

exports.deleteUser = async (req, res) => {
  const { userId } = req.params;
  try {
    if (!userId) {
      return res.status(400).json({
        success: false,
        message: `User ID required`,
      });
    }
    const USER = await User.findByIdAndDelete(userId);
    if (!USER) {
      return res.status(404).json({
        success: false,
        message: `User not found`,
      });
    }

    return res.status(200).json({
      success: true,
      message: "User Deleted Succssfully",
    });
  } catch (error) {
    console.error("Error creating user:", error);
    return res
      .status(500)
      .json({ message: "Internal server error while reseting deleting user" });
  }
};

/* Create employee controller */
exports.createEmployee = async (req, res) => {
  try {
    const {
      username,
      emp_id,
      password,
      designation,
      reportingManager,
      email,
      phone,
      documents, // skip check
      shiftDetails, // skip check
      totalLeaves,
      leavesTaken,
      availableWeekOff,
      image,
    } = req.body;

    if (
      !username ||
      !emp_id?.trim().toLowerCase() ||
      !password ||
      !designation ||
      !email?.trim().toLowerCase() ||
      !phone?.trim().toLowerCase() ||
      !reportingManager
    ) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    // check is the reportingManger is valid mongoId or not
    if (!mongoose.Types.ObjectId.isValid(reportingManager)) {
      return res.status(400).json({
        success: false,
        message: "Invalid reporting manager ID",
      });
    }

    // check the mobile and email is already in use or not
    const [isUser, reportingManagerUser] = await Promise.all([
      User.findOne({
        $or: [
          { email: email?.trim().toLowerCase() },
          { phone: phone?.trim().toLowerCase() },
          { emp_id: emp_id?.trim().toLowerCase() },
        ],
      }),
      User.findById(reportingManager),
    ]);
    // user check
    if (isUser) {
      return res.status(400).json({
        success: false,
        message: "User already exists",
      });
    }

    // reporting manager check
    if (!reportingManagerUser) {
      return res.status(400).json({
        success: false,
        message: "Reporting manager not found",
      });
    }

    // leaves check
    let TOTAL_LEAVES = !isNaN(Number(totalLeaves)) ? Number(totalLeaves) : 24;
    let LEAVES_TAKEN = !isNaN(Number(leavesTaken)) ? Number(leavesTaken) : 0;
    let LEAVES_REMAINING = TOTAL_LEAVES - LEAVES_TAKEN;
    let AVAILABLE_WEEK_OFF = !isNaN(Number(availableWeekOff))
      ? Number(availableWeekOff)
      : 0;

    const DOCUMENTS = await new Documents(documents).save();

    // everything is ok and user ready to create
    const USER = await User.create([
      {
        username,
        emp_id,
        password,
        role: "EMPLOYEE",
        designation,
        reportingManager,
        email,
        phone,
        documents: DOCUMENTS._id,
        shiftDetails,
        image,
        totalLeaves: TOTAL_LEAVES,
        leavesTaken: LEAVES_TAKEN,
        leavesRemaining: LEAVES_REMAINING,
        availableWeekOff: AVAILABLE_WEEK_OFF,
      },
    ]);

    return res.status(201).json({
      success: true,
      message: "Employee Created Successfully",
      data: USER[0],
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Something went wrong: while creating the employee",
      error: error?.message || undefined,
    });
  }
};

exports.createLeaveApplication = async (req, res) => {
  try {
    const {
      user,
      leaveFrom,
      leaveTo,
      reason,
      typeOfLeave,
      chargeHandOverTo,
      leaveTiming,
      leaveFlag,
      numberOfDays,
      leaveApplicationDate,
    } = req.body;
    // validate the mongoId
    if (!mongoose.Types.ObjectId.isValid(user)) {
      return res.status(400).json({
        success: false,
        message: `invalid userid or reporting manager`,
      });
    }

    // check wether user or reporting manager exists or not
    const [USER] = await Promise.all([
      User.findById(user).populate("reportingManager"),
    ]);

    if (!USER) {
      return res.status(400).json({
        success: false,
        message: `Invald User or Reporting manager`,
      });
    }

    if (!reason || !chargeHandOverTo) {
      return res.status(400).json({
        success: false,
        message: `Reason and Charged handover to required`,
      });
    }

    if (!leaveFrom || !leaveTo) {
      return res.status(400).json({
        success: false,
        message: `Leave Dates are required`,
      });
    }

    //
    const LEAVE_FROM = new Date(leaveFrom);
    const LEAVE_FROM_STRING = LEAVE_FROM.toLocaleDateString("en-IN", options);

    const LEAVE_TO = new Date(leaveTo);
    const LEAVE_TO_STRING = LEAVE_TO.toLocaleDateString("en-IN", options);

    const LEAVE_APPLICATION_DATE = new Date(leaveApplicationDate);

    if (
      isNaN(LEAVE_FROM.getTime()) ||
      isNaN(LEAVE_TO.getTime()) ||
      isNaN(LEAVE_APPLICATION_DATE.getTime())
    ) {
      return res.status(400).json({
        success: false,
        message: `Invalid Dates`,
      });
    }

    // LEAVE_FROM.setHours(0, 0, 0, 0);
    // LEAVE_TO.setHours(0, 0, 0, 0);

    const diffTime = LEAVE_TO - LEAVE_FROM;
    let NUMBER_OF_DAYS = diffTime / (1000 * 60 * 60 * 24) + 1;

    if (LEAVE_TO < LEAVE_FROM) {
      return res.status(400).json({
        success: false,
        message: "leaveTo cannot be before leaveFrom",
      });
    }
    // typeOfLeave check
    const LEAVE_TYPE = typeOfLeave?.trim()?.toUpperCase();
    if (
      !LEAVE_TYPE ||
      ![
        "CASUAL_LEAVE",
        "SICK_LEAVE",
        "EARNED_LEAVE",
        "EMERGENCY_LEAVE",
        "OTHER",
        "WEEK_OFF_LEAVE",
      ].includes(LEAVE_TYPE)
    ) {
      return res.status(400).json({
        success: false,
        message: `invalid leave reason`,
      });
    }

    // leave timing check
    const TIMING = leaveTiming?.trim()?.toUpperCase();
    if (
      !TIMING ||
      ![
        "FIRST_HALF_LEAVE",
        "SECOND_HALF_LEAVE",
        "FULL_DAY_LEAVE",
        "MULTI_DAY_LEAVE",
      ].includes(TIMING)
    ) {
      return res.status(400).json({
        success: false,
        message: `invalid leave timing`,
      });
    }

    if (TIMING === "MULTI_DAY_LEAVE" && NUMBER_OF_DAYS <= 1) {
      return res.status(400).json({
        success: false,
        message: "Multi-day leave must be more than 1 day",
      });
    }

    if (["FIRST_HALF_LEAVE", "SECOND_HALF_LEAVE"].includes(TIMING)) {
      NUMBER_OF_DAYS = 0.5;
    }

    const FLAG = leaveFlag?.trim()?.toUpperCase();

    if (!FLAG || !["PAID_LEAVE", "UNPAID_LEAVE"].includes(FLAG)) {
      // leave flag
      return res.status(400).json({
        success: false,
        message: `Valid Leave Flag is Needed`,
      });
    }

    // ================= EVERYTHING IS OK AND FINE ==========================
    // console.log(NUMBER_OF_DAYS);
    let SINGLE_DAY = false;
    if (NUMBER_OF_DAYS < 2 && NUMBER_OF_DAYS >= 1) {
      SINGLE_DAY = true;
    }

    const LEAVE_FORM = await new LeaveForm({
      user,
      chargeHandOverTo,
      reason,
      leaveFrom: LEAVE_FROM,
      leaveTo: LEAVE_TO,
      numberOfDays: NUMBER_OF_DAYS,
      leaveStatus: "PENDING",
      leaveTiming: SINGLE_DAY
        ? "FULL_DAY_LEAVE"
        : NUMBER_OF_DAYS > 2
          ? "MULTI_DAY_LEAVE"
          : TIMING,
      typeOfLeave,
      leaveApplicationDate: LEAVE_APPLICATION_DATE,
      leaveFlag,
      leaveApprovedBy: "NOT APPROVED YET",
    }).save();

    // send push notification
    const DEVICE = await PushNotificationsDevices.findOne({
      rollNo: String(USER.emp_id),
    });
    const REPORTING_MANAGER_NAME = convertStringIntoCamelCase(
      USER?.reportingManager?.username ?? "",
    );
    const USER_NAME = convertStringIntoCamelCase(USER?.username ?? "");
    // console.log(USER);
    // console.log(USER_NAME);
    // console.log(REPORTING_MANAGER_NAME);

    const messageText = `Dear ${REPORTING_MANAGER_NAME}
${USER_NAME} requested ${NUMBER_OF_DAYS} days ${typeOfLeave} from ${LEAVE_FROM_STRING} to ${LEAVE_TO_STRING}.
Kindly take appropriate action.
CareerWill HR`;
    await sendTextMessage(
      messageText,
      TEMPLATE_IDS.outpunchandleave,
      USER?.reportingManager?.phone,
    );

    if (DEVICE) {
      // return res.status(400).json({
      //   success: false,
      //   message: `No Device found`,
      // });
      // const tokens = [DEVICE.notificationToken];
      // const response = await sendMulticastNotifications(
      //   tokens,
      //   `Leave Request Notification - ${USER?.username}`,
      //   `Dear ${USER?.reportingManager?.username}, ${USER?.username} requested ${NUMBER_OF_DAYS} days (${typeOfLeave}) leave from ${LEAVE_FROM_STRING} to ${LEAVE_TO_STRING} for the following reason. - Careerwill App`,
      // );
    }

    return res.status(200).json({
      success: true,
      message: "Leave Application Has Been Submitted successfully",
      data: LEAVE_FORM,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Create a leave application ",
      error: error.message,
    });
  }
};

exports.getLeaveApplications = async (req, res) => {
  try {
    const {
      leaveTiming,
      leaveFlag,
      leaveStatus,
      user,
      startDate,
      endDate,
      page,
      limit,
    } = req.query;

    let leaveQueryObj = {};
    const PAGE = parseInt(page) || 1;
    const LIMIT = parseInt(limit) || 10;
    const SKIP = (PAGE - 1) * LIMIT;

    if (mongoose.Types.ObjectId.isValid(user)) {
      leaveQueryObj.user = new mongoose.Types.ObjectId(user);
    }

    // console.log(user);

    // console.log(mongoose.Types.ObjectId.isValid(user));

    const LEAVE_TIMING = leaveTiming?.trim()?.toUpperCase();

    //& filter with leave timing
    if (
      LEAVE_TIMING &&
      [
        "FIRST_HALF_LEAVE",
        "SECOND_HALF_LEAVE",
        "FULL_DAY_LEAVE",
        "MULTI_DAY_LEAVE",
      ].includes(LEAVE_TIMING)
    ) {
      leaveQueryObj.leaveTiming = LEAVE_TIMING;
    }

    //& filter with leave flag
    const LEAVE_FLAG = leaveFlag?.trim()?.toUpperCase();
    if (LEAVE_FLAG && ["PAID_LEAVE", "UNPAID_LEAVE"].includes(LEAVE_FLAG)) {
      leaveQueryObj.leaveFlag = LEAVE_FLAG;
    }

    //& filter with leave status
    const LEAVE_STATUS = leaveStatus?.trim()?.toUpperCase();
    if (
      LEAVE_STATUS &&
      ["PENDING", "APPROVED", "REJECTED"].includes(LEAVE_STATUS)
    ) {
      leaveQueryObj.leaveStatus = LEAVE_STATUS;
    }

    const START_DATE = new Date(startDate);
    const END_DATE = new Date(endDate);

    START_DATE.setHours(0, 0, 0, 0);
    END_DATE.setHours(0, 0, 0, 0);

    if (!isNaN(START_DATE.getTime()) && !isNaN(END_DATE.getTime())) {
      leaveQueryObj.leaveApplicationDate = {
        $gte: START_DATE,
        $lte: END_DATE,
      };
    }

    // console.log(leaveQueryObj);

    const [totalLeaves, LEAVE_APPLICATIONS] = await Promise.all([
      LeaveForm.find(leaveQueryObj).countDocuments(),
      LeaveForm.find(leaveQueryObj)
        .populate("user")
        .skip((PAGE - 1) * LIMIT)
        .limit(LIMIT)
        .sort({ createdAt: -1 }),
    ]);

    return res.status(200).json({
      success: true,
      message: "Leave Applications Fetched Successfully",
      data: LEAVE_APPLICATIONS,
      pagination: {
        page: PAGE,
        limit: LIMIT,
        totalLeaves: totalLeaves,
        totalPages: Math.ceil(totalLeaves / PAGE),
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Getting Leave Applications ",
      error: error.message,
    });
  }
};

exports.verifyOTPForEmployeeLogin = async (req, res) => {
  try {
    const { otp, mobileNumber } = req.body;

    if (!otp || !mobileNumber) {
      return res.status(400).json({
        success: false,
        message: "OTP and Mobile Number are required",
      });
    }

    const LOGIN_OTP = await LoginOPT.findOneAndDelete({
      number: mobileNumber,
      code: otp,
      isUsed: false,
    });

    if (!LOGIN_OTP) {
      return res.status(404).json({
        success: false,
        message: "Invalid OTP/OTP not found",
      });
    }

    const USER = await User.findOne({ phone: mobileNumber })
      .populate("documents reportingManager")
      .lean();
    if (!USER) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const START_DATE = new Date();
    START_DATE.setHours(0, 0, 0, 0);
    const END_DATE = new Date();
    END_DATE.setHours(23, 59, 59, 999);

    const [myLeaves, myEmps, shift_changes] = await Promise.all([
      LeaveForm.find({ user: USER._id }).lean(),
      User.find({
        reportingManager: USER._id,
        _id: { $nin: [USER._id] },
      }).lean(),
      ShiftChange.findOne({
        emp_id: USER.emp_id,
        "shiftDetails.startDate": { $lte: START_DATE },
        "shiftDetails.endDate": { $gte: END_DATE },
      }).lean(),
    ]);

    const token = await generateToken(USER);
    res.cookie("auth_token", token, {
      httpOnly: true,
      secure: true,
      sameSite: "none",
      // domain: ".cwneetoffline.com",
      path: "/",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({
      success: true,
      message: "Logged in Successfully",
      data: {
        USER: {
          ...USER,
          shift_changes,
          isReportingManger: myEmps.length > 0,
        },
        myLeaves,
        token,
        myEmps,
        isReportingManager: myEmps.length > 0,
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While!  Verifying OTP for Employee Login",
      error: error.message,
    });
  }
};

// verify user
exports.verifyEmployeeToken = async (req, res) => {
  try {
    const id = req.userId;

    if (!id) {
      return res.status(401).json({
        success: false,
        message: "login required",
      });
    }

    const USER = await User.findById(id)
      .populate("documents reportingManager")
      .lean();
    if (!USER) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const START_DATE = new Date();
    START_DATE.setHours(0, 0, 0, 0);
    const END_DATE = new Date();
    END_DATE.setHours(23, 59, 59, 999);

    const [myLeaves, myEmps, shift_changes] = await Promise.all([
      LeaveForm.find({ user: USER._id }).lean(),
      User.find({
        reportingManager: USER._id,
        _id: { $nin: [USER._id] },
      }).lean(),
      ShiftChange.findOne({
        emp_id: USER.emp_id,
        "shiftDetails.startDate": { $lte: START_DATE },
        "shiftDetails.endDate": { $gte: END_DATE },
      }).lean(),
    ]);

    const token = await generateToken(USER);
    res.cookie("auth_token", token, {
      httpOnly: true,
      secure: true,
      sameSite: "none",
      domain: ".cwneetoffline.com",
      path: "/",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({
      success: true,
      message: "Logged in Successfully",
      data: {
        USER: {
          ...USER,
          shift_changes,
          isReportingManger: myEmps.length > 0,
        },
        myLeaves,
        token,
        myEmps,
        isReportingManager: myEmps.length > 0,
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While!  Verifying OTP for Employee Login",
      error: error.message,
    });
  }
};

exports.updateLeaveApplication = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    session.startTransaction();
    const { leaveStatus, leaveSanctionReason, leaveApprovedBy } = req.body;

    const { leaveApplicationId } = req.params;

    // validate leave application id
    if (
      !leaveApplicationId ||
      !mongoose.Types.ObjectId.isValid(leaveApplicationId)
    ) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: "Invalid Leave ID",
      });
    }

    // validate leave status
    const LEAVE_STATUS = leaveStatus?.trim()?.toUpperCase();

    if (!LEAVE_STATUS || !["APPROVED", "REJECTED"].includes(LEAVE_STATUS)) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: "Invalid Leave Status",
      });
    }

    // validate sanction details
    if (!leaveSanctionReason?.trim() || !leaveApprovedBy?.trim()) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: "Leave Sanction Reason or Leave ApprovedBy Not Found",
      });
    }

    // fetch leave application
    const LEAVE = await LeaveForm.findById(leaveApplicationId)
      .populate("user")
      .session(session);

    // validate leave existence
    if (!LEAVE || !LEAVE.user) {
      await session.abortTransaction();
      return res.status(404).json({
        success: false,
        message: "Leave Application Not Found",
      });
    }

    // prevent duplicate action
    if (["APPROVED", "REJECTED"].includes(LEAVE.leaveStatus)) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: "Leave Application Already Approved Or Rejected",
      });
    }

    // approve logic
    if (LEAVE_STATUS === "APPROVED") {
      const USER = await User.findById(LEAVE.user._id).session(session);

      if (!USER) {
        await session.abortTransaction();
        return res.status(404).json({
          success: false,
          message: "User Not Found",
        });
      }

      let ATTENDANCE_PREFIX = "UPL";
      // check paid leave balance
      if (LEAVE.leaveFlag === "PAID_LEAVE") {
        // deduct paid leaves
        if (LEAVE?.typeOfLeave === "WEEK_OFF_LEAVE") {
          if (USER.availableWeekOff < LEAVE.numberOfDays) {
            await session.abortTransaction();
            return res.status(400).json({
              success: false,
              message: "Not enough week offs available",
            });
          }
          USER.availableWeekOff -= LEAVE.numberOfDays;
          ATTENDANCE_PREFIX = "WO";
        } else {
          if (USER.leavesRemaining < LEAVE.numberOfDays) {
            await session.abortTransaction();
            return res.status(400).json({
              success: false,
              message: "Not enough leaves available",
            });
          }
          USER.leavesRemaining -= LEAVE.numberOfDays;
          // track overall leaves taken
          USER.leavesTaken += LEAVE.numberOfDays;

          if (LEAVE.numberOfDays === 0.5) {
            ATTENDANCE_PREFIX = "HDPL";
          } else {
            ATTENDANCE_PREFIX = "PL";
          }
        }
      } else {
        // unpaid leave
        if (LEAVE.numberOfDays === 0.5) {
          ATTENDANCE_PREFIX = "HDUPL";
        } else {
          ATTENDANCE_PREFIX = "UPL";
        }
      }
      // update leave status on attendance
      const ATTENDANCE_START = new Date(LEAVE.leaveFrom);
      ATTENDANCE_START.setHours(0, 0, 0, 0);

      const ATTENDANCE_END = new Date(LEAVE.leaveTo);
      ATTENDANCE_END.setDate(ATTENDANCE_END.getDate() + 1);
      ATTENDANCE_END.setHours(0, 0, 0, 0);

      await EmployeeAttendance.updateMany(
        {
          emp_id: LEAVE.user.emp_id.toString().toLowerCase(),
          date: {
            $gte: ATTENDANCE_START,
            $lt: ATTENDANCE_END,
          },
          presentStatus: { $ne: "P" },
        },
        {
          $set: {
            presentStatus: ATTENDANCE_PREFIX,
          },
        },
        {
          session: session,
        },
      );
      await USER.save({ session });
    }

    // update leave application
    const UPDATED_LEAVE = await LeaveForm.findOneAndUpdate(
      {
        _id: leaveApplicationId,
        leaveStatus: "PENDING",
      },
      {
        $set: {
          leaveStatus: LEAVE_STATUS,
          leaveSanctionReason: leaveSanctionReason.trim(),
          leaveApprovedBy: leaveApprovedBy.trim(),
          leaveSanctionDate: new Date(),
        },
      },
      {
        new: true,
        session,
      },
    );
    if (!UPDATED_LEAVE) {
      await session.abortTransaction();

      return res.status(400).json({
        success: false,
        message: "Leave Application Already Approved Or Rejected",
      });
    }

    // formatted dates
    const LEAVE_START_DATE_STRING = new Date(LEAVE.leaveFrom).toDateString();

    const LEAVE_END_DATE_STRING = new Date(LEAVE.leaveTo).toDateString();

    const USER_NAME = convertStringIntoCamelCase(LEAVE?.user?.username);

    // sms text
    const MESSAGE_TEXT = `Dear ${
      USER_NAME
    }, Your ${LEAVE?.typeOfLeave} Leave request from ${LEAVE_START_DATE_STRING} to ${LEAVE_END_DATE_STRING} is Status-${LEAVE_STATUS} by your reporting manager. CareerWill HR`;

    // console.log(MESSAGE_TEXT, LEAVE?.user?.phone);

    await session.commitTransaction();
    // send sms
    await sendTextMessage(
      MESSAGE_TEXT,
      TEMPLATE_IDS.actionOnLeaveAndOutDutyRequest,
      LEAVE?.user?.phone,
    );
    // success response
    return res.status(200).json({
      success: true,
      message: `Leave has been ${LEAVE_STATUS}`,
      data: { UPDATED_LEAVE },
    });
  } catch (error) {
    console.log(error);
    if (session.inTransaction()) {
      await session.abortTransaction();
    }

    return res.status(500).json({
      success: false,
      message: "Error While Updating Leave Application",
      error: error.message,
    });
  } finally {
    await session.endSession();
  }
};

exports.rejectApprovedLeave = async (req, res) => {
  try {
    const { leaveApplicationId } = req.params;

    // validate leave application id
    if (
      !leaveApplicationId ||
      !mongoose.Types.ObjectId.isValid(leaveApplicationId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid Leave ID",
      });
    }

    const LEAVE = await LeaveForm.findByIdAndUpdate(leaveApplicationId, {
      $set: {
        leaveStatus: "REJECTED",
      },
    });

    if (!LEAVE) {
      return res.status(400).json({
        success: false,
        message: `No Leave Form Found`,
      });
    }
    const USER = await User.findById(LEAVE.user);

    if (LEAVE.typeOfLeave === "WEEK_OFF_LEAVE") {
      USER.availableWeekOff += LEAVE.numberOfDays;
    } else {
      USER.leavesRemaining += LEAVE.numberOfDays;
      USER.leavesTaken -= LEAVE.numberOfDays;
    }

    await USER.save();

    const LEAVE_START_DATE_STRING = new Date(
      LEAVE.leaveFrom,
    ).toLocaleDateString();
    const LEAVE_END_DATE_STRING = new Date(LEAVE.leaveTo).toLocaleDateString();
    const USER_NAME = convertStringIntoCamelCase(LEAVE?.user?.username ?? "");

    // send message
    // sms text
    const MESSAGE_TEXT = `Dear ${
      USER_NAME
    }, Your ${LEAVE?.typeOfLeave} Leave request from ${LEAVE_START_DATE_STRING} to ${LEAVE_END_DATE_STRING} is Status-REJECTED by your reporting manager. CareerWill HR`;

    // console.log(MESSAGE_TEXT, LEAVE?.user?.phone);

    // send sms
    await sendTextMessage(
      MESSAGE_TEXT,
      TEMPLATE_IDS.actionOnLeaveAndOutDutyRequest,
      LEAVE?.user?.phone,
    );

    return res.status(200).json({
      success: true,
      message: "Leave Status Has Been Updated",
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Rejecting Approved Leave ",
      error: error.message,
    });
  }
};

exports.deletePendingLeave = async (req, res) => {
  try {
    const { leaveApplicationId } = req.params;

    // validate leave application id
    if (
      !leaveApplicationId ||
      !mongoose.Types.ObjectId.isValid(leaveApplicationId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid Leave ID",
      });
    }

    const LEAVE = await LeaveForm.findOneAndUpdateDelete({
      _id: new mongoose.Types.ObjectId(leaveApplicationId),
      leaveStatus: "PENDING",
    });

    if (!LEAVE) {
      return res.status(400).json({
        success: false,
        message: `No Leave Form Found`,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Leave Has Been Deleted",
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Rejecting Approved Leave ",
      error: error.message,
    });
  }
};

exports.getAllEmployees = async (req, res) => {
  try {
    const employees = await User.find({ role: { $nin: ["SUPER_ADMIN"] } })
      .populate("documents reportingManager")
      .select("-password");

    return res.status(200).json({
      success: true,
      message: "Successfully Fetched All The Employees",
      data: employees,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Fetching Employee Details ",
      error: error.message,
    });
  }
};

exports.getAllMyEmployeeAndSelfLeave = async (req, res) => {
  try {
    const { emp_id } = req.query;

    // console.log(otp, mobileNumber);

    if (!emp_id) {
      return res.status(400).json({
        success: false,
        message: "Employee ID is required",
      });
    }

    const USER = await User.findOne({
      emp_id: emp_id.trim().toLowerCase(),
    }).populate("documents reportingManager");
    // fetch myleaves
    const myLeaves = await LeaveForm.find({ user: USER._id });

    // get all leave application if user is reportingmanager of any employee
    // await User.find({ reportingManager: USER._id }).populate(
    //   "documents reportingManager",
    // );

    const leaves = await User.aggregate([
      // ✅ Step 1: Get users under this manager
      {
        $match: {
          reportingManager: new mongoose.Types.ObjectId(String(USER._id)),
        },
      },

      // ✅ Step 2: Get ONLY PENDING leaves (optimized)
      {
        $lookup: {
          from: "leaveforms",
          let: { userId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$user", "$$userId"] },
                    { $eq: ["$leaveStatus", "PENDING"] },
                  ],
                },
              },
            },
            // {
            //   $project: {
            //     leaveFrom: 1,
            //     leaveTo: 1,
            //     reason: 1,
            //     leaveType: 1,
            //     leaveTiming: 1,
            //     numberOfDays: 1,
            //   },
            // },
          ],
          as: "LeaveForm",
        },
      },

      // {
      //   $lookup: {
      //     from: "users",
      //     let: { managerId: "$reportingManager" },
      //     pipeline: [
      //       {
      //         $match: {
      //           $expr: { $eq: ["$_id", "$$managerId"] },
      //         },
      //       },
      //       {
      //         $project: {
      //           username: 1,
      //           email: 1,
      //           phone: 1,
      //           profileImage: 1, // change if needed
      //         },
      //       },
      //     ],
      //     as: "reportingManager",
      //   },
      // },
      // {
      //   $unwind: {
      //     path: "$reportingManager",
      //     preserveNullAndEmptyArrays: true,
      //   },
      // },

      // ✅ Step 5: Populate documents (ONLY if ObjectId)
      // {
      //   $lookup: {
      //     from: "documents",
      //     localField: "documents",
      //     foreignField: "_id",
      //     as: "documents",
      //   },
      // },

      // ✅ Step 6: Final clean response
      {
        $project: {
          username: 1,
          email: 1,
          phone: 1,
          documents: 1,
          LeaveForm: 1,
          image: 1,
          reportingManager: 1,
        },
      },
    ]);

    if (!USER) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }
    // const token = await generateToken(USER);

    return res.status(200).json({
      success: true,
      message: "Logged in Successfully",
      data: { USER, empLeaves: leaves, myLeaves },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While!  Verifying OTP for Employee Login",
      error: error.message,
    });
  }
};

exports.updateLeaveApplicationDetails = async (req, res) => {
  try {
    const { leave_id } = req.params;
    const {
      leaveFrom,
      leaveTo,
      reason,
      typeOfLeave,
      chargeHandOverTo,
      leaveTiming,
      leaveFlag,
      numberOfDays,
    } = req.body;

    if (!reason || !chargeHandOverTo) {
      return res.status(400).json({
        success: false,
        message: `Reason and Charged handover to required`,
      });
    }

    if (!leaveFrom || !leaveTo) {
      return res.status(400).json({
        success: false,
        message: `Leave Dates are required`,
      });
    }

    //
    const LEAVE_FROM = new Date(leaveFrom);
    const LEAVE_FROM_STRING = LEAVE_FROM.toLocaleDateString("en-IN", options);

    const LEAVE_TO = new Date(leaveTo);
    const LEAVE_TO_STRING = LEAVE_TO.toLocaleDateString("en-IN", options);

    // const LEAVE_APPLICATION_DATE = new Date(leaveApplicationDate);

    if (
      isNaN(LEAVE_FROM.getTime()) ||
      isNaN(LEAVE_TO.getTime())
      // isNaN(LEAVE_APPLICATION_DATE.getTime())
    ) {
      return res.status(400).json({
        success: false,
        message: `Invalid Dates`,
      });
    }

    // LEAVE_FROM.setHours(0, 0, 0, 0);
    // LEAVE_TO.setHours(0, 0, 0, 0);

    const diffTime = LEAVE_TO - LEAVE_FROM;
    let NUMBER_OF_DAYS = diffTime / (1000 * 60 * 60 * 24) + 1;

    if (LEAVE_TO < LEAVE_FROM) {
      return res.status(400).json({
        success: false,
        message: "leaveTo cannot be before leaveFrom",
      });
    }
    // typeOfLeave check
    const LEAVE_TYPE = typeOfLeave?.trim()?.toUpperCase();
    if (
      !LEAVE_TYPE ||
      ![
        "CASUAL_LEAVE",
        "SICK_LEAVE",
        "EARNED_LEAVE",
        "EMERGENCY_LEAVE",
        "OTHER",
        "WEEK_OFF_LEAVE",
      ].includes(LEAVE_TYPE)
    ) {
      return res.status(400).json({
        success: false,
        message: `invalid leave reason`,
      });
    }

    // leave timing check
    const TIMING = leaveTiming?.trim()?.toUpperCase();
    if (
      !TIMING ||
      ![
        "FIRST_HALF_LEAVE",
        "SECOND_HALF_LEAVE",
        "FULL_DAY_LEAVE",
        "MULTI_DAY_LEAVE",
      ].includes(TIMING)
    ) {
      return res.status(400).json({
        success: false,
        message: `invalid leave timing`,
      });
    }

    if (TIMING === "MULTI_DAY_LEAVE" && NUMBER_OF_DAYS <= 1) {
      return res.status(400).json({
        success: false,
        message: "Multi-day leave must be more than 1 day",
      });
    }

    if (["FIRST_HALF_LEAVE", "SECOND_HALF_LEAVE"].includes(TIMING)) {
      NUMBER_OF_DAYS = 0.5;
    }

    const FLAG = leaveFlag?.trim()?.toUpperCase();

    if (!FLAG || !["PAID_LEAVE", "UNPAID_LEAVE"].includes(FLAG)) {
      // leave flag
      return res.status(400).json({
        success: false,
        message: `Valid Leave Flag is Needed`,
      });
    }
    //
    if (!mongoose.Types.ObjectId.isValid(leave_id)) {
      return res.status(400).json({
        success: false,
        message: `invalid userid or reporting manager`,
      });
    }

    // check wether user or reporting manager exists or not
    const LEAVE = await LeaveForm.findOneAndUpdate(
      {
        _id: new mongoose.Types.ObjectId(leave_id),
        leaveStatus: { $nin: ["APPROVED", "REJECTED"] },
      },
      {
        $set: {
          leaveFrom: LEAVE_FROM,
          leaveTo: LEAVE_TO,
          reason,
          typeOfLeave: LEAVE_TYPE,
          chargeHandOverTo,
          leaveTiming: TIMING,
          numberOfDays: NUMBER_OF_DAYS,
          leaveFlag: FLAG,
        },
      },
      {
        new: true,
      },
    )
      .populate("user")
      .lean();
    if (!LEAVE) {
      return res.status(400).json({
        success: false,
        message: `Leave not Found or Leave Already Approved`,
      });
    }

    // update the leave details
    //     const messageText = `Dear ${LEAVE.ua?.reportingManager?.username}
    // ${USER?.username} requested ${NUMBER_OF_DAYS} days ${typeOfLeave} from ${LEAVE_FROM_STRING} to ${LEAVE_TO_STRING}.
    // Kindly take appropriate action.
    // CareerWill HR`;
    // await sendTextMessage(
    //   messageText,
    //   TEMPLATE_IDS.outpunchandleave,
    //   USER?.reportingManager?.phone,
    // );

    return res.status(200).json({
      success: true,
      message: "Leave Application Approved",
      data: { LEAVE },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Updating Leave Application Details ",
      error: error.message,
    });
  }
};

exports.fetchMyReportees = async (req, res) => {
  try {
    const { emp_id } = req.params;
    if (!emp_id) {
      return res.status(400).json({
        success: false,
        message: `Invalid EMP ID Provided`,
      });
    }

    const EMP_ID = emp_id?.trim()?.toLowerCase();

    const USER = await User.findOne({ emp_id: EMP_ID });

    if (!USER) {
      return res.status(404).json({
        success: false,
        message: `No User Found With Employee ID ${EMP_ID}`,
      });
    }

    const MY_REPORTEES = await User.find({ reportingManager: USER._id }).lean();

    return res.status(200).json({
      success: true,
      message: "reportees found",
      data: MY_REPORTEES,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Fetching My Reportees ",
      error: error.message,
    });
  }
};

// ================================================================================================
// ================================================================================================
//
// ================================================================================================
// ================================================================================================

// ================================================================================================
// ================================================================================================

// Employee Update Controllers
exports.updateEmployeesBasicInformation = async (req, res) => {
  try {
    const { username, designation, reportingManager, email, phone, emp_id } =
      req.body;

    if (
      !username ||
      !designation ||
      !reportingManager ||
      !email ||
      !phone ||
      !emp_id
    ) {
      return res.status(400).json({
        success: false,
        message: `All Fields are required`,
      });
    }

    if (!mongoose.Types.ObjectId.isValid(reportingManager)) {
      return res.status(400).json({
        success: false,
        message: `Invalid Reporting Manager ID`,
      });
    }

    if (String(phone).length !== 10) {
      return res.status(400).json({
        success: false,
        message: `Invalid Phone Number`,
      });
    }

    // Check is there any employee and reporting manager exists with this employee id or not
    const [isEmployeeExists, isReportingManagerExists] = await Promise.all([
      User.findOne({ emp_id }),
      User.findById(reportingManager),
    ]);

    if (!isEmployeeExists) {
      return res.status(400).json({
        success: false,
        message: `Employee Not Found`,
      });
    }

    if (!isReportingManagerExists) {
      return res.status(400).json({
        success: false,
        message: `Reporting Manager Not Found`,
      });
    }

    // check is the user with the same email,phone and username exists or not
    const USER_NAME = username.trim().toLowerCase();
    const EMAIL = email.trim().toLowerCase();
    const PHONE = phone.trim();
    // const EMP_ID = emp_id.trim().toLowerCase();

    const isUser = await User.findOne({
      _id: { $ne: isEmployeeExists._id }, // ✅ exclude current user
      $or: [{ username: USER_NAME }, { email: EMAIL }, { phone: PHONE }],
    });

    if (isUser) {
      return res.status(400).json({
        success: false,
        message: `User Already Exists with the given Name/Number/Email`,
      });
    }

    // update the data
    isEmployeeExists.username = USER_NAME;
    isEmployeeExists.designation = designation;
    isEmployeeExists.reportingManager = reportingManager;
    isEmployeeExists.email = EMAIL;
    isEmployeeExists.phone = PHONE;
    // isEmployeeExists.emp_id = EMP_ID;

    await isEmployeeExists.save();

    // safe response
    const updatedUser = await User.findById(isEmployeeExists._id).select(
      "-password -__v",
    );

    return res.status(200).json({
      success: true,
      message: "User Basic Details Have Been updated successfully",
      data: updatedUser,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Updating employee details ",
      error: error.message,
    });
  }
};

exports.updateEmployeeImage = async (req, res) => {
  try {
    const { public_id, url, emp_id } = req.body;
    if (!public_id || !url || !emp_id) {
      return res.status(400).json({
        success: false,
        message: `All Fields are required`,
      });
    }

    const EMP_ID = emp_id?.trim()?.toLowerCase();

    const employee = await User.findOne({ emp_id: EMP_ID });

    if (!employee) {
      return res.status(400).json({
        success: false,
        message: `Employee Not Exists`,
      });
    }

    // delete old images first
    if (employee.image?.public_id && employee.image.public_id !== public_id) {
      await deleteFileFromS3Bucket(employee.image.public_id);
    }
    // save the new images

    const updatedEmp = await User.findByIdAndUpdate(
      employee._id,
      { $set: { image: { public_id, url } } },
      { new: true },
    );

    return res.status(200).json({
      success: true,
      message: "User Images have been updated successfully",
      data: updatedEmp,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Updating Employee Image ",
      error: error.message,
    });
  }
};

// delete or add existing document
exports.deleteOrAddEmployeeDocument = async (req, res) => {
  try {
    const { public_id, url, name_in_doc, doc_type, emp_id, task } = req.body;

    if (!emp_id || !doc_type || !task) {
      return res.status(400).json({
        success: false,
        message: "emp_id, doc_type and task are required",
      });
    }

    const TASK = task?.trim()?.toUpperCase();
    const DOC_TYPE = doc_type?.trim()?.toUpperCase();
    if (TASK === "ADD" && (!public_id || !url || !name_in_doc)) {
      return res.status(400).json({
        success: false,
        message: "Missing fields for ADD",
      });
    }
    if (!["ADD", "DELETE"].includes(TASK)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task",
      });
    }

    const EMP_ID = emp_id?.trim()?.toLowerCase();

    const [employee, document] = await Promise.all([
      User.findOne({ emp_id: EMP_ID }),
      Documents.findOne({ emp_id: EMP_ID }),
    ]);

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: `Employee Not Found`,
      });
    }

    if (!document) {
      return res.status(404).json({
        success: false,
        message: `Documents not found`,
      });
    }

    const docToUpdate = document.doc_images.find(
      (doc) => doc?.doc_type?.toUpperCase() === DOC_TYPE,
    );
    if (TASK === "DELETE") {
      if (!docToUpdate) {
        return res.status(404).json({
          success: false,
          message: "Document type not found",
        });
      }

      try {
        if (docToUpdate.public_id) {
          await deleteFileFromS3Bucket(docToUpdate.public_id);
        }
      } catch (err) {
        console.log("S3 delete failed:", err.message);
      }
      // update that particular document
      document.doc_images = document.doc_images.filter(
        (doc) => doc?.doc_type?.toUpperCase() !== DOC_TYPE,
      );
    }

    if (TASK === "ADD") {
      if (docToUpdate) {
        return res.status(409).json({
          success: false,
          message: `The Document is already exists`,
        });
      }
      // now update everything
      document.doc_images.push({
        public_id,
        url,
        name_in_doc,
        doc_type: DOC_TYPE,
      });
    }

    await document.save();

    return res.status(200).json({
      success: true,
      message:
        TASK === "DELETE"
          ? "Document Deleted Successfully"
          : "Document Added Successfully",
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error while processing document",
      error: error.message,
    });
  }
};

// update bank details
exports.updateBankDetails = async (req, res) => {
  try {
    const {
      bank_name,
      account_number,
      ifsc_code,
      account_holder_name,
      emp_id,
    } = req.body;

    if (
      !bank_name ||
      !account_number ||
      !ifsc_code ||
      !account_holder_name ||
      !emp_id
    ) {
      return res.status(400).json({
        success: false,
        message: "All Fields Are Required",
      });
    }

    // ✅ normalize
    const EMP_ID = emp_id.trim().toLowerCase();
    const BANK_NAME = bank_name.trim();
    const ACCOUNT_NUMBER = account_number.trim();
    const IFSC = ifsc_code.trim().toUpperCase();
    const HOLDER_NAME = account_holder_name.trim();

    const [employee, document] = await Promise.all([
      User.findOne({ emp_id: EMP_ID }),
      Documents.findOne({ emp_id: EMP_ID }),
    ]);

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee Not Found",
      });
    }

    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Documents not found",
      });
    }

    // ✅ update directly
    document.bankDetails = {
      bank_name: BANK_NAME,
      account_number: ACCOUNT_NUMBER,
      ifsc_code: IFSC,
      account_holder_name: HOLDER_NAME,
    };

    await document.save();

    return res.status(200).json({
      success: true,
      message: "Bank Details Updated Successfully",
      data: {
        bank_name: BANK_NAME,
        account_holder_name: HOLDER_NAME,
        account_number: `****${ACCOUNT_NUMBER.slice(-4)}`, // masked
      },
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: "Error while updating bank details",
      error: error.message,
    });
  }
};

exports.updateLeavesAndWeekOff = async (req, res) => {
  try {
    const { totalLeaves, leavesTaken, availableWeekOff, emp_id } = req.body;
    // ✅ normalize
    const EMP_ID = emp_id.trim().toLowerCase();

    const employee = await User.findOne({ emp_id: EMP_ID });

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee Not Found",
      });
    }

    const TOTAL_LEAVES = Number(totalLeaves);
    const LEAVES_TAKEN = Number(leavesTaken);
    const LEAVES_REMAINING = TOTAL_LEAVES - LEAVES_TAKEN;
    const AVAILABLE_WEEK_OFF = Number(availableWeekOff);

    if (
      isNaN(TOTAL_LEAVES) ||
      isNaN(LEAVES_TAKEN) ||
      isNaN(AVAILABLE_WEEK_OFF)
    ) {
      return res.status(400).json({
        success: false,
        message: `Invalid Leave Values`,
      });
    }

    employee.totalLeaves = TOTAL_LEAVES;
    employee.leavesTaken = LEAVES_TAKEN;
    employee.leavesRemaining = LEAVES_REMAINING;
    employee.availableWeekOff = AVAILABLE_WEEK_OFF;

    await employee.save();

    return res.status(200).json({
      success: true,
      message: "Leaves and Week Off Details Updated Successfully",
      data: employee,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Leaves and Week Off Details ",
      error: error.message,
    });
  }
};

exports.updateShiftDetails = async (req, res) => {
  try {
    const { shiftTiming, shiftStart, shiftEnd, workingHours, emp_id } =
      req.body;

    if (!shiftTiming || !shiftStart || !shiftEnd || !workingHours || !emp_id) {
      return res.status(400).json({
        success: false,
        message: `All Fields are required`,
      });
    }

    const EMP_ID = emp_id.trim().toLowerCase();
    const employee = await User.findOne({ emp_id: EMP_ID });
    const WORKING_HOURS = Number(workingHours);

    if (isNaN(WORKING_HOURS)) {
      return res.status(400).json({
        success: false,
        message: `Invalid Working Hours`,
      });
    }

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee Not Found",
      });
    }

    if (
      !["MS", "ES", "GS", "AS", "NS", "VS", "OTHER"].includes(
        shiftTiming?.trim()?.toUpperCase(),
      )
    ) {
      return res.status(400).json({
        success: false,
        message: `Invalid Shift Details`,
      });
    }
    employee.shiftDetails = {
      shiftTiming,
      shiftStart,
      shiftEnd,
      workingHours: WORKING_HOURS,
    };
    const USER_NAME = convertStringIntoCamelCase(employee?.username ?? "");
    const TEXT_MESSAGE = `
    Dear ${USER_NAME}
Work shift assigned to you from ${shiftStart} to ${shiftEnd} will be ${shiftTiming}.
CareerWill HR
    `;

    await employee.save();
    await sendTextMessage(
      TEXT_MESSAGE,
      TEMPLATE_IDS.shiftChange,
      employee.phone,
    );

    return res.status(200).json({
      success: true,
      message: "Shift Details Updated Successfully",
      data: employee,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! updating shift details ",
      error: error.message,
    });
  }
};

exports.getEmployeeByEmpId = async (req, res) => {
  try {
    const { emp_id } = req.params;

    if (!emp_id) {
      return res.status(400).json({
        success: false,
        message: `emp_id is required`,
      });
    }

    const employee = await User.findOne({
      emp_id: emp_id.trim().toLowerCase(),
    })
      .populate("documents")
      .populate({
        path: "reportingManager",
        select: "username email phone image", // ✅ only required fields
      })
      .select("-password");

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee Not Found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Employee Fetched Successfully",
      data: employee,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Getting The Employee By EMP ID ",
      error: error.message,
    });
  }
};

exports.saveEmployeeFCMTokenForNotification = async (req, res) => {
  try {
    const { fcmToken, emp_id, deviceType } = req.body;

    if (
      !fcmToken ||
      !emp_id ||
      !["ANDROID", "IOS", "WEB"].includes(deviceType)
    ) {
      return res.status(400).json({
        success: false,
        message: `invalid token or emp id`,
      });
    }
    if (!emp_id) {
      return res.status(400).json({
        success: false,
        message: `emp_id is required`,
      });
    }

    const employee = await User.findOne({
      emp_id: emp_id.trim().toLowerCase(),
    });

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee Not Found",
      });
    }

    const TOKEN = await PushNotificationsDevices.findOneAndUpdate(
      {
        rollNo: emp_id?.trim()?.toLowerCase(),
      },
      {
        rollNo: emp_id?.trim()?.toLowerCase(),
        notificationToken: fcmToken,
        deviceType,
        role: "EMPLOYEE",
      },
      {
        new: true,
        upsert: true,
      },
    );

    return res.status(200).json({
      success: true,
      message: "FCM Token Saved Successfully",
      data: TOKEN,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Something went wrong: saving the FCM token",
      error: error?.message || undefined,
    });
  }
};

exports.getMonthlyLeaveStats = async (req, res) => {
  try {
    const { userId } = req.query;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid userId",
      });
    }

    // Current month range
    const now = new Date();

    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    startOfMonth.setHours(0, 0, 0, 0);

    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    endOfMonth.setHours(23, 59, 59, 999);

    const leaves = await LeaveForm.find({
      user: userId,
      // Only fetch leaves that overlap current month
      leaveFrom: { $lte: endOfMonth },
      leaveTo: { $gte: startOfMonth },
    });

    let result = {
      totalApplied: 0,
      totalApproved: 0,
      totalRejected: 0,
    };

    // helper to calculate overlapping days
    const getOverlapDays = (from, to) => {
      const overlapStart = new Date(Math.max(from, startOfMonth));
      const overlapEnd = new Date(Math.min(to, endOfMonth));

      if (overlapStart > overlapEnd) return 0;

      const diffTime = overlapEnd - overlapStart;
      return Math.floor(diffTime / (1000 * 60 * 60 * 24)) + 1;
    };

    leaves.forEach((leave) => {
      const days = getOverlapDays(leave.leaveFrom, leave.leaveTo);

      if (leave.leaveStatus === "APPROVED") {
        result.totalApproved += days;
      } else if (leave.leaveStatus === "REJECTED") {
        result.totalRejected += days;
      } else {
        result.totalApplied += days; // pending
      }
    });

    // total applied = all
    result.totalApplied =
      result.totalApproved + result.totalRejected + result.totalApplied;

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: "Error fetching leave stats",
      error: error.message,
    });
  }
};

exports.updateEmployeeDetails = async (req, res) => {
  try {
    const USERS = await User.find({ role: { $in: ["TEACHER", "ACCOUNTS"] } });

    const UPDATED = await User.updateMany(
      { role: { $in: ["TEACHER", "ACCOUNTS", "EMPLOYEE"] } },
      {
        $set: {
          weekoff: 0,
          DFSC: "N/A",
        },
      },
    );

    return res.status(200).json({
      success: true,
      message: "User Updated",
      data: {
        users: USERS,
        updated: UPDATED,
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Updating EMP values ",
      error: error.message,
    });
  }
};

// submit weekoff increase request
exports.increaseWeekOffCount = async (req, res) => {
  try {
    const { emp_id, reporting_manager_id, reason, noOfDays, date } = req.body;
    const EMP_ID = emp_id.trim().toLowerCase();
    const REPORTING_MANAGER_ID = reporting_manager_id.trim().toLowerCase();
    const NUMBER_OF_DAYS = Number(noOfDays);

    if (
      !date ||
      !EMP_ID ||
      !REPORTING_MANAGER_ID ||
      !reason ||
      isNaN(NUMBER_OF_DAYS) ||
      NUMBER_OF_DAYS < 1
    ) {
      return res.status(400).json({
        success: false,
        message: `Invalid Data`,
        data: req.body,
      });
    }

    const START_DATE = new Date(date);
    START_DATE.setHours(0, 0, 0, 0);

    const END_DATE = new Date(date);
    END_DATE.setHours(23, 59, 59, 999);

    if (isNaN(START_DATE.getTime()) || isNaN(END_DATE.getTime())) {
      return res.status(400).json({
        success: false,
        message: `invalid date`,
      });
    }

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
        message: "No Attendance Found For That Date",
      });
    }

    const INCREASE_WEEK_OFF = new WeekOffIncreaseRequest({
      emp_id: EMP_ID,
      reporting_manager_id: REPORTING_MANAGER_ID,
      reason,
      noOfDays: NUMBER_OF_DAYS,
      status: "PENDING",
      attendance: EMP_ATTENDANCE._id,
    });

    await INCREASE_WEEK_OFF.save();

    return res.status(200).json({
      success: true,
      message: "Week-off increase request sent successfully",
      data: {
        weekoff: INCREASE_WEEK_OFF,
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Applying for Week Off Increase ",
      error: error.message,
    });
  }
};

// get my requested weekoffs filter by status and date range
exports.getWeekOffIncreaseRequests = async (req, res) => {
  try {
    const {
      emp_id,
      fromDate,
      toDate,
      status = "ALL",
      page = 1,
      limit = 10,
    } = req.query;
    const EMP_ID = emp_id.trim().toLowerCase();
    const STATUS = status?.trim()?.toUpperCase();
    const FROM_DATE = new Date(fromDate);
    FROM_DATE.setHours(0, 0, 0, 0);
    const TO_DATE = new Date(toDate);
    TO_DATE.setHours(23, 59, 59, 999);
    const PAGE = Number(page);
    const LIMIT = Number(limit);

    if (!EMP_ID || isNaN(FROM_DATE.getTime()) || isNaN(TO_DATE.getTime())) {
      return res.status(400).json({
        success: false,
        message: `Invalid Data`,
        data: { emp_id, fromDate, toDate, status },
      });
    }

    if (!["ALL", "APPROVED", "PENDING", "REJECTED"].includes(STATUS)) {
      return res.status(400).json({
        success: false,
        message: `Invalid Status`,
      });
    }

    const filter = {
      emp_id: EMP_ID,
      createdAt: {
        $gte: FROM_DATE,
        $lte: TO_DATE,
      },
    };

    if (STATUS !== "ALL") {
      filter.status = STATUS;
    }

    console.log(filter);

    const WEEK_OFF_INCREASE_REQUESTS = await WeekOffIncreaseRequest.find(filter)
      .skip((PAGE - 1) * LIMIT)
      .limit(LIMIT)
      .populate("attendance")
      .sort({ createdAt: -1 })
      .lean();

    const TOTAL_COUNT = await WeekOffIncreaseRequest.countDocuments(filter);

    const TOTAL_PAGES = Math.ceil(TOTAL_COUNT / LIMIT);

    return res.status(200).json({
      success: true,
      message: "Week-off increase requests fetched successfully",
      data: {
        weekoff: WEEK_OFF_INCREASE_REQUESTS,
        page: PAGE,
        limit: LIMIT,
        totalPages: TOTAL_PAGES,
        totalCount: TOTAL_COUNT,
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Getting Week-off requests ",
      error: error.message,
    });
  }
};

// get my reportees week off manipulation data filter by date,status and paginated
exports.getMyReporteesWeekOffincreaseRequests = async (req, res) => {
  try {
    const {
      emp_id,
      fromDate,
      toDate,
      status = "ALL",
      page = 1,
      limit = 10,
    } = req.query;

    const EMP_ID = emp_id.trim().toLowerCase();
    const STATUS = status ? status?.trim()?.toUpperCase() : "ALL";
    const FROM_DATE = new Date(fromDate);
    FROM_DATE.setHours(0, 0, 0, 0);
    const TO_DATE = new Date(toDate);
    TO_DATE.setHours(23, 59, 59, 999);
    const PAGE = Number(page);
    const LIMIT = Number(limit);

    const filter = {
      reporting_manager_id: EMP_ID,
      createdAt: {
        $gte: FROM_DATE,
        $lte: TO_DATE,
      },
    };

    if (STATUS !== "ALL") {
      filter.status = STATUS;
    }
    const WEEK_OFF_INCREASE_REQUESTS = await WeekOffIncreaseRequest.find(filter)
      .skip((PAGE - 1) * LIMIT)
      .limit(LIMIT)
      .populate("attendance")
      .sort({ createdAt: -1 })
      .lean();
    const TOTAL_COUNT = await WeekOffIncreaseRequest.countDocuments(filter);

    const TOTAL_PAGES = Math.ceil(TOTAL_COUNT / LIMIT);

    return res.status(200).json({
      success: true,
      message: "Week-off requests fetched successfully",
      data: {
        weekoff: WEEK_OFF_INCREASE_REQUESTS,
        page: PAGE,
        limit: LIMIT,
        totalPages: TOTAL_PAGES,
        totalCount: TOTAL_COUNT,
      },
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Error While! Getting Week-off requests of my reportees",
      error: error.message,
    });
  }
};

// approve increse weekoff request count
exports.approveWeekOffIncreaseCount = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const { increase_id, status } = req.query;
    const STATUS = status?.trim()?.toUpperCase();

    if (!STATUS || !["APPROVED", "REJECTED"].includes(STATUS)) {
      throw new Error("Invalid status");
    }

    if (!increase_id || !mongoose.Types.ObjectId.isValid(increase_id)) {
      throw new Error("Invalid request id");
    }

    const REQUEST = await WeekOffIncreaseRequest.findOneAndUpdate(
      {
        _id: new mongoose.Types.ObjectId(increase_id),
        status: "PENDING",
      },
      {
        $set: {
          status: STATUS,
        },
      },
      {
        new: true,
        session,
      },
    );

    if (!REQUEST) {
      throw new Error("No Week-Off Increase Request Found");
    }

    const USER = await User.findOneAndUpdate(
      {
        emp_id: REQUEST.emp_id,
      },
      {
        $inc: {
          availableWeekOff: REQUEST.noOfDays,
        },
      },
      {
        new: true,
        session,
      },
    );

    if (!USER) {
      throw new Error("No User Found");
    }

    await session.commitTransaction();
    return res.status(200).json({
      success: true,
      message: "Week-off request approved successfully.",
      data: {
        request: REQUEST,
        user: USER,
      },
    });
  } catch (error) {
    console.log(error);
    await session.abortTransaction();
    res.status(500).json({
      success: false,
      message:
        error.message ||
        "Error While! Approving Processing WeekOffIncreaseRequest ",
      error: error.message,
    });
  } finally {
    await session.endSession();
  }
};
