import { Refund } from "@/types/refund";

const refundsDummy: Refund[] = [
  // 🔹 10 PENDING refunds
  ...Array.from({ length: 10 }, (_, i) => ({
    rollNumber: Number(`${i + 1}`),
    refundAmount: 2000 + i * 100,
    reason: "Duplicate payment",
    status: "PENDING",
    approvedBy: "N/A",
    _id: `refund_${i + 1}`,
    submission: {
      UTR: "",
      transactionId: "",
    },
  })),

  // 🔹 10 APPROVED refunds
  ...Array.from({ length: 10 }, (_, i) => ({
    rollNumber: Number(`${i + 1}`),
    refundAmount: 2500 + i * 100,
    reason: "Fee adjustment",
    status: "APPROVED",
    approvedBy: "N/A",
    _id: `refund_${i + 1}`,
    submission: {
      UTR: "",
      transactionId: "",
    },
  })),

  // 🔹 10 REJECTED refunds
  ...Array.from({ length: 10 }, (_, i) => ({
    rollNumber: Number(`${i + 1}`),
    refundAmount: 1800 + i * 50,
    reason: "Invalid request",
    status: "REJECTED",
    approvedBy: "N/A",
    _id: `refund_${i + 1}`,
    submission: {
      UTR: "",
      transactionId: "",
    },
  })),

  // 🔹 10 PROCESSED refunds (with submission details)
  ...Array.from({ length: 10 }, (_, i) => ({
    rollNumber: Number(`${i + 1}`),
    _id: `refund_${i + 1}`,
    refundAmount: 2700 + i * 120,
    reason: "Duplicate payment",
    status: "PROCESSED",
    approvedBy: "N/A",
    submission: {
      mode: "Online",
      refundDate: new Date(),
      receiptNumber: `RCPT${4000 + i}`,
      UTR: `UTR${9000 + i}`,
      transactionId: `TXN${7000 + i}`,
      bankDetails: {
        accountHolderName: "vishal bala",
        accountNumber: `12345678${900 + i}`,
        IFSC: "SBIN0001234",
      },
    },
  })),
];

export default refundsDummy;
