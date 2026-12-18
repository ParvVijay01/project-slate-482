const CWSAT = require("../models/CWSAT");
const Settings = require("../models/Settings");
const Razorpay = require("razorpay");
const { decryptTextSecret } = require("../helper/crypto");
const {
  parseDate,
  generateOTP,
  parseDateRange,
} = require("../helper/RollNumber");
const Counter = require("../models/Counter");
const crypto = require("crypto");
const mongoose = require("mongoose");
const VerifyPaymentOffline = require("../models/VerifyPaymentOffline");
const AdmisisonFormPaymentReceiptCounter = require("../models/AdmisisonFormPaymentReceiptCounter");
const TestScore = require("../models/TestScore");
const SessionDatabaseManager = require("../models/SessionDatabaseManager");
const AdmissionRequests = require("../models/AdmissionRequests");
const ReceiptManager = require("../models/ReceiptManager");
const WebsiteSetting = require("../models/WebsiteSetting");
const {
  generateReceiptNumberByCourseName,
} = require("../helper/receiptGenerator");

const User = require("../models/User");
const { sendTextMessage } = require("../helper/textMessage");
const { TEMPLATE_IDS } = require("../helper/template_ids");
const SessionYears = require("../models/SessionYears");
const RefetchFormVerification = require("../models/RefetchFormVerification");
// const CWSAT = require("../models/CWSAT");

exports.createCWSATPaymentOrder = async (req, res) => {
  const {
    mobileNumber,
    name,
    fatherName,
    motherName,
    address,
    mail,
    targetClass,
    center,
    counselor,
    image,
  } = req.body;

  // Basic validation
  if (
    !mobileNumber ||
    !name ||
    !fatherName ||
    !motherName ||
    !address ||
    !mail ||
    !targetClass
  ) {
    return res
      .status(400)
      .json({ success: false, message: "All fields are required" });
  }

  let testDate = null;

  try {
    // Load settings

    const [SETTINGS, SESSION_DB_MANAGER, WEB_SETTINGS] = await Promise.all([
      Settings.findOne(),
      SessionDatabaseManager.findOne().populate(
        "sessionYearForFormSubmissions",
      ),
      WebsiteSetting.findOne(),
    ]);

    const SESS_YEAR = await SessionYears.findOne(
      SESSION_DB_MANAGER.formSubmissionSessionYears.enthuse,
    );

    if (!WEB_SETTINGS) {
      throw new Error("No Website setting object found");
    }

    if (!WEB_SETTINGS?.cwsat?.currentExamDate) {
      throw new Error("CWSAT Test Date Not Set Yet");
    }

    testDate = new Date(WEB_SETTINGS?.cwsat?.currentExamDate);

    const sessionYear = SESS_YEAR.sessionYear;
    const AMOUNT_RUPEES = WEB_SETTINGS?.cwsat?.formFees ?? 100;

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

    // ---------------------------
    // STEP 1: CHECK EXISTING RECORD (NO TRANSACTION)
    // ---------------------------
    let existingForm = await CWSAT.findOne({
      mobileNumber,
      dateOfTest: testDate,
    });
    // console.log(existingForm);

    // If paid already - block
    if (existingForm && ["PAID"].includes(existingForm.feesStatus)) {
      return res.status(400).json({
        success: false,
        message: "Already registered and paid",
        data: {
          cwsatFormNumber: existingForm.cwsatFormNumber,
          status: existingForm.feesStatus,
        },
      });
    }

    // ---------------------------
    // STEP 2: GENERATE ORDER (OUTSIDE TRANSACTION)
    // ---------------------------
    let order;
    let ORDER_OBJECT = {
      amount: AMOUNT_RUPEES * 100,
      currency: "INR",
      receipt: `CWSAT_${Date.now()}`, // SAFE RECEIPT
      description: "CWSAT Registration Fee",
      notes: {
        amt: AMOUNT_RUPEES,
        cid: "",
        ctype: "cwsat",
        email: mail ?? "NA",
        firstname: name ?? "NA",
        origin: "cwkotaoffline",
        pcode: "",
        phone: mobileNumber,
        productinfo: `CWSAT Fee Payment`,
        state: "Rajasthan",
        type: "cwkotaoffline",
        udf1: "",
        udf2: "",
        udf3: "",
        udf4: "razorpay",
        udf5: `CWSAT Fee Payment,Rajasthan`,
        uid: "",
        course: "cwsat",
        formNumber: "",
      },
    };

    // ---------------------------
    // STEP 3: TRANSACTION (atomic DB write)
    // ---------------------------
    const session = await mongoose.startSession();
    let finalForm;

    await session.withTransaction(async () => {
      if (
        existingForm &&
        existingForm?.feesStatus?.toUpperCase() !== "PAID" &&
        existingForm?.cwsatFormNumber
      ) {
        // Update without allowing sensitive modifications
        ORDER_OBJECT.notes.formNumber = existingForm?.cwsatFormNumber;
        order = await razorpay.orders.create(ORDER_OBJECT);
        finalForm = existingForm;
      } else {
        // Create new form
        let formCounter = await Counter.findOneAndUpdate(
          { key: "CWSAT_FORM" },
          { $inc: { seq: 1 } },
          { new: true, upsert: true, session },
        );

        const year = new Date().getFullYear().toString().slice(2);
        const cwsatFormNumber = `CWSAT/27/${formCounter.seq}`;
        ORDER_OBJECT.notes.formNumber = cwsatFormNumber;
        order = await razorpay.orders.create(ORDER_OBJECT);

        finalForm = await CWSAT.create(
          [
            {
              name,
              fatherName,
              motherName,
              address,
              mail,
              mobileNumber,
              counselor,
              image,
              targetClass: targetClass.toUpperCase(),
              dateOfTest: testDate,
              feesStatus: "PENDING_CONFIRMATION",
              cwsatFormNumber,
              sessionYear: sessionYear || "2027-2028",
              centerAllocated:
                center ?? "Sophian Kids School, Kunhadi, Kota, Rajasthan",
              payment: {
                amount: 0,
                mode: "ONLINE",
                dateOfReceipt: new Date(),
                receiptNumber: "",
                UTR: "",
                GST_INFO: {
                  CGST: 0,
                  SGST: 0,
                  TAXABLE_VALUE: 0,
                  TOTAL_AMT_BF_TAX: 0,
                },
                razorpay: {
                  orderId: order.id,
                  paymentId: "",
                  signature: "",
                  rzp_status: "PENDING_CONFIRMATION",
                },
              },
            },
          ],
          { session },
        );
        finalForm = finalForm[0];
        // send message
        const TEXT_MESSAGE = `
        Dear ${finalForm?.name?.toUpperCase()}
        Your registration has been successfully completed.
        Form No:${cwsatFormNumber}
        Course: CWSAT 2027
        Please keep your Form No. safe for future.
        Careerwill NEET`;
        await sendTextMessage(
          TEXT_MESSAGE,
          TEMPLATE_IDS.FORM_NUMBER_SEND,
          finalForm?.mobileNumber,
        );
      }
    });

    return res.status(200).json({
      success: true,
      message: "CWSAT Order created",
      data: {
        orderId: order.id,
        amount: AMOUNT_RUPEES,
        cwsatFormNumber: finalForm?.cwsatFormNumber,
      },
    });
  } catch (error) {
    console.log(error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
      error: error,
    });
  }
};

exports.verifyCWSATPayment = async (req, res) => {
  let session;

  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      cwsatFormNumber,
      name,
      mobileNumber,
      fatherName,
      address,
      mail,
      targetClass,
    } = req.body;

    // ... your existing field validations ...

    let testDate = null;
    const [WEB_SETTINGS, SETTINGS] = await Promise.all([
      WebsiteSetting.findOne(),
      Settings.findOne(),
    ]);

    if (!WEB_SETTINGS) {
      throw new Error("No Website setting object found");
    }

    if (!WEB_SETTINGS?.cwsat?.currentExamDate) {
      throw new Error("CWSAT Test Date Not Set Yet");
    }

    testDate = new Date(WEB_SETTINGS?.cwsat?.currentExamDate);

    // const SETTINGS = await Settings.findOne();
    const SECRET = decryptTextSecret(
      SETTINGS.razorpay.secret.cipherTextB64,
      SETTINGS.razorpay.secret.ivB64,
      SETTINGS.razorpay.secret.tagB64,
    );

    const razorpay = new Razorpay({
      key_id: SETTINGS.razorpay.key,
      key_secret: SECRET,
    });

    const RZP_PAYMENT = await razorpay.payments.fetch(razorpay_payment_id);
    if (RZP_PAYMENT.status !== "captured") {
      return res.status(400).json({
        success: false,
        message: "Payment not captured",
      });
    }

    const body = `${razorpay_order_id}|${razorpay_payment_id}`;
    const expectedSignature = crypto
      .createHmac("sha256", SECRET)
      .update(body)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid payment signature" });
    }

    if (Number(RZP_PAYMENT.amount) !== 10000) {
      return res
        .status(400)
        .json({ success: false, message: "Payment amount mismatch" });
    }

    // Optional but recommended extra checks:
    if (RZP_PAYMENT.currency !== "INR") {
      return res
        .status(400)
        .json({ success: false, message: "Currency mismatch" });
    }

    if (RZP_PAYMENT.order_id !== razorpay_order_id) {
      return res
        .status(400)
        .json({ success: false, message: "Order ID mismatch" });
    }

    const PAYMENT_METHOD = `ONLINE/${
      RZP_PAYMENT.method?.toUpperCase() || "UNKNOWN"
    }`;

    session = await mongoose.startSession();
    session.startTransaction();

    let form = await CWSAT.findOne({ cwsatFormNumber }).session(session);

    if (!form) {
      // form = new CWSAT({
      //   cwsatFormNumber,
      //   name,
      //   mobileNumber,
      //   fatherName,
      //   address,
      //   mail,
      //   targetClass: targetClass.toUpperCase(),
      //   dateOfTest: testDate,
      // });
      return res.status(400).json({
        success: false,
        message: `No Form Found`,
      });
    } else {
      form.name = name;
      form.mobileNumber = mobileNumber;
      form.fatherName = fatherName;
      form.address = address;
      form.mail = mail;
      form.targetClass = targetClass.toUpperCase();
      // form.dateOfTest = testDate;
    }

    const alreadyPaid =
      form?.feesStatus === "PAID" ||
      form?.payment?.razorpay?.rzp_status === "SUCCESS";

    if (alreadyPaid) {
      await session.commitTransaction();
      session.endSession();

      return res.status(200).json({
        success: true,
        message: "Payment already processed earlier",
        data: {
          paymentId: razorpay_payment_id,
          receiptNumber: form?.payment?.receiptNumber,
          paymentMethod: PAYMENT_METHOD,
          amount: 100,
          cwsatFormNumber,
          studentName: form.name,
          isPrintable: true,
        },
      });
    }

    let RECEIPT_NUMBER;

    if (!form?.payment?.receiptNumber) {
      const counterDoc =
        await AdmisisonFormPaymentReceiptCounter.findOneAndUpdate(
          {},
          { $inc: { counter: 1 } },
          { new: true, upsert: true, setDefaultsOnInsert: true, session },
        );

      RECEIPT_NUMBER = `CWN/${counterDoc.counter}`;
      await new ReceiptManager({
        formNumber: form?.cwsatFormNumber || cwsatFormNumber || "N/A",
        formType: "cwsat",
        receiptNumber: RECEIPT_NUMBER,
        generatedFor: "for confirming cwsat online payment of 100rs",
        generatedIn: "Verify CWSAT Payment Controller online",
        generatedAt: parseDate(new Date()),
        notes: "NA",
      }).save({ session });
    } else {
      RECEIPT_NUMBER = form.payment.receiptNumber;
    }

    const AMOUNT = 100;
    const TAXABLE_VALUE = Number((AMOUNT / 1.18).toFixed(2));
    const TOTAL_GST = Number((AMOUNT - TAXABLE_VALUE).toFixed(2));
    const CGST = Number((TOTAL_GST / 2).toFixed(2));
    const SGST = Number((TOTAL_GST / 2).toFixed(2));

    form.feesStatus = "PAID";
    form.payment = {
      amount: AMOUNT,
      mode: PAYMENT_METHOD,
      dateOfReceipt: parseDate(new Date()),
      receiptNumber: RECEIPT_NUMBER,
      UTR:
        RZP_PAYMENT.acquirer_data?.upi_transaction_id ??
        RZP_PAYMENT.acquirer_data?.bank_transaction_id ??
        RZP_PAYMENT.acquirer_data?.rrn ??
        "",
      GST_INFO: {
        CGST,
        SGST,
        TAXABLE_VALUE,
        TOTAL_AMT_BF_TAX: TAXABLE_VALUE,
      },
      razorpay: {
        orderId: razorpay_order_id,
        paymentId: razorpay_payment_id,
        signature: razorpay_signature,
        rzp_status: "SUCCESS",
      },
    };

    await form.save({ session });

    await session.commitTransaction();
    session.endSession();

    return res.status(200).json({
      success: true,
      message: "CWSAT payment verified successfully",
      data: {
        paymentId: razorpay_payment_id,
        receiptNumber: RECEIPT_NUMBER,
        amount: 100,
        cwsatFormNumber,
        studentName: form.name,
        paymentMethod: PAYMENT_METHOD,
        isPrintable: true,
      },
    });
  } catch (error) {
    console.error("Error verifying CWSAT payment:", error);
    try {
      if (session && session.inTransaction()) {
        await session.abortTransaction();
      }
    } catch (_) {}
    if (session) session.endSession();

    return res.status(500).json({
      success: false,
      message: "Something went wrong while verifying payment",
      error: error?.message,
    });
  }
};

exports.verifyCWSATPaymentOffline = async (req, res) => {
  const { formdata, cwsatFormNumber } = req.body;
  // console.log(req.body, cwsatFormNumber);

  if (!formdata || !formdata.mobileNumber) {
    return res.status(400).json({
      success: false,
      message: "Missing form data or mobileNumber",
    });
  }

  const WEB_SETTINGS = await WebsiteSetting.findOne();

  if (!WEB_SETTINGS) {
    throw new Error("No Website setting object found");
  }
  if (!WEB_SETTINGS?.cwsat?.currentExamDate) {
    throw new Error("CWSAT Test Date Not Set Yet");
  }

  let testDate = new Date(WEB_SETTINGS?.cwsat?.currentExamDate);

  const session = await mongoose.startSession();
  try {
    session.startTransaction();

    // const testDate = new Date(process.env.CWSAT_TEST_DATE);
    const SESSION_DB_MANAGER = await SessionDatabaseManager.findOne()
      .populate("sessionYearForFormSubmissions")
      .session(session);

    const SESS_YEAR = await SessionYears.findOne(
      SESSION_DB_MANAGER.formSubmissionSessionYears.enthuse,
    );

    // If formNumber provided → attempt update
    if (cwsatFormNumber) {
      const form = await CWSAT.findOne({ cwsatFormNumber }).session(session);

      if (form) {
        if (form.feesStatus === "PAID") {
          await session.abortTransaction();
          return res.status(400).json({
            success: false,
            message: "Payment already processed for this form",
          });
        }

        // Update personal fields (guard toUpperCase)
        form.name = formdata.name ?? form.name;
        form.fatherName = formdata.fatherName ?? form.fatherName;
        form.address = formdata.address ?? form.address;
        form.mail = formdata.mail ?? form.mail;
        form.mobileNumber = formdata.mobileNumber ?? form.mobileNumber;
        form.centerAllocated = formdata.centerAllocated ?? form.center;
        form.sessionYear =
          SESSION_DB_MANAGER.sessionYearForFormSubmissions.sessionYear;
        form.targetClass = formdata.targetClass
          ? formdata.targetClass.toUpperCase()
          : form.targetClass;
        form.dateOfTest = testDate;
        form.counselor = formdata.counselor ?? form.counselor;

        // Offline Payment Details (consider generating a receipt number if needed)
        form.feesStatus = "PENDING_OFFLINE_VERIFICATION";
        form.payment = {
          amount: 0,
          mode: "OFFLINE/CASH",
          dateOfReceipt: new Date(),
          // receiptNumber: form.payment?.receiptNumber || "", // preserve existing if any
          UTR: "",
          GST_INFO: {
            CGST: 0,
            SGST: 0,
            TAXABLE_VALUE: 0,
            TOTAL_AMT_BF_TAX: 0,
          },
          razorpay: {
            orderId: "",
            paymentId: "",
            signature: "",
            rzp_status: "PENDING_OFFLINE_VERIFICATION",
          },
        };

        await form.save({ session });
        await session.commitTransaction();

        return res.status(200).json({
          success: true,
          message: "CWSAT form updated (offline payment)",
          data: form,
          cwsatFormNumber: form.cwsatFormNumber,
          isPrintable: true,
        });
      }
    }

    // No existing form → ensure mobile+date deduplication
    const existing = await CWSAT.findOne({
      mobileNumber: formdata.mobileNumber,
      dateOfTest: testDate,
    }).session(session);

    if (existing) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: "This mobile number is already registered for this CWSAT test",
        data: { cwsatFormNumber: existing.cwsatFormNumber },
      });
    }

    // Safe counter increment
    const counterDoc = await Counter.findOneAndUpdate(
      { key: "CWSAT_FORM" },
      { $inc: { seq: 1 } },
      { new: true, upsert: true, session },
    );

    const year = new Date().getFullYear().toString().slice(2);
    const newFormNumber = `CWSAT/27/${counterDoc.seq}`;
    const sessionYear = SESS_YEAR.sessionYear;

    const newForm = new CWSAT({
      ...formdata,
      cwsatFormNumber: newFormNumber,
      centerAllocated:
        formdata?.center ?? "Sophian Kids School, Kunhadi, Kota, Rajasthan",
      sessionYear: sessionYear ?? "2027-2028",
      targetClass: formdata.targetClass
        ? formdata.targetClass.toUpperCase()
        : "",
      dateOfTest: testDate,
      feesStatus: "PENDING_OFFLINE_VERIFICATION",
      payment: {
        amount: 0,
        mode: "OFFLINE/CASH",
        dateOfReceipt: new Date(),
        receiptNumber: "", // decide if you want to generate here
        UTR: "",
        GST_INFO: {
          CGST: 0,
          SGST: 0,
          TAXABLE_VALUE: 0,
          TOTAL_AMT_BF_TAX: 0,
        },
        razorpay: {
          orderId: "",
          paymentId: "",
          signature: "",
          rzp_status: "PENDING_OFFLINE_VERIFICATION",
        },
      },
    });

    await newForm.save({ session });
    await session.commitTransaction();

    return res.status(201).json({
      success: true,
      message: "Offline CWSAT form created successfully",
      data: newForm,
      cwsatFormNumber: newForm.cwsatFormNumber,
      isPrintable: true,
    });
  } catch (error) {
    await session.abortTransaction();
    console.error("verifyCWSATPaymentOffline error:", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong while processing offline payment",
      error: error.message,
    });
  } finally {
    session.endSession();
  }
};

exports.generateOTPForOfflineCWSATFormFee = async (req, res) => {
  try {
    const { formNumber } = req.query;

    if (!formNumber) {
      return res.status(400).json({
        success: false,
        message: "Form number is required",
      });
    }

    // Check if CWSAT form exists
    const cwsatForm = await CWSAT.findOne({ cwsatFormNumber: formNumber });

    if (!cwsatForm) {
      return res.status(404).json({
        success: false,
        message: "No CWSAT form found for this form number",
      });
    }

    // Prevent OTP for PAID forms
    if (cwsatForm.feesStatus === "PAID") {
      return res.status(400).json({
        success: false,
        message: "This form is already paid. OTP not required.",
      });
    }

    // Generate fresh 6-digit OTP
    const OTP = Math.floor(100000 + Math.random() * 900000);

    // Look for previous OTP record
    let record = await VerifyPaymentOffline.findOne({ formNumber });

    if (record) {
      record.code = OTP;
      record.isUsed = false;
      record.generatedAt = new Date();
      await record.save();
    } else {
      record = await VerifyPaymentOffline.create({
        formNumber,
        code: OTP,
        isUsed: false,
        generatedAt: new Date(),
      });
    }

    const message = `Dear Student, your OTP is ${OTP} to verify the payment for your CareerWill Scholarship cum Admission Test (CWSAT) Registration Form. This OTP is valid for 15 minutes. Careerwill App`;

    const url = new URL("http://sms.primeclick.in/api/mt/SendSMS");

    url.searchParams.append("user", process.env.SMS_USERNAME);
    url.searchParams.append("password", process.env.SMS_PASSWORD);
    url.searchParams.append("senderid", "CWINFO");
    url.searchParams.append("channel", "Trans");
    url.searchParams.append("DCS", "0");
    url.searchParams.append("flashsms", "0");
    url.searchParams.append("number", cwsatForm.mobileNumber);
    url.searchParams.append("text", message);
    url.searchParams.append("route", "15");
    url.searchParams.append("DLTTemplateId", "1107176492525386148");

    const response = await fetch(url.toString());
    const data = await response.json();

    if (data.ErrorCode === "000") {
      return res.status(200).json({
        success: true,
        message: "OTP sent successfully",
        jobId: data.JobId,
        messageId: data.MessageData[0].MessageId,
        data: {
          formNumber: record.formNumber,
          code: record.code,
          expiresIn: "10 minutes",
        },
      });
    } else {
      return res.status(200).json({
        success: false,
        error: data.ErrorMessage || "Failed to send SMS",
        data: {
          formNumber: existingRecord.formNumber,
          code: existingRecord.code,
          expiresIn: "10 minutes",
        },
      });
    }
  } catch (error) {
    console.error("Error generating OTP:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to generate OTP",
      error: error.message,
    });
  }
};

exports.verifyOfflineFormFeeSubmissionCWSAT = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { formNumber, otp, amount } = req.body;

    if (!formNumber)
      return res.status(400).json({
        success: false,
        message: "Form number is required",
      });

    if (!otp)
      return res.status(400).json({
        success: false,
        message: "OTP is required",
      });

    if (!amount || Number(amount) <= 0)
      return res.status(400).json({
        success: false,
        message: "Amount is required and must be greater than zero",
      });

    // Fetch student form
    const cwsatForm = await CWSAT.findOne({ cwsatFormNumber: formNumber });
    if (!cwsatForm)
      return res.status(404).json({
        success: false,
        message: "No CWSAT form found for this form number",
      });

    // If already paid → Return receipt instead of error
    if (cwsatForm.feesStatus === "PAID") {
      return res.status(200).json({
        success: true,
        message: "Payment already processed earlier",
        data: {
          formNumber,
          receiptNumber: cwsatForm.payment?.receiptNumber,
          amount: cwsatForm.payment?.amount,
          mode: cwsatForm.payment?.mode,
          date: cwsatForm.payment?.dateOfReceipt,
          isPrintable: true,
        },
      });
    }

    // Validate OTP
    const otpRecord = await VerifyPaymentOffline.findOne({
      formNumber,
      code: otp,
      isUsed: false,
    });

    if (!otpRecord) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired OTP. Please generate a new one",
      });
    }

    session.startTransaction();

    // Generate receipt ONLY if not already present
    let receiptNumber = cwsatForm?.payment?.receiptNumber;

    if (!receiptNumber) {
      const receiptDoc =
        await AdmisisonFormPaymentReceiptCounter.findOneAndUpdate(
          {},
          { $inc: { counter: 1 } },
          { new: true, upsert: true, setDefaultsOnInsert: true, session },
        );

      receiptNumber = `CWN/${receiptDoc.counter}`;
      await new ReceiptManager({
        formNumber: cwsatForm?.cwsatFormNumber || formNumber || "N/A",
        formType: "cwsat",
        receiptNumber: receiptNumber,
        generatedFor: "for confirming cwsat offline payment of 100rs",
        generatedIn: "Verify CWSAT Payment Controller offline",
        generatedAt: parseDate(new Date()),
        notes: "NA",
      }).save({ session });
    }

    // GST breakdown
    const amountNum = Number(amount);
    const TAXABLE_VALUE = Number((amountNum / 1.18).toFixed(2));
    const TOTAL_GST = Number((amountNum - TAXABLE_VALUE).toFixed(2));
    const CGST = Number((TOTAL_GST / 2).toFixed(2));
    const SGST = Number((TOTAL_GST / 2).toFixed(2));

    // Update form payment
    cwsatForm.feesStatus = "PAID";
    cwsatForm.payment = {
      amount: amountNum,
      mode: "OFFLINE/CASH",
      dateOfReceipt: parseDate(new Date()),
      receiptNumber,
      UTR: "",
      GST_INFO: {
        CGST,
        SGST,
        TAXABLE_VALUE,
        TOTAL_AMT_BF_TAX: TAXABLE_VALUE,
      },
      razorpay: {
        orderId: "",
        paymentId: "",
        signature: "",
        rzp_status: "OFFLINE_SUCCESS",
      },
    };

    await cwsatForm.save({ session });

    // Mark OTP as used only AFTER successful update
    otpRecord.isUsed = true;
    otpRecord.usedAt = new Date();
    await otpRecord.save({ session });

    await session.commitTransaction();
    session.endSession();

    return res.status(200).json({
      success: true,
      message: "Offline payment verified successfully",
      data: {
        formNumber,
        receiptNumber,
        amount: amountNum,
        mode: "OFFLINE/CASH",
        date: parseDate(new Date()),
        isPrintable: true,
      },
    });
  } catch (error) {
    console.error("Error verifying offline payment:", error);

    try {
      if (session.inTransaction()) await session.abortTransaction();
    } catch (_) {}

    session.endSession();

    return res.status(500).json({
      success: false,
      message: "Something went wrong while verifying offline payment",
      error: error.message,
    });
  }
};

// Get CWSAT forms with pagination and filtering by date range
exports.getCWSATForms = async (req, res) => {
  try {
    const { sessionYear, startDate, endDate, page = 1, limit = 10 } = req.query;

    // Validate required parameters
    if (!sessionYear) {
      return res.status(400).json({
        success: false,
        message: "Session year is required",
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

    // Build query
    const query = {
      sessionYear: sessionYear,
    };

    // Add date range filter if both dates are provided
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

      query["payment.dateOfReceipt"] = {
        $gte: startDateRange.startOfDay,
        $lte: endDateRange.endOfDay,
      };
    }

    // Count total forms in session year (without date filter)
    const totalFormsInSession = await CWSAT.countDocuments({
      sessionYear: sessionYear,
    });

    // Count total paid forms matching the query
    const totalPaidForms = await CWSAT.countDocuments(query);

    // Count offline and online payments
    const offlineCount = await CWSAT.countDocuments({
      ...query,
      "payment.mode": { $regex: "^OFFLINE", $options: "i" },
    });

    const onlineCount = await CWSAT.countDocuments({
      ...query,
      "payment.mode": { $regex: "^ONLINE", $options: "i" },
    });

    // Fetch paginated forms
    const forms = await CWSAT.find(query)
      .sort({ createdAt: -1 })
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
      message: "CWSAT forms fetched successfully",
      data: {
        forms,
        counts: {
          totalFormsInSession,
          totalPaidForms,
          offlinePayments: offlineCount,
          onlinePayments: onlineCount,
        },
        pagination: {
          currentPage: pageNum,
          totalPages,
          totalRecords: totalPaidForms,
          limit: limitNum,
          hasNextPage,
          hasPrevPage,
        },
        filter: {
          sessionYear,
          startDate: startDate || null,
          endDate: endDate || null,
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

// Get CWSAT statistics for a session year
exports.getCWSATStatistics = async (req, res) => {
  try {
    const { sessionYear } = req.query;

    // Validate required parameters
    if (!sessionYear) {
      return res.status(400).json({
        success: false,
        message: "Session year is required",
      });
    }

    // Build base query
    const baseQuery = {
      sessionYear: sessionYear,
      feesStatus: "PAID",
    };

    // Count total forms submitted (paid)
    const [totalFormsSubmitted, totalFormsSubmittedAll, unpaidFormsCount] =
      await Promise.all([
        CWSAT.countDocuments(baseQuery),
        CWSAT.countDocuments({
          sessionYear: sessionYear,
        }),
        CWSAT.countDocuments({
          sessionYear: sessionYear,
          feesStatus: { $ne: "PAID" },
        }),
      ]);

    // Count offline forms
    const offlineFormsCount = await CWSAT.countDocuments({
      ...baseQuery,
      "payment.mode": { $regex: "^OFFLINE", $options: "i" },
      feesStatus: "PAID",
    });

    // Count online forms
    const onlineFormsCount = await CWSAT.countDocuments({
      ...baseQuery,
      "payment.mode": { $regex: "^ONLINE", $options: "i" },
      feesStatus: "PAID",
    });

    // Calculate total amount received from all forms
    const totalAmountResult = await CWSAT.aggregate([
      { $match: baseQuery },
      {
        $group: {
          _id: null,
          totalAmount: { $sum: "$payment.amount" },
        },
      },
    ]);

    // Calculate total amount from online payments
    const onlineAmountResult = await CWSAT.aggregate([
      {
        $match: {
          ...baseQuery,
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

    // Calculate total amount from offline payments
    const offlineAmountResult = await CWSAT.aggregate([
      {
        $match: {
          ...baseQuery,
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

    const totalAmount = totalAmountResult[0]?.totalAmount || 0;
    const onlineAmount = onlineAmountResult[0]?.totalAmount || 0;
    const offlineAmount = offlineAmountResult[0]?.totalAmount || 0;

    return res.status(200).json({
      success: true,
      message: "CWSAT statistics fetched successfully",
      data: {
        sessionYear,
        formCounts: {
          totalFormsSubmitted,
          totalFormsSubmittedAll,
          unpaidFormsCount,
          offlineForms: offlineFormsCount,
          onlineForms: onlineFormsCount,
        },
        amounts: {
          totalAmountReceived: totalAmount,
          onlinePaymentAmount: onlineAmount,
          offlinePaymentAmount: offlineAmount,
        },
      },
    });
  } catch (error) {
    console.error("Error fetching CWSAT statistics:", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong while fetching CWSAT statistics",
      error: error.message,
    });
  }
};

exports.updateCWSATPaymentDetails = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { amount, cwsatFormNumber, mode, utr, paymentMethod, mail } =
      req.body;

    // let token = null;

    // 1. Cookie-based auth (web)
    if (!mail) {
      return res.status(400).json({
        success: false,
        message: `No Token Found!`,
      });
    }

    const USER = await User.findOne({ email: mail });

    if (!USER) {
      return res.status(400).json({
        success: false,
        message: `User Not Found`,
      });
    }

    if (Number.parseInt(amount) <= 0)
      return res
        .status(400)
        .json({ message: "Amount must be greater than zero" });

    if (!cwsatFormNumber)
      return res.status(400).json({ message: "CWSAT Form Number is required" });

    if (!String(mode))
      return res.status(400).json({ message: "Payment mode is required" });

    if (!paymentMethod)
      return res.status(400).json({ message: "Payment method is required" });

    if (mode === "true" && !utr)
      return res
        .status(400)
        .json({ message: "UTR is required for online payments" });

    await session.withTransaction(async () => {
      const cwsatForm = await CWSAT.findOne({ cwsatFormNumber }, null, {
        session,
      });

      if (!cwsatForm) throw new Error("CWSAT Form not found");

      // Idempotency: if already paid, don't recreate receipt
      if (cwsatForm.feesStatus === "PAID") {
        throw new Error("Payment already confirmed");
      }

      let receiptNumber = cwsatForm?.payment?.receiptNumber;

      // Generate receipt only if not assigned
      // if (!receiptNumber) {
      const counterDoc = await Counter.findOneAndUpdate(
        { key: "2027-2028/CWN" },
        { $inc: { seq: 1 } },
        { new: true, upsert: true, setDefaultsOnInsert: true, session },
      );

      receiptNumber = `CWN/27-28/${counterDoc.seq}`;

      await new ReceiptManager({
        formNumber: cwsatForm?.cwsatFormNumber || cwsatFormNumber || "N/A",
        formType: "cwsat",
        receiptNumber,
        generatedFor: `Confirming CWSAT payment (manual update)`,
        generatedIn: "updateCWSATPaymentDetails Controller",
        generatedAt: parseDate(new Date()),
        notes: `${amount}, ${cwsatFormNumber}, ${mode}, ${utr}, ${paymentMethod}`,
      }).save({ session });
      // }

      // GST calculation
      const TAXABLE_VALUE = Number((amount / 1.18).toFixed(2));
      const TOTAL_GST = Number((amount - TAXABLE_VALUE).toFixed(2));
      const CGST = Number((TOTAL_GST / 2).toFixed(2));
      const SGST = Number((TOTAL_GST / 2).toFixed(2));

      // Update payment details
      cwsatForm.feesStatus = "PAID";
      if (cwsatForm?.payment?.razorpay) {
        cwsatForm.payment.razorpay.rzp_status = "SUCCESS";
      }
      cwsatForm.payment = {
        amount: Number(amount),
        mode: paymentMethod,
        dateOfReceipt: parseDate(new Date()),
        receiptNumber,
        UTR: utr || "",
        updatedBy: USER?.email || "NA",
        GST_INFO: {
          CGST,
          SGST,
          TAXABLE_VALUE,
          TOTAL_AMT_BF_TAX: TAXABLE_VALUE,
        },
      };

      await cwsatForm.save({ session });

      // Store response to send after session ends
      req._response = {
        message: "CWSAT Payment details updated successfully",
        receipt: receiptNumber,
        data: cwsatForm,
      };
    });

    session.endSession();
    return res.status(200).json(req._response);
  } catch (err) {
    await session.abortTransaction().catch(() => {});
    session.endSession();

    return res.status(500).json({
      message: err.message || "Something went wrong",
    });
  }
};

exports.updateAdmissionPaymentDetails = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { amount, formNumber, mode, utr, mail } = req.body;

    if (!amount || Number(amount) <= 0)
      return res
        .status(400)
        .json({ message: "Amount must be greater than zero" });

    if (!formNumber)
      return res
        .status(400)
        .json({ message: "Admission Form Number is required" });

    if (!mode)
      return res.status(400).json({ message: "Payment method is required" });

    if (mode.startsWith("ONLINE") && !utr)
      return res
        .status(400)
        .json({ message: "UTR is required for online payments" });

    // 1. Cookie-based auth (web)
    if (!mail) {
      return res.status(400).json({
        success: false,
        message: `No Token Found!`,
      });
    }

    const USER = await User.findOne({ email: mail });

    if (!USER) {
      return res.status(400).json({
        success: false,
        message: `User Not Found`,
      });
    }

    await session.withTransaction(async () => {
      const form = await AdmissionRequests.findOne({ formNumber }, null, {
        session,
      });
      const SESSION_YEAR = await SessionYears.findById(
        new mongoose.Types.ObjectId(String(form.sessionYear)),
      );

      if (!form) throw new Error("Form not found");

      // Idempotency inside transaction
      if (form.feesStatus === "PAID") {
        throw new Error("Payment already confirmed");
      }

      // let receiptNumber = form.payment?.receiptNumber;

      // Generate receipt only if not assigned (inside transaction)
      // if (!receiptNumber) {
      // const counter = await AdmisisonFormPaymentReceiptCounter.findOneAndUpdate(
      //   {},
      //   { $inc: { counter: 1 } },
      //   { new: true, upsert: true, session }
      // );

      // receiptNumber = `CWN/${counter.counter}`;

      let RECEIPT_NUMBER = ``;
      const course = (form.course || "").toLowerCase();

      try {
        RECEIPT_NUMBER = await generateReceiptNumberByCourseName(
          course,
          SESSION_YEAR?.sessionYear ?? "2026-2027",
          session,
        );
      } catch (error) {
        throw new Error("Internal server error");
      }

      await new ReceiptManager({
        formNumber: form?.formNumber || "N/A",
        formType: "admission",
        receiptNumber: RECEIPT_NUMBER,
        generatedFor: "for updating Admission payment",
        generatedIn: "updateAdmissionPaymentDetails",
        generatedAt: parseDate(new Date()),
        notes: `${amount}, ${formNumber}, ${mode}, ${utr}`,
      }).save({ session });
      // }

      // GST Calculation
      const taxable = Number((amount / 1.18).toFixed(2));
      const gst = Number((amount - taxable).toFixed(2));
      const cgst = Number((gst / 2).toFixed(2));
      const sgst = Number((gst / 2).toFixed(2));

      // Update form
      form.feesStatus = "PAID";
      form.payment.amount = Number(amount);
      form.payment.mode = mode;
      form.payment.receiptNumber = RECEIPT_NUMBER;
      form.payment.dateOfReceipt = new Date();
      form.payment.updatedBy = USER?.email || "NA";
      form.payment.UTR = utr || form.payment.UTR || "";
      if (form?.payment?.razorpay) {
        form.payment.razorpay.rzp_status = "captured";
      }
      form.payment.GST_INFO = {
        CGST: cgst,
        SGST: sgst,
        TAXABLE_VALUE: taxable,
        TOTAL_AMT_BF_TAX: taxable,
      };

      await form.save({ session });

      // Response stored here to return after transaction ends
      req._response = {
        message: "Payment updated successfully",
        receipt: RECEIPT_NUMBER,
        data: form,
      };
    });

    session.endSession();

    return res.status(200).json(req._response);
  } catch (err) {
    console.log(err);

    await session.abortTransaction().catch(() => {});
    session.endSession();

    return res.status(500).json({
      message: err.message || "Something went wrong",
    });
  }
};

exports.verifyCWSATFormOwnership = async (req, res) => {
  try {
    const { cwsatFormNumber } = req.query;

    // console.log(cwsatFormNumber);

    if (!cwsatFormNumber) {
      return res.status(400).json({
        success: false,
        message: `Invalid CWSAT number`,
      });
    }

    const CWSAT_FORM = await CWSAT.findOne({ cwsatFormNumber }).lean();

    // console.log(CWSAT_FORM.feesStatus);

    if (!CWSAT_FORM) {
      return res.status(400).json({
        success: false,
        message: `CWSAT Form Not Exists`,
      });
    }
    // console.log(typeof CWSAT_FORM.isVerified);

    // console.log(CWSAT_FORM.feesStatus);
    // console.log(CWSAT_FORM.feesStatus === "PAID");

    if (CWSAT_FORM.feesStatus === "PAID") {
      return res.status(200).json({
        success: true,
        message: `Payment Verified`,
        data: {
          ...CWSAT_FORM,
        },
      });
    } else {
      return res.status(200).json({
        success: false,
        message: `Payment not verified`,
        data: {
          ...CWSAT_FORM,
        },
      });
    }
  } catch (err) {
    return res.status(500).json({
      message:
        err.message ||
        "Something went wrong while verifying CWSAT form ownership",
    });
  }
};

// exports.fetchCWSATForm

exports.verifyCWSATFormOwnershipOTP = async (req, res) => {
  try {
    const { cwsatFormNumber, OTP } = req.query;
    if (!cwsatFormNumber) {
      return res.status(400).json({
        success: false,
        message: `Invalid CWSAT number`,
      });
    }
    if (!OTP) {
      return res.status(400).json({
        success: false,
        message: `Invalid OTP number`,
      });
    }

    const CWSAT_FORM = await CWSAT.findOne({ cwsatFormNumber });

    if (!CWSAT_FORM) {
      return res.status(400).json({
        success: false,
        message: `CWSAT Form Not Exists`,
      });
    }
    // console.log(typeof CWSAT_FORM.isVerified);

    if (CWSAT_FORM.isVerified) {
      return res.status(400).json({
        success: false,
        message: `Form Already Been Verified`,
      });
    }

    // const OTP = generateOTP();
    let existingRecord = await VerifyPaymentOffline.findOne({
      formNumber: cwsatFormNumber,
      code: OTP,
    });

    if (!existingRecord) {
      return res.status(400).json({
        success: false,
        message: `Invalid OTP number`,
      });
    }

    if (existingRecord.isUsed) {
      return res.status(400).json({
        success: false,
        message: `OTP Used already`,
      });
    }

    existingRecord.isUsed = true;
    CWSAT_FORM.isVerified = true;
    CWSAT_FORM.sessionYear = CWSAT_FORM?.sessionYear
      ? CWSAT_FORM.sessionYear
      : "2026-2027";
    await existingRecord.save();
    await CWSAT_FORM.save();

    return res.status(200).json({
      success: true,
      message: "OTP Verified Successfully",
      data: CWSAT_FORM,
    });
  } catch (err) {
    console.log(err);

    return res.status(500).json({
      message:
        err.message ||
        "Something went wrong while verifying CWSAT form ownership OTP",
    });
  }
};

// check cwsat rollnumber and discount availed or not
exports.verifyCWSATRollNumberAndSendOTP = async (req, res) => {
  try {
    const { rollNumber } = req.query;
    const ROLL_NUMBER = Number(rollNumber);
    if (
      !ROLL_NUMBER ||
      isNaN(ROLL_NUMBER) ||
      !/^427\d{4}/.exec(String(ROLL_NUMBER))
    ) {
      return res.status(400).json({
        success: false,
        message: `invalid roll number`,
      });
    }

    const YEAR = String(ROLL_NUMBER)
      .split("")
      .slice(1, 3)
      .join("")
      .toUpperCase();
    const CWSAT_FORM_NUMBER = `CWSAT/${YEAR}/${ROLL_NUMBER}`;

    const [CWSAT_FORM, availed_admission_form] = await Promise.all([
      CWSAT.findOne({
        cwsatFormNumber: CWSAT_FORM_NUMBER,
      }).lean(),
      AdmissionRequests.findOne({
        "CWSAT.formNumber": ROLL_NUMBER,
      }),
    ]);

    if (!CWSAT_FORM) {
      return res.status(404).json({
        success: false,
        message: "No CWSAT Details Found",
      });
    }

    if (availed_admission_form) {
      return res.status(400).json({
        success: false,
        message: "Discount For This Form Is Already Availed",
      });
    } else {
      // send verification otp

      const OTP = generateOTP();

      // save the OTP

      await RefetchFormVerification.findOneAndUpdate(
        {
          first_number: CWSAT_FORM.mobileNumber,
          second_number: CWSAT_FORM.mobileNumber,
          formNumber: CWSAT_FORM.cwsatFormNumber,
        },
        {
          $set: {
            code: OTP,
            isUsed: false,
          },
        },
        {
          upsert: true,
        },
      );

      // await RefetchFormVerification.create([
      //   {
      //     first_number: CWSAT_FORM.mobileNumber,
      //     second_number: CWSAT_FORM.mobileNumber,
      //     formNumber: CWSAT_FORM.cwsatFormNumber,
      //     code: OTP,
      //   },
      // ]);

      const MESSAGE = `
Welcome to CareerWill NEET!

Your verification OTP for the CWSAT-2027 admission form is ${OTP}. This OTP expires in 10 minutes.
For your security, do not share it with anyone.`;

      await Promise.all([
        sendTextMessage(
          MESSAGE,
          TEMPLATE_IDS.refetchForm,
          CWSAT_FORM.mobileNumber,
        ),
        // sendTextMessage(MESSAGE, TEMPLATE_IDS.refetchForm, PARENT_MOBILE_NUMBER),
      ]);

      return res.status(200).json({
        success: true,
        message: "OTP Sent",
        data: {
          mobileNumber: CWSAT_FORM.mobileNumber,
        },
      });
    }
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Fetching CWSAT Details ",
      error: error.message,
    });
  }
};

exports.verifyCWSATAdmissionFormVerificationOTP = async (req, res) => {
  try {
    const { formNumber, otp, mobileNumber } = req.body;
    const FORM_NUMBER = Number(formNumber);
    const MOBILE_NUMBER = mobileNumber?.trim()?.toUpperCase();
    const OTP = Number(otp);

    if (
      !OTP ||
      isNaN(OTP) ||
      !FORM_NUMBER ||
      isNaN(FORM_NUMBER) ||
      !MOBILE_NUMBER
    ) {
      return res.status(400).json({
        success: false,
        message: `Invalid Details`,
      });
    }

    // create form number
    const YEAR = String(FORM_NUMBER)
      .split("")
      .slice(1, 3)
      .join("")
      .toUpperCase();
    const CWSAT_FORM_NUMBER = `CWSAT/${YEAR}/${FORM_NUMBER}`;
    const isVarified = await RefetchFormVerification.findOneAndDelete({
      first_number: MOBILE_NUMBER,
      second_number: MOBILE_NUMBER,
      isUsed: false,
      formNumber: CWSAT_FORM_NUMBER,
    });

    if (!isVarified) {
      return res.status(400).json({
        success: false,
        message: `No OTP/Form Found or Invalid OTP`,
      });
    }

    const [CWSAT_FORM, availed_discount_form, RESULT] = await Promise.all([
      CWSAT.findOne({
        cwsatFormNumber: CWSAT_FORM_NUMBER,
      }),
      AdmissionRequests.findOne({
        "CWSAT.formNumber": FORM_NUMBER,
      }),
      TestScore.findOne({ rollNumber: FORM_NUMBER }),
    ]);

    if (!CWSAT_FORM) {
      return res.status(404).json({
        success: false,
        message: "No Form Found",
      });
    }

    if (!RESULT) {
      return res.status(404).json({
        success: false,
        message: "No Result Found",
      });
    }

    if (availed_discount_form) {
      return res.status(400).json({
        success: false,
        message: `Discount is alredy availed`,
      });
    }

    // calculate the discount amount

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
      message: "Form Found",
      data: CWSAT_FORM,
      discount_amount: DISCOUNT || 0,
      marks: PERCENTILE || 0,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! verfying cwsat otp ",
      error: error.message,
    });
  }
};


// Export CWSAT details to Excel by date range
exports.exportCWSATDetailsByDateRange = async (req, res) => {
  try {
    const { startDate, endDate, sessionYear } = req.query;

    // Validate required parameters
    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: "startDate and endDate are required (YYYY-MM-DD)",
      });
    }

    const startDateRange = parseDateRange(startDate);
    const endDateRange = parseDateRange(endDate);

    if (!startDateRange || !endDateRange) {
      return res.status(400).json({
        success: false,
        message: "Invalid date format. Please provide valid dates (YYYY-MM-DD)",
      });
    }

    if (startDateRange.startOfDay > endDateRange.endOfDay) {
      return res.status(400).json({
        success: false,
        message: "startDate cannot be after endDate",
      });
    }

    // Build query
    const query = {
      createdAt: {
        $gte: startDateRange.startOfDay,
        $lte: endDateRange.endOfDay,
      },
    };

    if (sessionYear) {
      query.sessionYear = sessionYear;
    }

    const forms = await CWSAT.find(query)
      .sort({ createdAt: -1 })
      .lean();

    if (!forms || forms.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No CWSAT forms found for the given date range",
      });
    }

    // Build Excel workbook using exceljs (already in dependencies)
    const ExcelJS = require("exceljs");
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("CWSAT Details");

    // Define columns
    sheet.columns = [
      { header: "S.No", key: "sno", width: 8 },
      { header: "CWSAT Form Number", key: "cwsatFormNumber", width: 22 },
      { header: "Student Name", key: "name", width: 25 },
      { header: "Father Name", key: "fatherName", width: 25 },
      { header: "Mother Name", key: "motherName", width: 25 },
      { header: "Mobile Number", key: "mobileNumber", width: 16 },
      { header: "Email", key: "mail", width: 28 },
      { header: "Address", key: "address", width: 35 },
      { header: "Target Class", key: "targetClass", width: 14 },
      { header: "Session Year", key: "sessionYear", width: 14 },
      { header: "Counselor", key: "counselor", width: 18 },
      { header: "Fees Status", key: "feesStatus", width: 16 },
      { header: "Payment Amount", key: "paymentAmount", width: 16 },
      { header: "Payment Mode", key: "paymentMode", width: 18 },
      { header: "Receipt Number", key: "receiptNumber", width: 18 },
      { header: "UTR", key: "utr", width: 22 },
      { header: "Date of Receipt", key: "dateOfReceipt", width: 18 },
      { header: "Date of Test", key: "dateOfTest", width: 16 },
      { header: "Center Allocated", key: "centerAllocated", width: 40 },
      { header: "Is Verified", key: "isVerified", width: 12 },
      { header: "Form Submission Date", key: "dateOfFormSubmission", width: 22 },
    ];

    // Style header row
    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
    headerRow.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF4472C4" },
    };
    headerRow.alignment = { horizontal: "center", vertical: "middle" };

    // Add data rows
    forms.forEach((form, index) => {
      sheet.addRow({
        sno: index + 1,
        cwsatFormNumber: form.cwsatFormNumber || "",
        name: form.name || "",
        fatherName: form.fatherName || "",
        motherName: form.motherName || "",
        mobileNumber: form.mobileNumber || "",
        mail: form.mail || "",
        address: form.address || "",
        targetClass: form.targetClass || "",
        sessionYear: form.sessionYear || "",
        counselor: form.counselor || "",
        feesStatus: form.feesStatus || "",
        paymentAmount: form.payment?.amount || 0,
        paymentMode: form.payment?.mode || "",
        receiptNumber: form.payment?.receiptNumber || "",
        utr: form.payment?.UTR || "",
        dateOfReceipt: form.payment?.dateOfReceipt
          ? new Date(form.payment.dateOfReceipt).toLocaleDateString("en-IN")
          : "",
        dateOfTest: form.dateOfTest
          ? new Date(form.dateOfTest).toLocaleDateString("en-IN")
          : "",
        centerAllocated: form.centerAllocated || "",
        isVerified: form.isVerified ? "Yes" : "No",
        dateOfFormSubmission: form.dateOfFormSubmission
          ? new Date(form.dateOfFormSubmission).toLocaleDateString("en-IN")
          : "",
      });
    });

    // Auto-filter on header
    sheet.autoFilter = {
      from: "A1",
      to: "U1",
    };

    // Set response headers for Excel download
    const filename = `CWSAT_Details_${startDate}_to_${endDate}.xlsx`;
    res.setHeader("Content-Disposition", `attachment; filename=${filename}`);
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error("Error exporting CWSAT details:", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong while exporting CWSAT details",
      error: error.message,
    });
  }
};

// Search CWSAT students by formNumber, mobile, father/mother name, or student name
exports.searchCWSATStudents = async (req, res) => {
  try {
    const {
      formNumber,
      mobileNumber,
      fatherName,
      motherName,
      studentName,
      sessionYear,
      page = 1,
      limit = 20,
    } = req.query;

    // At least one search parameter is required
    if (!formNumber && !mobileNumber && !fatherName && !motherName && !studentName) {
      return res.status(400).json({
        success: false,
        message:
          "At least one search parameter is required (formNumber, mobileNumber, fatherName, motherName, or studentName)",
      });
    }

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);

    if (pageNum < 1 || limitNum < 1 || limitNum > 100) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid pagination parameters. Page must be >= 1 and limit must be between 1-100",
      });
    }

    const skip = (pageNum - 1) * limitNum;

    // Build OR conditions for each provided field
    const orConditions = [];

    if (formNumber) {
      orConditions.push({
        cwsatFormNumber: { $regex: formNumber, $options: "i" },
      });
    }

    if (mobileNumber) {
      orConditions.push({
        mobileNumber: { $regex: mobileNumber, $options: "i" },
      });
    }

    if (fatherName) {
      orConditions.push({
        fatherName: { $regex: fatherName, $options: "i" },
      });
    }

    if (motherName) {
      orConditions.push({
        motherName: { $regex: motherName, $options: "i" },
      });
    }

    if (studentName) {
      orConditions.push({
        name: { $regex: studentName, $options: "i" },
      });
    }

    const query = { $or: orConditions };

    if (sessionYear) {
      query.sessionYear = sessionYear;
    }

    const [forms, totalRecords] = await Promise.all([
      CWSAT.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .select("-__v")
        .lean(),
      CWSAT.countDocuments(query),
    ]);

    const totalPages = Math.ceil(totalRecords / limitNum);

    return res.status(200).json({
      success: true,
      message: `Found ${totalRecords} matching CWSAT form(s)`,
      data: {
        forms,
        pagination: {
          currentPage: pageNum,
          totalPages,
          totalRecords,
          limit: limitNum,
          hasNextPage: pageNum < totalPages,
          hasPrevPage: pageNum > 1,
        },
      },
    });
  } catch (error) {
    console.error("Error searching CWSAT students:", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong while searching CWSAT students",
      error: error.message,
    });
  }
};
