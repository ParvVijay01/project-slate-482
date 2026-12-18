const AdmissionRequests = require("../../models/AdmissionRequests");
const Settings = require("../../models/Settings");
const Razorpay = require("razorpay");
const crypto = require("crypto");
const AdmisisonFormPaymentReceiptCounter = require("../../models/AdmisisonFormPaymentReceiptCounter");
const SessionDatabaseManager = require("../../models/SessionDatabaseManager");
const { parseDate } = require("../../helper/RollNumber");
// const mongoose = require("mongoose");
const { decryptTextSecret } = require("../../helper/crypto");
const Student = require("../../models/Student");
const OnlinePaymentStatusHandler = require("../../models/OnlinePaymentStatusHandler");
const Fee = require("../../models/Fee");
const { default: mongoose } = require("mongoose");
const ReceiptManager = require("../../models/ReceiptManager");
const QRPaymentsHandler = require("../../models/QRPaymentsHandler");
const {
  generateReceiptNumberByCourseName,
  generateFormNumber,
} = require("../../helper/receiptGenerator");
const ExcelJS = require("exceljs");
const User = require("../../models/User");
const AdministrativeCharges = require("../../models/AdministrativeCharges");
const Counter = require("../../models/Counter");
const ImpLogs = require("../../models/ImpLogs");
const PaymentLink = require("../../models/PaymentLink");

exports.createPaymentRequest = async (req, res) => {
  // const session = await mongoose.startSession();
  // session.startTransaction();

  try {
    const { amount, formData, formNumber } = req.body;

    const [SETTINGS, SESSION] = await Promise.all([
      Settings.findOne(),
      SessionDatabaseManager.findOne(),
    ]);

    const SECRET = decryptTextSecret(
      SETTINGS.razorpay.secret.cipherTextB64,
      SETTINGS.razorpay.secret.ivB64,
      SETTINGS.razorpay.secret.tagB64,
    );

    if (!SETTINGS.razorpay?.key || !SECRET) {
      throw new Error("Razorpay key/secret not found");
    }

    const razorpay = new Razorpay({
      key_id: SETTINGS.razorpay.key,
      key_secret: SECRET,
    });

    // Validate amount
    if (Number(amount) !== Number(SESSION.totalFees.formFee)) {
      throw new Error("Invalid payment request!! Amount not match");
    }

    // console.log(formNumber);

    // 🔎 Check if form already exists

    let isFormExists = null;

    if (formNumber !== null && formNumber !== undefined) {
      isFormExists = await AdmissionRequests.findOne({
        formNumber,
      });
    }

    // console.log(isFormExists);

    // ===============================
    // 🔁 EXISTING FORM
    // ===============================
    if (isFormExists) {
      if (
        ["captured", "authorized", "failed"].includes(
          isFormExists?.payment?.razorpay?.rzp_status,
        ) ||
        isFormExists.feesStatus === "PAID"
      ) {
        throw new Error("Payment already processed");
      }

      const order = await razorpay.orders.create({
        amount: amount * 100,
        currency: "INR",
        description: "Registration Fee",
        // payment_capture: 1,
        notes: {
          amt: amount,
          cid: "",
          ctype: isFormExists?.course,
          email: isFormExists?.email ?? "NA",
          firstname: isFormExists?.name ?? "NA",
          origin: "cwkotaoffline",
          pcode: "",
          phone: isFormExists.mobileNumber,
          productinfo: "Admission registration form",
          state: "Rajasthan",
          type: "cwkotaoffline",
          udf1: "",
          udf2: "",
          udf3: "",
          udf4: "razorpay",
          udf5: `Admission registration form 3328,Rajasthan`,
          uid: isFormExists.formNumber,
          course: isFormExists.course,
          generatedFor: "Admission Form Payment",
          rollNo: isFormExists?.formNumber,
          formNumber: isFormExists?.formNumber,
          generatedBy: `SYSTEM`,
        },
      });

      isFormExists.payment.orderId = order.id;
      isFormExists.payment.receiptNumber = "";

      await isFormExists.save();

      // await session.commitTransaction();
      return res.status(200).json({
        orderId: order.id,
        amount: order.amount / 100,
        currency: order.currency,
        key: SETTINGS.razorpay.key,
        data: isFormExists,
        date: parseDate(new Date()),
        formNumber,
        isPrintable: false,
      });
    }

    // ===============================
    // 🆕 NEW FORM
    // ===============================

    const isNumberAndSession = await AdmissionRequests.findOne({
      mobileNumber: formData.mobileNumber,
      sessionYear: formData.sessionYear,
    }).populate("sessionYear");

    if (isNumberAndSession) {
      throw new Error(
        `A student already registered with ${formData.mobileNumber} for session ${isNumberAndSession.sessionYear.sessionYear}`,
      );
    }

    const FN = await generateFormNumber(formData.course, formData.sessionYear);

    const order = await razorpay.orders.create({
      amount: amount * 100,
      currency: "INR",
      description: "Registration Fee",
      // payment_capture: 1,
      notes: {
        amt: amount,
        cid: "", // batch
        ctype: formData?.course,
        email: formData?.email ?? "NA",
        firstname: formData?.name ?? "NA",
        origin: "cwkotaoffline",
        pcode: "",
        phone: formData?.mobileNumber,
        productinfo: "Admission registration form",
        state: "Rajasthan",
        type: "cwkotaoffline",
        udf1: "",
        udf2: "",
        udf3: "",
        udf4: "razorpay",
        udf5: `Admission registration form,Rajasthan`,
        uid: FN,
        course: formData?.course,
        generatedFor: "Admission Form Payment",
        rollNo: FN,
        formNumber: FN,
        generatedBy: `SYSTEM`,
      },
    });

    // ⚠️ Model.create must use ARRAY to accept session
    const [ADMISSION_FORM] = await AdmissionRequests.create([
      {
        ...formData,
        formNumber: FN,
        feesStatus: "PENDING_CONFIRMATION",
        admissionStatus: "INACTIVE",
        payment: {
          amount: 0,
          mode: "ONLINE",
          dateOfReceipt: parseDate(new Date()),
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
    ]);

    // await session.commitTransaction();

    return res.status(200).json({
      orderId: order.id,
      amount: order.amount / 100,
      currency: order.currency,
      key: SETTINGS.razorpay.key,
      data: ADMISSION_FORM,
      date: parseDate(new Date()),
      formNumber: ADMISSION_FORM.formNumber,
      isPrintable: false,
    });
  } catch (err) {
    // await session.abortTransaction();
    console.error("createPaymentRequest error:", err);

    return res.status(500).json({
      success: false,
      message: err.message || "Unable to create payment request",
    });
  }
};

exports.verifyFormFeesPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: "Invalid payload",
      });
    }

    const [SETTINGS, sessionConfig] = await Promise.all([
      Settings.findOne(),
      SessionDatabaseManager.findOne(),
    ]);

    const SECRET = decryptTextSecret(
      SETTINGS.razorpay.secret.cipherTextB64,
      SETTINGS.razorpay.secret.ivB64,
      SETTINGS.razorpay.secret.tagB64,
    );

    const razorpay = new Razorpay({
      key_id: SETTINGS.razorpay.key,
      key_secret: SECRET,
    });

    // Fetch payment from Razorpay
    const RAZORPAY_PAYMENT = await razorpay.payments.fetch(razorpay_payment_id);

    // validate signature
    const body = `${razorpay_order_id}|${razorpay_payment_id}`;
    const expectedSignature = crypto
      .createHmac("sha256", SECRET)
      .update(body)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: "Invalid signature",
      });
    }

    const mongoSession = await mongoose.startSession();

    let responsePayload;

    await mongoSession.withTransaction(async () => {
      const admission = await AdmissionRequests.findOne(
        { "payment.razorpay.orderId": razorpay_order_id },
        null,
        { session: mongoSession },
      );

      if (!admission) {
        throw new Error("Form not found");
      }

      if (admission.feesStatus === "FAILED") {
        throw new Error("Payment Already Failed");
      }
      if (
        admission.feesStatus === "PAID" &&
        admission.payment?.razorpay?.paymentId === razorpay_payment_id
      ) {
        // idempotent return
        responsePayload = {
          success: true,
          message: "Payment Confirmed",
          payId: razorpay_payment_id,
          date: parseDate(new Date()),
          mode: admission.payment.mode,
          receipt: admission.payment.receiptNumber,
          isPrintable: true,
          fn: admission.formNumber,
          RAZORPAY_PAYMENT,
        };
        return;
      }

      // Another payment already marked the form paid
      if (
        admission.feesStatus === "PAID" &&
        admission.payment?.razorpay?.paymentId !== razorpay_payment_id
      ) {
        throw new Error("Form already paid by another payment");
      }

      // validate amount
      const amountInRupees = RAZORPAY_PAYMENT.amount / 100;
      if (Number(amountInRupees) !== Number(sessionConfig.totalFees.formFee)) {
        throw new Error("Amount mismatch");
      }

      if (RAZORPAY_PAYMENT.status !== "captured") {
        throw new Error("Payment not captured");
      }

      // Ensure receipt exists only once
      // if (!admission?.payment?.receiptNumber) {
      // const counterDoc =
      //   await AdmisisonFormPaymentReceiptCounter.findOneAndUpdate(
      //     {},
      //     { $inc: { counter: 1 } },
      //     { new: true, upsert: true, session: mongoSession }
      //   );
      let RECEIPT_NUMBER = ``;
      const course = (admission.course || "").toLowerCase();

      try {
        RECEIPT_NUMBER = await generateReceiptNumberByCourseName(
          course,
          mongoSession,
        );
      } catch (error) {
        throw new Error("Internal server error");
      }
      await new ReceiptManager({
        formNumber: admission?.formNumber || "N/A",
        formType: "admission",
        receiptNumber: RECEIPT_NUMBER,
        generatedFor: "for confirming Admission online payment",
        generatedIn: "Verify Admission Payment Controller online",
        generatedAt: parseDate(new Date()),
        notes: "NA",
      }).save({ session: mongoSession });

      admission.payment.receiptNumber = RECEIPT_NUMBER;
      // }

      const METHOD = RAZORPAY_PAYMENT.method.toUpperCase();

      const TAXABLE_VALUE = Number((amountInRupees / 1.18).toFixed(2));
      const TOTAL_GST = Number((amountInRupees - TAXABLE_VALUE).toFixed(2));
      const CGST = Number((TOTAL_GST / 2).toFixed(2));
      const SGST = Number((TOTAL_GST / 2).toFixed(2));

      admission.feesStatus = "PAID";
      admission.payment.mode = `ONLINE/${METHOD}`;
      admission.payment.amount = Number(amountInRupees.toFixed(2));
      admission.payment.razorpay = {
        ...admission.payment.razorpay,
        orderId: razorpay_order_id,
        paymentId: razorpay_payment_id,
        signature: razorpay_signature,
        rzp_status: "captured",
      };
      admission.payment.GST_INFO = {
        CGST,
        SGST,
        TAXABLE_VALUE,
        TOTAL_AMT_BF_TAX: TAXABLE_VALUE,
      };
      admission.payment.UTR =
        RAZORPAY_PAYMENT.acquirer_data?.upi_transaction_id ??
        RAZORPAY_PAYMENT.acquirer_data?.bank_transaction_id ??
        RAZORPAY_PAYMENT.acquirer_data?.rrn ??
        "";

      await admission.save({ session: mongoSession });

      responsePayload = {
        success: true,
        message: "Payment processed",
        payId: razorpay_payment_id,
        date: parseDate(new Date()),
        mode: `ONLINE/${METHOD}`,
        receipt: admission.payment.receiptNumber,
        isPrintable: true,
        fn: admission.formNumber,
        RAZORPAY_PAYMENT,
      };
    });

    mongoSession.endSession();

    return res.status(200).json(responsePayload);
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: error.message || "Payment verification failed",
    });
  }
};

exports.verifyFeesPayment = async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, rollNo } =
    req.body;

  if (
    !razorpay_order_id ||
    !razorpay_payment_id ||
    !razorpay_signature ||
    !rollNo
  ) {
    return res.status(400).json({
      success: false,
      message: "Missing required fields",
    });
  }

  try {
    /* ============================================================
       1. Load order record (pre-check)
       ============================================================ */
    const preRecord = await OnlinePaymentStatusHandler.findOne({
      orderId: razorpay_order_id,
    });

    if (!preRecord) {
      return res.status(400).json({
        success: false,
        message: "Order record not found",
      });
    }

    if (
      preRecord.paymentStatus === "PAID" ||
      preRecord.paymentStatus === "FAILED"
    ) {
      const FEES_PRECESSED = await Fee.findOne({ studentRollNo: rollNo });
      return res.status(200).json({
        success: true,
        message: "Payment already processed",
        updatedFees: FEES_PRECESSED,
      });
    }

    if (String(preRecord.rollNumber) !== String(rollNo)) {
      return res.status(400).json({
        success: false,
        message: "Order not associated with this roll number",
      });
    }

    /* ============================================================
       2. Razorpay validation
       ============================================================ */
    const SETTINGS = await Settings.findOne();
    if (
      !SETTINGS?.razorpay?.key ||
      !SETTINGS?.razorpay?.secret?.cipherTextB64
    ) {
      return res.status(500).json({
        success: false,
        message: "Razorpay configuration missing",
      });
    }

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

    if (
      !RZP_PAYMENT ||
      RZP_PAYMENT.order_id !== razorpay_order_id ||
      RZP_PAYMENT.status !== "captured"
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment not captured or invalid",
      });
    }

    /* ============================================================
       3. Signature verification
       ============================================================ */
    const sigBody = `${razorpay_order_id}|${razorpay_payment_id}`;
    const expectedSignature = crypto
      .createHmac("sha256", SECRET)
      .update(sigBody)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: "Invalid signature",
      });
    }

    /* ============================================================
       4. Amount validation (INTEGER SAFE)
       ============================================================ */
    const amountPaise = Number(RZP_PAYMENT.amount);
    if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment amount",
      });
    }

    const expectedPaise = Math.round(Number(preRecord.amount) * 100);

    if (expectedPaise !== amountPaise) {
      return res.status(400).json({
        success: false,
        message: "Amount mismatch",
      });
    }

    const amountRupees = amountPaise / 100;

    const UTR =
      RZP_PAYMENT.acquirer_data?.upi_transaction_id ??
      RZP_PAYMENT.acquirer_data?.bank_transaction_id ??
      RZP_PAYMENT.acquirer_data?.rrn ??
      "";

    /* ============================================================
       5. Transaction
       ============================================================ */
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      const txRecord = await OnlinePaymentStatusHandler.findOne(
        { orderId: razorpay_order_id },
        null,
        { session },
      );

      if (!txRecord) {
        throw new Error("Payment record missing in transaction");
      }

      if (
        txRecord.paymentStatus === "PAID" ||
        txRecord.paymentStatus === "FAILED"
      ) {
        await session.commitTransaction();
        session.endSession();
        return res.status(200).json({
          success: true,
          message: "Payment already processed",
        });
      }

      const FEES = await Fee.findOne({ studentRollNo: rollNo }, null, {
        session,
      });

      if (!FEES) {
        throw new Error("Fees record not found");
      }

      if (FEES.submissions.some((s) => s.paymentId === razorpay_payment_id)) {
        await session.commitTransaction();
        session.endSession();
        return res.status(200).json({
          success: true,
          message: "Payment already applied",
          updatedFees: FEES,
        });
      }

      const counterDoc =
        await AdmisisonFormPaymentReceiptCounter.findOneAndUpdate(
          {},
          { $inc: { counter: 1 } },
          { new: true, upsert: true, session },
        );

      const RECEIPT = `CWN/${counterDoc.counter}`;

      const TAXABLE_VALUE = Number((amountRupees / 1.18).toFixed(2));
      const TOTAL_GST = Number((amountRupees - TAXABLE_VALUE).toFixed(2));
      const CGST = TOTAL_GST / 2;
      const SGST = TOTAL_GST / 2;

      FEES.submissions.push({
        amount: amountRupees,
        mode: `ONLINE/${(RZP_PAYMENT.method || "UNKNOWN").toUpperCase()}`,
        dateOfReceipt: parseDate(new Date()),
        receiptNumber: RECEIPT,
        UTR,
        orderId: razorpay_order_id,
        paymentId: razorpay_payment_id,
        signature: razorpay_signature,
        GST_INFO: {
          CGST,
          SGST,
          TAXABLE_VALUE,
          TOTAL_AMT_BF_TAX: TAXABLE_VALUE,
        },
        razorpay: {
          orderId: razorpay_order_id,
          paymentId: razorpay_payment_id,
          rzp_status: "captured",
        },
      });

      FEES.paidAmount = Number((FEES.paidAmount + amountRupees).toFixed(2));
      FEES.pendingAmount = Number(
        (FEES.finalFees - FEES.paidAmount).toFixed(2),
      );
      FEES.status =
        FEES.pendingAmount === 0
          ? "PAID"
          : FEES.paidAmount === 0
            ? "UNPAID"
            : "PARTIAL";

      await FEES.save({ session });

      txRecord.paymentStatus = "PAID";
      txRecord.rzp_status = "captured";
      txRecord.paymentId = razorpay_payment_id;
      txRecord.signature = razorpay_signature;
      txRecord.UTR = UTR;

      await txRecord.save({ session });

      await ReceiptManager.create(
        [
          {
            formNumber: rollNo,
            formType: "Fee Installment",
            receiptNumber: RECEIPT,
            generatedFor: "Online fee payment",
            generatedIn: "verifyFeesPayment",
            generatedAt: parseDate(new Date()),
          },
        ],
        { session },
      );

      await session.commitTransaction();
      session.endSession();

      return res.status(200).json({
        success: true,
        receipt: RECEIPT,
        updatedFees: FEES,
        isPrintable: true,
      });
    } catch (txErr) {
      await session.abortTransaction();
      session.endSession();
      throw txErr;
    }
  } catch (err) {
    console.error("verifyFeesPayment error:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to verify fees payment",
    });
  }
};

exports.createPaymentRequestForFessSubmission = async (req, res) => {
  try {
    const { amount, currency, rollNumber } = req.body;
    // console.log({ formNumber });

    if (amount === 0) {
      return res.status(400).json({ message: "Amount is 0" });
    }

    if (!rollNumber) {
      return res.status(400).json({ message: "Roll number is required" });
    }

    // get the counter for the form receipt
    const STUDENT = await Student.findOne({ rollNo: rollNumber });

    if (!STUDENT) {
      return res.status(400).json({
        success: false,
        message: `no student foud with this roll number`,
      });
    }

    const SETTINGS = await Settings.findOne();
    // const SESSION = await SessionDatabaseManager.findOne();

    // Getting the razorpay secret
    const SECRET = decryptTextSecret(
      SETTINGS.razorpay.secret.cipherTextB64,
      SETTINGS.razorpay.secret.ivB64,
      SETTINGS.razorpay.secret.tagB64,
    );

    // validate the secret
    if (!SETTINGS?.razorpay?.key || !SECRET) {
      return res.status(400).json({
        success: false,
        message: `Razorpay key/secret not found`,
      });
    }

    // 🧾 Step 1: Create Razorpay instance
    const razorpay = new Razorpay({
      key_id: SETTINGS.razorpay.key,
      key_secret: SECRET,
    });

    // if not exists then  create one
    // const counterDoc =
    //   await AdmisisonFormPaymentReceiptCounter.findOneAndUpdate(
    //     {},
    //     { $inc: { counter: 1 } },
    //     { new: true, upsert: true, setDefaultsOnInsert: true }
    //   );

    // const RECEIPT_NUMBER = `CWN/${counterDoc.counter}`;
    // create razorpay order object
    const options = {
      amount: amount * 100, // Razorpay expects amount in paise
      currency: currency || "INR",
      description: "Fee Payment",
      payment_capture: 1,
      notes: {
        amt: amount,
        cid: STUDENT?.batch,
        ctype: STUDENT?.course,
        email: STUDENT?.email ?? "NA",
        firstname: STUDENT?.name ?? "NA",
        origin: "cwkotaoffline",
        pcode: "",
        phone: STUDENT?.mobileNumber,
        productinfo: `${STUDENT?.course} Fee Payment`,
        state: "Rajasthan",
        type: "cwkotaoffline",
        udf1: "",
        udf2: "",
        udf3: "",
        udf4: "razorpay",
        udf5: `${STUDENT?.course} Fee Payment,Rajasthan`,
        uid: STUDENT?.rollNo,
        course: STUDENT.course,
      },
    };

    // call the create function of the razorpay to create order
    const order = await razorpay.orders.create(options);
    await OnlinePaymentStatusHandler.create([
      {
        amount: amount,
        rollNumber: rollNumber,
        receiptNumber: "",
        UTR: "",
        orderId: order.id,
        paymentId: "",
        signature: "",
        paymentStatus: "PENDING_CONFIRMATION",
        rzp_status: "",
      },
    ]);

    return res.status(200).json({
      orderId: order.id,
      amount: order.amount / 100,
      currency: order.currency,
      date: parseDate(new Date()),
    });
  } catch (error) {
    console.log(error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong: unable to create payment request",
      error: error?.message || undefined,
    });
  }
};

exports.createQrCodeForPayment = async (req, res) => {
  try {
    const { rollNo, amount, email, remark } = req.body;

    const ROLL_NUMBER = parseInt(rollNo);
    const AMOUNT = parseInt(amount);
    if (isNaN(ROLL_NUMBER) || isNaN(AMOUNT)) {
      return res.status(400).json({
        success: false,
        message: `invalid roll number`,
      });
    }

    const USER = await User.findOne({ email });

    if (!USER) {
      return res.status(400).json({
        success: false,
        message: `User Not Exists With This Mail`,
      });
    }

    let [FEE_DETAILS, STUDENT] = await Promise.all([
      Fee.findOne({ studentRollNo: ROLL_NUMBER }),
      Student.findOne({ rollNo: ROLL_NUMBER }),
    ]);

    if (!STUDENT) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    if (!FEE_DETAILS) {
      return res.status(404).json({
        success: false,
        message: `Fee Details not found`,
      });
    }

    if (FEE_DETAILS.status === "PAID") {
      return res.status(400).json({
        success: false,
        message: `Fee already paid`,
      });
    }

    //  generate the qr code here
    const [SETTINGS] = await Promise.all([
      Settings.findOne(),
      // SessionDatabaseManager.findOne(),
    ]);

    // Getting the razorpay secret
    const SECRET = decryptTextSecret(
      SETTINGS.razorpay.secret.cipherTextB64,
      SETTINGS.razorpay.secret.ivB64,
      SETTINGS.razorpay.secret.tagB64,
    );

    // validate the secret
    if (!SETTINGS.razorpay?.key || !SECRET) {
      return res.status(400).json({
        success: false,
        message: `Razorpay key/secret not found`,
      });
    }

    // 🧾 Step 1: Create Razorpay instance
    const razorpay = new Razorpay({
      key_id: SETTINGS.razorpay.key,
      key_secret: SECRET,
    });

    const QR_CODE = await razorpay.qrCode.create({
      type: "upi_qr",
      name: STUDENT.name || "qr_payment",
      usage: "single_use",
      fixed_amount: true,
      payment_amount: AMOUNT * 100,
      description: "QR Fee Payment",
      // customer_id: `${STUDENT.rollNo}`,
      close_by: Math.floor(Date.now() / 1000) + 60 * 60,
      notes: {
        amt: amount,
        cid: STUDENT?.batch,
        ctype: STUDENT?.course,
        email: STUDENT?.email ?? "NA",
        firstname: STUDENT?.name ?? "NA",
        origin: "cwkotaoffline",
        pcode: "",
        phone: STUDENT?.mobileNumber,
        productinfo: `${STUDENT?.course} Fee Payment`,
        state: "Rajasthan",
        type: "cwkotaoffline",
        udf1: "",
        udf2: "",
        udf3: "",
        udf4: "razorpay",
        udf5: `${STUDENT?.course} Fee Payment,Rajasthan`,
        uid: STUDENT?.rollNo,
        course: STUDENT.course,
        remark,
        generatedFor: "Fee Payment",
        rollNo: ROLL_NUMBER,
        generatedBy: `${USER?.email}`,
      },
    });

    const QR_PAYMENT = new QRPaymentsHandler({
      amount: AMOUNT,
      rollNumber: ROLL_NUMBER,
      receiptNumber: "",
      UTR: "",
      qrId: QR_CODE.id,
      paymentId: "",
      signature: "",
      image: QR_CODE.image_url,
      remark,
      paymentStatus: "PENDING_CONFIRMATION",
      rzp_status: "",
    });

    await QR_PAYMENT.save();

    return res.status(200).json({
      success: true,
      message: "QR Generated Successfully",
      data: {
        qrId: QR_CODE.id,
        image: QR_CODE.image_url, // direct QR image URL
        status: QR_CODE.status,
        expires_at: QR_CODE.close_by,
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! generating QR code ",
      error: error.message,
    });
  }
};

exports.createQrCodeForAdministrativePayment = async (req, res) => {
  try {
    const { rollNo, amount, email, chargedFor } = req.body;

    const ROLL_NUMBER = parseInt(rollNo);
    const AMOUNT = parseInt(amount);
    if (isNaN(ROLL_NUMBER) || isNaN(AMOUNT)) {
      return res.status(400).json({
        success: false,
        message: `invalid roll number`,
      });
    }
    if (!chargedFor) {
      return res.status(400).json({
        success: false,
        message: `chargedFor is required`,
      });
    }

    const USER = await User.findOne({ email });

    if (!USER) {
      return res.status(400).json({
        success: false,
        message: `User Not Exists With This Mail`,
      });
    }

    let [FEES, STUDENT] = await Promise.all([
      Fee.findOne({ studentRollNo: ROLL_NUMBER }),
      Student.findOne({ rollNo: ROLL_NUMBER }),
    ]);

    if (!STUDENT) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    //  generate the qr code here
    const [SETTINGS] = await Promise.all([
      Settings.findOne(),
      // SessionDatabaseManager.findOne(),
    ]);

    // Getting the razorpay secret
    const SECRET = decryptTextSecret(
      SETTINGS.razorpay.secret.cipherTextB64,
      SETTINGS.razorpay.secret.ivB64,
      SETTINGS.razorpay.secret.tagB64,
    );

    // validate the secret
    if (!SETTINGS.razorpay?.key || !SECRET) {
      return res.status(400).json({
        success: false,
        message: `Razorpay key/secret not found`,
      });
    }

    // 🧾 Step 1: Create Razorpay instance
    const razorpay = new Razorpay({
      key_id: SETTINGS.razorpay.key,
      key_secret: SECRET,
    });

    const COUNTER = await Counter.findOneAndUpdate(
      {
        key: "ADMIN_CHARGE_QR_COUNTER",
      },
      { $inc: { seq: 1 } },
      { new: true, upsert: true },
    );

    if (!COUNTER) {
      return res.status(400).json({
        success: false,
        message: `ADMIN_CHARGE_QR_COUNTER not found`,
      });
    }

    const QR_CODE = await razorpay.qrCode.create({
      type: "upi_qr",
      name: STUDENT.name || "qr_payment",
      usage: "single_use",
      fixed_amount: true,
      payment_amount: AMOUNT * 100,
      description: "Admin Charges Payment",
      // customer_id: `${STUDENT.rollNo}`,
      close_by: Math.floor(Date.now() / 1000) + 60 * 60,
      notes: {
        amt: amount,
        cid: STUDENT?.batch,
        ctype: STUDENT?.course,
        email: STUDENT?.email ?? "NA",
        firstname: STUDENT?.name ?? "NA",
        origin: "cwkotaoffline",
        pcode: "",
        phone: STUDENT?.mobileNumber,
        productinfo: `${chargedFor}`,
        state: "Rajasthan",
        type: "cwkotaoffline",
        udf1: "",
        udf2: "",
        udf3: "",
        udf4: "razorpay",
        udf5: `${chargedFor},Rajasthan`,
        uid: STUDENT?.rollNo,
        course: STUDENT.course,

        generatedFor: "Admin Charges Payment",
        qrCodeNumber: COUNTER.seq,
        rollNo: ROLL_NUMBER,
        mobileNumber: STUDENT?.mobileNumber || "N/A",
        generatedBy: `${USER?.email}`,
      },
    });
    const date = new Date();
    const QR_PAYMENT = new AdministrativeCharges({
      rollNo: ROLL_NUMBER,
      qrCodeNumber: COUNTER.seq,
      name: STUDENT.name || "qr_payment",
      mobileNumber: STUDENT.mobileNumber || "N/A",
      course: STUDENT.course || "N/A",
      address: STUDENT.currentAddress || "N/A",
      chargedFor,
      qrUsed: "",
      paymentStatus: "PENDING_CONFIRMATION",
      payment: {
        amount: 0,
        mode: "ONLINE",
        dateOfReceipt: date,
        receiptNumber: "",
        UTR: "",
        GST_INFO: {
          CGST: 0,
          SGST: 0,
          IGST: 0,
          TAXABLE_VALUE: 0,
          TOTAL_AMT_BF_TAX: 0,
        },
        razorpay: {
          orderId: QR_CODE.id,
          paymentId: "",
          signature: "",
          rzp_status: "",
        },
      },
    });

    const QR_PAYMENT_RECORD = new QRPaymentsHandler({
      amount: AMOUNT,
      rollNumber: STUDENT?.rollNo,
      receiptNumber: "",
      UTR: "",
      qrId: QR_CODE.id,
      paymentId: "",
      signature: "",
      image: QR_CODE.image_url,
      remark: "QR Fee Payment",
      paymentStatus: "PENDING_CONFIRMATION",
      rzp_status: "",
    });

    // await Promise.all([
    await QR_PAYMENT.save();
    await QR_PAYMENT_RECORD.save();
    // QR_PAYMENT.save(),
    // ]);
    // await QR_PAYMENT.save();
    // await QR_PAYMENT_RECORD.save();

    // await QR_PAYMENT.save();

    return res.status(200).json({
      success: true,
      message: "QR Generated Successfully",
      data: {
        qrId: QR_CODE.id,
        image: QR_CODE.image_url, // direct QR image URL
        status: QR_CODE.status,
        expires_at: QR_CODE.close_by,
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! generating QR code ",
      error: error.message,
    });
  }
};

exports.updateAdminChargesPayment = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { qrCodeNumber, email, amount, mode, UTR, chargedFor } = req.body;
    const QR_CODE_SEQ = Number(qrCodeNumber);
    // console.log(qrCodeNumber);

    const AMOUNT = Number(amount);
    if (isNaN(QR_CODE_SEQ) || isNaN(AMOUNT)) {
      throw new Error(`invalid qr code number or amount`);
    }

    if (!chargedFor) {
      throw new Error(`chargedFor is required`);
    }

    if (!email) {
      throw new Error(`email is required`);
    }

    if (!mode) {
      throw new Error(`mode is required`);
    }

    if (mode.includes("ONLINE") && !UTR) {
      throw new Error(`UTR is required`);
    }

    const USER = await User.findOne({ email }).session(session);

    if (!USER) {
      throw new Error(`User Not Exists With This Mail`);
    }

    const ADMIN_CHARGES = await AdministrativeCharges.findOne({
      qrCodeNumber: QR_CODE_SEQ,
    }).session(session);

    if (!ADMIN_CHARGES) {
      throw new Error("Admin Charges not found");
    }

    // check idempotency
    if (["PAID", "FAILED"].includes(ADMIN_CHARGES.paymentStatus)) {
      throw new Error("Payment already processed");
    }

    // let RECEIPT_NUMBER = ``;
    let RECEIPT_NUMBER = await generateReceiptNumberByCourseName(
      "cw-nts",
      "2026-2027",
      session,
    );
    if (!RECEIPT_NUMBER) {
      throw new Error("Receipt number generation failed");
    }

    const TAXABLE_VALUE = Number((AMOUNT / 1.18).toFixed(2));
    const TOTAL_GST = Number((AMOUNT - TAXABLE_VALUE).toFixed(2));
    const CGST = Number((TOTAL_GST / 2).toFixed(2));
    const SGST = Number((TOTAL_GST / 2).toFixed(2));

    const DATE_IST = new Date().toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
    });

    const METHOD = `OFFLINE/${(mode || "UNKNOWN").toUpperCase()}`;
    ADMIN_CHARGES.paymentStatus = "PAID";
    ADMIN_CHARGES.payment.amount = AMOUNT;
    ADMIN_CHARGES.payment.mode = METHOD;
    ADMIN_CHARGES.payment.chargedFor = chargedFor;
    ADMIN_CHARGES.payment.dateOfReceipt = parseDate(new Date());
    ADMIN_CHARGES.payment.receiptNumber = RECEIPT_NUMBER;
    ADMIN_CHARGES.payment.UTR = UTR ?? "";
    ADMIN_CHARGES.payment.updatedBy = email ?? "SYSTEM";
    ADMIN_CHARGES.payment.dateTimeIST = DATE_IST;
    ADMIN_CHARGES.payment.GST_INFO = {
      CGST,
      SGST,
      TAXABLE_VALUE, //: (Number(amountInRupees) - (CGST + SGST)).toFixed(2),
      TOTAL_AMT_BF_TAX: TAXABLE_VALUE, //: (Number(amountInRupees) - (CGST + SGST)).toFixed(2,),
    };
    ADMIN_CHARGES.payment.razorpay.rzp_status = "captured";

    await ADMIN_CHARGES.save({ session: session });
    await session.commitTransaction();
    return res.status(200).json({
      success: true,
      message: "Details Updated Successfully",
    });

    // const QR_PAYMENT =
  } catch (error) {
    console.log(error);
    await session.abortTransaction();
    session.endSession();
    res.status(500).json({
      success: false,
      message: "Error While! updating QR code ",
      error: error.message,
    });
  } finally {
    await session.endSession();
  }
};

exports.createPaymentForAdminChargesOffline = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { rollNo, amount, email, mode, UTR, chargedFor } = req.body;

    const ROLL_NUMBER = Number(rollNo);
    const AMOUNT = Number(amount);

    if (!Number.isFinite(ROLL_NUMBER) || !Number.isFinite(AMOUNT)) {
      throw new Error("Invalid roll number or amount");
    }
    if (!chargedFor) throw new Error("chargedFor is required");

    if (!mode) throw new Error("Mode is required");
    if (mode.includes("ONLINE") && !UTR) throw new Error("UTR is required");

    const USER = await User.findOne({ email }).session(session);
    // console.log(email);
    const DATE_IST = new Date().toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
    });

    if (!USER) throw new Error("User not found");

    const STUDENT = await Student.findOne({ rollNo: ROLL_NUMBER }).session(
      session,
    );
    if (!STUDENT) throw new Error("Student not found");

    const RECEIPT_NUMBER = await generateReceiptNumberByCourseName(
      "cw-nts",
      "2026-2027",
      session,
    );

    // console.log(RECEIPT_NUMBER);

    if (!RECEIPT_NUMBER) throw new Error("Receipt generation failed");

    const COUNTER = await Counter.findOneAndUpdate(
      { key: "ADMIN_CHARGE_QR_COUNTER" },
      { $inc: { seq: 1 } },
      { new: true, upsert: true, session },
    );

    const TAXABLE_VALUE = Number((AMOUNT / 1.18).toFixed(2));
    const TOTAL_GST = Number((AMOUNT - TAXABLE_VALUE).toFixed(2));
    const CGST = Number((TOTAL_GST / 2).toFixed(2));
    const SGST = Number((TOTAL_GST / 2).toFixed(2));

    const QR_PAYMENT = new AdministrativeCharges({
      rollNo: ROLL_NUMBER,
      qrCodeNumber: COUNTER.seq,
      name: STUDENT.name,
      mobileNumber: STUDENT.mobileNumber || "N/A",
      course: STUDENT.course || "N/A",
      address: STUDENT.currentAddress || "N/A",
      chargedFor,
      paymentStatus: "PAID",
      dateAndTimeIST: DATE_IST,
      payment: {
        amount: AMOUNT,
        mode: mode ?? "OFFLINE",
        dateOfReceipt: new Date(),
        receiptNumber: RECEIPT_NUMBER,
        updatedBy: email,
        UTR: UTR ?? "",
        GST_INFO: {
          CGST,
          SGST,
          TAXABLE_VALUE,
          TOTAL_AMT_BF_TAX: TAXABLE_VALUE,
        },
      },
    });

    await QR_PAYMENT.save({ session });
    await session.commitTransaction();

    return res.status(200).json({
      success: true,
      message: "Offline admin charge payment created",
    });
  } catch (error) {
    await session.abortTransaction();
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  } finally {
    session.endSession();
  }
};

exports.getAdminChargesPaginated = async (req, res) => {
  try {
    const { page = 1, limit = 10, rollNo, startDate, endDate } = req.query;

    const PAGE = Math.max(Number(page), 1);
    const LIMIT = Math.min(Math.max(Number(limit), 1), 100);
    const SKIP = (PAGE - 1) * LIMIT;

    const filter = {};

    // Optional roll number filter
    if (rollNo) {
      const ROLL_NO = Number(rollNo);
      if (!Number.isFinite(ROLL_NO)) {
        return res.status(400).json({
          success: false,
          message: "Invalid roll number",
        });
      }
      filter.rollNo = ROLL_NO;
    }

    // Optional date range filter
    if (startDate || endDate) {
      filter.createdAt = {};

      if (startDate) {
        const START = new Date(startDate);
        START.setHours(0, 0, 0, 0);
        filter.createdAt.$gte = START;
      }

      if (endDate) {
        const END = new Date(endDate);
        END.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = END;
      }
    }

    const [data, total] = await Promise.all([
      AdministrativeCharges.find(filter)
        .sort({ createdAt: -1 })
        .skip(SKIP)
        .limit(LIMIT)
        .lean(),

      AdministrativeCharges.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      meta: {
        page: PAGE,
        limit: LIMIT,
        totalRecords: total,
        totalPages: Math.ceil(total / LIMIT),
      },
      data,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch admin charges",
      error: error.message,
    });
  }
};

exports.exportAdminChargesExcel = async (req, res) => {
  try {
    const { startDate, endDate, status } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: "startDate and endDate are required",
      });
    }

    const START = new Date(startDate);
    const END = new Date(endDate);

    if (Number.isNaN(START.getTime()) || Number.isNaN(END.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid date format",
      });
    }

    if (START > END) {
      return res.status(400).json({
        success: false,
        message: "startDate cannot be after endDate",
      });
    }

    START.setHours(0, 0, 0, 0);
    END.setHours(23, 59, 59, 999);

    const filter = {
      createdAt: {
        $gte: START,
        $lte: END,
      },
    };

    if (status) {
      filter.paymentStatus = String(status).toUpperCase();
    }

    const records = await AdministrativeCharges.find(filter)
      .sort({ createdAt: -1 })
      .lean();

    if (!records.length) {
      return res.status(404).json({
        success: false,
        message: "No records found for given date range",
      });
    }

    const formatDateIST = (value) => {
      if (!value) return "";
      const dt = new Date(value);
      return Number.isNaN(dt.getTime())
        ? ""
        : dt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
    };

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Admin Charges");

    // ✅ Column Definitions
    worksheet.columns = [
      { header: "QR Code #", key: "qrCodeNumber", width: 14 },
      { header: "Roll No", key: "rollNo", width: 12 },
      { header: "Name", key: "name", width: 25 },
      { header: "Mobile", key: "mobileNumber", width: 18 },
      { header: "Charged For", key: "chargedFor", width: 22 },
      { header: "Payment Status", key: "paymentStatus", width: 18 },
      { header: "Amount", key: "amount", width: 14 },
      { header: "Mode", key: "mode", width: 16 },
      { header: "Receipt No", key: "receiptNumber", width: 20 },
      { header: "UTR", key: "UTR", width: 24 },
      { header: "Receipt Date (IST)", key: "dateOfReceipt", width: 22 },
      { header: "Created At (IST)", key: "createdAt", width: 22 },
    ];

    // ✅ Add rows
    records.forEach((doc) => {
      worksheet.addRow({
        qrCodeNumber: doc.qrCodeNumber,
        rollNo: doc.rollNo,
        name: doc.name,
        mobileNumber: doc.mobileNumber,
        chargedFor: doc.chargedFor || "",
        paymentStatus: doc.paymentStatus,
        amount: doc.payment?.amount ?? "",
        mode: doc.payment?.mode ?? "",
        receiptNumber: doc.payment?.receiptNumber ?? "",
        UTR: doc.payment?.UTR ?? "",
        dateOfReceipt: formatDateIST(doc.payment?.dateOfReceipt),
        createdAt: formatDateIST(doc.createdAt),
      });
    });

    // Header styling
    worksheet.getRow(1).font = { bold: true };

    const safeStart = START.toISOString().split("T")[0];
    const safeEnd = END.toISOString().split("T")[0];

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=Admin_Charges_${safeStart}_to_${safeEnd}.xlsx`,
    );

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Failed to export admin charges",
      error: error.message,
    });
  }
};

/**
 * 📄 Export Payment Details to Excel
 * Fetches fee records with receipt format: sessionYear/AC/receiptNumber
 * Date range filtering on createdAt field
 *
 * @route GET /api/payments/export-ac-receipts
 * @query startDate - Start date (YYYY-MM-DD format)
 * @query endDate - End date (YYYY-MM-DD format)
 * @returns Excel file download
 */
exports.exportReceiptPayments = async (req, res) => {
  try {
    const { startDate, endDate, type } = req.query;

    /* ───────────────────────
       1. Validate inputs
    ─────────────────────── */
    if (!startDate || !endDate || !type) {
      return res.status(400).json({
        success: false,
        message: "startDate, endDate and type (AC | SM) are required",
      });
    }

    if (!["AC", "SM"].includes(type.toUpperCase())) {
      return res.status(400).json({
        success: false,
        message: "Invalid type. Allowed values: AC or SM",
      });
    }

    const RECEIPT_TYPE = type.toUpperCase();

    const START = new Date(startDate);
    const END = new Date(endDate);
    END.setHours(23, 59, 59, 999);

    if (isNaN(START.getTime()) || isNaN(END.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid date format. Use YYYY-MM-DD",
      });
    }

    if (START > END) {
      return res.status(400).json({
        success: false,
        message: "startDate cannot be after endDate",
      });
    }

    /* ───────────────────────
       2. Build receipt regex dynamically
       Format: sessionYear/{AC|SM}/number
    ─────────────────────── */
    const RECEIPT_REGEX = new RegExp(`^.+\\/${RECEIPT_TYPE}\\/.+$`, "i");

    const feeRecords = await Fee.find({
      // createdAt: { $gte: START, $lte: END },
      submissions: {
        $elemMatch: {
          receiptNumber: { $regex: RECEIPT_REGEX },
          dateOfReceipt: { $gte: START, $lte: END },
        },
      },
    }).lean();

    // AC receipts can also exist in AdministrativeCharges collection.
    const adminChargeRecords =
      RECEIPT_TYPE === "AC"
        ? await AdministrativeCharges.find({
            createdAt: { $gte: START, $lte: END },
            "payment.receiptNumber": { $regex: RECEIPT_REGEX },
          }).lean()
        : [];

    // console.log(adminChargeRecords);

    if (!feeRecords.length && !adminChargeRecords.length) {
      // console.log("bye bye");

      return res.status(404).json({
        success: false,
        message: `No ${RECEIPT_TYPE} receipt payments found`,
      });
    }

    /* ───────────────────────
       3. Fetch students
    ─────────────────────── */
    const rollNumbers = feeRecords.map((f) => f.studentRollNo).filter(Boolean);

    const students = await Student.find(
      { rollNo: { $in: rollNumbers } },
      { rollNo: 1, name: 1 },
    ).lean();

    const studentMap = new Map();
    students.forEach((s) => studentMap.set(s.rollNo, s.name));

    /* ───────────────────────
       4. Process submissions (MULTIPLE HANDLED)
    ─────────────────────── */
    const processedRecords = [];

    for (const fee of feeRecords) {
      const studentName = studentMap.get(fee.studentRollNo) || "N/A";

      for (const sub of fee.submissions || []) {
        if (!sub.receiptNumber || !RECEIPT_REGEX.test(sub.receiptNumber)) {
          continue;
        }

        const match = sub.receiptNumber.match(
          new RegExp(`^(.+)\\/${RECEIPT_TYPE}\\/(\\d+)$`, "i"),
        );
        if (!match) continue;

        processedRecords.push({
          sessionYear: match[1],
          receiptNumber: sub.receiptNumber,
          receiptSeq: Number(match[2]),

          studentName,
          rollNo: fee.studentRollNo ?? "N/A",

          dateOfReceipt: sub.dateOfReceipt || null,
          UTR: sub.UTR || "N/A",
          orderId: sub.orderId || "N/A",
          paymentId: sub.paymentId || "N/A",
          mode: sub.mode || "N/A",
          amount: sub.amount || 0,
          dateTimeIST: sub.dateTimeIST || "N/A",

          finalFees: fee.finalFees || 0,
          status: fee.status || "N/A",
          paidAmount: fee.paidAmount || 0,
          pendingAmount: fee.pendingAmount || 0,
          CGST: sub?.GST_INFO?.CGST || 0,
          SGST: sub?.GST_INFO?.SGST || 0,
          IGST: sub?.GST_INFO?.IGST || 0,
          TAXABLE_VALUE: sub?.GST_INFO?.TAXABLE_VALUE || 0,
        });
      }
    }

    for (const admin of adminChargeRecords) {
      const receipt = admin?.payment?.receiptNumber;
      if (!receipt || !RECEIPT_REGEX.test(receipt)) {
        continue;
      }

      const match = receipt.match(
        new RegExp(`^(.+)\\/${RECEIPT_TYPE}\\/(\\d+)$`, "i"),
      );
      if (!match) continue;

      processedRecords.push({
        sessionYear: match[1],
        receiptNumber: receipt,
        receiptSeq: Number(match[2]),

        studentName: admin.name || "N/A",
        rollNo: admin.rollNo ?? "N/A",

        dateOfReceipt: admin?.payment?.dateOfReceipt || null,
        UTR: admin?.payment?.UTR || "N/A",
        orderId:
          admin?.payment?.razorpay?.orderId || admin?.payment?.orderId || "N/A",
        paymentId:
          admin?.payment?.razorpay?.paymentId ||
          admin?.payment?.paymentId ||
          "N/A",
        mode: admin?.payment?.mode || "N/A",
        amount: admin?.payment?.amount || 0,
        dateTimeIST: admin?.dateAndTimeIST || "N/A",

        finalFees: 0,
        status: admin?.paymentStatus || "N/A",
        paidAmount: admin?.payment?.amount || 0,
        pendingAmount: 0,
        CGST: admin?.payment?.GST_INFO?.CGST || 0,
        SGST: admin?.payment?.GST_INFO?.SGST || 0,
        IGST: admin?.payment?.GST_INFO?.IGST || 0,
        TAXABLE_VALUE: admin?.payment?.GST_INFO?.TAXABLE_VALUE || 0,
      });
    }

    if (!processedRecords.length) {
      return res.status(404).json({
        success: false,
        message: `No valid ${RECEIPT_TYPE} receipt submissions found`,
      });
    }

    /* ───────────────────────
       5. Sort by receipt number (numeric)
    ─────────────────────── */
    processedRecords.sort((a, b) => a.receiptSeq - b.receiptSeq);

    /* ───────────────────────
       6. Create Excel
    ─────────────────────── */
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet(`${RECEIPT_TYPE} Receipts`);

    worksheet.columns = [
      { header: "Session Year", key: "sessionYear", width: 15 },
      { header: "Receipt Number", key: "receiptNumber", width: 25 },
      { header: "Student Name", key: "studentName", width: 30 },
      { header: "Roll No", key: "rollNo", width: 12 },
      { header: "Date of Receipt", key: "dateOfReceipt", width: 18 },
      { header: "UTR", key: "UTR", width: 20 },
      { header: "Order ID", key: "orderId", width: 25 },
      { header: "Payment ID", key: "paymentId", width: 25 },
      { header: "Payment Mode", key: "mode", width: 15 },
      { header: "Amount", key: "amount", width: 14 },
      { header: "Date Time IST", key: "dateTimeIST", width: 22 },
      { header: "Final Fees", key: "finalFees", width: 14 },
      { header: "Status", key: "status", width: 12 },
      { header: "Paid Amount", key: "paidAmount", width: 14 },
      { header: "Pending Amount", key: "pendingAmount", width: 14 },
      { header: "CGST", key: "CGST", width: 16 },
      { header: "SGST", key: "SGST", width: 16 },
      { header: "IGST", key: "IGST", width: 16 },
      { header: "TAXABLE VALUE", key: "TAXABLE_VALUE", width: 16 },
    ];

    processedRecords.forEach((r) => {
      worksheet.addRow({
        ...r,
        dateOfReceipt: new Date(r.dateOfReceipt),
      });
    });

    worksheet.getRow(1).font = { bold: true };
    worksheet.views = [{ state: "frozen", ySplit: 1 }];
    worksheet.autoFilter = { from: "A1", to: "O1" };

    worksheet.getColumn("amount").numFmt = "₹#,##0.00";
    worksheet.getColumn("paidAmount").numFmt = "₹#,##0.00";
    worksheet.getColumn("pendingAmount").numFmt = "₹#,##0.00";

    /* ───────────────────────
       7. Send response
    ─────────────────────── */
    const filename = `${RECEIPT_TYPE}_Receipt_Payments_${startDate}_to_${endDate}.xlsx`;

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error("Export Receipt Payments Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to export receipt payments",
      error: error.message,
    });
  }
};

// ✅ Helper function to format dates in IST
function formatDateIST(date) {
  if (!date) return "N/A";

  try {
    const d = new Date(date);
    if (isNaN(d)) return "N/A";

    // Convert to IST (UTC+5:30)
    const istOffset = 5.5 * 60 * 60 * 1000;
    const istDate = new Date(d.getTime() + istOffset);

    return istDate.toISOString().replace("T", " ").substring(0, 19);
  } catch (error) {
    return "N/A";
  }
}

exports.createQRForAdmissionFormPayment = async (req, res) => {
  try {
    const {
      amount,
      currency,
      mobileNumber,
      sessionYear,
      formData,
      formNumber,
    } = req.body;

    const [SETTINGS, SESSION] = await Promise.all([
      Settings.findOne(),
      SessionDatabaseManager.findOne(),
    ]);

    const SECRET = decryptTextSecret(
      SETTINGS.razorpay.secret.cipherTextB64,
      SETTINGS.razorpay.secret.ivB64,
      SETTINGS.razorpay.secret.tagB64,
    );

    if (!SETTINGS.razorpay?.key || !SECRET) {
      throw new Error("Razorpay key/secret not found");
    }

    const razorpay = new Razorpay({
      key_id: SETTINGS.razorpay.key,
      key_secret: SECRET,
    });

    // Validate amount
    if (Number(amount) !== Number(SESSION.totalFees.formFee)) {
      throw new Error("Invalid payment request!! Amount not match");
    }

    // console.log(formNumber);

    // 🔎 Check if form already exists
    let isFormExists = null;

    if (formNumber !== null && formNumber !== undefined) {
      isFormExists = await AdmissionRequests.findOne({
        formNumber,
      });
    }

    // form is already exists and generate a new qr code
    if (isFormExists) {
      if (
        ["captured"].includes(isFormExists?.payment?.razorpay?.rzp_status) ||
        isFormExists.feesStatus === "PAID"
      ) {
        throw new Error("Payment already processed");
      }

      const QR_CODE = await razorpay.qrCode.create({
        type: "upi_qr",
        name: isFormExists?.name || "qr_payment",
        usage: "single_use",
        fixed_amount: true,
        payment_amount: amount * 100,
        description: "QR Admission Fee Payment",
        // customer_id: `${STUDENT.rollNo}`,
        close_by: Math.floor(Date.now() / 1000) + 60 * 60,
        notes: {
          amt: amount,
          cid: isFormExists?.formNumber,
          ctype: isFormExists?.course,
          email: isFormExists?.email ?? "NA",
          firstname: isFormExists?.name ?? "NA",
          origin: "cwkotaoffline",
          pcode: "",
          phone: isFormExists?.mobileNumber,
          productinfo: `${isFormExists?.course} Admission Fee Payment`,
          state: isFormExists?.state || "Rajasthan",
          type: "cwkotaoffline",
          udf1: "",
          udf2: "",
          udf3: "",
          udf4: "razorpay",
          udf5: `${isFormExists?.formNumber} Fee Payment,Rajasthan`,
          uid: isFormExists?.course,
          course: isFormExists?.course,
          rollNo: isFormExists?.formNumber,
          formNumber: isFormExists?.formNumber,
          // remark,
          generatedFor: "Form Fees",
          generatedBy: `System`,
        },
      });

      const QR_PAYMENT = new QRPaymentsHandler({
        amount: amount,
        rollNumber: isFormExists?.formNumber ?? 0,
        receiptNumber: "",
        UTR: "",
        qrId: QR_CODE.id,
        paymentId: "",
        signature: "",
        image: QR_CODE.image_url,
        remark,
        paymentStatus: "PENDING_CONFIRMATION",
        rzp_status: "",
      });

      await QR_PAYMENT.save();

      // isFormExists.payment.orderId = order.id;
      // isFormExists.payment.receiptNumber = "";

      await isFormExists.save();

      // await session.commitTransaction();
      return res.status(200).json({
        success: true,
        message: "QR Generated Successfully",
        data: {
          qrId: QR_CODE.id,
          image: QR_CODE.image_url, // direct QR image URL
          status: QR_CODE.status,
          expires_at: QR_CODE.close_by,
          formNumber: isFormExists?.formNumber,
        },
      });
    } else {
      // check mobileNumber is already exists for the same sessionYear ?
      // const isNumberAleadyUsed = await AdmissionRequests.findOne({
      //   mobileNumber,
      //   sessionYear,
      // });

      // if (isNumberAleadyUsed) {
      //   throw new Error("Mobile Number already used for this sessionYear");
      // }

      // ⚠️ Model.create must use ARRAY to accept session
      const FN = await generateFormNumber(
        formData.course,
        formData.sessionYear,
      );
      delete formData._id;
      const [ADMISSION_FORM] = await AdmissionRequests.create([
        {
          ...formData,
          formNumber: FN,
          feesStatus: "PENDING_CONFIRMATION",
          payment: {
            amount: 0,
            mode: "ONLINE",
            dateOfReceipt: parseDate(new Date()),
            receiptNumber: "",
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
              rzp_status: "PENDING_CONFIRMATION",
            },
          },
        },
      ]);

      const QR_CODE = await razorpay.qrCode.create({
        type: "upi_qr",
        name: isFormExists?.name || "qr_payment",
        usage: "single_use",
        fixed_amount: true,
        payment_amount: amount * 100,
        description: "QR Admission Fee Payment",
        // customer_id: `${STUDENT.rollNo}`,
        close_by: Math.floor(Date.now() / 1000) + 60 * 60,
        notes: {
          amt: amount,
          cid: FN,
          ctype: isFormExists?.course,
          email: isFormExists?.email ?? "NA",
          firstname: isFormExists?.name ?? "NA",
          origin: "cwkotaoffline",
          pcode: "",
          phone: isFormExists?.mobileNumber,
          productinfo: `${isFormExists?.course} Admission Fee Payment`,
          state: isFormExists?.state || "Rajasthan",
          type: "cwkotaoffline",
          udf1: "",
          udf2: "",
          udf3: "",
          udf4: "razorpay",
          udf5: `${FN} Fee Payment,Rajasthan`,
          uid: isFormExists?.course,
          course: isFormExists?.course,
          rollNo: ADMISSION_FORM?.formNumber,
          formNumber: ADMISSION_FORM?.formNumber,
          parent: ADMISSION_FORM?.parent?.parentContact ?? "",
          // remark,
          generatedFor: "Form Fees",
          generatedBy: `System`,
        },
      });

      const QR_PAYMENT = new QRPaymentsHandler({
        amount: amount,
        rollNumber: isFormExists?.formNumber ?? 0,
        receiptNumber: "",
        UTR: "",
        qrId: QR_CODE.id,
        paymentId: "",
        signature: "",
        image: QR_CODE.image_url,
        // remark,
        paymentStatus: "PENDING_CONFIRMATION",
        rzp_status: "",
      });

      await QR_PAYMENT.save();
      // await session.commitTransaction();
      return res.status(200).json({
        success: true,
        message: "QR Generated Successfully",
        data: {
          qrId: QR_CODE.id,
          image: QR_CODE.image_url, // direct QR image URL
          status: QR_CODE.status,
          expires_at: QR_CODE.close_by,
          formNumber: ADMISSION_FORM?.formNumber,
        },
      });
    }
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: error.message,
      error: error.message,
    });
  }
};

exports.verifyMyFormFeesPayment = async (req, res) => {
  try {
    const { formNumber } = req.query;

    const FORM_NUMBER = Number(formNumber);

    if (!FORM_NUMBER || isNaN(FORM_NUMBER)) {
      return res.status(400).json({
        success: false,
        message: `invalid form number`,
      });
    }

    const form = await AdmissionRequests.findOne({ formNumber: FORM_NUMBER });

    if (!form) {
      return res.status(404).json({
        success: false,
        message: "Form Not Exists",
      });
    }

    if (form.feesStatus === "PAID") {
      return res.status(200).json({
        success: true,
        message: "Payment is successfull",
        data: form.payment,
      });
    } else {
      return res.status(200).json({
        success: false,
        message: "Payment is not successfull",
        data: form.payment,
      });
    }
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Verifying Form Payment ",
      error: error.message,
    });
  }
};

exports.fetchQRIDByAmountRollNoAndDate = async (req, res) => {
  try {
    const { amount, rollNumber, date } = req.body;

    console.log(req.body);

    if (!amount || !rollNumber || !date) {
      return res.status(400).json({
        success: false,
        message: "Invalid Filter values",
      });
    }

    const AMOUNT = Number(amount);
    const ROLL_NUMBER = Number(rollNumber);

    const START_DATE = new Date(date);
    const END_DATE = new Date(date);
    START_DATE.setHours(0, 0, 0, 0);
    END_DATE.setHours(23, 59, 59, 999);

    if (isNaN(AMOUNT) || isNaN(ROLL_NUMBER)) {
      return res.status(400).json({
        success: false,
        message: `Invalid Amount/Roll No`,
      });
    }

    if (isNaN(START_DATE) || isNaN(END_DATE)) {
      res.status(400).json({
        success: false,
        message: `Invalid Date`,
      });
    }

    const QR_ID = await QRPaymentsHandler.find({
      amount: AMOUNT,
      rollNumber: ROLL_NUMBER,
      createdAt: {
        $gte: START_DATE,
        $lte: END_DATE,
      },
    });

    console.log(QR_ID);

    // if (!QR_ID || !QR_ID.qrId) {
    //   return res.status(404).json({
    //     success: false,
    //     message: "QR ID not found",
    //   });
    // }
    //  generate the qr code here
    const [SETTINGS] = await Promise.all([
      Settings.findOne(),
      // SessionDatabaseManager.findOne(),
    ]);

    // Getting the razorpay secret
    const SECRET = decryptTextSecret(
      SETTINGS.razorpay.secret.cipherTextB64,
      SETTINGS.razorpay.secret.ivB64,
      SETTINGS.razorpay.secret.tagB64,
    );

    // validate the secret
    if (!SETTINGS.razorpay?.key || !SECRET) {
      return res.status(400).json({
        success: false,
        message: `Razorpay key/secret not found`,
      });
    }

    // 🧾 Step 1: Create Razorpay instance
    const razorpay = new Razorpay({
      key_id: SETTINGS.razorpay.key,
      key_secret: SECRET,
    });

    let QR_PAYMENT_RESPONSES = [];
    // fetch payment by qrID
    const auth = Buffer.from(`${SETTINGS.razorpay?.key}:${SECRET}`).toString(
      "base64",
    );

    if (Array.isArray(QR_ID) && QR_ID.length > 0) {
      for (let QR_OBJ of QR_ID) {
        const url = `https://api.razorpay.com/v1/payments/qr_codes/${QR_OBJ?.qrId}/payments`;
        const response = await fetch(url, {
          method: "GET",
          headers: {
            Authorization: `Basic ${auth}`,
            "Content-Type": "application/json",
          },
        });
        const data = await response.json();
        // console.log(data);

        const DATA = {
          paymentDataSystem: QR_OBJ,
          paymentDataRazorpay: data,
        };
        QR_PAYMENT_RESPONSES.push(DATA);
      }
    }

    return res.status(200).json({
      success: true,
      message: "QR ID Found",
      data: QR_PAYMENT_RESPONSES,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! fetching QR Data ",
      error: error.message,
    });
  }
};

exports.fetchPaymentByPaymentID = async (req, res) => {
  try {
    const { payId } = req.params;

    // console.log(payId);

    if (!payId || !payId?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Invalid Filter values",
      });
    }
    //  generate the qr code here
    const [SETTINGS] = await Promise.all([
      Settings.findOne(),
      // SessionDatabaseManager.findOne(),
    ]);

    // Getting the razorpay secret
    const SECRET = decryptTextSecret(
      SETTINGS.razorpay.secret.cipherTextB64,
      SETTINGS.razorpay.secret.ivB64,
      SETTINGS.razorpay.secret.tagB64,
    );

    // validate the secret
    if (!SETTINGS.razorpay?.key || !SECRET) {
      return res.status(400).json({
        success: false,
        message: `Razorpay key/secret not found`,
      });
    }

    // 🧾 Step 1: Create Razorpay instance
    const razorpay = new Razorpay({
      key_id: SETTINGS.razorpay.key,
      key_secret: SECRET,
    });

    // let QR_PAYMENT_RESPONSES = [];
    // fetch payment by qrID
    const auth = Buffer.from(`${SETTINGS.razorpay?.key}:${SECRET}`).toString(
      "base64",
    );

    const url = `https://api.razorpay.com/v1/payments/${payId}`;
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
      },
    });
    const data = await response.json();
    // console.log(data);

    return res.status(200).json({
      success: true,
      message: "Payment Data Found",
      data: data,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! fetching payment Data by payment id ",
      error: error.message,
    });
  }
};

exports.fetchPaymentByOrderID = async (req, res) => {
  try {
    const { orderId } = req.params;

    // console.log(payId);

    if (!orderId || !orderId?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Invalid Filter values",
      });
    }
    //  generate the qr code here
    const [SETTINGS] = await Promise.all([
      Settings.findOne(),
      // SessionDatabaseManager.findOne(),
    ]);

    // Getting the razorpay secret
    const SECRET = decryptTextSecret(
      SETTINGS.razorpay.secret.cipherTextB64,
      SETTINGS.razorpay.secret.ivB64,
      SETTINGS.razorpay.secret.tagB64,
    );

    // validate the secret
    if (!SETTINGS.razorpay?.key || !SECRET) {
      return res.status(400).json({
        success: false,
        message: `Razorpay key/secret not found`,
      });
    }

    // 🧾 Step 1: Create Razorpay instance
    const razorpay = new Razorpay({
      key_id: SETTINGS.razorpay.key,
      key_secret: SECRET,
    });

    // let QR_PAYMENT_RESPONSES = [];
    // fetch payment by qrID
    const auth = Buffer.from(`${SETTINGS.razorpay?.key}:${SECRET}`).toString(
      "base64",
    );

    const url = `https://api.razorpay.com/v1/orders/${orderId}/payments`;
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
      },
    });
    const data = await response.json();
    // console.log(data);

    return res.status(200).json({
      success: true,
      message: "Payment Data Found",
      data: data,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! fetching payment Data by payment id ",
      error: error.message,
    });
  }
};

exports.fetchReceiptData = async (req, res) => {
  try {
    const { receiptNumber } = req.body;

    // console.log(receiptNumber);

    if (!receiptNumber || !receiptNumber?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Invalid Filter values",
      });
    }
    const RECEIPT_NUMBER = receiptNumber?.trim()?.toLowerCase();
    //  generate the qr code here
    console.log(RECEIPT_NUMBER);

    const RECEIPT = await ReceiptManager.findOne({
      receiptNumber: RECEIPT_NUMBER,
    });

    if (!RECEIPT) {
      return res.status(404).json({
        success: false,
        message: "Receipt Not Found",
      });
    }

    // const data = await response.json();
    // console.log(data);

    return res.status(200).json({
      success: true,
      message: "receipt Data Found",
      data: RECEIPT,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! fetching receipt Number data ",
      error: error.message,
    });
  }
};

exports.fetchPaymentDetailsByUTRAndDate = async (req, res) => {
  try {
    const { utr, date, status } = req.body;

    // console.log(utr, date);

    if (!utr || utr.length < 12) {
      return res.status(400).json({
        success: false,
        message: `invlid utr number`,
      });
    }

    const START_DATE = new Date(date);
    const END_DATE = new Date(date);
    START_DATE.setHours(0, 0, 0, 0);
    END_DATE.setHours(23, 59, 59, 999);

    if (isNaN(START_DATE) || isNaN(END_DATE)) {
      return res.status(400).json({
        success: false,
        message: ``,
      });
    }

    if (
      !status ||
      !["authorized", "captured", "failed"].includes(
        status?.trim()?.toLowerCase(),
      )
    ) {
      return res.status(400).json({
        success: false,
        message: `invlid message type`,
      });
    }

    // fetch the data

    const filter = {
      $or: [
        { "logObject.payment.acquirer_data.rrn": utr },
        {
          "logObject.payment.acquirer_data.bank_transaction_id": utr,
        },
        {
          "logObject.payment.acquirer_data.upi_transaction_id": utr,
        },
        {
          "logObject.payment.acquirer_data.transaction_id": utr,
        },
      ],
      "logObject.payment.status": status,
      createdAt: {
        $gte: START_DATE,
        $lte: END_DATE,
      },
    };

    // console.log(filter);

    const payment = await ImpLogs.findOne(filter);

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment not found",
      });
    }
    const PAYMENT = payment.toObject();

    return res.status(200).json({
      success: true,
      message: "Payment Fetched",
      data: PAYMENT?.logObject?.payment ?? "No Payment Found",
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! fetching payment details by UTR and Date ",
      error: error.message,
    });
  }
};

exports.fetchPaymentDetailsByAmountRollNoAndDateRange = async (req, res) => {
  try {
    const { amount, rollNumber, startDate, endDate, status } = req.body;

    if (!amount || amount === undefined) {
      return res.status(400).json({
        success: false,
        message: `invalid amount`,
      });
    }
    if (!rollNumber || rollNumber === undefined) {
      return res.status(400).json({
        success: false,
        message: `invalid rollnumber`,
      });
    }

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: `invalid dates`,
      });
    }

    const START_DATE = new Date(startDate);
    const END_DATE = new Date(endDate);
    START_DATE.setHours(0, 0, 0, 0);
    END_DATE.setHours(23, 59, 59, 999);

    if (isNaN(START_DATE) || isNaN(END_DATE)) {
      return res.status(400).json({
        success: false,
        message: `invalid dates`,
      });
    }

    if (
      !status ||
      !["authorized", "captured", "failed"].includes(
        status?.trim()?.toLowerCase(),
      )
    ) {
      return res.status(400).json({
        success: false,
        message: `invlid message type`,
      });
    }

    const filter = {
      "logObject.payment.status": status,
      "logObject.payment.notes.rollNo": rollNumber,
      "logObject.payment.notes.amt": amount,
      createdAt: {
        $gte: START_DATE,
        $lte: END_DATE,
      },
    };

    const payments = await ImpLogs.find(filter);

    if (!payments || payments.length === 0) {
      return res.status(404).json({
        success: false,
        message: "no payments found",
      });
    }

    let payment_objects = payments.map((payment) => {
      return payment?.logObject?.payment;
    });

    return res.status(200).json({
      success: true,
      message: "payment data fetched",
      data: payment_objects,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message:
        "Error While! fetching payment details by amount rollnumber and date range ",
      error: error.message,
    });
  }
};

exports.createPaymentLink = async (req, res) => {
  try {
    const { amount, rollNo, generatedBy, mobileNumber } = req.body;
    const AMOUNT = Number(amount);
    const ROLL_NO = Number(rollNo);
    const MOBILE_NUMBER = Number(mobileNumber);

    // console.log(req.body);

    if (isNaN(AMOUNT) || isNaN(ROLL_NO) || isNaN(MOBILE_NUMBER)) {
      throw new Error("Invalid Amount/Mobile Number or Roll Number");
    }

    const [SETTINGS, SESSION] = await Promise.all([
      Settings.findOne(),
      SessionDatabaseManager.findOne(),
    ]);

    const SECRET = decryptTextSecret(
      SETTINGS.razorpay.secret.cipherTextB64,
      SETTINGS.razorpay.secret.ivB64,
      SETTINGS.razorpay.secret.tagB64,
    );

    if (!SETTINGS.razorpay?.key || !SECRET) {
      throw new Error("Razorpay key/secret not found");
    }

    const razorpay = new Razorpay({
      key_id: SETTINGS.razorpay.key,
      key_secret: SECRET,
    });

    // Validate amount
    // if (Number(amount) !== Number(SESSION.totalFees.formFee)) {
    //   throw new Error("Invalid payment request!! Amount not match");
    // }

    const STUDENT = await Student.findOne({
      rollNo: ROLL_NO,
    });

    if (!STUDENT) {
      throw new Error("Student not found");
    }

    // console.log(MOBILE_NUMBER);

    const order = await razorpay.paymentLink.create({
      amount: AMOUNT * 100,
      currency: "INR",
      accept_partial: false,
      // allow_full_payment: true,
      // first_min_partial_amount: AMOUNT * 100,
      description: "fee payment link",
      customer: {
        name: STUDENT?.name ?? "N/A",
        email: STUDENT?.email ?? "N/A",
        contact: `${MOBILE_NUMBER}` || STUDENT?.mobileNumber,
      },
      notify: {
        sms: true,
        email: true,
        whatsapp: true,
      },
      reminder_enable: true,
      notes: {
        amt: amount,
        cid: "", // batch
        ctype: STUDENT?.course,
        email: STUDENT?.email ?? "NA",
        firstname: STUDENT?.name ?? "NA",
        origin: "cwkotaoffline",
        pcode: "",
        phone: STUDENT?.mobileNumber,
        productinfo: "Fees Payment Link",
        state: "Rajasthan",
        type: "cwkotaoffline",
        udf1: "",
        udf2: "",
        udf3: "",
        udf4: "razorpay",
        udf5: `Fee Payment Link,Rajasthan`,
        uid: ROLL_NO,
        course: STUDENT?.course,
        generatedFor: "fee_payment_link",
        rollNo: ROLL_NO,
        generatedBy: generatedBy ?? "na",
        description: "fee_payment_link",
      },
      callback_url: "https://www.cwneetoffline.com/home",
      callback_method: "get",
    });

    const pay_link = new PaymentLink({
      amount: AMOUNT,
      paymentLinkId: order.id,
      purpose: `${AMOUNT} FEE PAYMENT OF ROLL NO ${ROLL_NO}`,
      shortUrl: order.short_url,
      student: ROLL_NO,
    });

    await pay_link.save();

    // ⚠️ Model.create must use ARRAY to accept session

    // console.log("order", order);

    // await session.commitTransaction();

    return res.status(200).json({
      orderId: order.id,
      amount: AMOUNT,
      currency: "INR",
      isPrintable: false,
      link: order,
    });
  } catch (err) {
    // await session.abortTransaction();
    console.error("createPaymentRequest error:", err);

    return res.status(500).json({
      success: false,
      message: err.message || "Unable to create payment request",
    });
  }
};

exports.createPaymentLinkForNTSEnrollment = async (req, res) => {
  try {
    const { formNumber } = req.body;
    // const AMOUNT = Number(amount);
    const FORM_NUMBER = Number(formNumber);
    // const MOBILE_NUMBER = Number(mobileNumber);

    // console.log(req.body);

    if (isNaN(FORM_NUMBER)) {
      throw new Error("Invalid Form Number");
    }

    const [SETTINGS, SESSION, COUNTER] = await Promise.all([
      Settings.findOne(),
      SessionDatabaseManager.findOne().populate("sessionYear").lean(),
      Counter.findOne({ key: "BD_NTS" }),
    ]);

    const SECRET = decryptTextSecret(
      SETTINGS.razorpay.secret.cipherTextB64,
      SETTINGS.razorpay.secret.ivB64,
      SETTINGS.razorpay.secret.tagB64,
    );

    if (!SETTINGS.razorpay?.key || !SECRET) {
      throw new Error("Razorpay key/secret not found");
    }

    const razorpay = new Razorpay({
      key_id: SETTINGS.razorpay.key,
      key_secret: SECRET,
    });

    // Validate amount
    // if (Number(amount) !== Number(SESSION.totalFees.formFee)) {
    //   throw new Error("Invalid payment request!! Amount not match");
    // }

    const NTS_FORM = await AdmissionRequests.findOne({
      formNumber: FORM_NUMBER,
    });

    if (!NTS_FORM) {
      throw new Error("Student not found");
    }

    // fee amount
    const AMOUNT_IN_RUPEES =
      Number(SESSION?.receiptCounters?.nts?.counter ?? 0) -
      (Number(NTS_FORM?.discount?.amount ?? 0) + Number(COUNTER?.seq ?? 0));
    // console.log(SESSION?.receiptCounters?.nts?.counter);
    // console.log(NTS_FORM?.discount?.amount);
    // console.log(COUNTER.seq);
    // console.log(AMOUNT_IN_RUPEES);
    // console.log(NTS_FORM);
    const order = await razorpay.paymentLink.create({
      amount: AMOUNT_IN_RUPEES * 100,
      currency: "INR",
      // accept_partial: true,
      allow_full_payment: true,
      // first_min_partial_amount: AMOUNT * 100,
      description: "NTS Enrollment Payment Link",
      customer: {
        name: NTS_FORM?.name ?? "N/A",
        email: NTS_FORM?.email ?? "N/A",
        contact: `${NTS_FORM.mobileNumber}` || NTS_FORM?.mobileNumber,
      },
      notify: {
        sms: true,
        email: true,
        whatsapp: true,
      },
      reminder_enable: true,
      notes: {
        amt: AMOUNT_IN_RUPEES,
        cid: "", // batch
        ctype: NTS_FORM?.course,
        email: NTS_FORM?.email ?? "-",
        firstname: NTS_FORM?.name ?? "-",
        origin: "cwkotaoffline",
        pcode: "",
        phone: NTS_FORM?.mobileNumber,
        productinfo: "CW-NTS-26",
        state: "RJ",
        type: "cwkotaoffline",
        udf1: "",
        udf2: "",
        udf3: "",
        udf4: "",
        udf5: ``,
        uid: FORM_NUMBER,
        course: NTS_FORM?.course,
        generatedFor: "ntsenlink",
        dsc:
          Number(NTS_FORM?.discount?.amount ?? 0) + Number(COUNTER?.seq ?? 0),
        DSB: NTS_FORM?.discount?.approvedby,
        DSR: NTS_FORM?.discount?.remarks,
        BDS: COUNTER?.seq,
        rollNo: NTS_FORM.formNumber,
        TF: Number(SESSION?.receiptCounters?.nts?.counter ?? 0),
        FF: AMOUNT_IN_RUPEES,
        SY: SESSION?.sessionYear?.sessionYear ?? "2026-2027",
        generatedBy: "-",
        description: "ntsenlink",
      },
      callback_url: `https://www.cwneetoffline.com/admisson-confirmation/${NTS_FORM.formNumber}`,
      callback_method: "get",
    });

    const pay_link = new PaymentLink({
      amount: AMOUNT_IN_RUPEES,
      paymentLinkId: order.id,
      purpose: `${AMOUNT_IN_RUPEES} FEE PAYMENT OF ROLL NO ${FORM_NUMBER}`,
      shortUrl: order.short_url,
      student: FORM_NUMBER,
    });

    await pay_link.save();

    // ⚠️ Model.create must use ARRAY to accept session

    // console.log("order", order);

    // await session.commitTransaction();

    return res.status(200).json({
      orderId: order.id,
      amount: AMOUNT_IN_RUPEES,
      currency: "INR",
      isPrintable: false,
      link: order,
    });
  } catch (err) {
    // await session.abortTransaction();
    console.error("createPaymentRequest error:", err);

    return res.status(500).json({
      success: false,
      message: err.message || "Unable to create payment request",
    });
  }
};

exports.admissionConfirmationByFromNumber = async (req, res) => {
  try {
    const { formNumber } = req.query;
    const FORM_NUMBER = Number(formNumber);
    if (isNaN(FORM_NUMBER)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Form Number",
      });
    }

    const [FORM, STUDENT] = await Promise.all([
      AdmissionRequests.findOne({ formNumber: FORM_NUMBER }),
      Student.findOne({ formNumber: FORM_NUMBER }),
    ]);

    if (!FORM) {
      return res.status(404).json({
        success: false,
        message: "Admission Form not found",
      });
    }

    const FEES = await Fee.findOne({
      studentRollNo: STUDENT.rollNo,
    });

    return res.status(200).json({
      success: true,
      message: "Admission is already confirmed",
      data: {
        admissionConfirmed: STUDENT ? true : false,
        form: FORM,
        student: STUDENT,
        fees: FEES,
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! fetching admission confirmation details ",
      error: error.message,
    });
  }
};
