const { default: mongoose } = require("mongoose");
const {
  generateReceiptNumberByCourseName,
} = require("../helper/receiptGenerator");
const { parseDate } = require("../helper/RollNumber");
const Fee = require("../models/Fee");
const ReceiptManager = require("../models/ReceiptManager");
const Student = require("../models/Student");
const User = require("../models/User");
const FeeUpdationLogs = require("../models/FeeUpdationLogs");
const ExcelJS = require("exceljs");
const GreenCards = require("../models/GreenCards");
const rajasthanCities = require("../helper/cities");

exports.createFeeSubmission = async (req, res) => {
  // create if fee is null otherwise update
  const {
    studentRollNo,
    totalFees,
    discount,
    finalFees,
    approvedBy,
    paidAmount,
    dueDate,
    mode,
    dateOfReceipt,
    remark,
    UTR,
  } = req.body;
  const { email } = req.query;

  if (!studentRollNo) {
    return res.status(400).json({ message: "Roll number is required" });
  }

  if (paidAmount === undefined || paidAmount === null) {
    return res.status(400).json({ message: "Paid Amount is required" });
  }

  if (!mode) {
    return res.status(400).json({ message: "Mode of Payment is required" });
  }

  if (!dateOfReceipt) {
    return res.status(400).json({ message: "Date of Receipt is required" });
  }

  if (!email) {
    return res.status(400).json({ message: "Email is required" });
  }

  const USER = await User.findOne({ email });

  if (!USER) {
    return res.status(400).json({
      success: false,
      message: `User Not Exists With This Mail`,
    });
  }

  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const student = await Student.findOne({
      rollNo: studentRollNo,
    }).session(session);

    if (!student) {
      throw new Error("Student not found");
    }

    let feeDoc = await Fee.findOne({
      studentRollNo: studentRollNo,
    }).session(session);
    const DATE_IST = new Date().toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
    });
    if (!feeDoc) {
      // Create new fee document with studentName and studentRollNo
      if (!finalFees) {
        throw new Error("Final Fees is required");
      }

      if (Number(finalFees) !== Number(paidAmount) && !dueDate) {
        throw new Error("Due Date is required");
      }

      let receiptNo = "";
      try {
        receiptNo = await generateReceiptNumberByCourseName(
          student?.course,
          student?.sessionYear,
          session,
        );
      } catch (error) {
        throw new Error("Internal server error");
      }

      const amountInRupees = Number(paidAmount);
      const TAXABLE_VALUE = Number((amountInRupees / 1.18).toFixed(2));
      const TOTAL_GST = Number((amountInRupees - TAXABLE_VALUE).toFixed(2));
      const CGST = Number((TOTAL_GST / 2).toFixed(2));
      const SGST = Number((TOTAL_GST / 2).toFixed(2));

      let igst = false;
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

      console.log(igst);

      feeDoc = new Fee({
        studentRollNo,
        totalFees: Number(totalFees),
        discount: Number(discount),
        finalFees: Number(finalFees),
        approvedBy,
        paidAmount: Number(paidAmount),
        dueDate: parseDate(dueDate),
        pendingAmount: Number(finalFees) - Number(paidAmount),
        status: Number(finalFees) === Number(paidAmount) ? "PAID" : "PARTIAL",
        updatedBy: USER?.email || "SYSTEM",
        submissions: [
          {
            dateOfReceipt: parseDate(dateOfReceipt),
            updatedBy: USER?.email || "SYSTEM",
            dateTimeIST: DATE_IST,
            amount: Number(paidAmount),
            mode: `OFFLINE/${mode}`,
            receiptNumber: receiptNo,
            UTR,
            GST_INFO: {
              CGST: igst ? 0 : CGST,
              SGST: igst ? 0 : SGST,
              IGST: igst ? TOTAL_GST : 0,
              TAXABLE_VALUE,
              TOTAL_AMT_BF_TAX: Number(
                (amountInRupees - (CGST + SGST)).toFixed(2),
              ),
            },
          },
        ],
      });

      await FeeUpdationLogs.create(
        [
          {
            updatedBy: USER?.email || "SYSTEM",
            operation: "ADDING",
            description: "Confirmation of Admission without fees",
            date: DATE_IST,
          },
        ],
        { session },
      );

      await feeDoc.save({ session });
      const DATE = parseDate(new Date());
      await new ReceiptManager({
        formNumber: `RN ${studentRollNo}`,
        formType: "Fee Installment",
        receiptNumber: receiptNo,
        generatedFor: `For Submitting and Creating fee installment of ${paidAmount}`,
        generatedIn: "Add Installment Controller",
        generatedAt: DATE,
        notes: `NA`,
      }).save({ session });

      await session.commitTransaction();
      // session.endSession();

      return res.status(200).json({
        message: "Fee record updated successfully",
        fee: feeDoc,
        submission: {
          dateOfReceipt: DATE,
          amount: paidAmount,
          mode,
          receiptNumber: receiptNo,
          paymentId: UTR,
          UTR,
          GST_INFO: {
            CGST: igst ? 0 : CGST,
            SGST: igst ? 0 : SGST,
            IGST: igst ? TOTAL_GST : 0,
            TAXABLE_VALUE,
            TOTAL_AMT_BF_TAX: Number(
              (amountInRupees - (CGST + SGST)).toFixed(2),
            ),
          },
          address: student?.currentAddress || "",
          course: student?.course || "course",
        },
      });
    } else {
      if (Number(feeDoc.paidAmount) > Number(feeDoc.finalFees)) {
        throw new Error("Paid amount exceeds pending fees");
      }

      const alreadyExists = feeDoc.submissions.some((sub) => {
        if (!sub?.UTR) return false;

        const utr = sub.UTR.toLowerCase();

        if (utr === "cash") return false;

        return utr === UTR.toLowerCase();
      });

      if (alreadyExists) {
        throw new Error("Duplicate payment detected (UTR already exists)");
      }
      feeDoc.paidAmount = Number(feeDoc.paidAmount) + Number(paidAmount);

      // console.log(feeDoc.paidAmount);
      // console.log(feeDoc.finalFees);

      if (feeDoc.finalFees < feeDoc.paidAmount) {
        throw new Error("Paid amount is exceeding the final fees");
      }
      // feeDoc.dueDate = dueDate ? parseDate(dueDate) : parseDate(new Date());
      if (dueDate) {
        feeDoc.dueDate = parseDate(dueDate);
      }

      if (feeDoc.installment || feeDoc.installments.second) {
        feeDoc.installments.second.dueDate = parseDate(dueDate);
      }

      const amountInRupees = Number(paidAmount);
      const TAXABLE_VALUE = Number((amountInRupees / 1.18).toFixed(2));
      const TOTAL_GST = Number((amountInRupees - TAXABLE_VALUE).toFixed(2));
      const CGST = Number((TOTAL_GST / 2).toFixed(2));
      const SGST = Number((TOTAL_GST / 2).toFixed(2));

      let receiptNo = "";
      let igst = false;
      try {
        receiptNo = await generateReceiptNumberByCourseName(
          student?.course,
          student?.sessionYear,
          session,
        );
      } catch (error) {
        throw new Error(`Internal server error ${error?.message}`);
      }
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
      // console.log("2", igst);
      feeDoc.pendingAmount = Number(feeDoc.pendingAmount) - Number(paidAmount);
      feeDoc.status =
        Number(feeDoc.finalFees) == Number(feeDoc.paidAmount)
          ? "PAID"
          : "PARTIAL";
      const date = parseDate(new Date());
      // update the first and second installment
      if (
        Array.isArray(feeDoc.submissions) &&
        feeDoc.submissions.length === 1
      ) {
        if (
          feeDoc?.installments &&
          amountInRupees < Number(feeDoc?.installments?.first?.amount)
        ) {
          // first installment is less than asked
          feeDoc.installments.second.amount =
            Number(feeDoc.finalFees) - Number(feeDoc.paidAmount);
          feeDoc.installments.first.amount = amountInRupees;
          feeDoc.installments.first.remark = remark;
          feeDoc.installments.first.paid = true;
        }
      }
      if (
        Array.isArray(feeDoc.submissions) &&
        feeDoc.submissions.length === 2
      ) {
        if (
          feeDoc?.installments &&
          amountInRupees < Number(feeDoc?.installments?.second?.amount)
        ) {
          // first installment is less than asked
          feeDoc.installments.second.amount = amountInRupees;
          feeDoc.installments.second.remark = remark;
          feeDoc.installments.second.paid = true;
        }
      }

      feeDoc.submissions.push({
        dateOfReceipt: dateOfReceipt
          ? parseDate(dateOfReceipt)
          : parseDate(new Date()),
        amount: paidAmount,
        mode: `OFFLINE/${mode}`,
        updatedBy: USER?.email || "SYSTEM",
        dateTimeIST: DATE_IST,
        receiptNumber: receiptNo,
        remark,
        paymentId: UTR,
        UTR,
        GST_INFO: {
          CGST: igst ? 0 : CGST,
          SGST: igst ? 0 : SGST,
          IGST: igst ? TOTAL_GST : 0,
          TAXABLE_VALUE,
          TOTAL_AMT_BF_TAX: Number((amountInRupees - (CGST + SGST)).toFixed(2)),
        },
      });

      await feeDoc.save({ session });
      // check the fees status
      if (
        Number(feeDoc.finalFees) === Number(feeDoc.paidAmount) &&
        student.idCard
      ) {
        // const date1 = new Date(feeDoc?.submissions[0]?.dateOfReceipt);
        // const date2 = new Date(feeDoc?.submissions[1]?.dateOfReceipt);
        // const diffInMs = Math.abs(date2 - date1);
        // const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));
        // if (
        //   Number(feeDoc.finalFees) === Number(feeDoc.paidAmount) &&
        //   student.idCard &&
        //   diffInDays > 1
        // ) {
        const card = new GreenCards({
          rollNo: studentRollNo,
          reason: "100% Fees Submitted",
        });

        await card.save({ session: session });
        // }
      }

      await new ReceiptManager({
        formNumber: `RN ${studentRollNo}`,
        formType: "Fee Installment",
        receiptNumber: receiptNo,
        generatedFor: `For Submitting ${feeDoc.submissions.length} No of Installments of amount ${paidAmount}`,
        generatedIn: "Add Installment Controller",
        generatedAt: date,
        notes: `NA`,
      }).save({ session });
      await session.commitTransaction();
      return res.status(200).json({
        message: "Fee record updated successfully",
        fee: feeDoc,
        submission: {
          dateOfReceipt: date,
          amount: paidAmount,
          mode,
          receiptNumber: receiptNo,
          paymentId: UTR,
          UTR,
          GST_INFO: {
            CGST: igst ? 0 : CGST,
            SGST: igst ? 0 : SGST,
            IGST: igst ? TOTAL_GST : 0,
            TAXABLE_VALUE,
            TOTAL_AMT_BF_TAX: Number(
              (amountInRupees - (CGST + SGST)).toFixed(2),
            ),
          },
          address: student?.currentAddress || "",
          course: student?.course || "course",
        },
      });
    }
  } catch (err) {
    await session.abortTransaction();
    // session.endSession();
    console.error("Error creating fee submission:", err);
    return res
      .status(500)
      .json({ message: "Internal server error", err: err?.message });
  } finally {
    session.endSession();
  }
};

exports.getAllFees = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1; // Default page = 1
    const limit = parseInt(req.query.limit) || 10; // Default limit = 10
    const status = req.query.status || "DEFAULT"; // Default limit = 10
    const skip = (page - 1) * limit;

    let total;
    let fees;

    // console.log(status);

    if (status === "DEFAULT") {
      fees = await Fee.find().skip(skip).limit(limit);
      total = await Fee.countDocuments();
    } else {
      fees = await Fee.find({ status: status }).skip(skip).limit(limit);
      total = await Fee.countDocuments({ status: status });
    }

    // For each fee, fetch the student name by rollNo
    const feesWithNames = await Promise.all(
      fees.map(async (fee) => {
        const student = await Student.findOne({ rollNo: fee.studentRollNo });
        // console.log(student);

        return {
          ...fee.toObject(),
          studentName: student ? student.name : "Unknown",
          batch: student ? student.batch : "Unknown",
          sessionYear: student ? student.sessionYear : "Unknown",
          studentMobile: student ? student.mobileNumber : "-", // Student's mobile number
          parentMobile: student ? student.parent.parentContact : "-", // Parent's mobile number
        };
      }),
    );

    res.status(200).json({
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalItems: total,
      itemsPerPage: limit,
      data: feesWithNames,
    });
  } catch (err) {
    console.error("Error fetching paginated fees:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};

exports.updateFeeOfStudent = async (req, res) => {
  const { paidAmount, date } = req.body;
  const feeId = req.params.id;

  try {
    const fee = await Fee.findById(feeId);
    if (!fee) {
      return res.status(404).json({ message: "Fee record not found" });
    }

    // Add new submission
    fee.paidAmount += paidAmount;
    fee.submissions.push({
      date: date ? new Date(date) : new Date(),
      amount: paidAmount,
    });
    // Recalculate status
    fee.status = fee.amount === fee.paidAmount ? "PAID" : "PARTIAL";

    await fee.save();
    res.status(200).json({ message: "Fee record updated successfully", fee });
  } catch (err) {
    console.error("Error updating fee record:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};

exports.getFeesByRollNumber = async (req, res) => {
  try {
    const { rollNo } = req.params;

    if (!rollNo) {
      return res.status(400).json({ message: "Roll number is required" });
    }

    const student = await Student.findOne({ rollNo });
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    const fees = await Fee.find({ studentRollNo: rollNo });
    res.status(200).json({
      fees,
      studentName: student.name,
      studentMobile: student.mobileNumber,
      whatsAppNumber: student.whatsAppNumber,
      parentMobile: student.parent.parentContact,
      parentWhatsapp: student.parent.parentWhatsapp,
      email: student.email,
      address: student.currentAddress,
      state: student.state,
      batch: student.batch,
      sessionYear: student.sessionYear,
      course: student.course,
    });
  } catch (err) {
    console.error("Error fetching fees by roll number:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};

exports.getAllStudentsHavingFeePending = async (req, res) => {
  try {
    const student = await Fee.find(
      { status: { $ne: "PAID" } },
      { studentRollNo: 1, _id: 0, pendingAmount: 1 },
    );
    if (!student) {
      return res.status(404).json({ message: "No Fees Pending found" });
    }

    // const fees = await Fee.find({ studentRollNo: rollNo });
    res.status(200).json({
      pendindFees: [student.map((fees) => fees.studentRollNo)],
      total: student.reduce((acc, student) => {
        return acc + Number(student.pendingAmount);
      }, 0),
    });
  } catch (err) {
    console.error("Error fetching fees by roll number:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};

exports.updateFinalFeesAndApprovedBy = async (req, res) => {
  try {
    const { studentRollNo, finalFees, approvedBy } = req.body;

    if (!studentRollNo) {
      return res.status(400).json({
        success: false,
        message: "Student roll number is required",
      });
    }

    if (!finalFees || isNaN(finalFees) || Number(finalFees) < 0) {
      return res.status(400).json({
        success: false,
        message: "Valid final fees amount is required",
      });
    }

    const feeDoc = await Fee.findOne({ studentRollNo });

    if (!feeDoc) {
      return res.status(404).json({
        success: false,
        message: `No fee record found for roll number: ${studentRollNo}`,
      });
    }

    const student = await Student.findOne({ rollNo: studentRollNo });
    if (!student) {
      return res.status(404).json({
        success: false,
        message: `Student not found with roll number: ${studentRollNo}`,
      });
    }

    // SYNC paidAmount with submission records before updating final fees
    const calculatedPaidAmount = feeDoc.submissions?.reduce(
      (sum, s) => sum + (Number(s.amount) || 0),
      0,
    );

    if (calculatedPaidAmount !== feeDoc.paidAmount) {
      feeDoc.paidAmount = calculatedPaidAmount;
    }

    // Update fields
    feeDoc.finalFees = Number(finalFees);
    if (approvedBy) feeDoc.approvedBy = approvedBy;

    // Recompute pendingAmount
    feeDoc.pendingAmount = Number(feeDoc.finalFees) - Number(feeDoc.paidAmount);

    // Determine status correctly
    if (feeDoc.pendingAmount <= 0) {
      feeDoc.status = "PAID";
      feeDoc.pendingAmount = 0;
    } else if (feeDoc.paidAmount > 0) {
      feeDoc.status = "PARTIAL";
    } else {
      feeDoc.status = "UNPAID";
    }

    await feeDoc.save();

    return res.status(200).json({
      success: true,
      message: "Fee details updated successfully",
      data: {
        studentRollNo: feeDoc.studentRollNo,
        studentName: student.name,
        totalFees: feeDoc.totalFees,
        discount: feeDoc.discount,
        finalFees: feeDoc.finalFees,
        approvedBy: feeDoc.approvedBy,
        paidAmount: feeDoc.paidAmount,
        pendingAmount: feeDoc.pendingAmount,
        status: feeDoc.status,
        submissionsCount: feeDoc.submissions?.length || 0,
      },
    });
  } catch (error) {
    console.error("Error updating final fees and approved by:", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong while updating fee details",
      error: error.message,
    });
  }
};

exports.getStudentAddressByRollNumber = async (req, res) => {
  try {
    const { rollNo } = req.params;

    if (!rollNo) {
      return res.status(400).json({
        success: false,
        message: "Roll number is required",
      });
    }

    const student = await Student.findOne({ rollNo });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: `Student not found with roll number: ${rollNo}`,
      });
    }

    // const BATCH

    // console.log(student);

    return res.status(200).json({
      success: true,
      message: "Student address fetched successfully",
      data: {
        rollNo: student.rollNo,
        name: student.name,
        currentAddress: student.currentAddress || "",
        batch: student.batch || "",
        sessionYear: student.sessionYear || "",
        course: student.course || "",
      },
    });
  } catch (error) {
    console.error("Error fetching student address:", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong while fetching student address",
      error: error.message,
    });
  }
};

exports.updateFinalFeesAndApprovedByDiscount = async (req, res) => {
  try {
    const { studentRollNo, discount, approvedBy, remarks } = req.body;
    const { email } = req.query;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: `Invalid email address`,
      });
    }

    const USER = await User.findOne({ email });

    if (!USER) {
      return res.status(400).json({
        success: false,
        message: `User Not Exists With This Mail`,
      });
    }

    if (!studentRollNo) {
      return res.status(400).json({
        success: false,
        message: "Student roll number is required",
      });
    }
    const DATE_IST = new Date().toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
    });

    if (discount === undefined || isNaN(discount) || Number(discount) < 0) {
      return res.status(400).json({
        success: false,
        message: "Valid discount amount is required",
      });
    }

    const feeDoc = await Fee.findOne({ studentRollNo });

    if (!feeDoc) {
      return res.status(404).json({
        success: false,
        message: `No fee record found for roll number: ${studentRollNo}`,
      });
    }

    if (Number(discount) >= Number(feeDoc.totalFees)) {
      return res.status(400).json({
        success: false,
        message: `Discount cannot be greater than or equal to total fees`,
      });
    }

    const student = await Student.findOne({ rollNo: studentRollNo });
    if (!student) {
      return res.status(404).json({
        success: false,
        message: `Student not found with roll number: ${studentRollNo}`,
      });
    }

    // SYNC paidAmount with submission records before updating
    const calculatedPaidAmount = feeDoc.submissions?.reduce(
      (sum, s) => sum + (Number(s.amount) || 0),
      0,
    );

    if (calculatedPaidAmount !== feeDoc.paidAmount) {
      feeDoc.paidAmount = calculatedPaidAmount;
    }

    const PREV_DISCOUNT = Number(feeDoc.discount);

    // Update discount
    feeDoc.discount = Number(discount);

    // Recalculate final fees
    feeDoc.finalFees = Number(feeDoc.totalFees) - Number(feeDoc.discount);

    // Update approvedBy if provided
    if (approvedBy) feeDoc.approvedBy = approvedBy;

    // Recompute pending amount
    feeDoc.pendingAmount = Number(feeDoc.finalFees) - Number(feeDoc.paidAmount);

    // Update status
    if (feeDoc.pendingAmount <= 0) {
      feeDoc.status = "PAID";
      feeDoc.pendingAmount = 0;
    } else if (feeDoc.paidAmount > 0) {
      feeDoc.status = "PARTIAL";
    } else {
      feeDoc.status = "UNPAID";
    }

    feeDoc.updatedBy = USER?.email || "SYSTEM";
    feeDoc.remarks = remarks;

    await feeDoc.save();

    await FeeUpdationLogs.create([
      {
        updatedBy: USER?.email || "SYSTEM",
        operation: "UPDATING",
        description: `Updating Fee Details Prev Discont ${PREV_DISCOUNT} to ${discount}`,
        date: DATE_IST,
      },
    ]);

    return res.status(200).json({
      success: true,
      message: "Fee details updated successfully",
      data: {
        studentRollNo: feeDoc.studentRollNo,
        studentName: student.name,
        totalFees: feeDoc.totalFees,
        discount: feeDoc.discount,
        finalFees: feeDoc.finalFees,
        approvedBy: feeDoc.approvedBy,
        paidAmount: feeDoc.paidAmount,
        pendingAmount: feeDoc.pendingAmount,
        status: feeDoc.status,
        submissionsCount: feeDoc.submissions?.length || 0,
      },
    });
  } catch (error) {
    console.error("Error updating final fees and approved by:", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong while updating fee details",
      error: error.message,
    });
  }
};

exports.findFeeDetailsByNameAndNumber = async (req, res) => {
  try {
    const { name, mobile, sessionYear } = req.query;

    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    /* ============================
       BUILD STUDENT MATCH (SCOPED)
    ============================ */

    const MOBILE = mobile ? String(mobile).trim() : null;

    let studentMatch = {};

    if (MOBILE) {
      studentMatch.$or = [
        { "student.mobileNumber": MOBILE },
        { "student.whatsAppNumber": MOBILE },
        { "student.parent.parentContact": MOBILE },
        { "student.parent.parentWhatsapp": MOBILE },
        { "student.emergencyContact": MOBILE },
      ];
    }

    if (name && String(name).trim().length > 0) {
      studentMatch["student.name"] = {
        $regex: String(name).trim(),
        $options: "i",
      };
    }

    if (sessionYear) {
      studentMatch["student.sessionYear"] = sessionYear;
    }

    /* ============================
       TOTAL COUNT
    ============================ */

    const countAgg = await Fee.aggregate([
      {
        $lookup: {
          from: "students",
          localField: "studentRollNo",
          foreignField: "rollNo",
          as: "student",
        },
      },
      { $unwind: "$student" },
      { $match: studentMatch },
      { $count: "total" },
    ]);

    const total = countAgg[0]?.total || 0;

    if (total === 0) {
      return res.status(200).json({
        currentPage: page,
        totalPages: 0,
        totalItems: 0,
        itemsPerPage: limit,
        data: [],
      });
    }

    /* ============================
       PAGINATED DATA
    ============================ */

    const FEES = await Fee.aggregate([
      {
        $lookup: {
          from: "students",
          localField: "studentRollNo",
          foreignField: "rollNo",
          as: "student",
        },
      },
      { $unwind: "$student" },
      { $match: studentMatch },
      { $sort: { studentRollNo: 1 } },
      { $skip: skip },
      { $limit: limit },
      {
        $project: {
          _id: 1,
          studentRollNo: 1,
          totalFees: 1,
          discount: 1,
          approvedBy: 1,
          paidAmount: 1,
          pendingAmount: 1,
          status: 1,
          submissions: 1,
          finalFees: 1,
          installments: 1,
          dueDate: 1,

          // ✅ STUDENT DETAILS
          studentName: "$student.name",
          course: "$student.course",
          batch: "$student.batch",
          sessionYear: "$student.sessionYear",
          studentMobile: "$student.mobileNumber", // Student's mobile number
          parentMobile: "$student.parent.parentContact",
        },
      },
    ]);

    return res.status(200).json({
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalItems: total,
      itemsPerPage: limit,
      data: FEES,
    });
  } catch (error) {
    console.error("Error fetching paginated fees:", error);
    return res.status(500).json({
      message: "Internal server error",
      error: error.message,
    });
  }
};

exports.getStudentByFormNumber = async (req, res) => {
  try {
    const { formNumber } = req.params;
    // console.log(Number(formNumber));

    if (formNumber === null) {
      return res.status(400).json({
        success: false,
        message: "Form number is required",
      });
    }

    const student = await Student.findOne({ formNumber: Number(formNumber) });
    if (!student) {
      return res.status(404).json({
        success: false,
        message: "student not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "",
      data: student,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Something went wrong: unable to get student by roll number",
      error: error?.message || undefined,
    });
  }
};

exports.getUpcommingDueDates = async (req, res) => {
  try {
    const { date_range, sessionYear, page = 1, limit = 10 } = req.query;

    if (!sessionYear) {
      return res.status(400).json({
        success: false,
        message: "Session Year is required",
      });
    }

    if (!date_range) {
      return res.status(400).json({
        success: false,
        message: "Date Range is required",
      });
    }

    const PAGE = Number(page);
    const LIMIT = Number(limit);

    const CURRENT_DATE = new Date();
    CURRENT_DATE.setHours(0, 0, 0, 0);

    const AFTER_DATE = new Date(CURRENT_DATE);
    AFTER_DATE.setDate(AFTER_DATE.getDate() + Number(date_range));
    AFTER_DATE.setHours(23, 59, 59, 999);
    const filter = {
      sessionYear,
      dueDate: {
        $lte: AFTER_DATE,
      },
      status: { $ne: "PAID" },
    };

    const [fee_with_student, totalCount] = await Promise.all([
      Fee.aggregate([
        {
          $match: filter,
        },
        {
          $lookup: {
            from: "students",
            localField: "studentRollNo",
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
            _id: 1,
            studentRollNo: 1,
            discount: 1,
            paidAmount: 1,
            pendingAmount: 1,
            dueDate: 1,
            finalFees: 1,
            name: "$student.name",
            fatherName: "$student.fatherName",
            contact: "$student.mobileNumber",
            parentContact: "$student.parent.parentContact",
            course: "$student.course",
            batch: "$student.batch",
            sessionYear: "$student.sessionYear",

            // ✅ STUDENT DETAILS
          },
        },
        {
          $sort: { dueDate: 1 },
        },
        {
          $skip: (PAGE - 1) * LIMIT,
        },
        {
          $limit: LIMIT,
        },
      ]),

      Fee.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      currentPage: PAGE,
      totalPages: Math.ceil(totalCount / LIMIT),
      totalItems: totalCount,
      itemsPerPage: LIMIT,
      data: fee_with_student,
    });
  } catch (error) {
    // console.log(error);

    return res.status(500).json({
      message: "Internal server error",
      error: error.message,
    });
  }
};

exports.exportUpcommingDueDatesExcel = async (req, res) => {
  try {
    const { date_range, sessionYear } = req.query;

    if (!sessionYear) {
      return res.status(400).json({
        success: false,
        message: "Session Year is required",
      });
    }

    if (!date_range) {
      return res.status(400).json({
        success: false,
        message: "Date Range is required",
      });
    }

    const CURRENT_DATE = new Date();
    CURRENT_DATE.setHours(0, 0, 0, 0);

    const AFTER_DATE = new Date(CURRENT_DATE);
    AFTER_DATE.setDate(AFTER_DATE.getDate() + Number(date_range));
    AFTER_DATE.setHours(23, 59, 59, 999);
    const filter = {
      sessionYear,
      dueDate: {
        $lte: AFTER_DATE,
      },
      status: { $ne: "PAID" },
    };

    const fee_with_student = await Fee.aggregate([
      {
        $match: filter,
      },
      {
        $lookup: {
          from: "students",
          localField: "studentRollNo",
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
          _id: 1,
          studentRollNo: 1,
          discount: 1,
          paidAmount: 1,
          pendingAmount: 1,
          dueDate: 1,
          finalFees: 1,
          name: "$student.name",
          fatherName: "$student.fatherName",
          contact: "$student.mobileNumber",
          parentContact: "$student.parent.parentContact",
          course: "$student.course",
          batch: "$student.batch",
          sessionYear: "$student.sessionYear",

          // ✅ STUDENT DETAILS
        },
      },
      {
        $sort: { dueDate: 1 },
      },
    ]).allowDiskUse(true);

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Fee Due Dates");
    worksheet.columns = [
      { header: "Roll No", key: "studentRollNo", width: 12 },
      { header: "Student Name", key: "name", width: 25 },
      { header: "Student Contact", key: "contact", width: 15 },
      { header: "Parent Contact", key: "parentContact", width: 12 },
      { header: "Course", key: "course", width: 25 },
      { header: "Batch", key: "batch", width: 10 },
      { header: "Session Year", key: "sessionYear", width: 18 },
      { header: "Final Fees", key: "finalFees", width: 30 },
      { header: "Discount", key: "discount", width: 12 },
      { header: "Paid Amount", key: "paidAmount", width: 12 },
      { header: "Pending Amount", key: "pendingAmount", width: 30 },
      { header: "Due Date", key: "dueDate", width: 30 },
    ];

    // ✅ Add rows with formatted data
    fee_with_student.forEach((record) => {
      worksheet.addRow({
        studentRollNo: record.studentRollNo,
        name: record.name,
        contact: record.contact,
        parentContact: record.parentContact,
        course: record.course,
        batch: record.batch,
        sessionYear: record.sessionYear,
        finalFees: record.finalFees,
        discount: record.discount,
        paidAmount: record.paidAmount,
        pendingAmount: record.pendingAmount,
        dueDate: record?.dueDate ? new Date(record.dueDate) : "",
      });
    });

    worksheet.getRow(1).eachCell((cell) => {
      cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF1F4E78" },
      };
    });

    // ✅ Freeze header row
    worksheet.views = [{ state: "frozen", xSplit: 0, ySplit: 1 }];
    // ✅ Set response headers for Excel download
    const timestamp = new Date().toISOString().split("T")[0];
    const filename = `Due_Dates_${sessionYear}_${timestamp}.xlsx`;

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

    // ✅ Write to response stream
    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    // console.log(error);

    return res.status(500).json({
      message: "Internal server error",
      error: error.message,
    });
  }
};

exports.getGreenIDCards = async (req, res) => {
  try {
    const { course, page = 1, limit = 10 } = req.query;

    const PAGE = Number(page);
    const LIMIT = Number(limit);

    if (!course) {
      return res.status(400).json({
        success: false,
        message: "Course is required",
      });
    }

    const courseFilter =
      course?.trim()?.toLowerCase() === "cw-nts"
        ? "cw-nts"
        : { $nin: ["cw-nts"] };

    const CARDS = await GreenCards.aggregate([
      {
        $match: {
          isPrinted: false,
          allowedFor: "ID_CARD",
        },
      },
      {
        $lookup: {
          from: "students",
          localField: "rollNo",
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
        $match: {
          "student.course": courseFilter,
        },
      },
      // Join with fees collection to determine fee submission status
      {
        $lookup: {
          from: "fees",
          localField: "rollNo",
          foreignField: "studentRollNo",
          as: "feeRecord",
        },
      },
      {
        $unwind: {
          path: "$feeRecord",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          _id: 1,
          rollNo: 1,
          reason: 1,
          color: 1,
          batch: "$student.batch",
          name: "$student.name",
          sessionYear: "$student.sessionYear",
          rollNoSuffix: "$student.rollNoSuffix",
          image: "$student.image.url",
          gender: "$student.gender",
          course: "$student.course",
          medium: "$student.medium",
          fatherName: "$student.parent.fatherName",
          examCenter: "$student.examCenter.address",
          address: "$student.currentAddress",
          feeSubmissionCompletely: {
            $cond: {
              if: {
                $and: [
                  { $gt: [{ $ifNull: ["$feeRecord", null] }, null] },
                  {
                    $gte: [
                      { $toDouble: "$feeRecord.paidAmount" },
                      { $toDouble: "$feeRecord.finalFees" },
                    ],
                  },
                ],
              },
              then: true,
              else: false,
            },
          },
        },
      },
      {
        $skip: (PAGE - 1) * LIMIT,
      },
      {
        $limit: LIMIT,
      },
    ]);

    const TOTAL_CARDS = await GreenCards.aggregate([
      {
        $match: {
          isPrinted: false,
          allowedFor: "ID_CARD",
        },
      },
      {
        $lookup: {
          from: "students",
          localField: "rollNo",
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
        $match: {
          "student.course": courseFilter,
        },
      },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
        },
      },
    ]);

    const totalCount = TOTAL_CARDS[0]?.count || 0;

    return res.status(200).json({
      success: true,
      currentPage: PAGE,
      totalPages: Math.ceil(totalCount / LIMIT),
      totalItems: totalCount,
      itemsPerPage: LIMIT,
      data: CARDS,
    });
  } catch (error) {
    console.log(error);

    return res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

exports.updateGreenIDCardStatus = async (req, res) => {
  try {
    const { rollNo } = req.body;

    if (!rollNo || !Array.isArray(rollNo) || rollNo.length === 0) {
      return res
        .status(400)
        .json({ message: "Invalid rollNo", error: error.message });
    }

    await GreenCards.updateMany(
      { rollNo: { $in: rollNo } },
      { $set: { isPrinted: true } },
    );

    return res
      .status(200)
      .json({ message: "ID Cards Status Updated Successfully" });
  } catch (error) {
    // console.log(error);

    return res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};
exports.getIDCardByRequest = async (req, res) => {
  try {
    const { rollNo, reason } = req.body;
    const ROLL = Number(rollNo);

    if (!rollNo || !reason) {
      return res.status(400).json({ message: "Invalid rollNo or reason" });
    }

    if (isNaN(ROLL)) {
      return res.status(400).json({ message: "Invalid rollNo format" });
    }

    const isStudent = await Student.findOne({ rollNo: ROLL });

    if (!isStudent) {
      return res.status(400).json({ message: "Invalid rollNo" });
    }

    const isAlreadyExists = await GreenCards.findOne({
      rollNo: ROLL,
      isPrinted: false,
    });

    if (isAlreadyExists) {
      return res.status(400).json({
        success: false,
        message: `ID card request already exists`,
      });
    }

    await GreenCards.create([
      {
        rollNo: ROLL,
        reason,
        isPrinted: false,
        color: "-",
      },
    ]);

    return res.status(200).json({ message: "ID is Requested Successfully" });
  } catch (error) {
    // console.log(error);

    return res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

exports.allowForKits = async (req, res) => {
  try {
    const { rollNo, reason } = req.body;
    const ROLL = Number(rollNo);

    if (!rollNo || !reason) {
      return res.status(400).json({ message: "Invalid rollNo or reason" });
    }

    if (isNaN(ROLL)) {
      return res.status(400).json({ message: "Invalid rollNo format" });
    }

    const isStudent = await Student.findOne({ rollNo: ROLL });

    if (!isStudent) {
      return res.status(400).json({ message: "Invalid rollNo" });
    }

    await GreenCards.create([
      {
        rollNo: ROLL,
        reason,
        isPrinted: true,
        color: "bg-red-500",
        allowedFor: "KITS",
      },
    ]);

    return res
      .status(200)
      .json({ message: `Roll NO ${rollNo}  is allowed for the kits` });
  } catch (error) {
    // console.log(error);

    return res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

/**
 * PUT /fee/update-due-date-and-installments
 *
 * Body (all optional except studentRollNo):
 * {
 *   studentRollNo: Number,          // required
 *   dueDate: String | Date,         // top-level due date
 *   installments: {
 *     first:  { amount: Number, dueDate: String | Date },
 *     second: { amount: Number, dueDate: String | Date }
 *   }
 * }
 */
exports.updateDueDateAndInstallments = async (req, res) => {
  try {
    const { studentRollNo, dueDate, installments } = req.body;
    const { email } = req.query;

    // ── Validations ──────────────────────────────────────────────────────────
    if (!studentRollNo) {
      return res.status(400).json({
        success: false,
        message: "studentRollNo is required",
      });
    }

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "email query param is required",
      });
    }

    const USER = await User.findOne({ email });
    if (!USER) {
      return res.status(400).json({
        success: false,
        message: `No user found with email: ${email}`,
      });
    }

    // ── Fetch fee doc ────────────────────────────────────────────────────────
    const feeDoc = await Fee.findOne({ studentRollNo });
    if (!feeDoc) {
      return res.status(404).json({
        success: false,
        message: `No fee record found for roll number: ${studentRollNo}`,
      });
    }

    // ── Apply updates ────────────────────────────────────────────────────────
    const changes = [];

    if (dueDate !== undefined) {
      const prev = feeDoc.dueDate;
      feeDoc.dueDate = parseDate(dueDate);
      changes.push(`dueDate: ${prev} → ${feeDoc.dueDate}`);
    }

    if (installments) {
      const { first, second } = installments;

      if (first !== undefined) {
        if (!feeDoc.installments) feeDoc.installments = {};
        if (!feeDoc.installments.first) feeDoc.installments.first = {};

        if (first.amount !== undefined) {
          feeDoc.installments.first.amount = Number(first.amount);
          changes.push(
            `installments.first.amount: ${feeDoc.installments.first.amount}`,
          );
        }
        if (first.dueDate !== undefined) {
          feeDoc.installments.first.dueDate = parseDate(first.dueDate);
          changes.push(
            `installments.first.dueDate: ${feeDoc.installments.first.dueDate}`,
          );
        }
      }

      if (second !== undefined) {
        if (!feeDoc.installments) feeDoc.installments = {};
        if (!feeDoc.installments.second) feeDoc.installments.second = {};

        if (second.amount !== undefined) {
          feeDoc.installments.second.amount = Number(second.amount);
          changes.push(
            `installments.second.amount: ${feeDoc.installments.second.amount}`,
          );
        }
        if (second.dueDate !== undefined) {
          feeDoc.installments.second.dueDate = parseDate(second.dueDate);
          feeDoc.dueDate = parseDate(second.dueDate);
          changes.push(
            `installments.second.dueDate: ${feeDoc.installments.second.dueDate}`,
          );
        }
      }
    }

    if (changes.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No updatable fields provided (dueDate or installments)",
      });
    }

    // feeDoc.updatedBy = USER.email || "SYSTEM";

    await feeDoc.save();

    const DATE_IST = new Date().toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
    });

    await FeeUpdationLogs.create([
      {
        updatedBy: USER.email || "SYSTEM",
        operation: "UPDATING",
        description: `Updated due date / installments for roll ${studentRollNo}: ${changes.join("; ")}`,
        date: DATE_IST,
      },
    ]);

    return res.status(200).json({
      success: true,
      message: "Due date and installments updated successfully",
      data: {
        studentRollNo: feeDoc.studentRollNo,
        dueDate: feeDoc.dueDate,
        installments: feeDoc.installments,
        updatedBy: feeDoc.updatedBy,
      },
    });
  } catch (error) {
    console.error("Error updating due date and installments:", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong while updating due date and installments",
      error: error.message,
    });
  }
};

exports.getPendingFeesByInstallment = async (req, res) => {
  try {
    const { installment, startDate, endDate, page = 1, limit = 10 } = req.query;
    // console.log(endDate);

    const VALID_INSTALLMENTS = ["first", "second", "Remaining"];
    if (!installment || !VALID_INSTALLMENTS.includes(installment)) {
      return res.status(400).json({
        success: false,
        message: `installment query param is required and must be one of: ${VALID_INSTALLMENTS.join(", ")}.`,
      });
    }

    if (installment !== "Remaining") {
      if (!startDate || !endDate) {
        return res.status(400).json({
          success: false,
          message:
            "startDate and endDate are required for first/second installment queries.",
        });
      }
    }

    const PAGE = Math.max(1, Number(page));
    const LIMIT = Math.max(1, Number(limit));

    let matchFilter = { status: { $ne: "PAID" } };
    let sortStage = {};

    if (installment === "first") {
      const start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      // console.log(end);

      matchFilter["installments.first.paid"] = false;
      matchFilter["installments.first.dueDate"] = { $lte: end };
      sortStage = { "installments.first.dueDate": 1 };
    } else if (installment === "second") {
      const start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);

      matchFilter["installments.second.paid"] = false;
      matchFilter["installments.second.dueDate"] = { $lte: end };
      sortStage = { "installments.second.dueDate": 1 };
    } else {
      // Remaining: both installments paid but overall fee still not PAID
      matchFilter["installments.first.paid"] = true;
      matchFilter["installments.second.paid"] = true;
      sortStage = { updatedAt: -1 };
    }

    // console.log(matchFilter);

    const [data, totalCount] = await Promise.all([
      Fee.aggregate([
        { $match: matchFilter },
        {
          $lookup: {
            from: "students",
            localField: "studentRollNo",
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
            _id: 1,
            studentRollNo: 1,
            totalFees: 1,
            discount: 1,
            finalFees: 1,
            paidAmount: 1,
            pendingAmount: 1,
            status: 1,
            sessionYear: 1,
            dueDate: 1,
            installments: 1,
            installmentAmount:
              installment === "first"
                ? "$installments.first.amount"
                : installment === "second"
                  ? "$installments.second.amount"
                  : "$pendingAmount",
            name: "$student.name",
            fatherName: "$student.fatherName",
            contact: "$student.mobileNumber",
            parentContact: "$student.parent.parentContact",
            course: "$student.course",
            batch: "$student.batch",
          },
        },
        { $sort: sortStage },
        { $skip: (PAGE - 1) * LIMIT },
        { $limit: LIMIT },
      ]),
      Fee.countDocuments(matchFilter),
    ]);

    return res.status(200).json({
      success: true,
      installment,
      currentPage: PAGE,
      totalPages: Math.ceil(totalCount / LIMIT),
      totalItems: totalCount,
      itemsPerPage: LIMIT,
      data,
    });
  } catch (error) {
    console.error("Error fetching pending fees by installment:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

exports.exportPendingFeesByInstallmentExcel = async (req, res) => {
  try {
    const { installment, startDate, endDate } = req.query;

    const VALID_INSTALLMENTS = ["first", "second", "Remaining"];
    if (!installment || !VALID_INSTALLMENTS.includes(installment)) {
      return res.status(400).json({
        success: false,
        message: `installment query param is required and must be one of: ${VALID_INSTALLMENTS.join(", ")}.`,
      });
    }

    if (installment !== "Remaining") {
      if (!startDate || !endDate) {
        return res.status(400).json({
          success: false,
          message:
            "startDate and endDate are required for first/second installment queries.",
        });
      }
    }

    let matchFilter = { status: { $ne: "PAID" } };
    let sortStage = {};
    let installmentDueDateKey = "";

    if (installment === "first") {
      const start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);

      matchFilter["installments.first.paid"] = false;
      matchFilter["installments.first.dueDate"] = { $lte: end };
      sortStage = { "installments.first.dueDate": 1 };
      installmentDueDateKey = "installments.first.dueDate";
    } else if (installment === "second") {
      const start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);

      matchFilter["installments.second.paid"] = false;
      matchFilter["installments.second.dueDate"] = { $lte: end };
      sortStage = { "installments.second.dueDate": 1 };
      installmentDueDateKey = "installments.second.dueDate";
    } else {
      matchFilter["installments.first.paid"] = true;
      matchFilter["installments.second.paid"] = true;
      sortStage = { updatedAt: -1 };
    }

    const data = await Fee.aggregate([
      { $match: matchFilter },
      {
        $lookup: {
          from: "students",
          localField: "studentRollNo",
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
          _id: 0,
          studentRollNo: 1,
          totalFees: 1,
          discount: 1,
          finalFees: 1,
          paidAmount: 1,
          pendingAmount: 1,
          status: 1,
          sessionYear: 1,
          dueDate: 1,
          installments: 1,
          name: "$student.name",
          fatherName: "$student.fatherName",
          contact: "$student.mobileNumber",
          parentContact: "$student.parent.parentContact",
          course: "$student.course",
          batch: "$student.batch",
        },
      },
      { $sort: sortStage },
    ]).allowDiskUse(true);

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet(
      `Pending Fees - ${installment.charAt(0).toUpperCase() + installment.slice(1)}`,
    );

    const baseColumns = [
      { header: "Roll No", key: "studentRollNo", width: 12 },
      { header: "Student Name", key: "name", width: 25 },
      { header: "Father Name", key: "fatherName", width: 25 },
      { header: "Contact", key: "contact", width: 15 },
      { header: "Parent Contact", key: "parentContact", width: 15 },
      { header: "Course", key: "course", width: 20 },
      { header: "Batch", key: "batch", width: 12 },
      { header: "Session Year", key: "sessionYear", width: 15 },
      { header: "Total Fees", key: "totalFees", width: 12 },
      { header: "Discount", key: "discount", width: 12 },
      { header: "Final Fees", key: "finalFees", width: 12 },
      { header: "Paid Amount", key: "paidAmount", width: 12 },
      { header: "Pending Amount", key: "pendingAmount", width: 15 },
      { header: "Fee Status", key: "status", width: 12 },
    ];

    if (installment === "first") {
      baseColumns.push(
        { header: "1st Installment Amount", key: "firstAmount", width: 22 },
        { header: "1st Installment Due Date", key: "firstDueDate", width: 24 },
      );
    } else if (installment === "second") {
      baseColumns.push(
        { header: "2nd Installment Amount", key: "secondAmount", width: 22 },
        { header: "2nd Installment Due Date", key: "secondDueDate", width: 24 },
      );
    } else {
      baseColumns.push(
        { header: "1st Installment Amount", key: "firstAmount", width: 22 },
        { header: "1st Installment Due Date", key: "firstDueDate", width: 24 },
        { header: "2nd Installment Amount", key: "secondAmount", width: 22 },
        { header: "2nd Installment Due Date", key: "secondDueDate", width: 24 },
      );
    }

    worksheet.columns = baseColumns;

    data.forEach((record) => {
      const row = {
        studentRollNo: record.studentRollNo,
        name: record.name || "",
        fatherName: record.fatherName || "",
        contact: record.contact || "",
        parentContact: record.parentContact || "",
        course: record.course || "",
        batch: record.batch || "",
        sessionYear: record.sessionYear || "",
        totalFees: record.totalFees,
        discount: record.discount,
        finalFees: record.finalFees,
        paidAmount: record.paidAmount,
        pendingAmount: record.pendingAmount,
        status: record.status,
      };

      if (installment === "first" || installment === "Remaining") {
        row.firstAmount = record.installments?.first?.amount ?? "";
        row.firstDueDate = record.installments?.first?.dueDate
          ? new Date(record.installments.first.dueDate)
          : "";
      }
      if (installment === "second" || installment === "Remaining") {
        row.secondAmount = record.installments?.second?.amount ?? "";
        row.secondDueDate = record.installments?.second?.dueDate
          ? new Date(record.installments.second.dueDate)
          : "";
      }

      worksheet.addRow(row);
    });

    worksheet.getRow(1).eachCell((cell) => {
      cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF1F4E78" },
      };
    });

    worksheet.views = [{ state: "frozen", xSplit: 0, ySplit: 1 }];

    const timestamp = new Date().toISOString().split("T")[0];
    const filename = `Pending_Fees_${installment}_${timestamp}.xlsx`;

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error("Error exporting pending fees by installment:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};
