const Razorpay = require("razorpay");
const { generateOTP } = require("../../helper/RollNumber");
const { TEMPLATE_IDS } = require("../../helper/template_ids");
const { sendTextMessage } = require("../../helper/textMessage");
const AdmissionRequests = require("../../models/AdmissionRequests");
const Counter = require("../../models/Counter");
const CWSAT = require("../../models/CWSAT");
const RefetchFormVerification = require("../../models/RefetchFormVerification");
const SessionDatabaseManager = require("../../models/SessionDatabaseManager");
const Settings = require("../../models/Settings");
const Student = require("../../models/Student");
const TestScore = require("../../models/TestScore");
const WebsiteSetting = require("../../models/WebsiteSetting");
const { decryptTextSecret } = require("../../helper/crypto");
const Fee = require("../../models/Fee");
const Batch = require("../../models/Batch");

exports.verfiClassRoomFormNumber = async (req, res) => {
  try {
    const { form } = req.params;
    const FORM_NUMBER = Number(form);
    if (!form || isNaN(FORM_NUMBER)) {
      return res.status(400).json({
        success: false,
        message: `invalid form number`,
      });
    }

    // check form
    const [admission_form, student] = await Promise.all([
      AdmissionRequests.findOne({ formNumber: FORM_NUMBER }),
      Student.findOne({ formNumber: FORM_NUMBER }),
    ]);

    if (student) {
      return res.status(400).json({
        success: false,
        message: `The Enrollment of this form is already completed`,
      });
    }

    if (!admission_form) {
      return res.status(400).json({
        success: false,
        message: `No Admission Request Found With This Form Number`,
      });
    }

    // send otp
    // send verification OTP
    const MOBILE_NUMBER = admission_form.mobileNumber;
    const PARENT_MOBILE_NUMBER = admission_form.parent.parentContact;
    const OTP = generateOTP();

    const MESSAGE = `Welcome to CareerWill NEET!

Your verification OTP for the CW-NTS (2026-2027) admission form is ${OTP}. This OTP expires in 10 minutes.

For your security, do not share it with anyone.`;

    await Promise.all([
      sendTextMessage(MESSAGE, TEMPLATE_IDS.refetchForm, MOBILE_NUMBER),
      sendTextMessage(MESSAGE, TEMPLATE_IDS.refetchForm, PARENT_MOBILE_NUMBER),
    ]);

    const OTP_DATA = new RefetchFormVerification({
      first_number: MOBILE_NUMBER,
      second_number: PARENT_MOBILE_NUMBER,
      formNumber: FORM_NUMBER,
      code: OTP,
      isUsed: false,
    });

    await OTP_DATA.save();

    return res.status(200).json({
      success: true,
      message: "OTP Send",
      data: {
        self: MOBILE_NUMBER,
        parent: PARENT_MOBILE_NUMBER,
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Verifying Form Number ",
      error: error.message,
    });
  }
};

exports.verifyClassRoomFormOTP = async (req, res) => {
  try {
    const { otp, form } = req.body;
    if (!otp || !form) {
      return res.status(400).json({
        success: false,
        message: `Invalid Form/OTP`,
      });
    }

    const OTP = Number(otp);
    const FORM_NUMBER = Number(form);

    if (isNaN(OTP) || isNaN(FORM_NUMBER)) {
      return res.status(400).json({
        success: false,
        message: `Invalid Form/OTP`,
      });
    }

    const OTP_DATA = await RefetchFormVerification.findOne({
      formNumber: FORM_NUMBER,
      code: OTP,
      isUsed: false,
    });

    if (!OTP_DATA) {
      return res.status(404).json({
        success: false,
        message: "No OTP/Invalid OTP",
      });
    }

    const admission_form = await AdmissionRequests.findOne({
      formNumber: FORM_NUMBER,
    });

    if (!admission_form) {
      return res.status(404).json({
        success: false,
        message: "No Admission Form Found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "OTP Verified",
      data: {
        admissionForm: admission_form,
        isFormPaymentDONE: admission_form.feesStatus === "PAID",
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Verifying OTP ",
      error: error.message,
    });
  }
};

exports.getCWSATMarksAndScholarship = async (req, res) => {
  try {
    const { form } = req.params;

    const FORM_NUMBER = Number(form);

    if (!FORM_NUMBER || isNaN(FORM_NUMBER)) {
      return res.status(400).json({
        success: false,
        message: `Invalid Form Number`,
      });
    }

    const CWSAT_FORM_NUMBER = `CWSAT/${String(FORM_NUMBER).slice(1, 3)}/${FORM_NUMBER}`;

    // console.log(CWSAT_FORM_NUMBER);

    const [CWSAT_ENROLLMENT, ALREADY_ENROLLED] = await Promise.all([
      CWSAT.findOne({
        cwsatFormNumber: CWSAT_FORM_NUMBER,
      }),
      AdmissionRequests.findOne({
        "CWSAT.formNumber": FORM_NUMBER,
      }),
    ]);

    if (!CWSAT_ENROLLMENT) {
      return res.status(404).json({
        success: false,
        message: "No CWSAT Enrollment Found",
      });
    }
    // console.log(ALREADY_ENROLLED);

    if (ALREADY_ENROLLED) {
      return res.status(400).json({
        success: false,
        message: `Discount For This Form Number is Already Availed`,
      });
    }

    const RESULT = await TestScore.findOne({ rollNumber: FORM_NUMBER }).lean();

    if (!RESULT) {
      return res.status(400).json({
        success: false,
        message: `No Result Found`,
      });
    }

    const WEB_SETTINGS = await WebsiteSetting.findOne({});

    if (!WEB_SETTINGS || !WEB_SETTINGS.cwsat_discounts) {
      return res.status(400).json({
        success: false,
        message: `No CWSAT Discounts Found`,
      });
    }

    // console.log(WEB_SETTINGS.cwsat_discounts);

    if (WEB_SETTINGS.cwsat_discounts?.length < 1) {
      return res.status(400).json({
        success: false,
        message: `No CWSAT Discounts Found 2`,
      });
    }

    // getting details
    const PERCENTILE = RESULT?.percentile;
    const DISCOUNT_ARRAY = [...WEB_SETTINGS.cwsat_discounts].sort(
      (a, b) => b.percentage - a.percentage,
    );

    const DISCOUNT =
      DISCOUNT_ARRAY.find((disc) => disc.percentage < PERCENTILE)?.amount ?? 0;

    return res.status(200).json({
      success: true,
      message: `CWSAT Discount Found`,
      data: {
        DISCOUNT,
        RESULT,
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Fetching CWSAT Scholarship ",
      error: error.message,
    });
  }
};

exports.updateFormDiscount = async (req, res) => {
  try {
    const { form } = req.body;

    if (!form || typeof form !== "object") {
      return res.status(400).json({
        success: false,
        message: "Invalid form data",
      });
    }

    const FORM_NO = form.formNumber;
    const formNumber = Number(FORM_NO);

    if (
      FORM_NO === undefined ||
      FORM_NO === null ||
      FORM_NO === "" ||
      !Number.isInteger(formNumber) ||
      formNumber <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid Form Number",
      });
    }

    // CWSAT discount
    const CWSAT_DISCOUNT = {
      isGiven: false,
      percentage: 0,
      scholarship: 0,
      formNumber: 0,
    };

    const FORM_CWSAT = form.CWSAT ?? null;

    // console.dir(FORM_CWSAT);

    if (FORM_CWSAT) {
      const marks = Number(FORM_CWSAT.percentage);
      const amount = Number(FORM_CWSAT.scholarship);
      const cwsatFormNumber = Number(FORM_CWSAT.formNumber);

      if (
        FORM_CWSAT.percentage !== null &&
        FORM_CWSAT.percentage !== undefined &&
        FORM_CWSAT.percentage !== "" &&
        FORM_CWSAT.scholarship !== null &&
        FORM_CWSAT.scholarship !== undefined &&
        FORM_CWSAT.scholarship !== "" &&
        FORM_CWSAT.formNumber !== null &&
        FORM_CWSAT.formNumber !== undefined &&
        FORM_CWSAT.formNumber !== "" &&
        Number.isFinite(marks) &&
        Number.isFinite(amount) &&
        Number.isInteger(cwsatFormNumber) &&
        cwsatFormNumber > 0 &&
        marks >= 0 &&
        marks < 100 &&
        amount > 0
      ) {
        CWSAT_DISCOUNT.isGiven = true;
        CWSAT_DISCOUNT.formNumber = cwsatFormNumber;
        CWSAT_DISCOUNT.scholarship = amount;
        CWSAT_DISCOUNT.percentage = marks;
      }
    }

    // One-time payment discount
    const OTP_PAYMENT = {
      amount: 0,
      approver: "-",
    };

    const FORM_OT_PAY = form.one_time_pay_discount ?? null;

    if (FORM_OT_PAY) {
      const otpAmount = Number(FORM_OT_PAY.amount);

      if (
        FORM_OT_PAY.amount !== null &&
        FORM_OT_PAY.amount !== undefined &&
        FORM_OT_PAY.amount !== "" &&
        Number.isFinite(otpAmount) &&
        otpAmount > 0
      ) {
        OTP_PAYMENT.amount = otpAmount;
        OTP_PAYMENT.approver = FORM_OT_PAY.approver || "-";
      }
    }

    // Extra discount
    const DISCOUNT = {
      isAlreadyDiscounted: false,
      amount: 0,
      approvedby: "-",
      remarks: "",
      references: "",
    };

    const FORM_DISCOUNT = form.discount ?? null;

    if (FORM_DISCOUNT) {
      const discountAmount = Number(FORM_DISCOUNT.amount);

      if (
        FORM_DISCOUNT.amount !== null &&
        FORM_DISCOUNT.amount !== undefined &&
        FORM_DISCOUNT.amount !== "" &&
        Number.isFinite(discountAmount) &&
        discountAmount > 0 &&
        typeof FORM_DISCOUNT.approvedby === "string" &&
        FORM_DISCOUNT.approvedby.trim() !== ""
      ) {
        DISCOUNT.isAlreadyDiscounted = true;
        DISCOUNT.amount = discountAmount;
        DISCOUNT.approvedby = FORM_DISCOUNT.approvedby.trim();
        DISCOUNT.remarks = FORM_DISCOUNT.remarks ?? "";
        DISCOUNT.references = FORM_DISCOUNT.references ?? "";
      }
    }

    // Update admission form
    const UPDATED_FORM = await AdmissionRequests.findOneAndUpdate(
      {
        formNumber: formNumber,
      },
      {
        $set: {
          CWSAT: CWSAT_DISCOUNT,
          one_time_pay_discount: OTP_PAYMENT,
          discount: DISCOUNT,
        },
      },
      {
        new: true,
        runValidators: true,
      },
    );

    if (!UPDATED_FORM) {
      return res.status(404).json({
        success: false,
        message: "Unable to update form/Form number not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Discount updated on form successfully",
      data: UPDATED_FORM,
    });
  } catch (error) {
    console.error("Error updating form discount:", error);

    return res.status(500).json({
      success: false,
      message: "Error while updating discount",
    });
  }
};

exports.verifyClassroomAdmissionFormPayment = async (req, res) => {
  try {
    const { formNumber } = req.body;
    const FN = Number(formNumber);
    if (!formNumber || isNaN(FN)) {
      return res.status(400).json({
        success: false,
        message: `Invalid Form Number`,
      });
    }

    const admission_form = await AdmissionRequests.findOne({
      formNumber: FN,
    })
      .populate("phaseid")
      .lean();

    if (!admission_form) {
      return res.status(400).json({
        success: false,
        message: `Form Not Found`,
      });
    }

    if (admission_form.feesStatus === "PAID") {
      const DISC_COUNTER = await SessionDatabaseManager.findOne().lean();
      return res.status(200).json({
        success: true,
        message: "Payment Confirmed",
        data: {
          admission_form,
          totalFees: DISC_COUNTER?.totalFees?.[admission_form.course] ?? 0,
          base_discount:
            DISC_COUNTER?.baseDiscounts?.[admission_form.course] ?? 0,
        },
      });
    } else {
      return res.status(400).json({
        success: false,
        message: `Payment Not Confirmed Yet`,
      });
    }
  } catch (error) {
    // console.log(error)
    res.status(500).json({
      success: false,
      message: "Error While! Verifying Payment ",
      error: error.message,
    });
  }
};

exports.createPaymentOrderForClassRoomAdmissionRegistration = async (
  req,
  res,
) => {
  try {
    const { formNumber, payment_part } = req.body;

    // console.log(req.body);

    const FN = Number(formNumber);

    if (!Number.isSafeInteger(FN) || FN <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid form number or payment amount",
      });
    }

    if (
      !payment_part ||
      !["REG", "HALF", "FULL"].includes(payment_part?.trim()?.toUpperCase())
    ) {
      return res.status(400).json({
        success: false,
        message: `Invalid Payment Amount`,
      });
    }

    const PAY_PART = payment_part?.trim()?.toUpperCase();

    const [ADMISSION_FORM, STUDENT] = await Promise.all([
      AdmissionRequests.findOne({ formNumber: FN })
        .populate("phaseid sessionYear")
        .lean(),
      Student.findOne({ formNumber: FN }).lean(),
    ]);

    if (!ADMISSION_FORM) {
      return res.status(400).json({
        success: false,
        message: `Invalid Admission Form`,
      });
    }

    if (STUDENT) {
      return res.status(400).json({
        success: false,
        message: `Student With This Form Number already enrolled`,
      });
    }

    if (ADMISSION_FORM.feesStatus !== "PAID") {
      return res.status(400).json({
        success: false,
        message: `Form Fees Not Payed Yet`,
      });
    }

    if (ADMISSION_FORM.admissionStatus === "ACTIVE") {
      return res.status(400).json({
        success: false,
        message: `Admission is already done for this form number`,
      });
    }

    const [SESSION_DB, SETTINGS] = await Promise.all([
      SessionDatabaseManager.findOne().lean(),
      Settings.findOne().lean(),
      // Counter.findOne({ key: "BD_REGULAR" }).lean(),
    ]);

    const COURSE_SESSION_YEAR =
      SESSION_DB?.formSubmissionSessionYears?.[
        ADMISSION_FORM.course
      ]?.toString();

    if (
      !COURSE_SESSION_YEAR ||
      ADMISSION_FORM.sessionYear?._id?.toString() !== COURSE_SESSION_YEAR
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid Session Year",
      });
    }

    //
    const TOTAL_FEES = SESSION_DB?.totalFees?.[ADMISSION_FORM.course] || 120000;

    let FINAL_FEES = 0;
    let TD = SESSION_DB?.baseDiscounts?.[ADMISSION_FORM.course] || 20000;
    let OTP = 0;
    let isEligibleForOTP = true;

    if (
      ADMISSION_FORM?.CWSAT?.scholarship &&
      ADMISSION_FORM?.CWSAT?.scholarship > 0
    ) {
      TD += ADMISSION_FORM?.CWSAT?.scholarship;
      isEligibleForOTP = false;
    }

    if (
      ADMISSION_FORM?.discount?.amount &&
      ADMISSION_FORM?.discount?.amount > 0
    ) {
      TD += ADMISSION_FORM?.discount?.amount;
      isEligibleForOTP = false;
    }

    let CURRENT_PAYING;

    // console.log(SESSION_DB?.reg_time_pay);

    // console.log("Eligible 2", isEligibleForOTP);
    if (PAY_PART === "REG") {
      CURRENT_PAYING = SESSION_DB?.reg_time_pay || 25000;
      FINAL_FEES = TOTAL_FEES + SESSION_DB?.one_time_pay - TD;
      TD -= SESSION_DB?.one_time_pay || 5000;
    } else if (PAY_PART === "HALF") {
      // console.log("Eligible 2", isEligibleForOTP);
      // console.log(SESSION_DB?.one_time_pay);
      FINAL_FEES = TOTAL_FEES - TD;
      CURRENT_PAYING = Math.ceil(
        FINAL_FEES / 2 + SESSION_DB?.one_time_pay || 5000,
      );
      FINAL_FEES = TOTAL_FEES + SESSION_DB?.one_time_pay - TD;
      TD -= SESSION_DB?.one_time_pay || 5000;
    } else if (PAY_PART === "FULL" && isEligibleForOTP) {
      // console.log("Eligible 1", isEligibleForOTP);
      FINAL_FEES = TOTAL_FEES - TD;
      CURRENT_PAYING = FINAL_FEES;
      OTP = SESSION_DB?.one_time_pay;
    } else {
      // console.log("Eligible 2", isEligibleForOTP);
      FINAL_FEES = TOTAL_FEES + SESSION_DB?.one_time_pay - TD;
      CURRENT_PAYING = FINAL_FEES;
      TD -= SESSION_DB?.one_time_pay || 5000;
    }

    // console.log(FINAL_FEES);

    if (
      !Number.isSafeInteger(CURRENT_PAYING) ||
      CURRENT_PAYING <= 0 ||
      CURRENT_PAYING > FINAL_FEES
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid calculated payment amount",
      });
    }
    if (
      !Number.isSafeInteger(FINAL_FEES) ||
      FINAL_FEES <= 0 ||
      CURRENT_PAYING > FINAL_FEES
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid final fee configuration",
      });
    }
    const DATE_TIME_IST = new Date().toDateString();
    let order;
    let ORDER_OBJECT = {
      amount: Math.round(CURRENT_PAYING * 100),
      currency: "INR",
      receipt: `ARP_${Date.now()}`, // SAFE RECEIPT
      description: "ADMISSION REGISTRATION PAYMENT",
      notes: {
        amt: CURRENT_PAYING,
        cid: "",
        ctype: ADMISSION_FORM?.course,
        email: ADMISSION_FORM?.email ?? "NA",
        firstname: ADMISSION_FORM?.name ?? "NA",
        origin: "cwkotaoffline",
        pcode: "",
        phone: ADMISSION_FORM?.mobileNumber,
        fatherName: ADMISSION_FORM?.parent?.fatherName,
        motherName: ADMISSION_FORM?.parent?.motherName,
        parentContact: ADMISSION_FORM?.parent?.parentContact,
        productinfo: `ADMISSION REGISTRATION PAYMENT ${ADMISSION_FORM?.course} | ${ADMISSION_FORM?.sessionYear?.sessionYear}`,
        state: "Rajasthan",
        type: "cwkotaoffline",
        udf1: "",
        udf2: "",
        udf3: "",
        udf4: "razorpay",
        udf5: `ADMISSION REGISTRATION PAYMENT,Rajasthan`,
        uid: "",
        course: ADMISSION_FORM?.course,
        formNumber: ADMISSION_FORM?.formNumber,
        base_discount:
          SESSION_DB?.baseDiscounts?.[ADMISSION_FORM.course] ?? 15000,
        one_time_payment: OTP > 0 ? true : false,
        otp_amount: OTP > 0 ? SESSION_DB?.one_time_pay : 0,
        finalFees: FINAL_FEES,
        totalDiscount: TD,
        date: DATE_TIME_IST,
        total_fees: TOTAL_FEES,
        pendingAmount: Math.max(0, FINAL_FEES - CURRENT_PAYING),
        PAY_PART,
      },
    };

    // create order

    if (!SETTINGS) {
      return res.status(400).json({
        success: false,
        message: `Unable To Load Razorpay Payment Settings`,
      });
    }

    if (
      !SETTINGS?.razorpay?.key ||
      !SETTINGS?.razorpay?.secret?.cipherTextB64 ||
      !SETTINGS?.razorpay?.secret?.ivB64 ||
      !SETTINGS?.razorpay?.secret?.tagB64
    ) {
      return res.status(500).json({
        success: false,
        message: "Invalid Razorpay payment configuration",
      });
    }
    // Decrypt Razorpay secret
    const SECRET = decryptTextSecret(
      SETTINGS.razorpay.secret.cipherTextB64,
      SETTINGS.razorpay.secret.ivB64,
      SETTINGS.razorpay.secret.tagB64,
    );

    if (!SECRET) {
      return res
        .status(500)
        .json({ success: false, message: "Unable to decrypt Razorpay secret" });
    }

    const razorpay = new Razorpay({
      key_id: SETTINGS.razorpay.key,
      key_secret: SECRET,
    });

    order = await razorpay.orders.create(ORDER_OBJECT);

    return res.status(200).json({
      success: true,
      message: "Order created successfully",
      data: {
        rzp: order,
        course: ADMISSION_FORM?.course,
        formNumber: ADMISSION_FORM?.formNumber,
        base_discount:
          SESSION_DB?.baseDiscounts?.[ADMISSION_FORM.course] ?? 15000,
        one_time_payment: OTP > 0 ? true : false,
        finalFees: FINAL_FEES,
        totalDiscount: TD + OTP,
        date: DATE_TIME_IST,
        total_fees: TOTAL_FEES,
        amt: CURRENT_PAYING,
        pendingAmount: Math.max(0, FINAL_FEES - CURRENT_PAYING),
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message:
        "Error While! Creating Payment Order For ClassRoom Admission Registration ",
      error: error.message,
    });
  }
};

exports.verifyOfflineClassroomFeePayment = async (req, res) => {
  try {
    const { form_number } = req.params;

    const FN = Number(form_number);

    if (!FN || isNaN(FN)) {
      return res.status(400).json({
        success: false,
        message: `Invalid Form Number`,
      });
    }

    const [form, student] = await Promise.all([
      AdmissionRequests.findOne({ formNumber: FN }).lean(),
      Student.findOne({ formNumber: FN }).lean(),
    ]);

    if (!form) {
      return res.status(400).json({
        success: false,
        message: `Admission Form Not Found`,
      });
    }

    if (!student) {
      return res.status(400).json({
        success: false,
        message: `Admission not confirmed yet`,
      });
    }

    const [fees_details, batch] = await Promise.all([
      Fee.findOne({
        studentRollNo: student.rollNo,
      }).lean(),
      Batch.findOne({
        name: student?.batch?.toLowerCase(),
      }).select("timing medium gender startDate feeDueDateMaxLimit"),
    ]);

    if (!fees_details) {
      return res.status(400).json({
        success: false,
        message: `No Fee Details Found`,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Admission confirmed",
      data: {
        form,
        student,
        fees_details,
        batch,
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Unable To Verify  ",
      error: error.message,
    });
  }
};
