const { default: mongoose } = require("mongoose");
const {
  parseDate,
  parseDateRange,
  getCurrentDateIST,
  generateOTP,
} = require("../../helper/RollNumber");

const ExcelJS = require("exceljs");
const {
  // getStudentCountByBatchNames,
  validateFeesPayload,
} = require("../../middleware/batch-counter");
const transporter = require("../../middleware/mailer");
// const AdmisisonFormPaymentReceiptCounter = require("../../models/AdmisisonFormPaymentReceiptCounter");
const AdmissionRequests = require("../../models/AdmissionRequests");
const Fee = require("../../models/Fee");
// const RollNumberCounter = require("../../models/RollNumberCounter");
const SessionDatabaseManager = require("../../models/SessionDatabaseManager");
const SessionYears = require("../../models/SessionYears");
const Student = require("../../models/Student");
const GreenCards = require("../../models/GreenCards");
const VerifyPaymentOffline = require("../../models/VerifyPaymentOffline");
const CWSAT = require("../../models/CWSAT");
const ReceiptManager = require("../../models/ReceiptManager");
// const KitDemandLogs = require("../../models/KitDemandLogs");
// const Batch = require("../../models/Batch");
const {
  generateReceiptNumberByCourseName,
  generateFormNumber,
  generateRollNumber,
  generateBatchNameAndRollNumberSuffix,
  assignBatchToStudent,
} = require("../../helper/receiptGenerator");
const NTSAndStudyMaterailRegistrationForm = require("../../models/NTSAndStudyMaterailRegistrationForm");
const User = require("../../models/User");
const FeeUpdationLogs = require("../../models/FeeUpdationLogs");
const LoginOPT = require("../../models/LoginOPT");
const Counter = require("../../models/Counter");
const RollNumberDiscountCounter = require("../../models/RollNumberDiscountCounter");
const { sendTextMessage } = require("../../helper/textMessage");
const { TEMPLATE_IDS } = require("../../helper/template_ids");
const Batch = require("../../models/Batch");
const {
  handleAddUserToSystem,
} = require("../../helper/upload_data_to_attendance_machine");
const CommonErrors = require("../../models/CommonErrors");

exports.verifyFormPaymentOffline = async (req, res) => {
  try {
    const { formdata, formNumber } = req.body;

    // console.log("form number", formNumber);

    if (!formdata?.mobileNumber || !formdata?.sessionYear) {
      throw new Error("Mobile number or session details not found");
    }

    let isFormExists = null;

    if (formNumber !== null && formNumber !== undefined) {
      isFormExists = await AdmissionRequests.findOne({
        formNumber,
      });
    }

    // =========================
    // EXISTING FORM
    // =========================
    if (isFormExists) {
      if (isFormExists.feesStatus === "PAID") {
        throw new Error("Payment already processed");
      }

      isFormExists.payment.mode = "OFFLINE/CASH";
      isFormExists.payment.razorpay.orderId = "";

      await isFormExists.save();

      // await session.commitTransaction();
      return res.status(200).json({
        success: true,
        message: "Form updated successfully",
        data: isFormExists,
        formNumber,
        isPrintable: true,
      });
    }

    // =========================
    // NEW FORM
    // =========================
    const isNumberAndSession = await AdmissionRequests.findOne({
      mobileNumber: formdata.mobileNumber,
      sessionYear: formdata.sessionYear,
    }).populate("sessionYear");

    if (isNumberAndSession) {
      throw new Error(
        `A student already registered with ${formdata.mobileNumber} for the session ${isNumberAndSession.sessionYear.sessionYear}`,
      );
    }
    const FN = await generateFormNumber(formdata.course, formdata.sessionYear);

    // console.log(formdata);
    delete formdata._id;

    const [ADMISSION_FORM] = await AdmissionRequests.create([
      {
        ...formdata,
        feesStatus: "PENDING_OFFLINE_VERIFICATION",
        formNumber: FN,
        admissionStatus: "INACTIVE",
        payment: {
          amount: 0,
          mode: "OFFLINE/CASH",
          dateOfReceipt: parseDate(new Date()),
          receiptNumber: "",
          UTR: "",
          GST_INFO: {
            CGST: 0,
            SGST: 0,
            TAXABLE_VALUE: 0,
            TOTAL_AMT_BF_TAX: 0,
          },
        },
      },
    ]);

    // sent text message from here

    const TEXT_MESSAGE = `
      Dear ${ADMISSION_FORM?.name?.toUpperCase()}
Your registration has been successfully completed.
Form No:${FN}
Course:${ADMISSION_FORM?.course?.toUpperCase()}
Please keep your Form No. safe for future.
Careerwill NEET`;
    await sendTextMessage(
      TEXT_MESSAGE,
      TEMPLATE_IDS.FORM_NUMBER_SEND,
      ADMISSION_FORM?.mobileNumber,
    );
    // await session.commitTransaction();

    return res.status(201).json({
      success: true,
      message: "Form submitted successfully",
      data: ADMISSION_FORM,
      formNumber: ADMISSION_FORM.formNumber,
      isPrintable: true,
    });
  } catch (error) {
    console.error("verifyFormPaymentOffline error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Unable toLowerCase verify payment request",
    });
  }
};

exports.generateOTPForOfflineFormFee = async (req, res) => {
  try {
    const { formNumber } = req.params;

    if (!formNumber) {
      return res.status(400).json({
        success: false,
        message: "Please provide a form number",
      });
    }

    const admissionRequest = await AdmissionRequests.findOne({ formNumber });

    if (!admissionRequest) {
      return res.status(404).json({
        success: false,
        message: "No registration form found for this form number",
      });
    }

    let existingRecord = await VerifyPaymentOffline.findOne({ formNumber });

    // Always generate a 6-digit OTP
    const OTP = Math.floor(100000 + Math.random() * 900000);

    if (existingRecord) {
      existingRecord.code = OTP;
      existingRecord.isUsed = false;
      existingRecord.generatedAt = new Date();
      await existingRecord.save();
    } else {
      existingRecord = await VerifyPaymentOffline.create({
        formNumber,
        code: OTP,
        isUsed: false,
        generatedAt: new Date(),
      });
    }

    const message = `Dear Student, your OTP is ${OTP} toLowerCase verify the payment for your CareerWill Admission Registration Form. This OTP is valid for 15 minutes. Careerwill App`;

    const url = new URL("http://sms.primeclick.in/api/mt/SendSMS");

    url.searchParams.append("user", process.env.SMS_USERNAME);
    url.searchParams.append("password", process.env.SMS_PASSWORD);
    url.searchParams.append("senderid", "CWINFO");
    url.searchParams.append("channel", "Trans");
    url.searchParams.append("DCS", "0");
    url.searchParams.append("flashsms", "0");
    url.searchParams.append("number", admissionRequest.mobileNumber);
    url.searchParams.append("text", message);
    url.searchParams.append("route", "15");
    url.searchParams.append("DLTTemplateId", "1107176492521530856");

    const response = await fetch(url.toString());
    const data = await response.json();

    if (data.ErrorCode === "000") {
      return res.status(200).json({
        success: true,
        message: "OTP sent successfully",
        jobId: data.JobId,
        messageId: data.MessageData[0].MessageId,
        data: {
          formNumber: existingRecord.formNumber,
          code: existingRecord.code,
        },
      });
    } else {
      return res.status(200).json({
        success: false,
        error: data.ErrorMessage || "Failed toLowerCase send SMS",
        data: {
          formNumber: existingRecord.formNumber,
          code: existingRecord.code,
        },
      });
    }
  } catch (error) {
    console.error("Error generating OTP:", error);
    return res.status(500).json({
      success: false,
      message: "Unable toLowerCase generate OTP",
      error: error.message,
    });
  }
};

exports.verifyOfflineFromFeeSubmission = async (req, res) => {
  const { formNumber, otp, amount } = req.body;

  try {
    // -------------------- BASIC VALIDATION --------------------
    if (!formNumber)
      return res
        .status(400)
        .json({ success: false, message: "Form number required" });

    if (!otp)
      return res.status(400).json({ success: false, message: "OTP required" });

    if (!amount || isNaN(amount) || Number(amount) <= 0)
      return res
        .status(400)
        .json({ success: false, message: "Invalid amount" });

    const mongoSession = await mongoose.startSession();
    let responseData;

    // -------------------- TRANSACTION --------------------
    await mongoSession.withTransaction(async () => {
      const admission = await AdmissionRequests.findOne({ formNumber }, null, {
        session: mongoSession,
      }).populate("sessionYear");

      if (!admission) throw new Error("Admission form not found");

      // IDEMPOTENT RETURN (BUT do not send HTTP here)
      if (admission.feesStatus === "PAID") {
        responseData = {
          success: true,
          message: "Already paid",
          data: {
            formNumber,
            receiptNumber: admission.payment.receiptNumber,
            amount: admission.payment.amount,
            mode: admission.payment.mode,
            payId: "-",
            date: admission.payment.dateOfReceipt,
            isPrintable: true,
          },
        };
        return; // Exit transaction safely
      }

      const SESSION =
        await SessionDatabaseManager.findOne().session(mongoSession);
      if (!SESSION) throw new Error("Session configuration missing");

      if (Number(amount) !== Number(SESSION.totalFees.formFee))
        throw new Error("Amount mismatch. Invalid offline payment");

      const otpRecord = await VerifyPaymentOffline.findOne(
        { formNumber, code: otp, isUsed: false },
        null,
        { session: mongoSession },
      );

      if (!otpRecord) throw new Error("Invalid or expired OTP");

      otpRecord.isUsed = true;
      await otpRecord.save({ session: mongoSession });

      // Generate receipt atomically
      // const counterDoc =
      //   await AdmisisonFormPaymentReceiptCounter.findOneAndUpdate(
      //     {},
      //     { $inc: { counter: 1 } },
      //     { new: true, upsert: true, session: mongoSession }
      //   );
      // const receiptNumber = `CWN/${counterDoc.counter}`;

      let RECEIPT_NUMBER = ``;
      const course = (admission.course || "").toLowerCase();

      try {
        RECEIPT_NUMBER = await generateReceiptNumberByCourseName(
          course,
          admission?.sessionYear?.sessionYear ?? "2026-2027",
          mongoSession,
        );
      } catch (error) {
        throw new Error("Internal server error");
      }

      await new ReceiptManager({
        formNumber: admission?.formNumber || "N/A",
        formType: "admission",
        receiptNumber: RECEIPT_NUMBER,
        generatedFor: "for confirming Admission offline payment of 100rs",
        generatedIn: "Verify Admission Payment Controller offline",
        generatedAt: parseDate(new Date()),
        notes: "NA",
      }).save({ session: mongoSession });

      // GST calculation
      const amountInRupees = Number(amount);
      const TAXABLE_VALUE = Number((amountInRupees / 1.18).toFixed(2));
      const TOTAL_GST = Number((amountInRupees - TAXABLE_VALUE).toFixed(2));
      const CGST = Number((TOTAL_GST / 2).toFixed(2));
      const SGST = Number((TOTAL_GST / 2).toFixed(2));

      admission.feesStatus = "PAID";
      admission.payment = {
        amount: amountInRupees,
        mode: "OFFLINE",
        dateOfReceipt: parseDate(new Date()),
        receiptNumber: RECEIPT_NUMBER,
        UTR: "",
        GST_INFO: {
          CGST,
          SGST,
          TAXABLE_VALUE,
          TOTAL_AMT_BF_TAX: TAXABLE_VALUE,
        },
      };

      await admission.save({ session: mongoSession });

      responseData = {
        success: true,
        message: "Offline payment verified successfully.",
        data: {
          formNumber,
          RECEIPT_NUMBER,
          amount: amountInRupees,
          mode: "OFFLINE",
          payId: "-",
          date: parseDate(new Date()),
          isPrintable: true,
        },
      };
    });

    // -------------------- FINAL RESPONSE --------------------
    return res.status(200).json(responseData);
  } catch (error) {
    console.error("Offline verify error:", error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getFormDetailsByFormNumberBeforeOTP = async (req, res) => {
  try {
    const { formNumber } = req.params;
    if (!formNumber) {
      return res.status(400).json({
        success: false,
        message: `Form number invalid`,
      });
    }

    const [isStudent, form] = await Promise.all([
      Student.findOne({ formNumber: formNumber }),
      AdmissionRequests.findOne({ formNumber: formNumber }),
    ]);

    // console.log(form);

    if (isStudent) {
      return res.status(400).json({
        success: false,
        message: `Student's Addmission is already been confirmed`,
      });
    }
    // const form = await AdmissionRequests.findOne({ formNumber: formNumber });
    // console.log(form);
    // if (form.feesStatus !== "PAID") {
    //   return res.status(400).json({
    //     success: false,
    //     message: `Fees not paid yet`,
    //   });
    // }

    if (!form) {
      return res.status(400).json({
        success: false,
        message: `No Form Details Found`,
      });
    }

    if (form.feesStatus === "PAID") {
      return res.status(400).json({
        success: false,
        message: `Fees Already Paid`,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Form Details Found",
      data: form,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong: Unable toLowerCase fetch form details",
      error: error?.message || undefined,
    });
  }
};

exports.getFormDetailsByFormNumber = async (req, res) => {
  try {
    const { formNumber } = req.params;
    if (!formNumber) {
      return res.status(400).json({
        success: false,
        message: `Form number invalid`,
      });
    }

    const isStudent = await Student.findOne({ formNumber: formNumber });

    // console.log(isStudent);

    if (isStudent) {
      return res.status(400).json({
        success: false,
        message: `Student's Addmission is already been confirmed`,
      });
    }
    const form = await AdmissionRequests.findOne({ formNumber: formNumber });

    if (!form) {
      return res.status(400).json({
        success: false,
        message: `No Form Details Found`,
      });
    }

    if (
      form.course === "cw-nts" ||
      form.course.startsWith("cw-nts") ||
      form.course === "study-material"
    ) {
      return res.status(200).json({
        success: true,
        message: "Form Details Found",
        data: form,
      });
    }
    if (form.feesStatus !== "PAID") {
      return res.status(400).json({
        message: "Form Fees Not Paid Yet",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Form Details Found",
      data: form,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong: Unable toLowerCase fetch form details",
      error: error?.message || undefined,
    });
  }
};

exports.updateCWSAT = async (req, res) => {
  try {
    const { formNumber } = req.params;
    const { isGiven, percentage, scholarship } = req.body;
    // console.log(req.body);

    if (!formNumber) {
      return res.status(400).json({
        success: false,
        message: `Invalid form number`,
      });
    }

    if (isGiven === true && (!percentage || !scholarship)) {
      return res.status(400).json({
        success: false,
        message: `Is Given is True But Percentage/Scholarship in invalid`,
      });
    }

    const isForm = await AdmissionRequests.findOne({ formNumber: formNumber });

    if (!isForm) {
      return res.status(400).json({
        success: false,
        message: `Form Details Not Found For Form Number ${formNumber}`,
      });
    }

    // console.log(isGiven);

    isForm.CWSAT.isGiven = isGiven;
    isForm.CWSAT.percentage = percentage;
    isForm.CWSAT.scholarship = scholarship;
    await isForm.save();

    return res.status(200).json({
      success: true,
      message: "CWSAT Details Updated Successfully",
      data: isForm,
    });
  } catch (error) {
    console.log(error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong: while updating CWSAT",
      error: error?.message || undefined,
    });
  }
};

exports.confirmAdmissionOffline = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { formNumber } = req.params;
    const { onlyFee, email, batchTiming = "EVENING", batch_id } = req.query;

    if (!batchTiming) {
      batchTiming = "EVENING";
    }

    if (!batch_id || !mongoose.Types.ObjectId.isValid(batch_id)) {
      return res.status(400).json({
        success: false,
        message: `Invalid Batch ID`,
      });
    }

    if (!formNumber) {
      return res.status(400).json({
        success: false,
        message: `Invalid form number`,
      });
    }

    if (!email) {
      return res.status(400).json({
        success: false,
        message: `Invalid Email`,
      });
    }

    const [USER, REQUESTED_BATCH] = await Promise.all([
      User.findOne({ email }),
      Batch.findById(batch_id),
    ]);

    if (!USER || !REQUESTED_BATCH) {
      return res.status(400).json({
        success: false,
        message: `User/Requested Batch Not Exists With This Mail`,
      });
    }

    await session.withTransaction(async () => {
      // Fetch form + check if already admitted
      const [isForm, isStudent, SESSIONANDSETTING] = await Promise.all([
        AdmissionRequests.findOne({ formNumber }, null, { session }),
        Student.findOne({ formNumber }, null, { session }),
        SessionDatabaseManager.findOne(null, null, { session }),
      ]);
      // console.log(!SESSIONANDSETTING);

      if (!isForm) {
        throw new Error(`Form not found for ${formNumber}`);
      }
      if (isStudent) {
        throw new Error(`Admission already confirmed for this form`);
      }
      if (!isForm.sessionYear) {
        throw new Error("Session Year Details are missing in the form");
      }

      // Assign batch
      let batchName;
      let rollNoSuffix;
      isForm.batchTiming = batchTiming;

      const SESSION = await SessionYears.findById(isForm.sessionYear).session(
        session,
      );
      // const SESSIONANDSETTING =
      //   await SessionDatabaseManager.findOne().session(session);

      if (!SESSION || !SESSIONANDSETTING) {
        // console.log(SESSION);

        throw new Error("Session configuration missing");
      }

      // const response = await generateBatchNameAndRollNumberSuffix(
      //   isForm?.course,
      //   isForm?.sessionYear,
      //   isForm,
      //   SESSION,
      //   session,
      // );
      const response = await assignBatchToStudent(
        isForm,
        SESSION?.sessionYear,
        session,
        REQUESTED_BATCH,
      );
      batchName = response.batchName;
      rollNoSuffix = response.rollNoSuffix;
      m_code = response.b_code;

      let ROLL_NUMBER = "";

      ROLL_NUMBER = await generateRollNumber(
        SESSIONANDSETTING,
        session,
        SESSION,
        isForm,
      );

      const student = await Student.create(
        [
          {
            name: isForm.name,
            rollNo: ROLL_NUMBER,
            formNumber,
            class: isForm.class,
            previousSchoolName: isForm.previousSchoolName,
            medium: isForm.medium,
            board: isForm.board,
            DOB: isForm.DOB,
            gender: isForm.gender,
            category: isForm.category,
            course: isForm.course,
            state: isForm.state,
            city: isForm.city,
            district: isForm.district,
            pinCode: isForm.pinCode,
            currentAddress: isForm.currentAddress,
            permanentAddress: isForm.permanentAddress,
            mobileNumber: isForm.mobileNumber,
            whatsAppNumber: isForm.whatsAppNumber,
            email: isForm.email,
            tShirtSize: isForm.tShirtSize,
            howDidYouHearAboutUs: isForm.howDidYouHearAboutUs,
            programmeName: isForm.programmeName,
            emergencyContact: isForm.emergencyContact,
            CWSAT: isForm.CWSAT,
            parent: isForm.parent,
            image: isForm.image,
            batch: batchName,
            sessionYear:
              isForm.course === "cw-nts" ? "2026-2027" : SESSION.sessionYear,
            status: "ACTIVE",
            rollNoSuffix,
            examCenter: isForm.examCenter,
          },
        ],
        { session },
      );

      const MESSAGE_TEXT = `Dear ${isForm?.name?.toUpperCase()} Congratulations! Your Careerwill NEET Offline admission is confirmed! Roll No: ${ROLL_NUMBER} Batch: ${batchName?.trim()?.toUpperCase()} - Welcome to the Careerwill Family`;

      const DATE_IST = new Date().toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
      });
      if (onlyFee === "true") {
        const feeDoc = await Fee.create(
          [
            {
              ...req.body,
              sessionYear:
                isForm.course === "cw-nts" ? "2026-2027" : SESSION.sessionYear,
              studentRollNo: student[0].rollNo,
              submissions: [],
              updatedBy: USER?.email || "SYSTEM",
            },
          ],
          { session },
        );

        isForm.admissionStatus = "ACTIVE";
        await isForm.save({ session });
        // const resp_1 = await Promise.all([
        const [message_1_1, message_1_2] = await Promise.all([
          sendTextMessage(
            MESSAGE_TEXT,
            TEMPLATE_IDS.confirmAdmission,
            isForm?.mobileNumber,
          ),
          sendTextMessage(
            MESSAGE_TEXT,
            TEMPLATE_IDS.confirmAdmission,
            isForm?.parent?.parentContact,
          ),
        ]);
        // console.log(
        //   MESSAGE_TEXT,
        //   TEMPLATE_IDS.confirmAdmission,
        //   isForm?.mobileNumber,
        //   isForm?.parent?.parentContact,
        // );

        req._response = {
          success: true,
          message: "Admission Confirmed Successfully",
          student: student[0],
          fees: feeDoc[0],
        };
        return;
      }

      await FeeUpdationLogs.create(
        [
          {
            updatedBy: USER?.email || "SYSTEM",
            operation: "ADDING",
            description: `Confirmation of Admission without fees ${student[0].rollNo}`,
            date: DATE_IST,
          },
        ],
        { session },
      );

      const errors = validateFeesPayload(req.body);
      if (errors.length > 0) throw new Error("Invalid fee submission");

      const submissions = Array.isArray(req.body.submissions)
        ? req.body.submissions
        : [];

      // Generate receipt numbers atomically per submission
      const finalSubmissions = [];

      for (const submission of submissions) {
        // receipt generation
        const course = isForm?.course?.toLowerCase() ?? "n/a";
        let RCP_NUMBER = "";
        try {
          RCP_NUMBER = await generateReceiptNumberByCourseName(
            course,
            SESSION?.sessionYear ?? "2026-2027",
            session,
          );
        } catch (error) {
          throw new Error(`Internal server error ${error.message}`);
        }
        // console.log(submission);

        finalSubmissions.push({
          ...submission,
          dateOfReceipt: parseDate(new Date()),
          receiptNumber: RCP_NUMBER,
          updatedBy: USER?.email || "SYSTEM",
          dateTimeIST: DATE_IST,
        });
      }

      const fee = await Fee.create(
        [
          {
            ...req.body,
            sessionYear:
              isForm.course === "cw-nts" ? "2026-2027" : SESSION.sessionYear,
            studentRollNo: student[0].rollNo,
            updatedBy: USER?.email || "SYSTEM",
            submissions: finalSubmissions,
          },
        ],
        { session },
      );
      isForm.admissionStatus = "ACTIVE";
      await isForm.save({ session });
      // send admission confirmation message

      const [message_1_1, message_1_2] = await Promise.all([
        sendTextMessage(
          MESSAGE_TEXT,
          TEMPLATE_IDS.confirmAdmission,
          isForm?.mobileNumber,
        ),
        sendTextMessage(
          MESSAGE_TEXT,
          TEMPLATE_IDS.confirmAdmission,
          isForm?.parent?.parentContact,
        ),
      ]);

      // console.log(resp_2);

      try {
        await handleAddUserToSystem(isForm, ROLL_NUMBER, m_code);
      } catch (error) {
        const error_log = new CommonErrors({
          source: "handleAddUserToSystem",
          error: error,
        });
        await error_log.save({ session });
      }

      req._response = {
        success: true,
        message: "Admission Confirmed Successfully",
        student: student[0],
        fees: fee[0],
      };
    });

    session.endSession();
    return res.status(200).json(req._response);
  } catch (error) {
    console.log(error);
    session.endSession();

    return res.status(500).json({
      success: false,
      message: error.message || "Something went wrong",
    });
  }
};

exports.getIDCardInfoByFormNumber = async (req, res) => {
  try {
    const { formNumber } = req.params;
    if (!formNumber) {
      return res.status(400).json({
        success: false,
        message: `Invalid Form Number `,
      });
    }

    const student = await Student.findOne({ formNumber: formNumber });
    if (!student) {
      return res.status(400).json({
        success: false,
        message: `No Student found with this form number`,
      });
    }

    const isFees = await Fee.findOne({ studentRollNo: student.rollNo });

    if (!isFees) {
      return res.status(400).json({
        success: false,
        message: `Fees not submitted yet`,
      });
    }

    const idCARD = {
      name: student.name,
      rollNo: student.rollNo,
      batch: student.batch,
      session: student.sessionYear,
      image: student.image.url,
    };

    return res.status(200).json({
      success: true,
      message: "ID CARD INFO FOUND",
      data: idCARD,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong: while fetching details",
      error: error?.message || undefined,
    });
  }
};
exports.getIDCardInfoByRollNumber = async (req, res) => {
  try {
    const { rollNumber } = req.params;

    if (!rollNumber) {
      return res.status(400).json({
        success: false,
        message: `Invalid Roll Number `,
      });
    }

    const [student, fees] = await Promise.all([
      Student.findOne({ rollNo: rollNumber }),
      Fee.findOne({ studentRollNo: rollNumber }),
    ]);
    // find the phase and rollNumber prefix

    // console.log(student);

    if (!student) {
      return res.status(400).json({
        success: false,
        message: `No Student found with this roll number`,
      });
    }

    // const SESSION_YEAR

    if (
      student.rollNoSuffix === "" ||
      student.rollNoSuffix === "N/A" ||
      !student.rollNoSuffix
    ) {
      // calculate the suffix
      const STUDENTS = await Student.countDocuments({
        sessionYear: student.sessionYear,
        rollNo: { $lte: rollNumber },
        batch: student?.batch?.toUpperCase(),
      });

      if (STUDENTS <= 90) {
        student.rollNoSuffix = `A${STUDENTS < 10 ? `0${STUDENTS}` : STUDENTS}`;
      } else {
        student.rollNoSuffix = `$B${STUDENTS - 90}`;
      }
    }
    if (!student.formNumber) {
      student.formNumber = new Date().getTime();
    }

    await student.save();
    const studentObj = student.toObject();

    return res.status(200).json({
      success: true,
      message: "ID CARD INFO FOUND",
      data: {
        ...studentObj,
        greenCard: fees?.pendingAmount === 0,
      },
    });
  } catch (error) {
    // console.log("me idhar he aaya hu");
    console.log(error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong: while fetching details",
      error: error?.message || undefined,
    });
  }
};

exports.getAdmissionRequestsByDate = async (req, res) => {
  try {
    const { date, page = 1, limit = 10 } = req.query;

    // Parse page and limit as numbers
    const pageNumber = parseInt(page, 10);
    const limitNumber = parseInt(limit, 10);
    const SESSIONS = await SessionDatabaseManager.findOne();

    // Validate pagination parameters
    if (pageNumber < 1 || limitNumber < 1 || limitNumber > 100) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid pagination parameters. Page must be >= 1 and limit must be between 1-100",
      });
    }

    let dateRange;

    if (date) {
      // Parse the provided date
      dateRange = parseDateRange(date);
      if (!dateRange) {
        return res.status(400).json({
          success: false,
          message: "Invalid date format. Please provide a valid date",
        });
      }
    } else {
      // Use current date if no date provided
      const currentDateIST = getCurrentDateIST("YYYY-MM-DD");
      dateRange = parseDateRange(currentDateIST);
    }

    // console.log(dateRange);

    // Calculate skip value for pagination
    const skip = (pageNumber - 1) * limitNumber;

    // Build query filter for the date range
    // console.log(SESSIONS.sessionYearForFormSubmissions);

    const dateFilter = {
      createdAt: {
        $gte: dateRange.startOfDay,
        $lte: dateRange.endOfDay,
      },
      sessionYear: SESSIONS.sessionYearForFormSubmissions,
    };

    // Debug: Log the date filter
    // console.log("Date Filter:", {
    //   startOfDay: dateRange.startOfDay,
    //   endOfDay: dateRange.endOfDay,
    //   originalDate: date,
    // });

    // Get total count for pagination metadata
    const totalRecords = await AdmissionRequests.countDocuments(dateFilter);
    // console.log(totalRecords);

    // Fetch paginated data sorted in descending order
    const admissionRequests = await AdmissionRequests.find(dateFilter)
      .populate("sessionYear")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNumber)
      .lean();

    console.log(admissionRequests);

    // Calculate pagination metadata
    const totalPages = Math.ceil(totalRecords / limitNumber);
    const hasNextPage = pageNumber < totalPages;
    const hasPrevPage = pageNumber > 1;

    return res.status(200).json({
      success: true,
      message: "Admission requests fetched successfully",
      data: {
        admissionRequests,
        pagination: {
          currentPage: pageNumber,
          totalPages,
          totalRecords,
          limit: limitNumber,
          hasNextPage,
          hasPrevPage,
          nextPage: hasNextPage ? pageNumber + 1 : null,
          prevPage: hasPrevPage ? pageNumber - 1 : null,
        },
      },
      dateQueried: date || getCurrentDateIST("YYYY-MM-DD"),
    });
  } catch (error) {
    console.error("Error fetching admission requests by date:", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong while fetching admission requests",
      error: error?.message || undefined,
    });
  }
};

exports.getAdmissionRequestsByMobile = async (req, res) => {
  try {
    const { mobileNumber } = req.params;
    const { page = 1, limit = 10 } = req.query;

    // Validate mobile number parameter
    if (!mobileNumber || mobileNumber.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Mobile number is required",
      });
    }

    const SESSIONS = await SessionDatabaseManager.findOne();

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

    // Calculate skip value for pagination
    const skip = (pageNumber - 1) * limitNumber;

    // Build query toLowerCase search across multiple phone number fields
    const mobileQuery = {
      $or: [
        { mobileNumber: mobileNumber },
        { whatsAppNumber: mobileNumber },
        { "parent.parentContact": mobileNumber },
        { "parent.parentWhatsapp": mobileNumber },
      ],
      sessionYear: SESSIONS.sessionYearForFormSubmissions,
    };

    // Get total count for pagination metadata
    const totalRecords = await AdmissionRequests.countDocuments(mobileQuery);

    // Fetch paginated data sorted in descending order by creation date
    const admissionRequests = await AdmissionRequests.find(mobileQuery)
      .populate("sessionYear", "sessionName startDate endDate")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNumber)
      .lean();

    // Calculate pagination metadata
    const totalPages = Math.ceil(totalRecords / limitNumber);
    const hasNextPage = pageNumber < totalPages;
    const hasPrevPage = pageNumber > 1;

    return res.status(200).json({
      success: true,
      message: `Found ${totalRecords} admission request(s) for mobile number: ${mobileNumber}`,
      data: {
        admissionRequests,
        pagination: {
          currentPage: pageNumber,
          totalPages,
          totalRecords,
          limit: limitNumber,
          hasNextPage,
          hasPrevPage,
          nextPage: hasNextPage ? pageNumber + 1 : null,
          prevPage: hasPrevPage ? pageNumber - 1 : null,
        },
      },
      searchedMobile: mobileNumber,
    });
  } catch (error) {
    console.error("Error fetching admission requests by mobile:", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong while fetching admission requests",
      error: error?.message || undefined,
    });
  }
};

exports.getAdmissionRequestByFormNumber = async (req, res) => {
  try {
    const { formNumber } = req.params;

    // Validate form number parameter
    if (!formNumber || formNumber.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Form number is required",
      });
    }

    // Convert formNumber toLowerCase number if it's numeric
    const formNumberValue = !isNaN(formNumber)
      ? parseInt(formNumber, 10)
      : formNumber;

    const SESSIONS = await SessionDatabaseManager.findOne();

    // Find admission request by form number
    const admissionRequest = await AdmissionRequests.findOne({
      formNumber: formNumberValue,
    })
      .populate("sessionYear", "sessionName startDate endDate")
      .lean();

    if (!admissionRequest) {
      return res.status(404).json({
        success: false,
        message: `No admission request found with form number: ${formNumber}`,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Admission request found successfully",
      data: {
        admissionRequest,
      },
      searchedFormNumber: formNumber,
    });
  } catch (error) {
    console.error("Error fetching admission request by form number:", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong while fetching admission request",
      error: error?.message || undefined,
    });
  }
};

exports.updateAdmissionRequestByFormNumber = async (req, res) => {
  try {
    const { formNumber } = req.params;
    const payload = req.body || {};

    if (!formNumber || String(formNumber).trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Form number is required",
      });
    }

    const formNumberValue = !isNaN(formNumber)
      ? parseInt(formNumber, 10)
      : formNumber;

    const blockedFields = [
      "_id",
      "formNumber",
      "createdAt",
      "createdAt",
      "mobileNumber",
      "__v",
    ];
    blockedFields.forEach((field) => delete payload[field]);

    if (!Object.keys(payload).length) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided for update",
      });
    }

    const updatedAdmissionRequest = await AdmissionRequests.findOneAndUpdate(
      { formNumber: formNumberValue },
      { $set: payload },
      {
        new: true,
        runValidators: true,
      },
    )
      .populate("sessionYear", "sessionName startDate endDate")
      .lean();

    if (!updatedAdmissionRequest) {
      return res.status(404).json({
        success: false,
        message: `No admission request found with form number: ${formNumber}`,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Admission request updated successfully",
      data: {
        admissionRequest: updatedAdmissionRequest,
      },
      updatedFormNumber: formNumber,
    });
  } catch (error) {
    console.error("Error updating admission request by form number:", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong while updating admission request",
      error: error?.message || undefined,
    });
  }
};

exports.getAdmissionRequestByReceiptNumber = async (req, res) => {
  try {
    const { receiptNumber } = req.query;

    // Validate receipt number parameter
    if (!receiptNumber || receiptNumber.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Receipt number is required as query parameter",
      });
    }

    const SESSIONS = await SessionDatabaseManager.findOne();

    const RCN = receiptNumber.trim().toUpperCase();
    // Find admission request by payment receipt number
    const admissionRequest = await AdmissionRequests.findOne({
      "payment.receiptNumber": RCN,
      sessionYear: SESSIONS.sessionYearForFormSubmissions,
    })
      .populate("sessionYear", "sessionName startDate endDate")
      .lean();

    if (!admissionRequest) {
      return res.status(404).json({
        success: false,
        message: `No admission request found with receipt number: ${receiptNumber}`,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Admission request found successfully",
      data: {
        admissionRequest,
      },
      searchedReceiptNumber: receiptNumber,
    });
  } catch (error) {
    console.error("Error fetching admission request by receipt number:", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong while fetching admission request",
      error: error?.message || undefined,
    });
  }
};

exports.getAdmissionsIDCards = async (req, res) => {
  try {
    const { startDate, endDate, page = 1, limit = 10 } = req.query;

    // Parse page and limit as numbers
    const pageNumber = parseInt(page, 10);
    const limitNumber = parseInt(limit, 10);
    const SESSIONS = await SessionDatabaseManager.findOne().populate(
      "sessionYearForFormSubmissions",
    );

    // Validate pagination parameters
    if (pageNumber < 1 || limitNumber < 1 || limitNumber > 100) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid pagination parameters. Page must be >= 1 and limit must be between 1-100",
      });
    }

    let dateRange;

    // If both dates provided, use date range
    if (startDate && endDate) {
      const startDateRange = parseDateRange(startDate);
      const endDateRange = parseDateRange(endDate);

      if (!startDateRange || !endDateRange) {
        return res.status(400).json({
          success: false,
          message:
            "Invalid date format. Please provide valid dates (YYYY-MM-DD)",
        });
      }

      // Validate that startDate is not after endDate
      if (startDateRange.startOfDay > endDateRange.endOfDay) {
        return res.status(400).json({
          success: false,
          message: "startDate cannot be after endDate",
        });
      }

      dateRange = {
        start: startDateRange.startOfDay,
        end: endDateRange.endOfDay,
      };
    } else {
      // Use current date if no dates provided
      const currentDateIST = getCurrentDateIST("YYYY-MM-DD");
      const currentRange = parseDateRange(currentDateIST);
      dateRange = {
        start: currentRange.startOfDay,
        end: currentRange.endOfDay,
      };
    }

    // Calculate skip value for pagination
    const skip = (pageNumber - 1) * limitNumber;

    // Build query filter for the date range
    const dateFilter = {
      createdAt: {
        $gte: dateRange.start,
        $lte: dateRange.end,
      },
      // sessionYear: SESSIONS.sessionYearForFormSubmissions.sessionYear,
    };

    // Get total count for pagination metadata
    const totalRecords = await Student.countDocuments(dateFilter);
    // console.log(totalRecords);

    // Fetch paginated data sorted in descending order
    const admissionRequests = await Student.find(dateFilter)
      .populate("sessionYear")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNumber)
      .lean();

    // console.log(admissionRequests);

    // Calculate pagination metadata
    const totalPages = Math.ceil(totalRecords / limitNumber);
    const hasNextPage = pageNumber < totalPages;
    const hasPrevPage = pageNumber > 1;

    return res.status(200).json({
      success: true,
      message: "Students requests fetched successfully",
      data: {
        admissionRequests,
        pagination: {
          currentPage: pageNumber,
          totalPages,
          totalRecords,
          limit: limitNumber,
          hasNextPage,
          hasPrevPage,
          nextPage: hasNextPage ? pageNumber + 1 : null,
          prevPage: hasPrevPage ? pageNumber - 1 : null,
        },
      },
      filter: {
        startDate: startDate || getCurrentDateIST("YYYY-MM-DD"),
        endDate: endDate || getCurrentDateIST("YYYY-MM-DD"),
      },
    });
  } catch (error) {
    console.error("Error fetching students requests by date:", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong while fetching students requests",
      error: error?.message || undefined,
    });
  }
};

exports.getGreenCardStatus = async (req, res) => {
  try {
    const { rollNumber } = req.params;

    const ROLL_NUMBER = Number(rollNumber);

    if (isNaN(ROLL_NUMBER)) {
      return res.status(400).json({
        success: false,
        message: `Invalid Roll Number ${rollNumber}`,
      });
    }

    const fees = await Fee.findOne({ studentRollNo: ROLL_NUMBER }).select(
      "finalFees paidAmount  pendingAmount sessionYear",
    );

    // fetch the phase
    const student = await Student.findOne({ rollNo: ROLL_NUMBER }).select(
      "course sessionYear batch",
    );

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "No Student Found",
      });
    }

    let PHASE = "";
    let CHARS = [
      "A",
      "B",
      "C",
      "D",
      "E",
      "F",
      "G",
      "H",
      "I",
      "J",
      "K",
      "L",
      "M",
      "N",
      "O",
      "P",
      "Q",
      "R",
      "S",
      "T",
      "U",
      "V",
      "W",
      "X",
      "Y",
      "Z",
    ];
    let rollNoPrefix = "";
    if (!student.course) {
      PHASE = "";
      rollNoPrefix = "";
    } else {
      const STUDENTS = await Student.countDocuments({
        sessionYear: student.sessionYear,
        course: student.course,
        rollNo: { $lte: ROLL_NUMBER },
      });
      const BATCH_POS = await Student.countDocuments({
        sessionYear: student.sessionYear,
        batch: student.batch,
        rollNo: { $lte: ROLL_NUMBER },
      });

      // console.log(BATCH_POS, student.batch);

      if (STUDENTS > 0) {
        PHASE = `${Math.ceil(STUDENTS / 180)}`;
        const ST_PS = Math.ceil(STUDENTS / 90);
        // console.log(ST_PS);

        if (BATCH_POS <= 90) {
          rollNoPrefix = `${CHARS[0]}${
            BATCH_POS < 10 ? `0${BATCH_POS}` : BATCH_POS
          }`;
        } else {
          rollNoPrefix = `${CHARS[1]}${BATCH_POS - 90}`;
        }
      } else {
        PHASE = "";
        rollNoPrefix = "";
      }
    }

    // console.log(PHASE);

    if (!fees) {
      return res.status(400).json({
        success: false,
        message: `No Fee Details Found`,
      });
    }

    // console.log(fees);
    // if (Number(fees.pendingAmount) === 0) {
    return res.status(200).json({
      success: true,
      message: "",
      data: Number(fees.pendingAmount) === 0,
      phase: PHASE,
      rollNoPrefix,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message:
        "Something went wrong: Unable toLowerCase fetch the Card Fee Status",
      error: error?.message || undefined,
    });
  }
};

exports.getAdmissionsByDate = async (req, res) => {
  try {
    const {
      startDate,
      endDate,
      page = 1,
      limit = 10,
      course,
      admissionStatus,
    } = req.query;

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

    let dateRange;

    // If both dates provided, use date range
    if (startDate && endDate) {
      const startDateRange = parseDateRange(startDate);
      const endDateRange = parseDateRange(endDate);

      if (!startDateRange || !endDateRange) {
        return res.status(400).json({
          success: false,
          message:
            "Invalid date format. Please provide valid dates (YYYY-MM-DD)",
        });
      }

      // Validate that startDate is not after endDate
      if (startDateRange.startOfDay > endDateRange.endOfDay) {
        return res.status(400).json({
          success: false,
          message: "startDate cannot be after endDate",
        });
      }

      dateRange = {
        start: startDateRange.startOfDay,
        end: endDateRange.endOfDay,
      };
    } else {
      // Use current date if no dates provided
      const currentDateIST = getCurrentDateIST("YYYY-MM-DD");
      const currentRange = parseDateRange(currentDateIST);
      dateRange = {
        start: currentRange.startOfDay,
        end: currentRange.endOfDay,
      };
    }

    // Calculate skip value for pagination
    const skip = (pageNumber - 1) * limitNumber;
    let dateFilter = {};
    if (!course || !course.trim() || course.trim() === "") {
      dateFilter = {
        createdAt: {
          $gte: dateRange.start,
          $lte: dateRange.end,
        },
      };
    } else {
      dateFilter = {
        createdAt: {
          $gte: dateRange.start,
          $lte: dateRange.end,
        },
        course: course.trim().toLowerCase(),
      };
    }

    if (admissionStatus && admissionStatus === "ACTIVE") {
      dateFilter.admissionStatus = "ACTIVE";
    }

    // console.log(dateFilter);

    // Build query filter for the date range

    // Get total count for pagination metadata
    const totalRecords = await AdmissionRequests.countDocuments(dateFilter);
    // console.log(totalRecords);

    // Fetch paginated data sorted in descending order
    const admissionRequests = await AdmissionRequests.find(dateFilter)
      .populate("sessionYear")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNumber)
      .lean();

    // console.log(admissionRequests);

    // Calculate pagination metadata
    const totalPages = Math.ceil(totalRecords / limitNumber);
    const hasNextPage = pageNumber < totalPages;
    const hasPrevPage = pageNumber > 1;

    return res.status(200).json({
      success: true,
      message: "Students requests fetched successfully",
      data: {
        admissionRequests,
        pagination: {
          currentPage: pageNumber,
          totalPages,
          totalRecords,
          limit: limitNumber,
          hasNextPage,
          hasPrevPage,
          nextPage: hasNextPage ? pageNumber + 1 : null,
          prevPage: hasPrevPage ? pageNumber - 1 : null,
        },
      },
      filter: {
        startDate: startDate || getCurrentDateIST("YYYY-MM-DD"),
        endDate: endDate || getCurrentDateIST("YYYY-MM-DD"),
      },
    });
  } catch (error) {
    console.error("Error fetching students requests by date:", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong while fetching students requests",
      error: error?.message || undefined,
    });
  }
};

exports.updateIDCardStatus = async (req, res) => {
  try {
    const { rollNumbers } = req.body;

    // Parse page and limit as numbers

    console.log(rollNumbers);

    // Validate pagination parameters
    if (!rollNumbers || !Array.isArray(rollNumbers)) {
      return res.status(400).json({
        success: false,
        message: "Invalid RollNumber ",
      });
    }
    // const ROLL = rollNumber.trim();

    const isStudent = await Student.updateMany(
      { rollNo: { $in: rollNumbers } },
      { $set: { idCard: true } },
    );

    // console.log(dateRange);
    if (!isStudent) {
      return res.status(400).json({
        success: false,
        message: `No Student found`,
      });
    }

    // Calculate skip value for pagination
    // const skip = (pageNumber - 1) * limitNumber;

    // isStudent.idCard = true;
    // isStudent.formNumber = isStudent?.formNumber
    //   ? isStudent.formNumber
    //   : new Date().getTime();
    // await isStudent.save();

    return res.status(200).json({
      success: true,
      message: "ID Card status updated",
      data: isStudent,
    });
  } catch (error) {
    console.error("Error updating ID:", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong while updating ID Card ",
      error: error?.message || undefined,
    });
  }
};

exports.sendInvoice = async (req, res) => {
  try {
    const { to, subject, text } = req.body;

    if (!req.file) {
      return res
        .status(400)
        .json({ success: false, message: "PDF file is required" });
    }
    if (!to || !to.trim()) {
      return res.status(400).json({
        success: false,
        message: `Invalid email ID`,
      });
    }

    const pdfBuffer = req.file.buffer; // This is the PDF buffer
    const originalName = req.file.originalname || "invoice.pdf";

    // Email with attachment
    await transporter.sendMail({
      from: process.env.GOOGLE_MAIL,
      to: to.trim().toLowerCase(),
      subject: subject || "Invoice",
      text: text || "",
      attachments: [
        {
          filename: originalName,
          content: pdfBuffer, // Buffer here
          contentType: "application/pdf",
        },
      ],
    });

    return res.json({
      success: true,
      message: "Invoice email sent successfully",
    });
  } catch (err) {
    console.error("Error sending invoice:", err);
    return res.status(500).json({
      success: false,
      message: "Failed toLowerCase send invoice",
    });
  }
};

exports.sendInvoiceByAccountant = async (req, res) => {
  try {
    const { rollNo } = req.body;
    // console.log(req.body);

    if (!req.file) {
      return res
        .status(400)
        .json({ success: false, message: "PDF file is required" });
    }

    // console.log(typeof rollNo);
    if (!Number(rollNo)) {
      return res.status(400).json({
        success: false,
        message: `Invalid roll no`,
      });
    }

    const student = await Student.findOne({ rollNo });

    if (!student) {
      return res.status(400).json({
        success: false,
        message: `No student found with this roll number`,
      });
    }

    if (!student.email) {
      return res.status(400).json({
        success: false,
        message: `invalid email id`,
      });
    }

    const pdfBuffer = req.file.buffer; // This is the PDF buffer
    const originalName = req.file.originalname || "invoice.pdf";

    let name = "";
    for (let n of student.name.split(" ")) {
      name += n.charAt(0).toUpperCase() + n.slice(1).toLowerCase() + " ";
    }

    const text = `Dear ${name},\n\nPlease find attached the invoice for your payment.\n\nRoll Number: ${student?.rollNo}\n\n\nThank you for choosing CareerWill NEET Division.\n\nBest regards,\nCareerWill Team`;

    // console.log(student.email);
    // Email with attachment
    await transporter.sendMail({
      from: process.env.GOOGLE_MAIL,
      to: student.email,
      subject: `Invoice - ${student.rollNo || "Registration"}` || "Invoice",
      text: text || "",
      attachments: [
        {
          filename: originalName,
          content: pdfBuffer, // Buffer here
          contentType: "application/pdf",
        },
      ],
    });

    return res.json({
      success: true,
      message: "Invoice email sent successfully",
    });
  } catch (err) {
    console.error("Error sending invoice:", err);
    return res.status(500).json({
      success: false,
      message: err?.message,
      error: err?.message || undefined,
    });
  }
};
// Get CWSAT statistics for a session year
exports.getAdmissionFormStatistics = async (req, res) => {
  try {
    const { sessionYearId } = req.query;

    // Validate required parameters
    if (!sessionYearId) {
      return res.status(400).json({
        success: false,
        message: "Session year is required",
      });
    }

    const sessionYear = await SessionYears.findById(sessionYearId);

    // Build base query
    const baseQuery = {
      sessionYear: new mongoose.Types.ObjectId(String(sessionYearId)),
    };

    // Count total forms submitted (paid)
    const [totalFormsSubmitted, totalPaidForms, unpaidFormsCount] =
      await Promise.all([
        AdmissionRequests.countDocuments(baseQuery),
        AdmissionRequests.countDocuments({
          sessionYear: sessionYearId,
          feesStatus: "PAID",
        }),
        AdmissionRequests.countDocuments({
          sessionYear: sessionYearId,
          feesStatus: { $ne: "PAID" },
        }),
      ]);

    // Count offline forms
    const [
      offlineFormsCount,
      offlinePaidForms,
      amountReceivedFromOfflinePayments,
    ] = await Promise.all([
      AdmissionRequests.countDocuments({
        ...baseQuery,
        "payment.mode": { $regex: "^OFFLINE", $options: "i" },
      }),
      AdmissionRequests.countDocuments({
        ...baseQuery,
        "payment.mode": { $regex: "^OFFLINE", $options: "i" },
        feesStatus: "PAID",
      }),
      AdmissionRequests.aggregate([
        {
          $match: {
            ...baseQuery,
            feesStatus: "PAID",
            "payment.mode": { $regex: "^OFFLINE", $options: "i" },
          },
        },
        {
          $group: {
            _id: null,
            totalAmount: { $sum: "$payment.amount" },
          },
        },
      ]),
    ]);

    // Count online forms
    // Count offline forms
    const [
      onlineFormsCount,
      onlinePaidForms,
      amountReceivedFromOnlinePayments,
    ] = await Promise.all([
      AdmissionRequests.countDocuments({
        ...baseQuery,
        "payment.mode": { $regex: "^ONLINE", $options: "i" },
      }),
      AdmissionRequests.countDocuments({
        ...baseQuery,
        "payment.mode": { $regex: "^ONLINE", $options: "i" },
        feesStatus: "PAID",
      }),
      AdmissionRequests.aggregate([
        {
          $match: {
            ...baseQuery,
            feesStatus: "PAID",
            "payment.mode": { $regex: "^ONLINE", $options: "i" },
          },
        },
        {
          $group: {
            _id: null,
            totalAmount: { $sum: "$payment.amount" },
          },
        },
      ]),
    ]);

    // console.log(offlineAmountResult);

    // const totalAmount = totalAmountResult[0]?.totalAmount || 0;
    // const onlineAmount = onlineAmountResult[0]?.totalAmount || 0;
    // const offlineAmount = offlineAmountResult[0]?.totalAmount || 0;

    return res.status(200).json({
      success: true,
      message: "CWSAT statistics fetched successfully",
      data: {
        sessionYearId,
        sessionYear,
        formCounts: {
          totalFormsSubmitted,
          totalPaidForms,
          unpaidFormsCount,
          offlineFormsCount,
          offlinePaidForms,
          amountReceivedFromOfflinePayments:
            amountReceivedFromOfflinePayments[0]?.totalAmount || 0,
          onlineFormsCount,
          onlinePaidForms,
          amountReceivedFromOnlinePayments:
            amountReceivedFromOnlinePayments[0]?.totalAmount || 0,
        },
      },
    });
  } catch (error) {
    console.error("Error fetching CWSAT statistics:", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong while fetching Admission statistics",
      error: error.message,
    });
  }
};

// Get Admission forms with pagination and filtering
exports.getAdmissionFormsBySessionYearAndDate = async (req, res) => {
  try {
    const { sessionYearId, date, page = 1, limit = 10 } = req.query;

    // date = date ? date : new Date();
    // Validate required parameters
    if (!sessionYearId || !date || !page) {
      return res.status(400).json({
        success: false,
        message: "Session year ID, date, and page are required",
      });
    }

    const session = await SessionYears.findById(sessionYearId);

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    // Build query
    const query = {
      sessionYear: new mongoose.Types.ObjectId(String(sessionYearId)),
    };

    // Add date filter if provided
    if (date) {
      const startDate = new Date(date);
      startDate.setHours(0, 0, 0, 0);

      const endDate = new Date(date);
      endDate.setHours(23, 59, 59, 999);

      query["payment.dateOfReceipt"] = {
        $gte: startDate,
        $lte: endDate,
      };
    }

    // console.log(query);

    // Count total forms in session year (without date filter)
    const totalFormsInSession = await AdmissionRequests.countDocuments(query);
    // console.log(totalFormsInSession);

    // Count total paid forms matching the query
    const totalPaidForms = await AdmissionRequests.countDocuments({
      ...query,
      feesStatus: "PAID",
    });
    // toLowerCase money
    const totalReceivedAmount = await AdmissionRequests.aggregate([
      {
        $match: { ...query, feesStatus: "PAID" },
      },
      {
        $group: {
          _id: null,
          totalAmount: { $sum: "$payment.amount" },
        },
      },
    ]);

    // Count offline and online payments
    const offlineFormCount = await AdmissionRequests.countDocuments({
      ...query,
      "payment.mode": { $regex: "^OFFLINE", $options: "i" },
    });

    const offlinePaidFormCount = await AdmissionRequests.countDocuments({
      ...query,
      "payment.mode": { $regex: "^OFFLINE", $options: "i" },
      feesStatus: "PAID",
    });

    const totalOfflineAmount = await AdmissionRequests.aggregate([
      {
        $match: {
          ...query,
          feesStatus: "PAID",
          "payment.mode": { $regex: "^OFFLINE", $options: "i" },
        },
      },
      {
        $group: {
          _id: null,
          totalAmount: { $sum: "$payment.amount" },
        },
      },
    ]);

    const onlineFormCount = await AdmissionRequests.countDocuments({
      ...query,
      "payment.mode": { $regex: "^ONLINE", $options: "i" },
    });
    const onlinePaidFormCount = await AdmissionRequests.countDocuments({
      ...query,
      "payment.mode": { $regex: "^ONLINE", $options: "i" },
      feesStatus: "PAID",
    });

    const totalOnlineAmount = await AdmissionRequests.aggregate([
      {
        $match: {
          ...query,
          feesStatus: "PAID",
          "payment.mode": { $regex: "^ONLINE", $options: "i" },
        },
      },
      {
        $group: {
          _id: null,
          totalAmount: { $sum: "$payment.amount" },
        },
      },
    ]);
    // Fetch paginated forms
    const forms = await AdmissionRequests.find(query)
      .sort({ "payment.dateOfReceipt": -1, createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .select("-__v")
      .lean();

    // Calculate pagination info
    const totalPages = Math.ceil(totalPaidForms / limitNum);
    const hasNextPage = pageNum < totalPages;
    const hasPrevPage = pageNum > 1;

    return res.status(200).json({
      success: true,
      message: "Admission forms fetched successfully",
      data: {
        forms,
        session,
        counts: {
          totalFormsInSession,
          totalPaidForms,
          totalReceivedAmount: totalReceivedAmount[0]?.totalAmount || 0,
          offlineFormCount,
          offlinePaidFormCount,
          totalOfflineAmount: totalOfflineAmount[0]?.totalAmount || 0,
          onlineFormCount,
          onlinePaidFormCount,
          totalOnlineAmount: totalOnlineAmount[0]?.totalAmount || 0,
        },
        pagination: {
          currentPage: pageNum,
          totalPages,
          totalRecords: totalPaidForms,
          limit: limitNum,
          hasNextPage,
          hasPrevPage,
        },
      },
    });
  } catch (error) {
    console.error("Error fetching CWSAT forms:", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong while fetching CWSAT forms",
      error: error.message,
    });
  }
};

// Get Admission forms by date range with pagination
exports.getAdmissionFormsByDateRange = async (req, res) => {
  try {
    const { startDate, endDate, page = 1, limit = 10 } = req.query;

    // Validate required parameters
    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: "Start date and end date are required",
      });
    }

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    // Create date range
    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);

    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);

    // Base query
    const query = {
      "payment.dateOfReceipt": {
        $gte: start,
        $lte: end,
      },
    };

    // Total forms
    const totalForms = await AdmissionRequests.countDocuments(query);

    // Total paid forms
    const totalPaidForms = await AdmissionRequests.countDocuments({
      ...query,
      feesStatus: "PAID",
    });

    // Total received amount
    const totalReceivedAmount = await AdmissionRequests.aggregate([
      {
        $match: {
          ...query,
          feesStatus: "PAID",
        },
      },
      {
        $group: {
          _id: null,
          totalAmount: {
            $sum: "$payment.amount",
          },
        },
      },
    ]);

    // Offline counts
    const offlineFormCount = await AdmissionRequests.countDocuments({
      ...query,
      "payment.mode": {
        $regex: "^OFFLINE",
        $options: "i",
      },
    });

    const offlinePaidFormCount = await AdmissionRequests.countDocuments({
      ...query,
      feesStatus: "PAID",
      "payment.mode": {
        $regex: "^OFFLINE",
        $options: "i",
      },
    });

    const totalOfflineAmount = await AdmissionRequests.aggregate([
      {
        $match: {
          ...query,
          feesStatus: "PAID",
          "payment.mode": {
            $regex: "^OFFLINE",
            $options: "i",
          },
        },
      },
      {
        $group: {
          _id: null,
          totalAmount: {
            $sum: "$payment.amount",
          },
        },
      },
    ]);

    // Online counts
    const onlineFormCount = await AdmissionRequests.countDocuments({
      ...query,
      "payment.mode": {
        $regex: "^ONLINE",
        $options: "i",
      },
    });

    const onlinePaidFormCount = await AdmissionRequests.countDocuments({
      ...query,
      feesStatus: "PAID",
      "payment.mode": {
        $regex: "^ONLINE",
        $options: "i",
      },
    });

    const totalOnlineAmount = await AdmissionRequests.aggregate([
      {
        $match: {
          ...query,
          feesStatus: "PAID",
          "payment.mode": {
            $regex: "^ONLINE",
            $options: "i",
          },
        },
      },
      {
        $group: {
          _id: null,
          totalAmount: {
            $sum: "$payment.amount",
          },
        },
      },
    ]);

    // Fetch paginated forms
    const forms = await AdmissionRequests.find(query)
      .sort({
        "payment.dateOfReceipt": -1,
        createdAt: -1,
      })
      .skip(skip)
      .limit(limitNum)
      .select("-__v")
      .lean();

    // Pagination
    const totalPages = Math.ceil(totalPaidForms / limitNum);

    return res.status(200).json({
      success: true,
      message: "Admission forms fetched successfully",
      data: {
        forms,
        counts: {
          totalForms,
          totalPaidForms,
          totalReceivedAmount: totalReceivedAmount[0]?.totalAmount || 0,

          offlineFormCount,
          offlinePaidFormCount,
          totalOfflineAmount: totalOfflineAmount[0]?.totalAmount || 0,

          onlineFormCount,
          onlinePaidFormCount,
          totalOnlineAmount: totalOnlineAmount[0]?.totalAmount || 0,
        },

        pagination: {
          currentPage: pageNum,
          totalPages,
          totalRecords: totalPaidForms,
          limit: limitNum,
          hasNextPage: pageNum < totalPages,
          hasPrevPage: pageNum > 1,
        },

        filters: {
          startDate: start,
          endDate: end,
        },
      },
    });
  } catch (error) {
    console.error("Error fetching admission forms:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong while fetching admission forms",
      error: error.message,
    });
  }
};
// Get student statistics for roll numbers greater than 25999
exports.getStudentStatsBySessionYear = async (req, res) => {
  try {
    const { sessionYear } = req.query;
    console.log(sessionYear);

    if (!sessionYear) {
      return res.status(400).json({
        success: false,
        message: `Invalid session year`,
      });
    }

    const SESSION = await SessionYears.findOne({ sessionYear: sessionYear });

    if (!SESSION) {
      return res.status(400).json({
        success: false,
        message: `Session not found ${sessionYear}`,
      });
    }

    // Calculate total submissions and amount directly from Fee collection
    const totalStats = await Fee.aggregate([
      {
        $match: {
          sessionYear: sessionYear,
        },
      },
      {
        $unwind: {
          path: "$submissions",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $group: {
          _id: null,
          totalSubmissions: { $sum: 1 },
          totalAmount: { $sum: "$submissions.amount" },
          uniqueStudents: { $addToSet: "$studentRollNo" },
        },
      },
      {
        $project: {
          totalSubmissions: 1,
          totalAmount: 1,
          totalStudents: { $size: "$uniqueStudents" },
        },
      },
    ]);

    // console.log(totalStats[0]);

    // Calculate payment stats grouped by mode
    const paymentsByMode = await Fee.aggregate([
      {
        $match: {
          sessionYear: sessionYear,
        },
      },
      {
        $unwind: {
          path: "$submissions",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $group: {
          _id: "$submissions.mode",
          count: { $sum: 1 },
          amount: { $sum: "$submissions.amount" },
        },
      },
      {
        $sort: { amount: -1 },
      },
    ]);

    const total = totalStats[0] || {
      totalSubmissions: 0,
      totalAmount: 0,
      totalStudents: 0,
    };

    // Format payment modes data
    const paymentModes = paymentsByMode.map((item) => ({
      mode: item._id || "Unknown",
      count: item.count,
      amount: item.amount,
    }));

    return res.status(200).json({
      success: true,
      message: `Student statistics for session year ${sessionYear} fetched successfully`,
      data: {
        filter: {
          sessionYear: sessionYear,
        },
        statistics: {
          totalStudents: total.totalStudents,
          totalSubmissions: total.totalSubmissions,
          totalAmountCollected: total.totalAmount,
          paymentModes: paymentModes,
        },
      },
    });
  } catch (error) {
    console.error("Error fetching student statistics by session year:", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong while fetching student statistics",
      error: error.message,
    });
  }
};

// Get submissions collected by a date range
exports.getSubmissionsByDate = async (req, res) => {
  try {
    const { startDate, endDate, page = 1, limit = 10 } = req.query;
    const { sessionYear } = req.query;

    // Validate session year parameter
    if (!sessionYear) {
      return res.status(400).json({
        success: false,
        message: "Session year is required",
      });
    }

    // Verify session exists
    const SESSION = await SessionYears.findOne({ sessionYear: sessionYear });
    if (!SESSION) {
      return res.status(400).json({
        success: false,
        message: `Session not found for year ${sessionYear}`,
      });
    }
    // Validate required parameters
    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: "Both startDate and endDate are required",
      });
    }

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    // Validate pagination parameters
    if (pageNum < 1 || limitNum < 1 || limitNum > 100) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid pagination parameters. Page must be >= 1 and limit must be between 1-100",
      });
    }

    // Parse the provided date range
    const startDateRange = parseDateRange(startDate);
    const endDateRange = parseDateRange(endDate);

    if (!startDateRange || !endDateRange) {
      return res.status(400).json({
        success: false,
        message: "Invalid date format. Please provide valid dates (YYYY-MM-DD)",
      });
    }

    // Validate that startDate is not after endDate
    if (startDateRange.startOfDay > endDateRange.endOfDay) {
      return res.status(400).json({
        success: false,
        message: "startDate cannot be after endDate",
      });
    }

    const dateRange = {
      start: startDateRange.startOfDay,
      end: endDateRange.endOfDay,
    };

    // Calculate total submissions and amount for the date range
    const totalStats = await Fee.aggregate([
      {
        $unwind: {
          path: "$submissions",
          preserveNullAndEmptyArrays: false,
        },
      },
      {
        $match: {
          "submissions.dateOfReceipt": {
            $gte: dateRange.start,
            $lte: dateRange.end,
          },
          sessionYear: SESSION.sessionYear,
        },
      },
      {
        $group: {
          _id: null,
          totalSubmissions: { $sum: 1 },
          totalAmount: { $sum: "$submissions.amount" },
          uniqueStudents: { $addToSet: "$studentRollNo" },
        },
      },
      {
        $project: {
          totalSubmissions: 1,
          totalAmount: 1,
          totalStudents: { $size: "$uniqueStudents" },
        },
      },
    ]);

    // Calculate payment stats grouped by mode for the date range
    const paymentsByMode = await Fee.aggregate([
      {
        $unwind: {
          path: "$submissions",
          preserveNullAndEmptyArrays: false,
        },
      },
      {
        $match: {
          "submissions.dateOfReceipt": {
            $gte: dateRange.start,
            $lte: dateRange.end,
          },
          sessionYear: SESSION.sessionYear,
        },
      },
      {
        $group: {
          _id: "$submissions.mode",
          count: { $sum: 1 },
          amount: { $sum: "$submissions.amount" },
        },
      },
      {
        $sort: { amount: -1 },
      },
    ]);

    // Get paginated submissions with student details
    const submissions = await Fee.aggregate([
      {
        $unwind: {
          path: "$submissions",
          preserveNullAndEmptyArrays: false,
        },
      },
      {
        $match: {
          "submissions.dateOfReceipt": {
            $gte: dateRange.start,
            $lte: dateRange.end,
          },
          sessionYear: SESSION.sessionYear,
        },
      },
      {
        $lookup: {
          from: "students",
          localField: "studentRollNo",
          foreignField: "rollNo",
          as: "studentInfo",
        },
      },
      {
        $unwind: {
          path: "$studentInfo",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          studentRollNo: 1,
          studentName: "$studentInfo.name",
          class: "$studentInfo.class",
          session: "$sessionYear",
          batch: "$studentInfo.batch",
          amount: "$submissions.amount",
          mode: "$submissions.mode",
          dateOfReceipt: "$submissions.dateOfReceipt",
          receiptNumber: "$submissions.receiptNumber",
          UTR: "$submissions.UTR",
        },
      },
      {
        $sort: { dateOfReceipt: -1 },
      },
      {
        $skip: skip,
      },
      {
        $limit: limitNum,
      },
    ]);

    const total = totalStats[0] || {
      totalSubmissions: 0,
      totalAmount: 0,
      totalStudents: 0,
    };

    // Format payment modes data
    const paymentModes = paymentsByMode.map((item) => ({
      mode: item._id || "Unknown",
      count: item.count,
      amount: item.amount,
    }));

    // Calculate pagination info
    const totalPages = Math.ceil(total.totalSubmissions / limitNum);
    const hasNextPage = pageNum < totalPages;
    const hasPrevPage = pageNum > 1;

    return res.status(200).json({
      success: true,
      message: `Submissions from ${startDate} toLowerCase ${endDate} fetched successfully`,
      data: {
        filter: {
          startDate: startDate,
          endDate: endDate,
        },
        statistics: {
          totalStudents: total.totalStudents,
          totalSubmissions: total.totalSubmissions,
          totalAmountCollected: total.totalAmount,
          paymentModes: paymentModes,
        },
        submissions: submissions,
        pagination: {
          currentPage: pageNum,
          totalPages,
          totalRecords: total.totalSubmissions,
          limit: limitNum,
          hasNextPage,
          hasPrevPage,
        },
      },
    });
  } catch (error) {
    console.error("Error fetching submissions by date:", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong while fetching submissions by date",
      error: error.message,
    });
  }
};

exports.submitAdmissionRequestForCWSAT = async (req, res) => {
  // try {
  try {
    const { formdata, formNumber, cwsatFormNumber } = req.body;
    // console.log(req.body);

    if (!formdata.mobileNumber && !formdata.sessionYear) {
      return res.status(400).json({
        success: false,
        message: `mobile number or session details not found`,
      });
    }

    if (!cwsatFormNumber) {
      return res.status(400).json({
        success: false,
        message: `No CWSAT Form Number Provided`,
      });
    }

    const [CWSAT_FORM, IS_RCP_USED] = await Promise.all([
      CWSAT.findOne({ cwsatFormNumber }),
      ReceiptManager.findOne({
        formNumber: cwsatFormNumber,
        receiptNumber: "n/r",
      }),
    ]);

    if (!CWSAT_FORM) {
      return res.status(400).json({
        success: false,
        message: `CWSAT Form Not Exists`,
      });
    }
    // console.log(typeof CWSAT_FORM.isVerified);

    if (!CWSAT_FORM.isVerified) {
      return res.status(400).json({
        success: false,
        message: `Form Not Verified`,
      });
    }

    if (IS_RCP_USED) {
      return res.status(400).json({
        success: false,
        message: `Given CWSAT Form ${cwsatFormNumber} Not Exists`,
      });
    }

    const isFormExists = await AdmissionRequests.findOne({
      formNumber: formNumber,
    });

    if (isFormExists) {
      if (isFormExists?.feesStatus === "PAID") {
        return res.status(400).json({
          success: false,
          message: `Payment already processed`,
        });
      }

      isFormExists.payment.mode = `CWSAT Verified Student ${cwsatFormNumber}`;
      isFormExists.payment.razorpay.orderId = "";
      await isFormExists.save();
      return res.status(200).json({
        success: true,
        message: "Form Updated successfully",
        data: isFormExists,
        formNumber: formNumber,
        isPrintable: true,
      });
    } else {
      const isNumberAndSession = await AdmissionRequests.findOne({
        mobileNumber: formdata.mobileNumber,
        sessionYear: formdata.sessionYear,
      }).populate("sessionYear");

      if (isNumberAndSession) {
        return res.status(400).json({
          success: false,
          message: `A student already registered with ${formdata.mobileNumber} for the session ${isNumberAndSession.sessionYear.sessionYear}`,
        });
      }

      const ADMISSION_FORM = await AdmissionRequests.create({
        ...formdata,
        feesStatus: "PAID",
        payment: {
          amount: 0,
          mode: `CWSAT Verified Student ${cwsatFormNumber}`,
          dateOfReceipt: parseDate(new Date()),
          receiptNumber: "N/R",
          UTR: "",
          GST_INFO: {
            CGST: 0,
            SGST: 0,
            TAXABLE_VALUE: 0,
            TOTAL_AMT_BF_TAX: 0,
          },
        },
      });

      const RCP_MANAGER = new ReceiptManager({
        formNumber: cwsatFormNumber,
        formType: "CWSAT",
        receiptNumber: "N/R",
        generatedFor: "Saving Reg Form CWSAT Verified",
        generatedIn: "submitAdmissionRequestForCWSAT Controller",
        generateAt: parseDate(new Date()),
        notes: "N/A",
      });
      await RCP_MANAGER.save();

      return res.status(201).json({
        success: true,
        message: "Form submitted successfully",
        data: ADMISSION_FORM,
        formNumber: ADMISSION_FORM.formNumber,
        isPrintable: true,
      });
    }
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong: While Registering Student via CWSAT",
      error: error?.message || undefined,
    });
  }
};

exports.getRegistrationCountByFormNumber = async (req, res) => {
  try {
    const { code } = req.query;

    if (!code) {
      return res.status(400).json({
        success: false,
        message: `Invlid query code`,
      });
    }
    const CODE = code?.trim().toUpperCase();

    if (!CODE) {
      return res.status(400).json({
        success: false,
        message: `Invlid Query CODE`,
      });
    }

    const admissionRequest = await AdmissionRequests.aggregate([
      { $match: { counselorCode: CODE } },
      {
        $group: {
          _id: `$formNumber`,
          totalForms: { $sum: 1 },
        },
      },
    ]);

    // console.log(admissionRequest);
    return res.status(200).json({
      success: true,
      message: "",
      data: admissionRequest,
    });
  } catch (error) {
    console.log(error);

    return res.status(500).json({
      success: false,
      message:
        "Something went wrong: Error Fetching Registration Code By Counselor CODE",
      error: error?.message || undefined,
    });
  }
};

exports.confirmEnrollmentOfflineForNTSAndStudyMaterials = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { formNumber } = req.params;
    const { onlyFee } = req.query;

    if (!formNumber) {
      return res.status(400).json({
        success: false,
        message: `Invalid form number`,
      });
    }

    await session.withTransaction(async () => {
      // Fetch form + check if already admitted
      const [isForm, isStudent] = await Promise.all([
        AdmissionRequests.findOne({ formNumber }, null, { session }),
        NTSAndStudyMaterailRegistrationForm.findOne({ formNumber }, null, {
          session,
        }),
      ]);

      // is form exists
      if (!isForm) {
        throw new Error(`Form not found for ${formNumber}`);
      }
      if (isStudent?.enrollMentStatus === "ENROLLED") {
        throw new Error(`Student Already Enrolled for ${formNumber}`);
      }
      if (!isForm.sessionYear) {
        throw new Error("Session Year Details are missing in the form");
      }

      // Assign batch
      let batchName;
      let rollNoSuffix;

      const SESSION = await SessionYears.findById(isForm.sessionYear).session(
        session,
      );
      const SESSIONANDSETTING =
        await SessionDatabaseManager.findOne().session(session);

      if (!SESSION || !SESSIONANDSETTING) {
        throw new Error("Session configuration missing");
      }

      const response = await generateBatchNameAndRollNumberSuffix(
        isForm?.course,
        isForm?.sessionYear,
        isForm,
        SESSION,
        session,
      );
      batchName = response.batchName;
      rollNoSuffix = response.rollNoSuffix;

      let ROLL_NUMBER = "";

      ROLL_NUMBER = await generateRollNumber(
        SESSIONANDSETTING,
        session,
        SESSION,
        isForm,
      );

      const student = await Student.create(
        [
          {
            name: isForm.name,
            rollNo: ROLL_NUMBER,
            formNumber,
            class: isForm.class,
            previousSchoolName: isForm.previousSchoolName,
            medium: isForm.medium,
            board: isForm.board,
            DOB: isForm.DOB,
            gender: isForm.gender,
            category: isForm.category,
            course: isForm.course,
            state: isForm.state,
            city: isForm.city,
            district: isForm.district,
            pinCode: isForm.pinCode,
            currentAddress: isForm.currentAddress,
            permanentAddress: isForm.permanentAddress,
            mobileNumber: isForm.mobileNumber,
            whatsAppNumber: isForm.whatsAppNumber,
            email: isForm.email,
            tShirtSize: isForm.tShirtSize,
            howDidYouHearAboutUs: isForm.howDidYouHearAboutUs,
            programmeName: isForm.programmeName,
            emergencyContact: isForm.emergencyContact,
            CWSAT: isForm.CWSAT,
            parent: isForm.parent,
            image: isForm.image,
            batch: batchName,
            sessionYear: SESSION.sessionYear,
            status: "ACTIVE",
            rollNoSuffix,
          },
        ],
        { session },
      );

      if (onlyFee === "true") {
        const feeDoc = await Fee.create(
          [
            {
              ...req.body,
              sessionYear: SESSION.sessionYear,
              studentRollNo: student[0].rollNo,
              submissions: [],
            },
          ],
          { session },
        );

        req._response = {
          success: true,
          message: "Admission Confirmed Successfully",
          student: student[0],
          fees: feeDoc[0],
        };
        return;
      }

      const errors = validateFeesPayload(req.body);
      if (errors.length > 0) throw new Error("Invalid fee submission");

      const submissions = Array.isArray(req.body.submissions)
        ? req.body.submissions
        : [];

      // Generate receipt numbers atomically per submission
      const finalSubmissions = [];
      for (const submission of submissions) {
        // receipt generation
        const course = isForm?.course?.toLowerCase() ?? "n/a";
        let RCP_NUMBER = "";
        try {
          RCP_NUMBER = await generateReceiptNumberByCourseName(
            course,
            SESSION.sessionYear,
            session,
          );
        } catch (error) {
          throw new Error(`Internal server error ${error.message}`);
        }

        finalSubmissions.push({
          ...submission,
          dateOfReceipt: parseDate(new Date()),
          receiptNumber: RCP_NUMBER,
        });
      }

      const fee = await Fee.create(
        [
          {
            ...req.body,
            sessionYear: SESSION.sessionYear,
            studentRollNo: student[0].rollNo,
            submissions: finalSubmissions,
          },
        ],
        { session },
      );

      req._response = {
        success: true,
        message: "Admission Confirmed Successfully",
        student: student[0],
        fees: fee[0],
      };
    });

    session.endSession();
    return res.status(200).json(req._response);
  } catch (error) {
    console.log(error);
    session.endSession();

    return res.status(500).json({
      success: false,
      message: error.message || "Something went wrong",
    });
  }
};

exports.updateAdmissionStatusOfAdmissionForms = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  const { sessionYear } = req.query;

  if (!sessionYear) {
    return res.status(400).json({
      success: false,
      message: `invalid session year`,
    });
  }

  const SESSION_YEAR = await SessionYears.findOne({
    sessionYear: sessionYear,
  });

  if (!SESSION_YEAR) {
    throw new Error("Session year not found");
  }

  try {
    const formNumber = await Student.find({
      sessionYear: { $ne: "", $eq: "2026-2027" },
      formNumber: { $nin: ["", null], $lt: 500000, $gt: 0 },
    })
      .select("formNumber")
      .session(session);

    if (!formNumber) {
      throw new Error("No form number found");
    }
    const FORM_NUMBERS = formNumber.map((item) => item.formNumber);

    const updatedForms = await AdmissionRequests.updateMany(
      {
        sessionYear: SESSION_YEAR._id,
        formNumber: { $in: FORM_NUMBERS },
      },
      {
        $set: {
          admissionStatus: "ACTIVE",
        },
      },
      { session: session },
    );

    await session.commitTransaction();
    return res.status(200).json({
      success: true,
      message: "Forms Updated",
      data: updatedForms,
    });
  } catch (error) {
    await session.abortTransaction();
    console.log(error);

    return res.status(500).json({
      success: false,
      message:
        "Something went wrong: Something went wrong while updating the form",
      error: error?.message || undefined,
    });
  } finally {
    session.endSession();
  }
};

exports.updateSessionYearByBatch = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { batchName, sessionYear } = req.query;
    // const sessionYear = req.params.sessionYear;

    if (!batchName || !sessionYear) {
      return res.status(400).json({
        success: false,
        message: `invalid session year or batch`,
      });
    }

    const SESSION_YEAR = await SessionYears.findOne({
      sessionYear: sessionYear.trim().toLowerCase(),
    });

    if (!SESSION_YEAR) {
      return res.status(400).json({
        success: false,
        message: `Session Year Not Found`,
      });
    }

    const STUDENTS = await Student.find({
      batch: batchName?.trim().toUpperCase(),
    })
      .select("rollNo")
      .session(session);

    if (!STUDENTS) {
      return res.status(400).json({
        success: false,
        message: `No Students Found`,
      });
    }

    const ROLL_NUMBERS = STUDENTS.map((item) => item.rollNo);

    const UPDATED_STUDENTS = await Student.updateMany(
      {
        rollNo: { $in: ROLL_NUMBERS },
      },
      {
        $set: {
          sessionYear: SESSION_YEAR.sessionYear,
        },
      },
      { session: session },
    );

    const UPDATED_FEES = await Fee.updateMany(
      {
        studentRollNo: { $in: ROLL_NUMBERS },
      },
      {
        $set: {
          sessionYear: SESSION_YEAR.sessionYear,
        },
      },
      { session: session },
    );

    if (!UPDATED_STUDENTS || !UPDATED_FEES) {
      return res.status(400).json({
        success: false,
        message: `Something went wrong`,
      });
    }

    await session.commitTransaction();
    return res.status(200).json({
      success: true,
      message: "Session Year Updated Successfully",
      data: {
        students: UPDATED_STUDENTS,
        fees: UPDATED_FEES,
      },
    });
  } catch (error) {
    console.log(error);
    await session.abortTransaction();
    res.status(500).json({
      success: false,
      message: "Error While!  ",
      error: error.message,
    });
  } finally {
    await session.endSession();
  }
};

exports.sendOTPForMobileNumberVerificationBeforeFormSubmission = async (
  req,
  res,
) => {
  try {
    const { mobileNumber, course = "classroom", sessionYear } = req.query;
    // const { mobileNumber, course = "classroom", sessionYear } = req.body;

    if (!mobileNumber) {
      return res.status(400).json({
        success: false,
        message: `Invalid mobile number`,
      });
    }

    if (
      !course ||
      !sessionYear ||
      !mongoose.Types.ObjectId.isValid(sessionYear)
    ) {
      return res.status(400).json({
        success: false,
        message: `Invalid Course/Session year`,
      });
    }

    // if (course === "cw-nts") {
    const NTS_FORM = await AdmissionRequests.findOne({
      mobileNumber: mobileNumber,
      course: course?.trim()?.toLowerCase(),
      sessionYear: new mongoose.Types.ObjectId(String(sessionYear)),
    });

    if (NTS_FORM) {
      return res.status(400).json({
        success: false,
        message: `Entered Phone Number Already Registered For This Session`,
      });
    }
    // }

    const OTP = generateOTP();
    const message = `Your OTP for verifying your mobile number to submit your Addmission Form is ${OTP}. It is valid for 10 minutes only. Careerwill App`;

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
    url.searchParams.append("DLTTemplateId", "1107177312086650548");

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
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong",
      error: error.message,
    });
  }
};

exports.verifyOTPBeforeFormSubmission = async (req, res) => {
  try {
    const { mobileNumber, otp } = req.query;

    if (!mobileNumber || !otp) {
      return res.status(400).json({
        success: false,
        message: `Invalid mobile number or OTP`,
      });
    }

    const OTP = await LoginOPT.findOne({
      number: mobileNumber,
      code: otp,
      isUsed: false,
    });

    if (!OTP) {
      return res.status(401).json({ message: "Invalid OTP" });
    }
    await LoginOPT.deleteOne({ number: mobileNumber, code: otp, isUsed: true });

    return res.status(200).json({
      success: true,
      message: "OTP verified successfully",
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: `Something went wrong ${error.message}`,
      error: error.message,
    });
  }
};

exports.updateDiscontByHODs = async (req, res) => {
  try {
    const { formNo, email, amount, remarks, approvedBy } = req.body;
    if (!formNo || formNo === null || formNo === undefined) {
      return res.status(400).json({
        success: false,
        message: `invalid form number`,
      });
    }
    // console.log(email, approvedBy);

    if (!amount || amount === null || amount === undefined) {
      return res.status(400).json({
        success: false,
        message: `invalid Amount`,
      });
    }

    if (!email || !approvedBy) {
      return res.status(400).json({
        success: false,
        message: `invalid email or approved by`,
      });
    }

    let [FORM, STUDENT] = await Promise.allSettled([
      AdmissionRequests.findOne({ formNumber: formNo }),
      Student.findOne({ formNumber: formNo }),
    ]);

    if (!FORM.value || FORM.status === "rejected") {
      return res.status(400).json({
        success: false,
        message: `Form Not Exists`,
      });
    }

    if (STUDENT?.value) {
      return res.status(400).json({
        success: false,
        message: `Student's Admission is already been confirmed, use Roll Number instead to update dicount`,
      });
    }

    // if (!FORM?.discount) {
    //   return res.status(400).json({
    //     success: false,
    //     message: `Cannot Update Discount In This Form`,
    //   });
    // }

    if (FORM.value?.discount?.isAlreadyDiscounted) {
      return res.status(400).json({
        success: false,
        message: `Discount is already provided to this form by ${FORM?.discount?.approvedby}`,
      });
    }

    // if (
    //   !USER.status === "rejected" ||
    //   !["deepaknandwana11@gmail.com", "careerwillneet@gmail.com"].includes(
    //     email?.trim()?.toLowerCase(),
    //   ) ||
    //   !USER.value
    // ) {
    //   return res.status(400).json({
    //     success: false,
    //     message: `Invalid user or user not allowed`,
    //   });
    // }

    // update the discount to the student
    const DISCOUNT = {
      isAlreadyDiscounted: true,
      amount: amount,
      approvedby: approvedBy,
      remarks: remarks,
    };

    FORM.value.discount = DISCOUNT;
    await FORM.value.save(); // form updated

    //check is student admission is confirmed or not

    // if (STUDENT.status === "rejected" || !STUDENT.value) {
    //   // student rot exists
    //   return res.status(200).json({
    //     success: true,
    //     message: "Discount approved successfully",
    //     data: FORM.value,
    //   });
    // }

    // student exists, need to update the discount
    // const fees = await Fee.findOne({ studentRollNo: STUDENT.value.rollNo });

    // if (!fees) {
    //   return res.status(400).json({
    //     success: false,
    //     message: `Student Fee Details not found`,
    //   });
    // }

    // update the fees
    // fees.discount += amount;
    // fees.finalFees -= amount;
    // fees.approvedBy = approvedBy;
    // fees.pendingAmount -= amount;
    // fees.remarks = remarks;

    // await fees.save();
    return res.status(200).json({
      success: true,
      message: "Fees Updated",
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! unable to update the discount ",
      error: error.message,
    });
  }
};

exports.getEnrollmentDetails = async (req, res) => {
  try {
    const [BASE_DISCOUNTS] = await Promise.allSettled([
      Counter.find({ key: { $regex: "^BD" } }),
    ]);

    let base_discount = [];

    if (BASE_DISCOUNTS.status != "rejected") {
      base_discount = BASE_DISCOUNTS.value;
    }

    return res.status(200).json({
      success: true,
      message: "Enrollment Details Fetched successfully",
      data: {
        BD: base_discount,
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Fetching Enrollment details ",
      error: error.message,
    });
  }
};

exports.checkAndUpdateRollNumberDiscount = async (req, res) => {
  try {
    const { formNumber, rollNumber, amount, email } = req.body;
    const ROLL_NUMBER = Number(rollNumber);
    const FORM_NUMBER = Number(formNumber);
    const AMOUNT = Number(amount);

    if (isNaN(ROLL_NUMBER) || isNaN(FORM_NUMBER) || isNaN(AMOUNT)) {
      return res.status(400).json({
        success: false,
        message: `invalid roll number/form number/amount`,
      });
    }

    if (!email) {
      return res.status(400).json({
        success: false,
        message: `invalid updater email`,
      });
    }

    const [discount, oldStudent] = await Promise.all([
      RollNumberDiscountCounter.findOne({
        $or: [{ rollNumber: ROLL_NUMBER }, { formNumber: FORM_NUMBER }],
      }),
      Student.findOne({
        rollNo: ROLL_NUMBER,
      }),
    ]);

    if (!oldStudent) {
      return res.status(404).json({
        success: false,
        message: "No Student Found With This Roll Number",
      });
    }

    if (discount) {
      // discount already exists
      const message = `A discount of ₹${discount.amount} has already been added to Form Number ${discount.formNumber} in reference to old student ${discount.oldStudentName} (Roll No: ${discount.rollNumber}).`;
      return res.status(400).json({
        success: false,
        message,
      });
    } else {
      const new_discount = new RollNumberDiscountCounter({
        rollNumber: ROLL_NUMBER,
        formNumber: FORM_NUMBER,
        amount: AMOUNT,
        oldStudentName: oldStudent.name,
        updatedBy: email,
      });

      await new_discount.save();

      const message = `A discount of ₹${amount} has been added to Form Number ${FORM_NUMBER} in reference to old student ${oldStudent.name} (Roll No: ${ROLL_NUMBER}).`;

      return res.status(200).json({
        success: true,
        message,
        data: new_discount,
      });
    }
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! updating discount ",
      error: error.message,
    });
  }
};

exports.deleteRollNoDiscount = async (req, res) => {
  try {
    const { formNumber, rollNo } = req.query;
    const FORM_NUMBER = Number(formNumber);
    const ROLL_NUMBER = Number(rollNo);

    if (isNaN(FORM_NUMBER) || isNaN(ROLL_NUMBER)) {
      return res.status(400).json({
        success: false,
        message: `Invalid Form Number or Roll Number`,
      });
    }

    const deletedDiscount = await RollNumberDiscountCounter.findOneAndDelete({
      formNumber: FORM_NUMBER,
      rollNumber: ROLL_NUMBER,
    });

    if (!deletedDiscount) {
      return res.status(404).json({
        success: false,
        message: "Discount not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Discount Deleted",
      data: null,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Deleting ROLL NO Discount ",
      error: error.message,
    });
  }
};

exports.exportAddtionalIDCardExcel = async (req, res) => {
  try {
    const ID_CARDS = await GreenCards.aggregate([
      {
        $match: {
          allowedFor: "ID_CARD",
          isPrinted: false,
        },
      },
      {
        $lookup: {
          localField: "rollNo",
          from: "students",
          foreignField: "rollNo",
          as: "student",
        },
      },
      {
        $unwind: {
          path: "$student",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          rollNo: 1,
          name: "$student.name",
          course: "$student.course",
          batch: "$student.batch",
        },
      },
    ]);

    if (Array.isArray(ID_CARDS) && ID_CARDS.length > 0) {
      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet("Additional ID Cards");

      sheet.columns = [
        { header: "Roll No", key: "rollNo", width: 20 },
        { header: "Name", key: "name", width: 20 },
        { header: "Course", key: "course", width: 20 },
        { header: "Batch", key: "batch", width: 15 },
      ];

      ID_CARDS.forEach((card) => {
        sheet.addRow({
          rollNo: card?.rollNo ?? "-",
          name: card?.name ?? "-",
          course: card?.course ?? "-",
          batch: card?.batch ?? "-",
        });
      });

      sheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
      sheet.getRow(1).fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF4472C4" },
      };

      // Auto filter
      sheet.autoFilter = {
        from: "A1",
        to: "D1",
      };
      sheet.views = [{ state: "frozen", ySplit: 1 }];

      const filename = `addtional_id_cards_${new Date().toISOString().split("T")[0]}.xlsx`;

      res.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      );
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${filename}"`,
      );

      await workbook.xlsx.write(res);
      res.end();
    } else {
      return res.status(404).json({
        success: false,
        message: "No Addtional ID Card Found",
      });
    }
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! exporting data ",
      error: error.message,
    });
  }
};
