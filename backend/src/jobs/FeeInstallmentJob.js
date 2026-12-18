// const cron = require("node-cron");
// const mongoose = require("mongoose");
// const OnlinePaymentStatusHandler = require("../models/OnlinePaymentStatusHandler");
// const JobLogs = require("../models/JobLogs");
// const Settings = require("../models/Settings");
// const { decryptTextSecret } = require("../helper/crypto");
// const Razorpay = require("razorpay");
// const AdmisisonFormPaymentReceiptCounter = require("../models/AdmisisonFormPaymentReceiptCounter");
// const Fee = require("../models/Fee");
// const ReceiptManager = require("../models/ReceiptManager");
// const ImpLogs = require("../models/ImpLogs");
// const { parseDate } = require("../helper/RollNumber");

// cron.schedule(
//   "0 21 * * *",
//   async () => {
//     // console.log("running a task every minute");
//     const session = await mongoose.startSession();
//     session.startTransaction();
//     console.log("RUNNING CRON");

//     const INITIAL_PAYMENTS = await OnlinePaymentStatusHandler.find({
//       paymentStatus: "PENDING_CONFIRMATION",
//       rzp_status: "authorized",
//     }).session(session);

//     const EVENT_TIME = new Date();
//     const TIME_UTC = EVENT_TIME.toLocaleTimeString("en-GB", {
//       timeZone: "UTC",
//     });
//     const TIME_IST = EVENT_TIME.toLocaleTimeString("en-IN", {
//       timeZone: "Asia/Kolkata",
//     });

//     const JOB_LOG = new JobLogs({
//       jobName: "Fee Installment Job",
//       jobDate: new Date(),
//       startTimeUTC: TIME_UTC,
//       startTimeIST: TIME_IST,
//       status: "PARTIAL",
//       note: INITIAL_PAYMENTS.length === 0 ? "0 Pending payments" : null,
//       details: {
//         initialPendingPayments: INITIAL_PAYMENTS,
//         totalPendingPaymentsFound: INITIAL_PAYMENTS.length,
//         totalAmountAdjusted: 0,
//         totalPendingPaymentFailed: 0,
//         totalPendingPaymentCaptured: 0,
//         updatedPayments: [],
//       },
//       error: [],
//     });

//     await JOB_LOG.save(); // Keep JobLog Out of transaction
//     if (INITIAL_PAYMENTS.length === 0) {
//       await session.commitTransaction();
//       session.endSession();
//       return;
//     }
//     try {
//       // update the JobLog
//       const SETTINGS = await Settings.findOne();
//       if (
//         !SETTINGS?.razorpay?.key ||
//         !SETTINGS?.razorpay?.secret?.cipherTextB64
//       ) {
//         throw new Error("Razorpay configuration missing");
//       }

//       const SECRET = decryptTextSecret(
//         SETTINGS.razorpay.secret.cipherTextB64,
//         SETTINGS.razorpay.secret.ivB64,
//         SETTINGS.razorpay.secret.tagB64
//       );

//       const RAZORPAY_INSTANCE = new Razorpay({
//         key_id: SETTINGS.razorpay.key,
//         key_secret: SECRET,
//       });

//       for (const PENDING_PAYMENT of INITIAL_PAYMENTS) {
//         let FETCHED_PAYMENT = null;
//         await new Promise((r) => setTimeout(r, 150));
//         try {
//           if (PENDING_PAYMENT?.paymentId) {
//             FETCHED_PAYMENT = await RAZORPAY_INSTANCE.payments.fetch(
//               PENDING_PAYMENT?.paymentId
//             );
//           } else {
//             const response = await RAZORPAY_INSTANCE.orders.fetchPayments(
//               PENDING_PAYMENT.orderId
//             );
//             FETCHED_PAYMENT = response?.items?.sort(
//               (a, b) => b.created_at - a.created_at
//             )[0];
//           }
//         } catch (error) {
//           const error_log = { whileFetchingPayment: error };
//           JOB_LOG.error.push(error_log);
//           continue;
//         }
//         const PREV = PENDING_PAYMENT.toObject();
//         // console.log(PREV);
//         console.log(FETCHED_PAYMENT);

//         if (!FETCHED_PAYMENT) {
//           continue;
//         }

//         if (
//           FETCHED_PAYMENT.status !== "captured" &&
//           FETCHED_PAYMENT.status !== "failed"
//         ) {
//           continue;
//         }

//         // payment status updated
//         if (FETCHED_PAYMENT.status === "failed") {
//           PENDING_PAYMENT.paymentStatus = "FAILED";
//           PENDING_PAYMENT.rzp_status = FETCHED_PAYMENT.status;
//           PENDING_PAYMENT.paymentId = FETCHED_PAYMENT?.id || "NA";
//           // await PENDING_PAYMENT.save({ session });
//           JOB_LOG.details.totalPendingPaymentFailed += 1;
//           JOB_LOG.details.updatedPayments.push({
//             previous: PREV,
//             updated: PENDING_PAYMENT,
//           });
//           await Promise.all([
//             JOB_LOG.save(),
//             PENDING_PAYMENT.save({ session }),
//           ]);
//         } else if (FETCHED_PAYMENT.status === "captured") {
//           if (!PENDING_PAYMENT.rollNumber) {
//             continue;
//           }

//           const FEES = await Fee.findOne(
//             { studentRollNo: PENDING_PAYMENT.rollNumber },
//             null,
//             {
//               session,
//             }
//           );

//           if (!FEES) {
//             continue;
//           }

//           //! Imp
//           //! Check wether the payment is already updated to the student fees collection
//           const CURRENT_SUBMISSIONS = FEES.submissions;

//           if (
//             Array.isArray(CURRENT_SUBMISSIONS) &&
//             CURRENT_SUBMISSIONS.length > 0
//           ) {
//             const isPaymentAlreadyUpdated = CURRENT_SUBMISSIONS.some(
//               (sub) => sub.paymentId === FETCHED_PAYMENT?.id
//             );
//             if (isPaymentAlreadyUpdated) continue;
//           }

//           const counterDoc =
//             await AdmisisonFormPaymentReceiptCounter.findOneAndUpdate(
//               {},
//               { $inc: { counter: 1 } },
//               { new: true, upsert: true, session }
//             );

//           const RECEIPT = `CWN/${counterDoc.counter}`;
//           const amountPaise = Number(FETCHED_PAYMENT.amount);
//           const amountRupees = amountPaise / 100;
//           const TAXABLE_VALUE = Number((amountRupees / 1.18).toFixed(2));
//           const TOTAL_GST = Number((amountRupees - TAXABLE_VALUE).toFixed(2));
//           const CGST = TOTAL_GST / 2;
//           const SGST = TOTAL_GST / 2;
//           const UTR =
//             FETCHED_PAYMENT.acquirer_data?.upi_transaction_id ??
//             FETCHED_PAYMENT.acquirer_data?.bank_transaction_id ??
//             FETCHED_PAYMENT.acquirer_data?.rrn ??
//             "";

//           FEES.submissions.push({
//             amount: amountRupees,
//             mode: `ONLINE/${(
//               FETCHED_PAYMENT.method || "UNKNOWN"
//             ).toUpperCase()}`,
//             dateOfReceipt: parseDate(new Date()),
//             receiptNumber: RECEIPT,
//             UTR,
//             orderId: PENDING_PAYMENT.orderId,
//             paymentId: FETCHED_PAYMENT.id,
//             signature: PENDING_PAYMENT?.signature || "NR Cron Job Updater",
//             GST_INFO: {
//               CGST,
//               SGST,
//               TAXABLE_VALUE,
//               TOTAL_AMT_BF_TAX: TAXABLE_VALUE,
//             },
//             razorpay: {
//               orderId: PENDING_PAYMENT.orderId,
//               paymentId: FETCHED_PAYMENT.id,
//               rzp_status: "captured",
//             },
//           });

//           FEES.paidAmount = Number((FEES.paidAmount + amountRupees).toFixed(2));
//           FEES.pendingAmount = Number(
//             (FEES.finalFees - FEES.paidAmount).toFixed(2)
//           );
//           FEES.status =
//             FEES.pendingAmount === 0
//               ? "PAID"
//               : FEES.paidAmount === 0
//               ? "UNPAID"
//               : "PARTIAL";

//           // await FEES.save({ session });
//           PENDING_PAYMENT.paymentStatus = "PAID";
//           PENDING_PAYMENT.rzp_status = "captured";
//           PENDING_PAYMENT.paymentId = PENDING_PAYMENT?.paymentId
//             ? PENDING_PAYMENT.paymentId
//             : FETCHED_PAYMENT.id;
//           PENDING_PAYMENT.UTR = UTR;

//           //update the receipt

//           const RCP_MANAGER = new ReceiptManager({
//             formNumber: PENDING_PAYMENT.rollNumber,
//             formType: "Fee Installment from CROP JOB updater",
//             receiptNumber: RECEIPT,
//             generatedFor: "Online fee payment updatation",
//             generatedIn: "FeeInstallment Cron Job",
//             generatedAt: parseDate(new Date()),
//           });

//           // update the cronjob object
//           JOB_LOG.details.totalPendingPaymentCaptured += 1;
//           JOB_LOG.details.totalAmountAdjusted += amountRupees;
//           JOB_LOG.details.updatedPayments.push({
//             previous: PREV,
//             updated: PENDING_PAYMENT,
//           });
//           await Promise.all([
//             JOB_LOG.save(),
//             PENDING_PAYMENT.save({ session }),
//             FEES.save({ session }),
//             RCP_MANAGER.save({ session }),
//           ]);
//         } else {
//           await ImpLogs.create(
//             [
//               {
//                 generatedIn: "Razorpay Unknown status",
//                 generatedFor: `Unknown status !`,
//                 message: `unhandled status`,
//                 logObject: { FETCHED_PAYMENT, PENDING_PAYMENT },
//               },
//             ],
//             { session }
//           );
//         }
//       }
//       JOB_LOG.status = "COMPLETED";
//       await session.commitTransaction();

//       // fetch al those payment whose now being captured or failed
//     } catch (error) {
//       await session.abortTransaction();
//       const error_log = { cronJobError: error };
//       JOB_LOG.error.push(error_log);
//       JOB_LOG.save();
//       console.log(error);

//       // session.endSession();
//     } finally {
//       session.endSession();
//     }
//   },
//   { timezone: "Asia/Kolkata" }
// );
