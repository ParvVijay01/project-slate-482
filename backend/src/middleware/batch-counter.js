// const Student = require("./models/Student");

const SessionDatabaseManager = require("../models/SessionDatabaseManager");
const Student = require("../models/Student");

exports.getStudentCountByBatchNames = async (batchNames = []) => {
  if (!Array.isArray(batchNames) || batchNames.length === 0) {
    return {};
  }

  const names = batchNames.map((b) => b.toUpperCase().trim());

  const SESSION = await SessionDatabaseManager.findOne().populate(
    "sessionYear"
  );

  if (!SESSION?.sessionYear?.sessionYear) {
    throw new Error("Active session year not found");
  }

  const sessionYearname = SESSION.sessionYear.sessionYear.trim().toLowerCase();

  const results = await Student.aggregate([
    {
      $match: {
        batch: { $in: names },
        sessionYear: sessionYearname,
      },
    },
    {
      $group: {
        _id: "$batch",
        count: { $sum: 1 },
      },
    },
  ]);

  const response = {};
  names.forEach((name) => {
    const found = results.find((r) => r._id === name);
    response[name] = found ? found.count : 0;
  });

  return response;
};

exports.validateFeesPayload = (data) => {
  const errors = [];

  const {
    totalFees,
    discount,
    finalFees,
    paidAmount,
    pendingAmount,
    approvedBy,
    dueDate,
    status,
    submissions,
  } = data;

  // ----------------------------------------
  // 1. TOTAL FEES
  // ----------------------------------------
  if (totalFees == null || totalFees < 0) {
    errors.push("Total fees must be a valid positive number.");
  }

  // ----------------------------------------
  // 2. DISCOUNT
  // ----------------------------------------
  if (discount < 0) {
    errors.push("Discount cannot be negative.");
  }

  if (discount > totalFees) {
    errors.push("Discount cannot be greater than Total Fees.");
  }

  // ----------------------------------------
  // 3. FINAL FEES
  // ----------------------------------------
  if (finalFees !== totalFees - discount) {
    errors.push(
      `Final fees (${finalFees}) must be equal to Total Fees - Discount (${
        totalFees - discount
      }).`
    );
  }

  // ----------------------------------------
  // 4. PAID AMOUNT
  // ----------------------------------------
  if (paidAmount < 0) {
    errors.push("Paid amount cannot be negative.");
  }

  if (paidAmount > finalFees) {
    errors.push("Paid amount cannot exceed Final Fees.");
  }

  // ----------------------------------------
  // 5. PENDING AMOUNT
  // ----------------------------------------
  if (pendingAmount !== finalFees - paidAmount) {
    errors.push(
      `Pending amount must be Final Fees - Paid Amount (${
        finalFees - paidAmount
      }).`
    );
  }

  // ----------------------------------------
  // 6. STATUS
  // ----------------------------------------
  if (!["UNPAID", "PARTIAL", "PAID"].includes(status)) {
    errors.push("Invalid status value.");
  }

  if (status === "UNPAID" && paidAmount !== 0) {
    errors.push("Status UNPAID requires paidAmount = 0.");
  }

  if (status === "PAID" && paidAmount !== finalFees) {
    errors.push("Status PAID requires paidAmount = finalFees.");
  }

  if (status === "PARTIAL" && !(paidAmount > 0 && paidAmount < finalFees)) {
    errors.push(
      "Status PARTIAL requires paidAmount between 1 and finalFees-1."
    );
  }

  // ----------------------------------------
  // 7. APPROVED BY
  // ----------------------------------------
  if (!approvedBy || approvedBy.trim().length < 2) {
    errors.push("Approved By is required.");
  }

  // ----------------------------------------
  // 8. DUE DATE
  // ----------------------------------------
  if (dueDate && isNaN(new Date(dueDate).getTime())) {
    errors.push("Invalid due date format.");
  }

  // ----------------------------------------
  // 9. SUBMISSIONS LIST
  // ----------------------------------------
  if (!Array.isArray(submissions)) {
    errors.push("Submissions must be an array.");
  } else {
    submissions.forEach((sub, index) => {
      if (!sub.amount || sub.amount <= 0) {
        errors.push(`Submission[${index}] amount must be > 0.`);
      }
      if (!sub.mode) {
        errors.push(`Submission[${index}] mode is required.`);
      }
      if (["ONLINE", "UPI"].includes(sub.mode) && !sub.paymentId) {
        errors.push(
          `Submission[${index}] must contain paymentId when mode is ONLINE or UPI.`
        );
      }
    });
  }

  return errors;
};
