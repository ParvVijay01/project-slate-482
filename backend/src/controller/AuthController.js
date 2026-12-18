const User = require("../models/User");
const LoginOPT = require("../models/LoginOPT");
const { comparePassword } = require("../middleware/bcrypt");
const { generateToken } = require("../middleware/jwt");
const PasswordReset = require("../models/PasswordReset");
const mongoose = require("mongoose");
const transporter = require("../middleware/mailer");
const bcrypt = require("bcrypt");
const Student = require("../models/Student");
const { generateOTP } = require("../helper/RollNumber");
const CWSAT = require("../models/CWSAT");
const ExcelJS = require("exceljs");
const zl = require("zip-lib");
const fs = require("fs");
const path = require("path");
const { add } = require("node-7z");
const sevenZip = require("7zip-bin");
const SessionYears = require("../models/SessionYears");
const AdmissionRequests = require("../models/AdmissionRequests");
const Fee = require("../models/Fee");
const XLSX = require("xlsx");
const Enquiry = require("../models/Enquiry");
const { getIO } = require("../config/socket");

exports.login = async (req, res) => {
  const { email, password } = req.body;
  try {
    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Please provide email and password" });
    }

    const user = await User.findOne({
      email: email,
      role: { $ne: "EMPLOYEE" },
    });
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }
    // console.log(user);

    const comparedPassword = await comparePassword(password, user.password);
    if (!comparedPassword) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = await generateToken(user);
    const { password: passwordHash, ...publicUser } = user.toObject();
    res.cookie("auth_token", token, {
      httpOnly: true,
      secure: true,
      sameSite: "none", // REQUIRED for cross-origin
      path: "/",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    return res.status(200).json({
      message: "Login successful",
      token: token,
      user: publicUser,
      directLogin: true,
    });
  } catch (error) {
    console.error("Error logging in user:", error);
    return res.status(500).json({ error: error.message });
  }
};

exports.logOut = async (req, res) => {
  try {
    res.clearCookie("auth_token", {
      httpOnly: true,
      secure: true,
      sameSite: "none",
      // domain: ".cwneetoffline.com", // use your parent domain
      path: "/",
    });
    return res.status(200).json({
      success: true,
      message: "Logout Successfully",
    });
  } catch (err) {
    console.log(err);
    return res.status(500).json({
      success: false,
      message: "Something went wrong: while logout",
      error: error?.message || undefined,
    });
  }
};

exports.numberLoginForParent = async (req, res) => {
  const { mobileNumber } = req.body;
  try {
    if (!mobileNumber) {
      return res.status(400).json({ message: "Please provide mobile number" });
    }
    const students = await Student.find({
      "parent.parentContact": mobileNumber,
    });

    if (!students || students.length === 0) {
      return res.status(401).json({
        message: "There is no student associated with this mobile number",
      });
    }
    // const token = await generateToken(mobileNumber);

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
      code: OTP,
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

exports.varifyLoginOTP = async (req, res) => {
  const { mobileNumber, code } = req.body;
  try {
    if (!mobileNumber || !code) {
      return res.status(400).json({ message: "Please provide mobile number" });
    }
    const otp = await LoginOPT.findOne({
      number: mobileNumber,
      code: code,
      isUsed: false,
    });
    if (!otp) {
      return res.status(401).json({ message: "Invalid OTP" });
    }

    // ! fetch all the users

    const token = await generateToken(mobileNumber);
    await LoginOPT.deleteOne({ number: mobileNumber, code: code });
    const students = await Student.find({
      "parent.parentContact": mobileNumber,
      batch: { $ne: "NONE" },
    });

    res.cookie("auth_token", token, {
      httpOnly: true,
      secure: true,
      sameSite: "none", // REQUIRED for cross-origin
      path: "/",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res
      .status(200)
      .json({ message: "OTP varified successfully", data: students, token });
  } catch (error) {
    console.error("Error logging in user:", error);
    return res.status(500).json({ error: error.message });
  }
};

exports.signUp = async (req, res) => {
  try {
    const { name, email, password, role, phone } = req.body;
    const user = await User.findOne({ email });

    if (user) return res.status(409).json({ message: "User already exists" });

    const USER = await User.create({
      username: name,
      email,
      password,
      role,
      phone,
    });
    res.status(200).json({ message: "User created successfully" });
  } catch (error) {
    console.log("Cannot create account", error);
    return res.status(500).json({ message: "Server error" });
  }
};

exports.getUsers = async (req, res) => {
  try {
    const users = await User.find().select("-password");
    return res.status(200).json({
      success: true,
      data: users,
    });
  } catch (error) {
    console.log("Cannot fetch users", error);
    return res.status(500).json({ message: "Server error" });
  }
};

exports.generateCode = async (req, res) => {
  const { email } = req.body;
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    // (await session).startTransaction();
    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const code = Math.floor(100000 + Math.random() * 900000);
    const passwordReset = new PasswordReset({
      email: user.email,
      code: code,
    });
    // Save the code to the user document
    await passwordReset.save();
    //
    const mailMessage = `Your password reset code is: ${code}`;
    await sendMail(user.email, "Password Reset Code", mailMessage);
    await session.commitTransaction();
    return res.status(200).json({
      message: "Code sent successfully",
      status: true,
    });
  } catch (error) {
    session.abortTransaction();
    await session.endSession();
    console.error("Error generating code:", error);
    return res.status(500).json({ message: "Internal server error" });
  } finally {
    await session.endSession();
  }
};

exports.confirmCode = async (req, res) => {
  try {
    const { email, code } = req.body;
    if (!email || !code) {
      return res.status(400).json({ message: "Email and code are required" });
    }

    const passwordReset = await PasswordReset.findOne({ email, code });
    if (!passwordReset) {
      return res.status(404).json({ message: "Invalid code or email" });
    }

    const encoded = Buffer.from(`EMAIL:${email},STATUS:${true}`).toString(
      "base64",
    );
    passwordReset.token = encoded;
    await passwordReset.save();
    // Code is valid, proceed with password reset
    return res.status(200).json({
      message: "Code confirmed successfully",
      status: true,
      token: encoded,
    });
  } catch (error) {
    console.error("Error confirming code:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

exports.resetPassword = async (req, res) => {
  const { newPassword, token } = req.body;
  // console.log(typeof newPassword, token);

  try {
    // Decode the base64 token
    const decoded = Buffer.from(token, "base64").toString("utf-8");
    const [emailPart, statusPart] = decoded.split(",");

    // Extract email and status
    const email = emailPart?.split(":")[1];
    const status = statusPart?.split(":")[1];

    if (!email || status !== "true") {
      return res.status(400).json({ message: "Invalid or expired token" });
    }
    // check email is exists
    const isValid = await PasswordReset.findOne({ email });
    if (!isValid) {
      return res.status(404).json({ message: "Invalid or expired token" });
    }

    // Find the user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Hash new password
    // const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password
    user.password = newPassword;
    await user.save();

    // console.log(hashedPassword, user.password);

    // Remove reset records
    await PasswordReset.deleteMany({ email });

    return res.status(200).json({ message: "Password reset successful" });
  } catch (error) {
    console.error("Error resetting password:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

exports.confirmSuperAdminPassword = async (req, res) => {
  try {
    const admin = await User.findOne({ role: "SUPER_ADMIN" });
    const pwd = req.body.password;
    const isVerified = await comparePassword(pwd, admin.password);
    if (isVerified) {
      return res.status(200).json({
        success: true,
        message: "Password verified successfully",
      });
    } else {
      return res.status(400).json({
        success: false,
        message: "Incorrect Password",
      });
    }
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Something went wrong: Unable to verify admin",
      error: error?.message || undefined,
    });
  }
};

exports.exportCwsatExcel = async (req, res) => {
  try {
    let { sessionYear, start, end } = req.query;

    start = parseInt(start);
    end = parseInt(end);

    if (!sessionYear) {
      return res.status(400).json({ message: "Invalid session year" });
    }

    if (!start || !end || start < 1 || end < start) {
      return res.status(400).json({ message: "Invalid range" });
    }

    const skip = start - 1;
    const limit = end - start + 1;

    const records = await CWSAT.find({
      feesStatus: "PAID",
      sessionYear,
    })
      .sort({ dateOfFormSubmission: 1 })
      .skip(skip)
      .limit(limit)
      .select(
        "name fatherName sessionYear targetClass feesStatus payment cwsatFormNumber",
      )
      .lean();

    if (!records.length) {
      return res.status(404).json({ message: "No records found" });
    }

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("CWSAT PAID");

    sheet.columns = [
      { header: "FormNumber", key: "formNumber", width: 20 },
      { header: "Name", key: "name", width: 20 },
      { header: "Father Name", key: "fatherName", width: 20 },
      { header: "Session Year", key: "sessionYear", width: 15 },
      { header: "Target Class", key: "targetClass", width: 15 },
      { header: "Fees Status", key: "feesStatus", width: 15 },
      { header: "Amount", key: "amount", width: 15 },
      { header: "Mode", key: "mode", width: 15 },
      { header: "Date of Receipt", key: "dateOfReceipt", width: 20 },
      { header: "Receipt Number", key: "receiptNumber", width: 25 },
      { header: "UTR", key: "UTR", width: 25 },
    ];

    records.forEach((r) => {
      sheet.addRow({
        name: r.name,
        formNumber: r.cwsatFormNumber,
        fatherName: r.fatherName,
        sessionYear: r.sessionYear,
        targetClass: r.targetClass,
        feesStatus: r.feesStatus,
        amount: r.payment?.amount || "",
        mode: r.payment?.mode || "",
        dateOfReceipt: r.payment?.dateOfReceipt || "",
        receiptNumber: r.payment?.receiptNumber || "",
        UTR: r.payment?.UTR || "",
      });
    });

    const excelPath = path.join(__dirname, `CWSAT_${start}_${end}.xlsx`);
    await workbook.xlsx.writeFile(excelPath);

    // Generate Password
    const PASSWORD =
      Math.random().toString(36).substring(2, 15) +
      Math.random().toString(36).substring(2, 15);

    // console.log("ZIP PASSWORD:", PASSWORD);
    // Send password via email
    const emailMessage = `Your CWSAT export file password is: ${PASSWORD}`;
    await Promise.all([
      transporter.sendMail({
        from: process.env.GOOGLE_MAIL,
        to: "careerwillneet@gmail.com",
        subject: "CWSAT Export Password",
        text: emailMessage,
      }),
      transporter.sendMail({
        from: process.env.GOOGLE_MAIL,
        to: "cwparasjain@gmail.com",
        subject: "CWSAT Export Password",
        text: emailMessage,
      }),
    ]);

    const zipPath = excelPath.replace(".xlsx", ".zip");

    // Create encrypted ZIP - DO NOT PROVIDE "method"
    await new Promise((resolve, reject) => {
      const zipProcess = add(zipPath, [excelPath], {
        $bin: sevenZip.path7za,
        password: PASSWORD, // works
      });

      zipProcess.on("end", resolve);
      zipProcess.on("error", reject);
    });

    // Send File
    res.setHeader("Content-Type", "application/zip");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="CWSAT_${start}_${end}.zip"`,
    );

    const stream = fs.createReadStream(zipPath);
    stream.pipe(res);

    stream.on("close", () => {
      try {
        fs.unlinkSync(excelPath);
        fs.unlinkSync(zipPath);
      } catch (e) {}
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: err });
  }
};

exports.exportAdmissionRegistrationExcel = async (req, res) => {
  try {
    let { sessionYearId, start, end } = req.query;

    start = parseInt(start);
    end = parseInt(end);

    if (!sessionYearId) {
      return res.status(400).json({ message: "Invalid session year" });
    }

    const isSession = await SessionYears.findById(sessionYearId);

    if (!isSession) {
      return res.status(400).json({
        message: "session year not found",
      });
    }

    if (!start || !end || start < 1 || end < start) {
      return res.status(400).json({ message: "Invalid range" });
    }

    const skip = start - 1;
    const limit = end - start + 1;

    const records = await AdmissionRequests.find({
      feesStatus: "PAID",
      sessionYear: new mongoose.Types.ObjectId(String(sessionYearId)),
    })
      .sort({ createdAt: 1 })
      .skip(skip)
      .limit(limit)
      .select(
        "name parent.fatherName class course feesStatus payment formNumber",
      )
      .lean();

    // console.log(records);

    if (!records.length) {
      return res.status(404).json({ message: "No records found" });
    }

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Admission Registration PAID");

    sheet.columns = [
      { header: "Form Number", key: "formNumber", width: 20 },
      { header: "Name", key: "name", width: 20 },
      { header: "Father Name", key: "fatherName", width: 20 },
      { header: "Session Year", key: "sessionYear", width: 15 },
      { header: "Target Class", key: "targetClass", width: 15 },
      { header: "Course", key: "course", width: 15 },
      { header: "Fees Status", key: "feesStatus", width: 15 },
      { header: "Amount", key: "amount", width: 15 },
      { header: "Mode", key: "mode", width: 15 },
      { header: "Date of Receipt", key: "dateOfReceipt", width: 20 },
      { header: "Receipt Number", key: "receiptNumber", width: 25 },
      { header: "UTR", key: "UTR", width: 25 },
    ];

    const SESSION_YEAR = isSession?.sessionYear || "NA";
    records.forEach((r) => {
      sheet.addRow({
        name: r.name,
        formNumber: r.formNumber,
        fatherName: r?.parent?.fatherName || "",
        sessionYear: SESSION_YEAR,
        targetClass: r?.class || "",
        course: r?.course || "",
        feesStatus: r.feesStatus,
        amount: r.payment?.amount || "",
        mode: r.payment?.mode || "",
        dateOfReceipt: r.payment?.dateOfReceipt || "",
        receiptNumber: r.payment?.receiptNumber || "",
        UTR: r.payment?.UTR || "",
      });
    });

    const excelPath = path.join(
      __dirname,
      `AdmissionRegistration_${start}_${end}.xlsx`,
    );
    await workbook.xlsx.writeFile(excelPath);

    // Generate Password
    const PASSWORD =
      Math.random().toString(36).substring(2, 15) +
      Math.random().toString(36).substring(2, 15);

    // console.log("ZIP PASSWORD:", PASSWORD);
    // Send password via email
    const emailMessage = `Your Admission Registration export file password is: ${PASSWORD}`;
    await Promise.all([
      transporter.sendMail({
        from: process.env.GOOGLE_MAIL,
        to: "careerwillneet@gmail.com",
        subject: "CWSAT Export Password",
        text: emailMessage,
      }),
      transporter.sendMail({
        from: process.env.GOOGLE_MAIL,
        to: "cwparasjain@gmail.com",
        subject: "CWSAT Export Password",
        text: emailMessage,
      }),
    ]);

    const zipPath = excelPath.replace(".xlsx", ".zip");

    // Create encrypted ZIP - DO NOT PROVIDE "method"
    await new Promise((resolve, reject) => {
      const zipProcess = add(zipPath, [excelPath], {
        $bin: sevenZip.path7za,
        password: PASSWORD, // works
      });

      zipProcess.on("end", resolve);
      zipProcess.on("error", reject);
    });

    // Send File
    res.setHeader("Content-Type", "application/zip");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="Admissin Registration_${start}_${end}.zip"`,
    );

    const stream = fs.createReadStream(zipPath);
    stream.pipe(res);

    stream.on("close", () => {
      try {
        fs.unlinkSync(excelPath);
        fs.unlinkSync(zipPath);
      } catch (e) {}
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: err });
  }
};

exports.updateSessionYearInFees = async (req, res) => {
  // const { sessionYear  } = req.body;
  try {
    const feeRecordsUpdatedFor2526 = await Fee.updateMany(
      { studentRollNo: { $gte: 1000, $lte: 10000 } },
      { $set: { sessionYear: "2025-2026" } },
    );
    const studentRecordsUpdatedFor2526 = await Student.updateMany(
      { rollNo: { $gte: 1000, $lte: 10000 } },
      { $set: { sessionYear: "2025-2026" } },
    );

    const feeRecordsUpdatedFor2627 = await Fee.updateMany(
      { studentRollNo: { $gte: 2611000, $lte: 2699999 } },
      { $set: { sessionYear: "2026-2027" } },
    );

    return res.status(200).json({
      message: "Login successful",
      data: {
        "2025-2026": feeRecordsUpdatedFor2526.modifiedCount,
        "2025-2026 Student": studentRecordsUpdatedFor2526.modifiedCount,
        "2026-2027": feeRecordsUpdatedFor2627.modifiedCount,
      },
    });
  } catch (error) {
    console.error("Error logging in user:", error);
    return res.status(500).json({ error: error.message });
  }
};

exports.exportDataInDateRange = async (req, res) => {
  try {
    const { startDate, endDate, model } = req.body;

    const MODEL_MAP = {
      cwsat: CWSAT,
      admission: AdmissionRequests,
      enquiry: Enquiry,
    };

    // console.log(req.body);

    if (!model || !MODEL_MAP[model.toLowerCase()]) {
      return res.status(400).json({
        success: false,
        message: "Invalid model type",
      });
    }

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: `Invalid dates`,
      });
    }

    const START_DATE = new Date(startDate);
    const END_DATE = new Date(endDate);

    if (isNaN(START_DATE) || isNaN(END_DATE)) {
      return res.status(400).json({
        success: false,
        message: `Error While date conversion`,
      });
    }

    START_DATE.setHours(0, 0, 0, 0);
    END_DATE.setHours(23, 59, 59, 999);
    let filterCriteria = {};
    if (model.toLowerCase() === "enquiry") {
      filterCriteria = {
        createdAt: { $gte: START_DATE, $lte: END_DATE },
        offlineCenterSpecific: true,
      };
    } else {
      filterCriteria = { createdAt: { $gte: START_DATE, $lte: END_DATE } };
    }

    const safeStart = START_DATE.toISOString().split("T")[0];
    const safeEnd = END_DATE.toISOString().split("T")[0];

    // const CWSAT_COUNT = await CWSAT.countDocuments(filterCriteria);
    const FORMS = await MODEL_MAP[`${model}`].find(filterCriteria).lean();
    console.log(FORMS);

    let formattedRecords = FORMS;
    if (model !== "enquiry") {
      formattedRecords = FORMS.map((doc) => ({
        ...doc,

        receiptNumber: doc.payment?.receiptNumber || "",
        paymentMode: doc.payment?.mode || "",
        paymentAmount: doc.payment?.amount || "",
        paymentStatus: doc.payment?.razorpay?.rzp_status || "",
        razorpayPaymentId: doc.payment?.razorpay?.paymentId || "",
        razorpayOrderId: doc.payment?.razorpay?.orderId || "",
        UTR: doc.payment?.UTR || "",
      }));
    }

    const workbook = XLSX.utils.book_new();
    const SHEETS = XLSX.utils.json_to_sheet(formattedRecords);
    XLSX.utils.book_append_sheet(workbook, SHEETS, model);
    const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${model}_${safeStart}_to_${safeEnd}.xlsx"`,
    );
    res.send(buffer);
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Something went wrong: while exporting data",
      error: error?.message || undefined,
    });
  }
};

exports.updateCounterNumbers = async (req, res) => {
  try {
    const update = await User.updateMany({}, { $set: { counterNumber: -1 } });

    return res.status(200).json({
      success: true,
      message: "counter number updated successfully",
      data: update,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! unable to update counter number ",
      error: error.message,
    });
  }
};

exports.sendPromterDisplayData = async (req, res) => {
  try {
    const { formNumber, counterNumber, priority, name, mobileNumber } =
      req.body;

    if (!formNumber || !counterNumber || !priority || !name || !mobileNumber) {
      return res.status(400).json({
        success: false,
        message: `invalid details `,
      });
    }

    const io = getIO();

    io.emit("receive_prompt_data", {
      formNumber,
      counterNumber,
      priority,
      name,
      mobileNumber,
    });

    return res.status(200).json({
      success: true,
      message: "Prompter Data send",
      data: { formNumber, counterNumber, priority, name, mobileNumber },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Emmiting event  ",
      error: error.message,
    });
  }
};
