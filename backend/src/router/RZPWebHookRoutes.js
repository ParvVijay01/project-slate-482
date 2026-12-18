const express = require("express");
const crypto = require("crypto");
const AdmissionRequests = require("../models/AdmissionRequests");
const SessionDatabaseManager = require("../models/SessionDatabaseManager");
const OnlinePaymentStatusHandler = require("../models/OnlinePaymentStatusHandler");
const Student = require("../models/Student");
const Fee = require("../models/Fee");
const { default: mongoose } = require("mongoose");
const CWSAT = require("../models/CWSAT");
const { parseDate } = require("../helper/RollNumber");
const AdmisisonFormPaymentReceiptCounter = require("../models/AdmisisonFormPaymentReceiptCounter");
const ReceiptManager = require("../models/ReceiptManager");
const ImpLogs = require("../models/ImpLogs");
const { transporter } = require("../middleware/mailer");
const QRPaymentsHandler = require("../models/QRPaymentsHandler");
const SessionYears = require("../models/SessionYears");
const {
  generateReceiptNumberByCourseName,
  generateRollNumber,
  generateBatchNameAndRollNumberSuffix,
  getMyBatchRollNumberAndRollNoPrefix,
} = require("../helper/receiptGenerator");
const NTSAndStudyMaterailRegistrationForm = require("../models/NTSAndStudyMaterailRegistrationForm");
const AdministrativeCharges = require("../models/AdministrativeCharges");
const GreenCards = require("../models/GreenCards");
const { TEMPLATE_IDS } = require("../helper/template_ids");
const { sendTextMessage } = require("../helper/textMessage");
const rajasthanCities = require("../helper/cities");
const Counter = require("../models/Counter");
const Phases = require("../models/Phases");
const {
  handleAddUserToSystem,
} = require("../helper/upload_data_to_attendance_machine");
// const Error = require("../models/CommonErrors");
const CommonErrors = require("../models/CommonErrors");

const router = express.Router();

router.post(
  "/webhook",
  express.raw({ type: "*/*", limit: "10mb" }),
  async (req, res) => {
    if (!req.body) {
      return res.status(200).send("No Req Body Found");
    }

    // console.log(req.body);

    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const signature = req.headers["x-razorpay-signature"];
    let expected = null;
    try {
      expected = crypto
        .createHmac("sha256", secret)
        .update(req.body) // ✅ MUST use rawBody (BUFFER)
        .digest("hex");
    } catch (error) {
      console.log(error);

      await ImpLogs.create([
        {
          generatedIn: "Razorpay Webhook",
          generatedFor: `Unable to exceute crypto`,
          message: `NA`,
          logObject: error,
        },
      ]);
      return res.status(200).json({
        success: false,
        message: `Unable to exceute crypto`,
      });
    }

    if (expected !== signature) {
      return res.status(200).send("Invalid signature");
    }

    let event = null;
    let payment = null;
    let status = null;
    // let PYMT = null;
    try {
      event = JSON.parse(req.body.toString("utf8"));
      payment = event?.payload?.payment?.entity;
      // PYMT = event?.payload?.payment;
      status = payment?.status;
    } catch (error) {
      console.log(error);

      return res.status(200).json({
        success: true,
        message: "Unable to parse",
      });
    }

    console.log(payment);

    if (!payment?.notes?.type || payment?.notes?.type !== "cwkotaoffline") {
      return res.status(200).json({
        success: true,
        message: "notes not matched",
      });
    }

    console.log("Returning");

    await ImpLogs.create([
      {
        generatedIn: "Razorpay Webhook",
        generatedFor: `For Processing payment`,
        message: `${typeof payment}`,
        logObject: { payment, event },
      },
    ]);
    console.log("Not Returned");
    // return res.status(200).send("OK");

    try {
      switch (status) {
        case "authorized":
          await handlePaymentAuthorized(payment);
          break;
        case "captured":
          await handlePaymentCaptured(payment, signature);
          break;
        case "failed":
          await handlePaymentFailed(payment);
          break;
        default:
          await ImpLogs.create([
            {
              generatedIn: "Razorpay Webhook",
              generatedFor: `Unhabdled Payment Status`,
              message: `${typeof payment}`,
              logObject: payment,
            },
          ]);
      }

      res.status(200).send("OK"); // ✅ Always respond fast
    } catch (err) {
      console.error("Webhook error:", err);
      res.status(200).send("Error processing webhook");
    }
  },
);

// handle authorized
async function handlePaymentAuthorized(payment) {
  try {
    const { id, status, description, order_id, notes } = payment;
    if (notes.type !== "cwkotaoffline") {
      return;
    }

    if (description === "Registration Fee") {
      const admission = await AdmissionRequests.findOne({
        "payment.razorpay.orderId": order_id,
      });
      if (!admission) return;
      if (admission.feesStatus === "PAID") return;
      admission.feesStatus = "AUTHORIZED";
      admission.payment.razorpay.rzp_status = status;
      admission.payment.razorpay.paymentId = id;
      admission.payment.razorpay.orderId = order_id;

      // update the gst details also

      await admission.save();
      return;
    } else if (description === "Fee Payment") {
      try {
        const feeInstallment = await OnlinePaymentStatusHandler.findOne({
          orderId: order_id,
        });
        if (!feeInstallment) {
          return;
        }

        if (
          feeInstallment.paymentStatus !== "PENDING_CONFIRMATION" ||
          feeInstallment.rzp_status !== "authorized"
        ) {
          return;
        }

        feeInstallment.rzp_status = status;
        await feeInstallment.save();
      } catch (err) {
        ImpLogs.create([
          {
            generatedIn: "Payment Authorization webhook",
            generatedFor: "Authorizing fee installment", // <- ADD THIS
            message: "N/A",
            logObject: payment,
          },
        ]);
      } finally {
        return;
      }
    } else if (description === "CWSAT Registration Fee") {
      try {
        const testDate = new Date(process.env.CWSAT_TEST_DATE);
        const form = await CWSAT.findOne({
          "payment.razorpay.orderId": order_id,
          dateOfTest: testDate,
        });
        if (!form) {
          return;
        }

        if (form.feesStatus === "PAID") {
          return;
        }
      } catch (error) {
        ImpLogs.create([
          {
            generatedIn: "CWSAT Payment Authorization webhook",
            generatedFor: " Authorizing CWSAT installment", // <- ADD THIS
            message: "N/A",
            logObject: payment,
          },
        ]);
      } finally {
        return;
      }
    } else if (description === "QR Fee Payment") {
      return;
    } else {
      return;
    }
  } catch (err) {
    console.error("handlePaymentAuthorized:", err.message);
    return;
  }
}

// // ✅ Define handlers
async function handlePaymentCaptured(payment, signature) {
  try {
    const {
      id,
      amount,
      status,
      description,
      order_id,
      acquirer_data,
      method,
      notes,
    } = payment;

    if (notes.type !== "cwkotaoffline") {
      return;
    }

    if (description === "Registration Fee") {
      // return;
      const mongoSession = await mongoose.startSession();

      try {
        await mongoSession.withTransaction(async () => {
          // MUST re-fetch admission inside transaction
          const FORM_NUMBER = notes?.rollNo;

          if (!FORM_NUMBER) {
            return;
          }

          const admissionTx = await AdmissionRequests.findOne(
            { formNumber: Number(FORM_NUMBER) },
            null,
            { session: mongoSession },
          ).populate("sessionYear");

          if (!admissionTx) return;

          // idempotency must be checked here inside transaction
          if (
            admissionTx.feesStatus?.toUpperCase() === "PAID" &&
            admissionTx.payment?.razorpay?.rzp_status?.toLowerCase() ===
              "captured"
          )
            return;

          // if (
          //   admissionTx.feesStatus === "PAID" &&
          //   admissionTx.payment?.razorpay?.paymentId !== id
          // )
          //   return;

          // amount check
          // if (Number(amount / 100) !== Number(session.totalFees.formFee))
          //   return;

          // receipt created atomically
          if (!admissionTx?.payment?.receiptNumber) {
            let RECEIPT_NUMBER = ``;
            const course = (admissionTx.course || "").toLowerCase();

            try {
              RECEIPT_NUMBER = await generateReceiptNumberByCourseName(
                course,
                admissionTx?.sessionYear?.sessionYear,
                mongoSession,
              );
            } catch (error) {
              throw new Error("Internal server error");
            }
            await new ReceiptManager({
              formNumber: admissionTx?.formNumber || "N/A",
              formType: "admission",
              receiptNumber: RECEIPT_NUMBER,
              generatedFor: `for confirming Admission online payment`,
              generatedIn: "Verify Admission Reg Payment webhook",
              generatedAt: parseDate(new Date()),
              notes: `NA`,
            }).save({ session: mongoSession });
            admissionTx.payment.receiptNumber = RECEIPT_NUMBER;
          }

          const amountInRupees = Number(amount) / 100;
          const TAXABLE_VALUE = Number((amountInRupees / 1.18).toFixed(2));
          const TOTAL_GST = Number(amountInRupees - TAXABLE_VALUE);
          const CGST = Number(TOTAL_GST / 2);
          const SGST = Number(TOTAL_GST / 2);
          const METHOD = method.toUpperCase();

          admissionTx.feesStatus = "PAID";
          admissionTx.payment.mode = `ONLINE/${METHOD}`;
          admissionTx.payment.amount = amountInRupees;
          admissionTx.payment.razorpay = {
            ...admissionTx.payment.razorpay,
            paymentId: id,
            order_id,
            signature,
            rzp_status: status,
          };
          admissionTx.payment.GST_INFO = {
            CGST,
            SGST,
            TAXABLE_VALUE,
            TOTAL_AMT_BF_TAX: TAXABLE_VALUE,
          };
          admissionTx.payment.UTR =
            acquirer_data?.upi_transaction_id ??
            acquirer_data?.bank_transaction_id ??
            acquirer_data?.rrn ??
            "";

          await admissionTx.save({ session: mongoSession });
          // send message
          const TEXT_MESSAGE = `
                Dear ${admissionTx?.name?.toUpperCase()}
          Your registration has been successfully completed.
          Form No:${admissionTx?.formNumber}
          Course:${admissionTx?.course?.toUpperCase()}
          Please keep your Form No. safe for future.
          Careerwill NEET`;
          await sendTextMessage(
            TEXT_MESSAGE,
            TEMPLATE_IDS.FORM_NUMBER_SEND,
            admissionTx?.mobileNumber,
          );
        });

        return; // res.status(200).send("ok");
      } catch (err) {
        console.error("Webhook error:", err);
        await ImpLogs.create([
          {
            generatedIn: "Razorpay Webhook ERROR",
            generatedFor: `Failed to process Reg Webhook payment`,
            message: `${typeof payment}`,
            logObject: { payment, err },
          },
        ]);
        return; // res.status(500).send("server-error");
      } finally {
        mongoSession.endSession();
      }
    } else if (description === "Fee Payment") {
      // ============================================================
      // 1. Fetch payment record (NO session yet)
      // ============================================================
      // return;
      const record = await OnlinePaymentStatusHandler.findOne({
        orderId: order_id,
      });

      if (!record) {
        console.warn(
          "Webhook: no OnlinePaymentStatusHandler for order",
          order_id,
        );
        return;
      }

      // Idempotency guard
      if (
        record.paymentStatus === "PAID" ||
        record.paymentStatus === "FAILED"
      ) {
        return;
      }

      if (record.rzp_status === "captured" || record.rzp_status === "failed") {
        return;
      }

      // ============================================================
      // 2. Start Mongo Transaction
      // ============================================================
      const session = await mongoose.startSession();
      session.startTransaction();

      try {
        // ============================================================
        // 3. Re-check record inside TX (IMPORTANT)
        // ============================================================
        const lockedRecord = await OnlinePaymentStatusHandler.findOne(
          { orderId: order_id },
          null,
          { session },
        );

        if (!lockedRecord || lockedRecord.paymentStatus === "PAID") {
          await session.abortTransaction();
          session.endSession();
          return;
        }

        // ============================================================
        // 4. Fetch Fees document
        // ============================================================
        const fees = await Fee.findOne(
          { studentRollNo: lockedRecord.rollNumber },
          null,
          { session },
        );

        if (!fees) {
          throw new Error(`Fees not found for roll ${lockedRecord.rollNumber}`);
        }

        // HARD idempotency check (MANDATORY)
        if (fees.submissions.some((s) => s.paymentId === id)) {
          await session.abortTransaction();
          session.endSession();
          return;
        }

        // ============================================================
        // 5. Generate UTR
        // ============================================================
        const UTR =
          acquirer_data?.upi_transaction_id ??
          acquirer_data?.bank_transaction_id ??
          acquirer_data?.rrn ??
          "";

        // ============================================================
        // 6. Generate Receipt Number (atomic)
        // ============================================================
        const counterDoc =
          await AdmisisonFormPaymentReceiptCounter.findOneAndUpdate(
            {},
            { $inc: { counter: 1 } },
            { new: true, upsert: true, session },
          );

        const RECEIPT_NUMBER = `CWN/${counterDoc.counter}`;

        // ============================================================
        // 7. GST Calculations
        // ============================================================
        const amountInRupees = amount / 100;

        const TAXABLE_VALUE = Number((amountInRupees / 1.18).toFixed(2));
        const TOTAL_GST = Number((amountInRupees - TAXABLE_VALUE).toFixed(2));
        const CGST = Number((TOTAL_GST / 2).toFixed(2));
        const SGST = Number((TOTAL_GST / 2).toFixed(2));

        const METHOD = (method || "UNKNOWN").toUpperCase();

        // ============================================================
        // 8. Create Submission Entry
        // ============================================================
        fees.submissions.push({
          amount: amountInRupees,
          mode: `ONLINE/${METHOD}`,
          dateOfReceipt: parseDate(new Date()),
          receiptNumber: RECEIPT_NUMBER,
          UTR,
          orderId: order_id,
          paymentId: id,
          signature,
          GST_INFO: {
            CGST,
            SGST,
            TAXABLE_VALUE,
            TOTAL_AMT_BF_TAX: TAXABLE_VALUE,
          },
          razorpay: {
            orderId: order_id,
            paymentId: id,
            signature,
            rzp_status: "SUCCESS",
          },
        });

        fees.paidAmount = Number((fees.paidAmount + amountInRupees).toFixed(2));
        fees.pendingAmount = Number(
          (fees.finalFees - fees.paidAmount).toFixed(2),
        );

        fees.status =
          fees.pendingAmount === 0
            ? "PAID"
            : fees.paidAmount === 0
              ? "UNPAID"
              : "PARTIAL";

        // ============================================================
        // 9. Update payment record
        // ============================================================
        lockedRecord.rzp_status = "captured";
        lockedRecord.paymentId = id;
        lockedRecord.signature = signature;
        lockedRecord.paymentStatus = "PAID";
        lockedRecord.UTR = UTR;

        // ============================================================
        // 10. Receipt Manager Entry
        // ============================================================
        await ReceiptManager.create(
          [
            {
              formNumber: fees.rollNo || "N/A",
              formType: "Fee Installment",
              receiptNumber: RECEIPT_NUMBER,
              generatedFor: "Confirming Fee Installment online payment",
              generatedIn: "Payment Captured Webhook",
              generatedAt: parseDate(new Date()),
              notes: "NA",
            },
          ],
          { session },
        );

        // ============================================================
        // 11. Save all
        // ============================================================
        await Promise.all([
          fees.save({ session }),
          lockedRecord.save({ session }),
        ]);

        // send mail to accountent
        // Email with attachment
        // try {
        //   await transporter.sendMail({
        //     from: process.env.GOOGLE_MAIL,
        //     to: "vishal.bala.100@gmail.com",
        //     subject: "Fee Installmemt",
        //     text: `Received Amount Of ${amountInRupees} For RollNumber: ${lockedRecord.rollNumber}`,
        //   });
        // } catch (error) {
        //   return;
        // }

        await session.commitTransaction();
        session.endSession();
        return;
      } catch (err) {
        await session.abortTransaction();
        session.endSession();

        await ImpLogs.create([
          {
            generatedIn: "Payment Capture Webhook",
            generatedFor: "Fee Installment Capture",
            message: err.message,
            logObject: payment,
          },
        ]);

        // console.error("Webhook Fee Payment TX ERR:", err);
        return;
      }
    } else if (description === "CWSAT Registration Fee") {
      const testDate = new Date(process.env.CWSAT_TEST_DATE);
      let session;
      // return;
      try {
        session = await mongoose.startSession();
        session.startTransaction();

        if (!notes?.formNumber) {
          return;
        }

        const form = await CWSAT.findOne({
          cwsatFormNumber: notes?.formNumber,
        }).session(session);

        if (!form) {
          await session.abortTransaction();
          session.endSession();
          return;
        }

        const alreadyPaid =
          form.feesStatus === "PAID" ||
          form.payment?.razorpay?.rzp_status === "SUCCESS";

        if (alreadyPaid) {
          await session.commitTransaction();
          session.endSession();
          return;
        }

        if (status !== "captured") {
          await session.abortTransaction();
          session.endSession();
          return;
        }

        let RECEIPT_NUMBER;

        if (!form?.payment?.receiptNumber) {
          const counterDoc = await Counter.findOneAndUpdate(
            { key: "2027-2028/CWN" },
            { $inc: { seq: 1 } },
            { new: true, upsert: true, setDefaultsOnInsert: true, session },
          );
          RECEIPT_NUMBER = `CWN/27-28/${counterDoc.seq}`;
          await new ReceiptManager({
            formNumber: form?.cwsatFormNumber || "N/A",
            formType: "cwsat",
            receiptNumber: RECEIPT_NUMBER,
            generatedFor: "for confirming cwsat online payment of 100rs",
            generatedIn: "Verify CWSAT Payment webhook",
            generatedAt: parseDate(new Date()),
            notes: "NA",
          }).save({ session });
        } else {
          RECEIPT_NUMBER = form.payment.receiptNumber;
        }

        const AMOUNT = 100;
        const TAXABLE_VALUE = Number((AMOUNT / 1.18).toFixed(2));
        const TOTAL_GST = Number((AMOUNT - TAXABLE_VALUE).toFixed(2));

        form.feesStatus = "PAID";
        form.payment = {
          amount: AMOUNT,
          mode: `ONLINE/${method?.toUpperCase() || "UNKNOWN"}`,
          dateOfReceipt: parseDate(new Date()),
          receiptNumber: RECEIPT_NUMBER,
          UTR:
            acquirer_data?.upi_transaction_id ??
            acquirer_data?.bank_transaction_id ??
            acquirer_data?.rrn ??
            "",
          GST_INFO: {
            CGST: TOTAL_GST / 2,
            SGST: TOTAL_GST / 2,
            TAXABLE_VALUE,
            TOTAL_AMT_BF_TAX: TAXABLE_VALUE,
          },
          razorpay: {
            orderId: order_id,
            paymentId: id,
            signature,
            rzp_status: "SUCCESS",
          },
        };

        await form.save({ session });

        await session.commitTransaction();
        session.endSession();
      } catch (err) {
        // console.error("Webhook error:", err);
        await ImpLogs.create([
          {
            generatedIn: "Razorpay Webhook ERROR",
            generatedFor: `Failed to process CWSAT Webhook payment`,
            message: `${typeof payment}`,
            logObject: { payment, err },
          },
        ]);
        if (session) await session.abortTransaction();
        if (session) session.endSession();
        return;
      }
    } else if (description === "QRv2 Payment") {
      const mongoSession = await mongoose.startSession();
      mongoSession.startTransaction();
      try {
        // await mongoSession.withTransaction(async () => {
        const rollNo = notes?.rollNo;
        const email = notes?.generatedBy;
        const DATE_IST = new Date().toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata",
        });

        // get gst
        const amountInRupees = amount / 100;

        const TAXABLE_VALUE = Number((amountInRupees / 1.18).toFixed(2));
        const TOTAL_GST = Number((amountInRupees - TAXABLE_VALUE).toFixed(2));
        const CGST = Number((TOTAL_GST / 2).toFixed(2));
        const SGST = Number((TOTAL_GST / 2).toFixed(2));

        const METHOD = (method || "UNKNOWN").toUpperCase();

        const UTR =
          acquirer_data?.upi_transaction_id ??
          acquirer_data?.bank_transaction_id ??
          acquirer_data?.rrn ??
          acquirer_data?.transaction_id ??
          "";

        if (!notes?.rollNo) {
          throw new Error("Invalid webhook payload: rollNo missing");
        }

        // check formNumber
        if (notes?.generatedFor === "Form Fees") {
          const isForm = await AdmissionRequests.findOne({
            formNumber: notes?.rollNo,
          })
            .session(mongoSession)
            .populate("sessionYear");

          if (
            isForm?.feesStatus === "PAID" ||
            isForm?.payment?.razorpay?.rzp_status?.toLowerCase() === "captured"
          ) {
            await mongoSession.abortTransaction();
            // return;
            return;
          }

          // update the payment in the form
          const razorpayObject = {
            orderId: "QR CODE",
            paymentId: id,
            signature,
            rzp_status: status,
          };

          const GST_INFO = {
            CGST,
            SGST,
            TAXABLE_VALUE,
            TOTAL_AMT_BF_TAX: TAXABLE_VALUE,
          };

          const FORM_RECEIPT_NUMBER = await generateReceiptNumberByCourseName(
            isForm?.course,
            isForm?.sessionYear?.sessionYear,
            mongoSession,
          );
          isForm.feesStatus = "PAID";
          isForm.payment.mode = `ONLINE/${METHOD}`;
          isForm.payment.amount = amountInRupees;
          isForm.payment.dateOfReceipt = parseDate(new Date());
          isForm.payment.receiptNumber = FORM_RECEIPT_NUMBER;
          isForm.payment.UTR = UTR;
          isForm.payment.updatedBy = "SYSTEM";
          // isForm.payment.dateTimeIST = DATE_IST;
          isForm.payment.GST_INFO = GST_INFO;
          isForm.payment.razorpay = razorpayObject;

          await isForm.save({ session: mongoSession });
          await mongoSession.commitTransaction();

          return;
        }

        // check what payment i have to process
        if (notes?.generatedFor === "Admin Charges Payment") {
          const QR_CODE_SEQ = Number(notes?.qrCodeNumber);

          if (isNaN(QR_CODE_SEQ)) {
            throw new Error("Invalid QR Code Number");
          }

          const ADMIN_CHARGES = await AdministrativeCharges.findOne({
            qrCodeNumber: QR_CODE_SEQ,
          }).session(mongoSession);

          if (!ADMIN_CHARGES) {
            throw new Error("Admin Charges not found");
          }

          // check idempotency
          if (["PAID", "FAILED"].includes(ADMIN_CHARGES.paymentStatus)) {
            await mongoSession.abortTransaction();
            //  return;
            return;
          }

          // if (
          //   ADMIN_CHARGES?.payment?.razorpay?.paymentId &&
          //   ADMIN_CHARGES?.payment?.razorpay?.paymentId !== id
          // ) {
          //   return;
          // }

          // const UTR =
          //   acquirer_data?.upi_transaction_id ??
          //   acquirer_data?.bank_transaction_id ??
          //   acquirer_data?.rrn ??
          //   "";
          // let RECEIPT_NUMBER = ``;
          let RECEIPT_NUMBER = await generateReceiptNumberByCourseName(
            "cw-nts",
            "2026-2027",
            mongoSession,
          );
          if (!RECEIPT_NUMBER) {
            throw new Error("Receipt number generation failed");
          }
          // ============================================================
          // 7. GST Calculations
          // ============================================================
          // if (typeof amount !== "number" || !Number.isFinite(amount)) {
          //   throw new Error("Invalid amount from Razorpay");
          // }
          // const amountInRupees = amount / 100;

          // const TAXABLE_VALUE = Number((amountInRupees / 1.18).toFixed(2));
          // const TOTAL_GST = Number((amountInRupees - TAXABLE_VALUE).toFixed(2));
          // const CGST = Number((TOTAL_GST / 2).toFixed(2));
          // const SGST = Number((TOTAL_GST / 2).toFixed(2));

          // const METHOD = (method || "UNKNOWN").toUpperCase();

          //!
          ADMIN_CHARGES.paymentStatus = "PAID";
          ADMIN_CHARGES.payment.amount = amountInRupees;
          ADMIN_CHARGES.payment.mode = `ONLINE/${METHOD}`;
          ADMIN_CHARGES.payment.dateOfReceipt = parseDate(new Date());
          ADMIN_CHARGES.payment.receiptNumber = RECEIPT_NUMBER;
          ADMIN_CHARGES.payment.UTR = UTR;
          ADMIN_CHARGES.payment.updatedBy = email ?? "SYSTEM";
          ADMIN_CHARGES.dateAndTimeIST = DATE_IST;
          ADMIN_CHARGES.payment.GST_INFO = {
            CGST,
            SGST,
            TAXABLE_VALUE, //: (Number(amountInRupees) - (CGST + SGST)).toFixed(2),
            IGST: 0,
            TOTAL_AMT_BF_TAX: TAXABLE_VALUE, //: (Number(amountInRupees) - (CGST + SGST)).toFixed(2,),
          };
          ADMIN_CHARGES.payment.razorpay = {
            orderId: "QR_CODE",
            paymentId: id,
            signature,
            rzp_status: status,
          };

          await ADMIN_CHARGES.save({ session: mongoSession });
          await mongoSession.commitTransaction();
          return;
        }

        const FEES = await Fee.findOne({ studentRollNo: rollNo }).session(
          mongoSession,
        );

        if (!FEES || FEES.status === "PAID") {
          throw new Error("Fees not found");
        }

        const student = await Student.findOne({ rollNo }).session(mongoSession);
        let igst = false;
        if (!student) {
          throw new Error("Student not found");
        } else {
          if (student?.examCenter?.city === "") {
            igst = false;
          } else {
            if (
              rajasthanCities.includes(student?.examCenter?.city?.toLowerCase())
            ) {
              igst = false;
            } else {
              igst = true;
            }
          }
        }

        // const UTR =
        //   acquirer_data?.upi_transaction_id ??
        //   acquirer_data?.bank_transaction_id ??
        //   acquirer_data?.rrn ??
        //   "";
        const IDPTC = FEES.submissions.some((sub) => sub.paymentId === id);
        const IDPTC_UTR = FEES.submissions.some(
          (sub) => sub?.UTR && sub?.UTR === UTR,
        );

        if (IDPTC || IDPTC_UTR) {
          throw new Error("Payment already processed");
        }
        // ============================================================
        // 6. Generate Receipt Number (atomic)
        // ============================================================

        // let RECEIPT_NUMBER = `CWN/${counterDoc.counter}`;
        let RECEIPT_NUMBER = ``;
        const course = (student.course || "").toLowerCase();

        try {
          RECEIPT_NUMBER = await generateReceiptNumberByCourseName(
            course,
            student?.sessionYear,
            mongoSession,
          );
        } catch (error) {
          throw new Error("Internal server error" + JSON.stringify(error));
        }
        if (!RECEIPT_NUMBER) {
          throw new Error("Receipt number generation failed");
        }

        // ============================================================
        // 7. GST Calculations
        // ============================================================
        // if (typeof amount !== "number" || !Number.isFinite(amount)) {
        //   throw new Error("Invalid amount from Razorpay");
        // }

        // const amountInRupees = amount / 100;

        // const TAXABLE_VALUE = Number((amountInRupees / 1.18).toFixed(2));
        // const TOTAL_GST = Number((amountInRupees - TAXABLE_VALUE).toFixed(2));
        // const CGST = Number((TOTAL_GST / 2).toFixed(2));
        // const SGST = Number((TOTAL_GST / 2).toFixed(2));

        // const METHOD = (method || "UNKNOWN").toUpperCase();

        // ============================================================
        // 8. Create Submission Entry
        // ============================================================
        FEES.submissions.push({
          amount: amountInRupees,
          mode: `ONLINE/${METHOD}`,
          dateOfReceipt: parseDate(new Date()),
          receiptNumber: RECEIPT_NUMBER,
          UTR,
          orderId: "QR_CODE",
          paymentId: id,
          updatedBy: email ?? "SYSTEM",
          dateTimeIST: DATE_IST,
          remark: notes?.remark,
          signature,
          GST_INFO: {
            CGST: igst ? 0 : CGST,
            SGST: igst ? 0 : SGST,
            IGST: igst ? TOTAL_GST : 0,
            TAXABLE_VALUE,
            TOTAL_AMT_BF_TAX: TAXABLE_VALUE,
          },
          razorpay: {
            orderId: "QR_CODE",
            paymentId: id,
            signature,
            rzp_status: "SUCCESS",
          },
        });

        FEES.paidAmount = Number((FEES.paidAmount + amountInRupees).toFixed(2));
        FEES.pendingAmount = Number(
          (FEES.finalFees - FEES.paidAmount).toFixed(2),
        );

        // update the first and second installment
        if (Array.isArray(FEES.submissions) && FEES.submissions.length === 1) {
          //ok
          if (
            FEES?.installments &&
            amountInRupees < Number(FEES?.installments?.first?.amount)
          ) {
            // first installment is less than asked
            FEES.installments.second.amount =
              Number(FEES.finalFees) - Number(FEES.paidAmount);
            FEES.installments.first.amount = amountInRupees;
            FEES.installments.first.remark = notes?.remark;
            FEES.installments.first.paid = true;
          }
        }
        if (Array.isArray(FEES.submissions) && FEES.submissions.length === 2) {
          if (
            FEES?.installments &&
            amountInRupees < Number(FEES?.installments?.second?.amount)
          ) {
            // first installment is less than asked
            FEES.installments.second.amount = amountInRupees;
            FEES.installments.second.remark = notes?.remark;
            FEES.installments.second.paid = true;
          }
        }

        FEES.status =
          FEES.pendingAmount === 0
            ? "PAID"
            : FEES.paidAmount === 0
              ? "UNPAID"
              : "PARTIAL";
        // check the fees status
        if (FEES.status === "PAID") {
          if (student?.idCard) {
            const card = new GreenCards({
              rollNo,
              reason: "100% Fees Submitted",
            });

            await card.save({ session: mongoSession });
          }
        }
        await FEES.save({ session: mongoSession });

        await mongoSession.commitTransaction();

        return;
        // });

        // return;
      } catch (error) {
        if (mongoSession.inTransaction()) {
          await mongoSession.abortTransaction();
        }
        await ImpLogs.create([
          {
            generatedIn: "Razorpay Webhook ERROR",
            generatedFor: `Failed to process handlePaymentCaptured payment catch inner`,
            message: `${typeof payment}`,
            logObject: { payment, error: JSON.stringify(error?.message) },
          },
        ]);
        return;
      } finally {
        await mongoSession.endSession();
      }
    } else if (description === "ADMISSION REGISTRATION PAYMENT") {
      // console.log("ADMISSION REGISTRATION PAYMENT HEHEHEH");
      const {
        course,
        formNumber,
        base_discount,
        one_time_payment,
        finalFees,
        totalDiscount,
        date,
        total_fees,
        pendingAmount,
        PAY_PART,
        otp_amount,
      } = notes;

      const session = await mongoose.startSession();
      session.startTransaction();
      const AMOUNT = amount / 100;
      // get gst
      // const amountInRupees = amount / 100;

      // GST calculation
      const TAXABLE_VALUE = Number((AMOUNT / 1.18).toFixed(2));
      const TOTAL_GST = Number((AMOUNT - TAXABLE_VALUE).toFixed(2));
      const CGST = Number((TOTAL_GST / 2).toFixed(2));
      const SGST = Number((TOTAL_GST / 2).toFixed(2));

      // UTR Extraction
      const UTR =
        acquirer_data?.upi_transaction_id ??
        acquirer_data?.bank_transaction_id ??
        acquirer_data?.rrn ??
        acquirer_data?.transaction_id ??
        "";

      // required validation
      const FN = Number(formNumber);
      const TOTAL_FEES = Number(total_fees);
      const FINAL_FEES = Number(finalFees);
      const TD = Number(totalDiscount);
      const BD = Number(base_discount);

      if (
        !FN ||
        isNaN(FN) ||
        !TOTAL_FEES ||
        isNaN(TOTAL_FEES) ||
        !FINAL_FEES ||
        isNaN(FINAL_FEES) ||
        !TD ||
        isNaN(TD) ||
        !BD ||
        isNaN(BD) ||
        !PAY_PART ||
        !["REG", "HALF", "FULL"].includes(PAY_PART)
      ) {
        throw new Error("Invalid Values");
      }

      // Check Admision Form Existence/Payment And Enrollment Status
      const ADMISSION_FORM = await AdmissionRequests.findOne({
        formNumber: FN,
      })
        .populate("phaseid sessionYear")
        .session(session);

      const STUDENT = await Student.findOne({
        formNumber: FN,
      }).session(session);

      const SESSION_DB = await SessionDatabaseManager.findOne({}).session(
        session,
      );

      if (STUDENT) {
        throw new Error("Student Enrollment already completed");
      }

      if (!ADMISSION_FORM) {
        throw new Error("No Form Found");
      }

      // non required fields
      // const OTP = Number(one_time_payment);

      try {
        // & Generating RollNumber, Batch and Due Dates
        const {
          rollNo,
          batch,
          b_code,
          suffix,
          first_due_date,
          second_due_date,
        } = await getMyBatchRollNumberAndRollNoPrefix(
          ADMISSION_FORM,
          session,
          SESSION_DB,
        );

        // Discounts Calculations
        // ^ CWSAT
        const CWSAT_DISCOUNT = {
          rollNumber: 0,
          marks: 0,
          amount: 0,
        };

        if (ADMISSION_FORM?.CWSAT?.scholarship > 0) {
          CWSAT_DISCOUNT.rollNumber = ADMISSION_FORM?.CWSAT?.formNumber;
          CWSAT_DISCOUNT.marks = ADMISSION_FORM?.CWSAT?.percentage;
          CWSAT_DISCOUNT.amount = ADMISSION_FORM?.CWSAT?.scholarship;
        }

        // ^ Extra Discount
        const OTHER_DISCOUNT = {
          amount: 0,
          approver: "",
          reason: "",
          references: "",
        };

        if (ADMISSION_FORM?.discount?.amount > 0) {
          OTHER_DISCOUNT.approver = ADMISSION_FORM.discount.approvedby;
          OTHER_DISCOUNT.reason = ADMISSION_FORM.discount.remarks;
          OTHER_DISCOUNT.references = ADMISSION_FORM.discount.references;
          OTHER_DISCOUNT.amount = ADMISSION_FORM.discount.amount;
        }

        // ^ OTP Discount
        const ONE_TIME_PAY = {
          approver: "",
          amount: 0,
        };

        if (typeof one_time_payment === "boolean" && one_time_payment) {
          ONE_TIME_PAY.amount = otp_amount || SESSION_DB.one_time_pay;
        }

        // Fee and installments
        // ^Pending Amount
        const PENDING_AMT = FINAL_FEES - AMOUNT;

        // ^ Installments object
        const INSTALLMENTS = {
          regAmount: {
            amount: 0,
            dueDate: new Date(),
            remark: "-",
          },
          first: {
            amount: 0,
            dueDate: new Date(),
            remark: "-",
          },
          second: {
            amount: 0,
            dueDate: new Date(),
            remark: "-",
          },
        };

        // ^ Registration Amount
        INSTALLMENTS.regAmount = {
          amount: AMOUNT,
          dueDate: new Date(),
          remark: "",
        };
        //^ If PayPart is REG
        if (PAY_PART === "REG") {
          // ^ if Half of final fees it greater then AMOUNT, then firt amount installment will be 0, as remmaing amount
          //^ Will be added on second installemt
          //^ ELSE, Fist Installment will contain Half of FinalFees minus Amount
          INSTALLMENTS.first = {
            amount: AMOUNT > FINAL_FEES / 2 ? 0 : FINAL_FEES / 2 - AMOUNT,
            dueDate: first_due_date,
            remark: "-",
          };

          // ^ If if Half of final fees it greater then AMOUNT, then firt amount installment will be 0, as remmaing amount
          INSTALLMENTS.second = {
            amount: FINAL_FEES - (INSTALLMENTS.first.amount + AMOUNT) || 0,
            dueDate: second_due_date,
            remark: "",
          };
        } else if (PAY_PART === "HALF") {
          //^ Here Amount is already equal or greater than Half of final fees so the amount remaing amont will go into second installment
          INSTALLMENTS.second = {
            amount: FINAL_FEES - AMOUNT || 0,
            dueDate: second_due_date,
            remark: "",
          };
        }

        if (PAY_PART === "FULL" && AMOUNT !== FINAL_FEES) {
          throw new Error("Invalid full payment amount");
        }

        if (FINAL_FEES > TOTAL_FEES) {
          throw new Error("Final fees cannot exceed total fees");
        }

        if (TD + BD > TOTAL_FEES) {
          throw new Error("Invalid discount calculation");
        }

        if (FINAL_FEES !== TOTAL_FEES - TD) {
          throw new Error("Final fees mismatch");
        }

        const STUDENT_DETAILS = ADMISSION_FORM.toObject();

        // console.log("Student model:", Student.modelName);
        // console.log("Student is function:", typeof Student);
        // console.log(
        //   "Admission form is document:",
        //   ADMISSION_FORM instanceof mongoose.Document,
        // );
        // console.log("Student details type:", typeof STUDENT_DETAILS);
        // console.log(
        //   "Student details is array:",
        //   Array.isArray(STUDENT_DETAILS),
        // );

        // create Student Object
        const ENR_STUDENT = new Student({
          ...STUDENT_DETAILS,
          sessionYear: ADMISSION_FORM?.sessionYear?.sessionYear,
          rollNo: rollNo,
          batch: batch?.toUpperCase(),
          status: "ACTIVE",
          rollNoSuffix: suffix,
        });

        // Admission Form Status
        ADMISSION_FORM.admissionStatus = "ACTIVE";
        ADMISSION_FORM.one_time_pay_discount.amount = otp_amount;

        // fees;
        const fees = new Fee({
          totalFees: TOTAL_FEES,
          discount: TD,
          baseDiscount: BD,
          dueDate: second_due_date,
          finalFees: FINAL_FEES,
          studentRollNo: rollNo,
          sessionYear: ADMISSION_FORM?.sessionYear?.sessionYear,
          paidAmount: AMOUNT,
          cwsat: CWSAT_DISCOUNT,
          one_time_pay_discount: ONE_TIME_PAY,
          other_discount: OTHER_DISCOUNT,
          approvedBy: "",
          remarks: "",
          pendingAmount: PENDING_AMT,
          status: PENDING_AMT > 1 ? "PARTIAL" : "PAID",
          updatedBy: "SYSTEM",
          installments: INSTALLMENTS,
          submissions: [],
        });
        // FEES SUBMISSION
        let RECEIPT_NUMBER = ``;
        // const course = (student.course || "").toLowerCase();

        try {
          RECEIPT_NUMBER = await generateReceiptNumberByCourseName(
            ADMISSION_FORM?.course,
            ADMISSION_FORM?.sessionYear?.sessionYear,
            session,
          );
        } catch (error) {
          throw new Error("Internal server error" + JSON.stringify(error));
        }
        if (!RECEIPT_NUMBER) {
          throw new Error("Receipt number generation failed");
        }
        const DATE_IST = new Date().toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata",
        });
        // ============================================================

        // GST CALCULATION

        fees.submissions.push({
          amount: AMOUNT,
          mode: `ONLINE/${method?.toUpperCase()}`,
          dateOfReceipt: parseDate(new Date()),
          receiptNumber: RECEIPT_NUMBER,
          UTR,
          orderId: order_id,
          paymentId: id,
          updatedBy: "SYSTEM",
          dateTimeIST: DATE_IST,
          remark: "",
          signature,
          GST_INFO: {
            CGST: CGST,
            SGST: SGST,
            IGST: 0,
            TAXABLE_VALUE,
            TOTAL_AMT_BF_TAX: TAXABLE_VALUE,
          },
          razorpay: {
            orderId: order_id,
            paymentId: id,
            signature,
            rzp_status: "SUCCESS",
          },
        });

        // const [form, student, stud_fees] = await Promise.allSettled([
        await ADMISSION_FORM.save({ session: session });
        await ENR_STUDENT.save({ session: session });
        await fees.save({ session: session });
        // ]);

        // if (
        //   form.status === "rejected" ||
        //   student.status === "rejected" ||
        //   stud_fees.status === "rejected"
        // ) {
        //   throw new Error("Unbale to store values");
        // }

        await session.commitTransaction();
        // send sms
        // const resp_1 = await Promise.all([
        const MESSAGE_TEXT = `Dear ${ADMISSION_FORM?.name?.toUpperCase()} Congratulations! You have successfully enrolled in CW - NTS Roll No.:${rollNo} Batch: ${batch?.batchName?.trim()?.toUpperCase()} Welcome to the CareerWill Family`;

        const [message_1_1, message_1_2] = await Promise.all([
          sendTextMessage(
            MESSAGE_TEXT,
            TEMPLATE_IDS.NTS_ADMISSION_CONFIRMATION,
            ADMISSION_FORM?.mobileNumber,
          ),
          sendTextMessage(
            MESSAGE_TEXT,
            TEMPLATE_IDS.NTS_ADMISSION_CONFIRMATION,
            ADMISSION_FORM?.parent?.parentContact,
          ),
        ]);
        // await STUDENT.

        // send data to attendance machine

        try {
          await handleAddUserToSystem(ADMISSION_FORM, rollNo, b_code);
        } catch (error) {
          const error_log = new CommonErrors({
            source: "handleAddUserToSystem",
            error: error,
          });
          await error_log.save({ session });
        }

        return;
      } catch (error) {
        console.log(error);

        if (session.inTransaction()) {
          await session.abortTransaction();
        }
        return;
      } finally {
        await session.endSession();
      }

      return;
    } else if (
      notes?.description &&
      notes?.description === "fee_payment_link"
    ) {
      const mongoSession = await mongoose.startSession();
      mongoSession.startTransaction();
      try {
        // await mongoSession.withTransaction(async () => {
        const rollNo = notes?.rollNo;
        const email = notes?.generatedBy;
        const DATE_IST = new Date().toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata",
        });

        // get gst
        const amountInRupees = amount / 100;

        const TAXABLE_VALUE = Number((amountInRupees / 1.18).toFixed(2));
        const TOTAL_GST = Number((amountInRupees - TAXABLE_VALUE).toFixed(2));
        const CGST = Number((TOTAL_GST / 2).toFixed(2));
        const SGST = Number((TOTAL_GST / 2).toFixed(2));

        const METHOD = (method || "UNKNOWN").toUpperCase();

        const UTR =
          acquirer_data?.upi_transaction_id ??
          acquirer_data?.bank_transaction_id ??
          acquirer_data?.rrn ??
          acquirer_data?.transaction_id ??
          "";

        if (!notes?.rollNo) {
          throw new Error("Invalid webhook payload: rollNo missing");
        }

        const FEES = await Fee.findOne({ studentRollNo: rollNo }).session(
          mongoSession,
        );

        if (!FEES || FEES.status === "PAID") {
          throw new Error("Fees not found");
        }

        const student = await Student.findOne({ rollNo }).session(mongoSession);
        let igst = false;
        if (!student) {
          throw new Error("Student not found");
        } else {
          if (student?.examCenter?.city === "") {
            igst = false;
          } else {
            if (
              rajasthanCities.includes(student?.examCenter?.city?.toLowerCase())
            ) {
              igst = false;
            } else {
              igst = true;
            }
          }
        }

        // const UTR =
        //   acquirer_data?.upi_transaction_id ??
        //   acquirer_data?.bank_transaction_id ??
        //   acquirer_data?.rrn ??
        //   "";
        const IDPTC = FEES.submissions.some((sub) => sub.paymentId === id);
        const IDPTC_UTR = FEES.submissions.some(
          (sub) => sub?.UTR && sub?.UTR === UTR,
        );

        if (IDPTC || IDPTC_UTR) {
          throw new Error("Payment already processed");
        }
        // ============================================================
        // 6. Generate Receipt Number (atomic)
        // ============================================================

        // let RECEIPT_NUMBER = `CWN/${counterDoc.counter}`;
        let RECEIPT_NUMBER = ``;
        const course = (student.course || "").toLowerCase();

        try {
          RECEIPT_NUMBER = await generateReceiptNumberByCourseName(
            course,
            student.sessionYear,
            mongoSession,
          );
        } catch (error) {
          throw new Error("Internal server error" + JSON.stringify(error));
        }
        if (!RECEIPT_NUMBER) {
          throw new Error("Receipt number generation failed");
        }

        // ============================================================
        FEES.submissions.push({
          amount: amountInRupees,
          mode: `ONLINE/${METHOD}`,
          dateOfReceipt: parseDate(new Date()),
          receiptNumber: RECEIPT_NUMBER,
          UTR,
          orderId: "QR_CODE",
          paymentId: id,
          updatedBy: email ?? "SYSTEM",
          dateTimeIST: DATE_IST,
          remark: notes?.remark,
          signature,
          GST_INFO: {
            CGST: igst ? 0 : CGST,
            SGST: igst ? 0 : SGST,
            IGST: igst ? TOTAL_GST : 0,
            TAXABLE_VALUE,
            TOTAL_AMT_BF_TAX: TAXABLE_VALUE,
          },
          razorpay: {
            orderId: "PAYMENT_LINK",
            paymentId: id,
            signature,
            rzp_status: "SUCCESS",
          },
        });

        FEES.paidAmount = Number((FEES.paidAmount + amountInRupees).toFixed(2));
        FEES.pendingAmount = Number(
          (FEES.finalFees - FEES.paidAmount).toFixed(2),
        );

        // update the first and second installment
        if (Array.isArray(FEES.submissions) && FEES.submissions.length === 1) {
          //ok
          if (
            FEES?.installments &&
            amountInRupees < Number(FEES?.installments?.first?.amount)
          ) {
            // first installment is less than asked
            FEES.installments.second.amount =
              Number(FEES.finalFees) - Number(FEES.paidAmount);
            FEES.installments.first.amount = amountInRupees;
            FEES.installments.first.remark = notes?.remark;
            FEES.installments.first.paid = true;
          }
        }
        if (Array.isArray(FEES.submissions) && FEES.submissions.length === 2) {
          if (
            FEES?.installments &&
            amountInRupees < Number(FEES?.installments?.second?.amount)
          ) {
            // first installment is less than asked
            FEES.installments.second.amount = amountInRupees;
            FEES.installments.second.remark = notes?.remark;
            FEES.installments.second.paid = true;
          }
        }

        FEES.status =
          FEES.pendingAmount === 0
            ? "PAID"
            : FEES.paidAmount === 0
              ? "UNPAID"
              : "PARTIAL";
        // check the fees status
        if (FEES.status === "PAID") {
          if (student?.idCard) {
            const card = new GreenCards({
              rollNo,
              reason: "100% Fees Submitted",
            });

            await card.save({ session: mongoSession });
          }
        }
        await FEES.save({ session: mongoSession });

        await mongoSession.commitTransaction();

        return;
        // });

        // return;
      } catch (error) {
        if (mongoSession.inTransaction()) {
          await mongoSession.abortTransaction();
        }
        await ImpLogs.create([
          {
            generatedIn: "Razorpay Webhook ERROR",
            generatedFor: `Failed to process handlePaymentCaptured payment catch inner`,
            message: `${typeof payment}`,
            logObject: { payment, error: JSON.stringify(error?.message) },
          },
        ]);
        return;
      } finally {
        await mongoSession.endSession();
      }
    } else if (notes?.description && notes?.description === "ntsenlink") {
      const mongoSession = await mongoose.startSession();
      mongoSession.startTransaction();

      try {
        // await mongoSession.withTransaction(async () => {
        const rollNo = notes?.rollNo;
        const email = notes?.generatedBy;
        const DATE_IST = new Date().toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata",
        });

        // get gst
        const amountInRupees = amount / 100;

        const TAXABLE_VALUE = Number((amountInRupees / 1.18).toFixed(2));
        const TOTAL_GST = Number((amountInRupees - TAXABLE_VALUE).toFixed(2));
        const CGST = Number((TOTAL_GST / 2).toFixed(2));
        const SGST = Number((TOTAL_GST / 2).toFixed(2));

        const METHOD = (method || "UNKNOWN").toUpperCase();

        const UTR =
          acquirer_data?.upi_transaction_id ??
          acquirer_data?.bank_transaction_id ??
          acquirer_data?.rrn ??
          acquirer_data?.transaction_id ??
          "";

        if (!notes?.rollNo) {
          throw new Error("Invalid webhook payload: rollNo missing");
        }

        // check

        const [NTS_FORM, STUDENT, SESSION] = await Promise.all([
          AdmissionRequests.findOne({
            formNumber: rollNo,
          }),
          Student.findOne({ formNumber: rollNo }),
          SessionDatabaseManager.findOne({}),
        ]);

        // if (!NTS_FORM ||

        const ADMISSION_FORM = NTS_FORM.toObject();

        if (STUDENT) {
          throw new Error("Student already exists");
        }

        if (!NTS_FORM) {
          throw new Error("NTS Form Not Found");
        }

        // generate roll no]
        const ROLL_NO = await generateRollNumber(
          SESSION,
          mongoSession,
          null,
          NTS_FORM,
        );

        const BATCH = await generateBatchNameAndRollNumberSuffix(
          "cw-nts",
          SESSION.sessionYear,
          NTS_FORM,
          SESSION,
          mongoSession,
        );

        // console.log("ROLL NO", ROLL_NO);

        const student = new Student({
          ...ADMISSION_FORM,
          rollNo: ROLL_NO,
          batch: BATCH?.batchName ?? "NTS",
          status: "ACTIVE",
          sessionYear: notes?.sessionYear ?? "2026-2027",
        });

        await student.save({ session: mongoSession });
        // const MESSAGE_TEXT = `Dear ${ADMISSION_FORM?.name?.toUpperCase()} Congratulations! Your Careerwill NEET Offline admission is confirmed! Roll No: ${ROLL_NO} Batch: ${BATCH?.batchName?.trim()?.toUpperCase()} - Welcome to the Careerwill Family`;
        const MESSAGE_TEXT = `Dear ${ADMISSION_FORM?.name?.toUpperCase()} Congratulations! You have successfully enrolled in CW - NTS Roll No.:${ROLL_NO} Batch: ${BATCH?.batchName?.trim()?.toUpperCase()} Welcome to the CareerWill Family`;
        // const resp_1 = await Promise.all([
        let igst = false;
        if (!student) {
          throw new Error("Student not found");
        } else {
          if (student?.examCenter?.city === "") {
            igst = false;
          } else {
            if (
              rajasthanCities.includes(student?.examCenter?.city?.toLowerCase())
            ) {
              igst = false;
            } else {
              igst = true;
            }
          }
        }

        // create the fees submission
        // const UTR =
        //   acquirer_data?.upi_transaction_id ??
        //   acquirer_data?.bank_transaction_id ??
        //   acquirer_data?.rrn ??
        //   "";

        const FEES = new Fee({
          studentRollNo: ROLL_NO,
          totalFees: notes?.TF,
          discount: notes?.dsc,
          baseDiscount: notes?.BDS,
          finalFees: notes?.FF,
          approvedBy: notes.DSB,
          sessionYear: notes?.SY ?? "2026-2027",
          paidAmount: amountInRupees,
          pendingAmount: Number(notes?.FF) - amountInRupees,
          status: Number(notes?.FF) - amountInRupees <= 0 ? "PAID" : "UNPAID",
          remarks: notes?.DSR,
          updatedBy: "SYSTEM",
          submissions: [],
        });

        // const IDPTC = FEES.submissions.some((sub) => sub.paymentId === id);
        // const IDPTC_UTR = FEES.submissions.some(
        //   (sub) => sub?.UTR && sub?.UTR === UTR,
        // );

        // if (IDPTC || IDPTC_UTR) {
        //   throw new Error("Payment already processed");
        // }
        // ============================================================
        // 6. Generate Receipt Number (atomic)
        // ============================================================

        // let RECEIPT_NUMBER = `CWN/${counterDoc.counter}`;
        let RECEIPT_NUMBER = ``;
        // const course = (student.course || "").toLowerCase();

        try {
          RECEIPT_NUMBER = await generateReceiptNumberByCourseName(
            "cw-nts",
            "2026-2027",
            mongoSession,
          );
        } catch (error) {
          throw new Error("Internal server error" + JSON.stringify(error));
        }
        if (!RECEIPT_NUMBER) {
          throw new Error("Receipt number generation failed");
        }

        // ============================================================
        FEES.submissions.push({
          amount: amountInRupees,
          mode: `ONLINE/${METHOD}`,
          dateOfReceipt: parseDate(new Date()),
          receiptNumber: RECEIPT_NUMBER,
          UTR,
          orderId: "Payment Link",
          paymentId: id,
          updatedBy: email ?? "SYSTEM",
          dateTimeIST: DATE_IST,
          remark: notes?.dicountRemark,
          signature,
          GST_INFO: {
            CGST: igst ? 0 : CGST,
            SGST: igst ? 0 : SGST,
            IGST: igst ? TOTAL_GST : 0,
            TAXABLE_VALUE,
            TOTAL_AMT_BF_TAX: TAXABLE_VALUE,
          },
          razorpay: {
            orderId: "PAYMENT_LINK",
            paymentId: id,
            signature,
            rzp_status: "SUCCESS",
          },
        });

        await FEES.save({ session: mongoSession });
        NTS_FORM.admissionStatus = "ACTIVE";
        await NTS_FORM.save({ session: mongoSession });

        // const resp_1 = await Promise.all([
        const [message_1_1, message_1_2] = await Promise.all([
          sendTextMessage(
            MESSAGE_TEXT,
            TEMPLATE_IDS.NTS_ADMISSION_CONFIRMATION,
            ADMISSION_FORM?.mobileNumber,
          ),
          sendTextMessage(
            MESSAGE_TEXT,
            TEMPLATE_IDS.NTS_ADMISSION_CONFIRMATION,
            ADMISSION_FORM?.parent?.parentContact,
          ),
        ]);
        // await STUDENT.

        await mongoSession.commitTransaction();

        return;
      } catch (error) {
        console.log(error);

        if (mongoSession.inTransaction()) {
          await mongoSession.abortTransaction();
        }
        await ImpLogs.create([
          {
            generatedIn: "Razorpay Webhook ERROR",
            generatedFor: `Failed to process handlePaymentCaptured payment catch inner`,
            message: `${typeof payment}`,
            logObject: { payment, error: JSON.stringify(error?.message) },
          },
        ]);
        return;
      } finally {
        await mongoSession.endSession();
      }
    }
    return;
  } catch (err) {
    console.error("handlePaymentCaptured:", err);
    await ImpLogs.create([
      {
        generatedIn: "Razorpay Webhook ERROR",
        generatedFor: `Failed to process handlePaymentCaptured payment catch outer`,
        message: `${typeof payment}`,
        logObject: { payment, err },
      },
    ]);
    return;
  }
}

async function handlePaymentFailed(payment) {
  try {
    const { id, status, description, order_id, notes } = payment;
    if (notes.type !== "cwkotaoffline") {
      return;
    }
    if (!order_id) return;

    if (description == "Registration Fee") {
      const admission = await AdmissionRequests.findOne({
        "payment.razorpay.orderId": order_id,
      });
      if (!admission) return;

      // admission.feesStatus = "FAILED";
      // if (!admission) return;
      // Idempotency: Update only if not already marked success
      if (admission.feesStatus !== "PAID") {
        admission.feesStatus = "FAILED";
        admission.payment.razorpay.rzp_status = status;
        admission.payment.razorpay.orderId = order_id;
        admission.payment.razorpay.paymentId = id;
        await admission.save();
      }

      return;
    } else if (description == "CWSAT Registration Fee") {
      const testDate = new Date(process.env.CWSAT_TEST_DATE);
      const form = await CWSAT.findOne({
        "payment.razorpay.orderId": order_id,
        dateOfTest: testDate,
      });

      if (!form) return;

      if (form.feesStatus !== "PAID") {
        form.feesStatus = "FAILED";
        form.payment.razorpay.rzp_status = "FAILED";
        form.payment.razorpay.orderId = order_id;
        form.payment.razorpay.paymentId = id;
        await form.save();
      }
      return;
    } else if (description === "Fee Payment") {
      try {
        const feeInstallment = await OnlinePaymentStatusHandler.findOne({
          orderId: order_id,
        });
        if (!feeInstallment) {
          return;
        }

        if (
          feeInstallment.paymentStatus !== "PENDING_CONFIRMATION" ||
          feeInstallment.rzp_status !== "authorized"
        ) {
          return;
        }

        feeInstallment.rzp_status = status;
        await feeInstallment.save();
      } catch (err) {
        ImpLogs.create([
          {
            generatedIn: "Payment Failed webhook",
            generatedFor: "Failed Fees installment", // <- ADD THIS
            message: "N/A",
            logObject: payment,
          },
        ]);
      } finally {
        return;
      }
    } else {
      return;
    }
    // return;
  } catch (err) {
    await ImpLogs.create([
      {
        generatedIn: "Razorpay Webhook ERROR",
        generatedFor: `Failed to process handlePaymentFailed`,
        message: `${typeof payment}`,
        logObject: { payment, err },
      },
    ]);
    return;
  }
}

module.exports = router;
