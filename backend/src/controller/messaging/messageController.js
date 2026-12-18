const { default: mongoose } = require("mongoose");
const Student = require("../../models/Student");
const xlsx = require("xlsx");
const Messages = require("../../models/Messages");
const { TEMPLATE_IDS } = require("../../helper/template_ids");
const { sendTextMessage } = require("../../helper/textMessage");

const DATE_OPTIONS = {
  weekday: "long",
  year: "numeric",
  month: "long",
  day: "numeric",
};

exports.sendAbsentMessagesStudents = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    if (!req.file) {
      await session.abortTransaction();
      await session.endSession();
      return res.status(400).json({ error: "No file uploaded" });
    }
    const { date } = req.body;
    if (!date) {
      await session.abortTransaction();
      await session.endSession();
      return res.status(400).json({ error: "Date is required" });
    }

    const PARSED_DATE = new Date(date);

    if (isNaN(PARSED_DATE)) {
      await session.abortTransaction();
      await session.endSession();
      return res.status(400).json({ error: "Invalid date format" });
    }

    const PARSED_IST_DATE_STRING = PARSED_DATE.toLocaleDateString(
      "en-IN",
      DATE_OPTIONS,
    );

    if (!PARSED_IST_DATE_STRING) {
      await session.abortTransaction();
      await session.endSession();
      return res.status(400).json({ error: "Invalid date format" });
    }

    // check workbook
    const workbook = xlsx.read(req.file.buffer, {
      cellDates: true,
      type: "buffer",
    });

    const sheetName = workbook.SheetNames[0];
    const sheetData = xlsx.utils
      .sheet_to_json(workbook.Sheets[sheetName])
      .slice(0); // Skip first 1 rows (header)

    // console.log(sheetData);

    // return;

    if (sheetData.length === 0) {
      await session.abortTransaction();
      await session.endSession();
      return res.status(400).json({
        success: false,
        message: `no data found 😥😥`,
      });
    }

    if (sheetData.length > 1500) {
      await session.abortTransaction();
      await session.endSession();
      return res.status(300).json({
        success: false,
        message: `max 1500 rows allowed 😥😥`,
      });
    }

    // extract rollNumbers
    const invalid_roll_numbers = [];
    const valid_roll_numbers = [];
    const ROLL_NUMBERS = sheetData
      .map((row) => {
        const ROLL_NUM = row["ROLL NO"]?.toString().trim();
        if (isNaN(Number(ROLL_NUM))) {
          invalid_roll_numbers.push(ROLL_NUM);
          return false;
        } else {
          valid_roll_numbers.push(ROLL_NUM);
          return ROLL_NUM;
        }
      })
      .filter(Boolean);

    const STUDENTS = await Student.find({
      rollNo: { $in: ROLL_NUMBERS },
    })
      .select("rollNo name mobileNumber parent.parentContact")
      .session(session);

    if (STUDENTS.length === 0) {
      await session.abortTransaction();
      await session.endSession();
      return res.status(400).json({
        success: false,
        message: `no students found 😥😥`,
      });
    }
    // send messages from here
    const chunkSize = 15;
    let RESPONSE = [];
    for (let i = 0; i < STUDENTS.length; i += chunkSize) {
      const chunk = STUDENTS.slice(i, i + chunkSize);
      const CHUNK_RESPONSE = await Promise.all(
        chunk.map(async (student) => {
          const url = new URL("http://sms.primeclick.in/api/mt/SendSMS");

          url.searchParams.append("user", process.env.SMS_USERNAME);
          url.searchParams.append("password", process.env.SMS_PASSWORD);
          url.searchParams.append("senderid", "CWINFO");
          url.searchParams.append("channel", "Trans");
          url.searchParams.append("DCS", "0");
          url.searchParams.append("flashsms", "0");
          url.searchParams.append("route", "15");
          url.searchParams.append("DLTTemplateId", "1107175497929082379");

          url.searchParams.append(
            "number",
            `${student?.mobileNumber},${student?.parent?.parentContact}`,
          );
          url.searchParams.append(
            "text",
            `Hello Dear Parents Your ward ${student?.name} is absent today. Thanks Careerwill NEET Division Kota`,
          );

          const response = await fetch(url.toString());
          const data = await response.json();

          return data;
        }),
      );
      RESPONSE.push(...CHUNK_RESPONSE);
      await new Promise((r) => setTimeout(r, 300)); // optional delay
    }

    const MESSAGES = new Messages({
      dateIST: PARSED_IST_DATE_STRING,
      sentTo: "PARENTS AND STUDENTS",
      title: "Absent Messages",
      description: "Absent Messages",
      sheetRowCounts: sheetData.length,
      deliveryResponse: RESPONSE,
    });

    await MESSAGES.save({ session });

    await session.commitTransaction();
    await session.endSession();
    return res.status(200).json({
      success: true,
      message: "Absent Messages Has Been Sent Successfully",
      data: RESPONSE,
    });
  } catch (error) {
    await session.abortTransaction();
    await session.endSession();
    console.error(error);
    return res.status(500).json({
      success: false,
      message: `Something went wrong: ${error?.message}`,
      error: error?.message || undefined,
    });
  }
};

exports.sendFeeDueDateIncomingMessage = async (req, res) => {
  try {
    const { days_left, batches, session_year, send_to } = req.body;
    const DAYS_LEFT = Number(days_left);
    const BATCHES = batches;
    const SEND_TO = send_to?.trim()?.toUpperCase();

    if (isNaN(DAYS_LEFT)) {
      return res.status(400).json({
        success: false,
        message: `Invalid number of days left`,
      });
    }

    if (!Array.isArray(BATCHES) || BATCHES.length < 1) {
      return res.status(400).json({
        success: false,
        message: `Invalid Batches`,
      });
    }

    if (!session_year) {
      return res.status(400).json({
        success: false,
        message: `Invalid Session Year`,
      });
    }

    if (!SEND_TO || !["ONLY_INCOMMING", "OVER_DUE", "BOTH"].includes(SEND_TO)) {
      return res.status(400).json({
        success: false,
        message: `Invalid Send To Details`,
      });
    }

    const TODAY = new Date();
    TODAY.setHours(0, 0, 0, 0);

    const NEXT_DUE_DATE = new Date(TODAY);
    NEXT_DUE_DATE.setDate(TODAY.getDate() + DAYS_LEFT);

    // console.log(BATCHES);
    let DATE_FILTER;

    if (SEND_TO === "ONLY_INCOMMING") {
      DATE_FILTER = {
        "fees.pendingAmount": { $gt: 0 },
        "fees.status": { $nin: ["PAID", "REFUND"] },
        "fees.dueDate": { $lte: NEXT_DUE_DATE, $gte: TODAY },
      };
    } else if (SEND_TO === "BOTH") {
      DATE_FILTER = {
        "fees.pendingAmount": { $gt: 0 },
        "fees.status": { $nin: ["PAID", "REFUND"] },
        "fees.dueDate": { $lte: NEXT_DUE_DATE },
      };
    } else {
      DATE_FILTER = {
        "fees.pendingAmount": { $gt: 0 },
        "fees.status": { $nin: ["PAID", "REFUND"] },
        "fees.dueDate": { $lte: TODAY },
      };
    }

    const DATA = await Student.aggregate([
      {
        $match: {
          batch: { $in: BATCHES },
          sessionYear: session_year,
        },
      },
      {
        $lookup: {
          localField: "rollNo",
          from: "fees",
          foreignField: "studentRollNo",
          as: "fees",
        },
      },
      {
        $unwind: {
          path: "$fees",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $match: DATE_FILTER,
      },
      {
        $project: {
          rollNo: 1,
          batch: 1,
          sessionYear: 1,
          mobileNumber: 1,
          parentContact: "$parent.parentContact",
          due_date: "$fees.dueDate",
          pendind_amount: "$fees.pendingAmount",
        },
      },
    ]);

    // let DUE_DATE_ARRAY = [];

    if (DATA.length < 1) {
      return res.status(404).json({
        success: false,
        message: "No Pending FEE Found For The Selected Batches",
      });
    }

    const MESSAGES = DATA.map((data) => ({
      message: ["ONLY_INCOMMING", "BOTH"].includes(SEND_TO)
        ? `
Dear Parents,

Fee of your ward is due on ${new Date(data.due_date).toDateString()}. Kindly ensure timely payment to avoid any inconvenience.
Team Careerwill
      `
        : `
Dear Parents

Fee of your ward was due on ${new Date(data.due_date).toDateString()} and is now overdue. Kindly make the payment at the earliest to avoid any further inconvenience
Careerwill NEET
      `,
      template_id: ["ONLY_INCOMMING", "BOTH"].includes(SEND_TO)
        ? TEMPLATE_IDS.DUE_DATE_INCOMMING
        : TEMPLATE_IDS.DUE_DATE_CROSSED,
      contact: data.parentContact,
    }));

    const MESSAGE_PROMISSES = MESSAGES.map((message) =>
      sendTextMessage(message.message, message.template_id, message.contact),
    );

    await Promise.allSettled(MESSAGE_PROMISSES);

    return res.status(200).json({
      success: true,
      message: "Message Send",
      data: `${DATA.length} messages sent`,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While!  ",
      error: error.message,
    });
  }
};
