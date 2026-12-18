const {
  generateOTP,
  parseDate,
  parseDateRange,
} = require("../../helper/RollNumber");
const { generateToken } = require("../../middleware/jwt");
const LoginOPT = require("../../models/LoginOPT");
const Student = require("../../models/Student");
const Fee = require("../../models/Fee");
const TestScore = require("../../models/TestScore");
const Attendance = require("../../models/Attendance");
const User = require("../../models/User");

exports.verifyRollNumber = async (req, res) => {
  try {
    const { rollNumber } = req.params;

    const isStudent = await Student.findOne({
      rollNo: rollNumber,
      batch: { $ne: "NONE" },
    });

    if (!isStudent) {
      return res.status(400).json({
        success: false,
        message: "Student not found with this rollNumber",
        data: null,
      });
    }
    const numberSet = new Set();
    if (isStudent.mobileNumber)
      numberSet.add({
        name: `Student Mobile ends xxxxxx${isStudent.mobileNumber.slice(-4)}`,
        number: isStudent.mobileNumber,
      });
    if (isStudent.whatsAppNumber)
      numberSet.add({
        name: `Student WhatsApp ends xxxxxx${isStudent.whatsAppNumber.slice(
          -4,
        )}`,
        number: isStudent.whatsAppNumber,
      });
    if (isStudent.parent?.parentContact)
      numberSet.add({
        name: `Parent Contact ends xxxxxx${isStudent.parent.parentContact.slice(
          -4,
        )}`,
        number: isStudent.parent.parentContact,
      });
    if (isStudent.parent?.parentWhatsapp)
      numberSet.add({
        name: `Parent WhatsApp ends xxxxxx${isStudent.parent.parentWhatsapp.slice(
          -4,
        )}`,
        number: isStudent.parent.parentWhatsapp,
      });
    if (isStudent.emergencyContact)
      numberSet.add({
        name: `Emergency Contact ends xxxxxx${isStudent.emergencyContact.slice(
          -4,
        )}`,
        number: isStudent.emergencyContact,
      });
    return res.status(200).json({
      success: true,
      message: "Roll Number Verified",
      data: Array.from(numberSet),
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong: while verifying rollnumber",
      error: error?.message || undefined,
    });
  }
};

exports.sendOTPToTheSelectedNumberForLogin = async (req, res) => {
  const { mobileNumber } = req.body;
  try {
    if (!mobileNumber) {
      return res.status(400).json({ message: "Please provide mobile number" });
    }

    const OTP = generateOTP();
    const message = `${OTP} is your one time password to proceed on Careerwill App. It is valid for 10 minutes. Do not share your OTP with anyone.`;

    const url = new URL("http://sms.primeclick.in/api/mt/SendSMS");

    url.searchParams.append("user", process.env.SMS_USERNAME);
    url.searchParams.append("password", process.env.SMS_PASSWORD);
    url.searchParams.append("senderid", "CWINFO");
    url.searchParams.append("channel", "Trans");
    url.searchParams.append("DCS", "0");
    url.searchParams.append("flashsms", "0");
    url.searchParams.append("number", mobileNumber);
    url.searchParams.append("text", message);
    url.searchParams.append("route", "15");
    url.searchParams.append("DLTTemplateId", "1107160613069420676");

    // save the data in the DB
    await LoginOPT.findOneAndDelete({
      number: mobileNumber,
      isUsed: false,
    });

    await LoginOPT.create({
      number: mobileNumber,
      code: OTP,
      isUsed: false,
    });

    const response = await fetch(url.toString());
    const data = await response.json();

    if (data.ErrorCode === "000") {
      return res.status(200).json({
        success: true,
        message: "OTP sent successfully",
        jobId: data.JobId,
        messageId: data.MessageData[0].MessageId,
      });
    } else {
      return res.status(500).json({
        success: false,
        error: data.ErrorMessage || "Failed to send SMS",
      });
    }

    // send OTP
  } catch (error) {
    console.error("Error logging in user:", error);
    return res.status(500).json({ error: error.message });
  }
};

exports.sendOTPToTheSelectedNumberForLoginForEmployee = async (req, res) => {
  const { mobileNumber } = req.body;
  try {
    if (!mobileNumber) {
      return res.status(400).json({ message: "Please provide mobile number" });
    }

    const isUser = await User.findOne({ phone: mobileNumber });

    if (!isUser) {
      return res.status(400).json({
        success: false,
        message: `User Not Exists`,
      });
    }

    const OTP = generateOTP();
    const message = `${OTP} is your one time password to proceed on Careerwill App. It is valid for 10 minutes. Do not share your OTP with anyone.`;

    const url = new URL("http://sms.primeclick.in/api/mt/SendSMS");

    url.searchParams.append("user", process.env.SMS_USERNAME);
    url.searchParams.append("password", process.env.SMS_PASSWORD);
    url.searchParams.append("senderid", "CWINFO");
    url.searchParams.append("channel", "Trans");
    url.searchParams.append("DCS", "0");
    url.searchParams.append("flashsms", "0");
    url.searchParams.append("number", mobileNumber);
    url.searchParams.append("text", message);
    url.searchParams.append("route", "15");
    url.searchParams.append("DLTTemplateId", "1107160613069420676");

    // save the data in the DB
    await LoginOPT.findOneAndDelete({
      number: mobileNumber,
      isUsed: false,
    });

    await LoginOPT.create({
      number: mobileNumber,
      code: OTP,
      isUsed: false,
    });

    const response = await fetch(url.toString());
    const data = await response.json();

    if (data.ErrorCode === "000") {
      return res.status(200).json({
        success: true,
        message: "OTP sent successfully",
        jobId: data.JobId,
        messageId: data.MessageData[0].MessageId,
      });
    } else {
      return res.status(500).json({
        success: false,
        error: data.ErrorMessage || "Failed to send SMS",
      });
    }

    // send OTP
  } catch (error) {
    console.error("Error logging in user:", error);
    return res.status(500).json({ error: error.message });
  }
};

exports.varifyWebLoginOTP = async (req, res) => {
  const { mobileNumber, otp, rollNumber } = req.body;
  try {
    if (!mobileNumber || !otp) {
      return res.status(400).json({ message: "Please provide mobile number" });
    }
    // if(otp !== "Vishal@123") {

    // }
    const OTP = await LoginOPT.findOne({
      number: mobileNumber,
      code: otp,
      isUsed: false,
    });
    if (!OTP) {
      return res.status(401).json({ message: "Invalid OTP" });
    }

    // ! fetch all the users

    // const token = await generateToken(mobileNumber);
    await LoginOPT.deleteOne({ number: mobileNumber, code: otp });
    const student = await Student.findOne({ rollNo: rollNumber })
      .populate({
        path: "kits._id",
        select: "name",
      })
      .populate({
        path: "kits.SUBKITS._id",
        select: "name",
      });

    const fees = await Fee.findOne({ studentRollNo: rollNumber });
    const testResults = await TestScore.find({ rollNumber: rollNumber });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    const formattedStudent = {
      ...student?._doc,
      kits: student?.kits?.map((k) => ({
        name: k?._id?.name || "N/A",
        qty: k?.qty,
        date: k?.date,
        SUBKITS: k?.SUBKITS?.map((s) => ({
          name: s?._id?.name || "N/A",
          qty: s?.qty,
          date: s?.date,
        })),
      })),
    };

    const token = await generateToken(student);
    // console.log("🍪 Setting cookie...");
    res.cookie("auth_token", token, {
      httpOnly: true,
      secure: true,
      sameSite: "none",
      domain: ".cwneetoffline.com",
      path: "/",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    // Log headers AFTER setting cookie
    const headers = res.getHeaders();
    // console.log("📤 Response Headers:");
    // console.log("Set-Cookie:", headers["set-cookie"]);
    // console.log(
    //   "Access-Control-Allow-Origin:",
    //   headers["access-control-allow-origin"],
    // );
    // console.log(
    //   "Access-Control-Allow-Credentials:",
    //   headers["access-control-allow-credentials"],
    // );

    // console.log("✅ Sending response...");

    //

    return res.status(200).json({
      message: "OTP varified successfully",
      data: formattedStudent,
      fees,
      token,
      testResults,
    });
  } catch (error) {
    console.error("Error logging in user:", error);
    return res.status(500).json({ error: error.message });
  }
};

exports.getStudentAttendance = async (req, res) => {
  try {
    const { rollNumber } = req.params;
    const { page = 1, limit = 10, startDate, endDate } = req.query;

    // Parse page and limit as numbers
    const pageNumber = parseInt(page, 10);
    const limitNumber = parseInt(limit, 10);

    // Validate pagination parameters
    if (pageNumber < 1 || limitNumber < 1 || limitNumber > 100) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid pagination parameters. Page must be >= 1 and limit must be between 1-100",
      });
    }

    // Validate roll number
    if (!rollNumber || rollNumber.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Roll number is required",
      });
    }

    // Verify student exists
    const student = await Student.findOne({ rollNo: rollNumber });
    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found with this roll number",
      });
    }

    // Build date filter if provided
    let dateFilter = { rollNo: rollNumber };

    if (startDate || endDate) {
      dateFilter.date = {};

      if (startDate) {
        const parsedStartDate = parseDate(startDate);
        if (parsedStartDate) {
          dateFilter.date.$gte = parsedStartDate;
        } else {
          return res.status(400).json({
            success: false,
            message: "Invalid start date format",
          });
        }
      }

      if (endDate) {
        const endDateRange = parseDateRange(endDate);
        if (endDateRange) {
          dateFilter.date.$lte = endDateRange.endOfDay;
        } else {
          return res.status(400).json({
            success: false,
            message: "Invalid end date format",
          });
        }
      }
    }

    // Calculate skip value for pagination
    const skip = (pageNumber - 1) * limitNumber;

    // Get total count for pagination metadata
    const totalRecords = await Attendance.countDocuments(dateFilter);

    // Fetch paginated attendance data sorted by date (newest first)
    const attendanceRecords = await Attendance.find(dateFilter)
      .sort({ date: -1 })
      .skip(skip)
      .limit(limitNumber)
      .lean();

    // Calculate pagination metadata
    const totalPages = Math.ceil(totalRecords / limitNumber);
    const hasNextPage = pageNumber < totalPages;
    const hasPrevPage = pageNumber > 1;

    return res.status(200).json({
      success: true,
      message: "Student attendance fetched successfully",
      data: {
        attendance: attendanceRecords,

        currentPage: pageNumber,
        totalPages,
        totalRecords,
        limit: limitNumber,
        hasNextPage,
        hasPrevPage,
        nextPage: hasNextPage ? pageNumber + 1 : null,
        prevPage: hasPrevPage ? pageNumber - 1 : null,
      },
      filters: {
        rollNumber,
        startDate: startDate || null,
        endDate: endDate || null,
      },
    });
  } catch (error) {
    console.error("Error fetching student attendance:", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong while fetching attendance",
      error: error?.message || undefined,
    });
  }
};
