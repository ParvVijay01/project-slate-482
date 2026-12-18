const { default: mongoose } = require("mongoose");
const AdmisisonFormPaymentReceiptCounter = require("../models/AdmisisonFormPaymentReceiptCounter");
const Counter = require("../models/Counter");
const RollNumberCounter = require("../models/RollNumberCounter");
const Batch = require("../models/Batch");
const Student = require("../models/Student");
const AdmissionCancellations = require("../models/AdmissionCancellations");
const { getMySuffixChar } = require("./batchsuffixmapper");
const Phases = require("../models/Phases");

exports.generateReceiptNumberByCourseName = async (
  course,
  sessionYear,
  session,
) => {
  // const session = await mongoose.startSession();
  // session.startTransaction();
  let RECEIPT_NUMBER = "";
  try {
    const COURSE = course?.toLowerCase()?.trim();
    if (!COURSE) {
      throw new Error("Course is required");
    }

    if (["nurture", "enthuse", "achiever"].includes(COURSE)) {
      // console.log(sessionYear);

      if (sessionYear === "2026-2027") {
        const counterDoc =
          await AdmisisonFormPaymentReceiptCounter.findOneAndUpdate(
            {},
            { $inc: { counter: 1 } },
            { new: true, upsert: true, session },
          );

        if (!counterDoc?.counter) {
          throw new Error("Admission receipt counter failure");
        }
        RECEIPT_NUMBER = `CWN/${counterDoc.counter}`;
      } else {
        const counterDoc = await Counter.findOneAndUpdate(
          { key: `${sessionYear}/CWN` },
          { $inc: { seq: 1 } },
          { new: true, upsert: true, setDefaultsOnInsert: true, session },
        );
        // console.log(counterDoc);

        RECEIPT_NUMBER = `CWN/27-28/${counterDoc.seq}`;
      }
    } else if (COURSE === "cw-nts" || COURSE.startsWith("cw-nts")) {
      const counter = await Counter.findOneAndUpdate(
        { key: "NTS_RECEIPT_NO" },
        { $inc: { seq: 1 } },
        { new: true, upsert: true, session },
      );

      // console.log(counter);

      if (!counter?.seq) {
        throw new Error("Admission receipt counter failure");
      }

      RECEIPT_NUMBER = `26-27/AC/${String(counter?.seq ?? 0).padStart(4, "0")}`;
    } else if (COURSE === "study-material") {
      const counter = await Counter.findOneAndUpdate(
        { key: "STUDY_MATERIAL_RECEIPT_NO" },
        { $inc: { seq: 1 } },
        { new: true, upsert: true, session },
      );

      if (!counter?.seq) {
        throw new Error("Admission receipt counter failure");
      }
      RECEIPT_NUMBER = `26-27/SM/${String(counter?.seq ?? 0).padStart(4, "0")}`;
    } else {
      throw new Error("Invalid course");
    }
    // await session.commitTransaction();
    return RECEIPT_NUMBER;
  } catch (error) {
    // await session.abortTransaction();
    console.log(error);

    throw error;
  }
};

exports.generateFormNumber = async function (course, sessionYear) {
  const COURSE = course?.toLowerCase()?.trim();

  // console.log(COURSE);

  if (["enthuse", "nurture", "achiever"].includes(COURSE)) {
    const counter = await Counter.findOneAndUpdate(
      { key: "ADMISSIONFORM" },
      { $inc: { seq: 1 } },
      { new: true, upsert: true },
    );
    return counter.seq;
  }

  if (
    COURSE === "nts" ||
    COURSE.startsWith("cw-nts") ||
    COURSE?.includes("study")
  ) {
    const counter = await Counter.findOneAndUpdate(
      { key: "NTS" },
      { $inc: { seq: 1 } },
      { new: true, upsert: true },
    );
    return counter.seq;
  }

  throw new Error("Invalid course for form number");
};

exports.generateRollNumber = async function (
  SESSIONANDSETTING,
  session, // mongo sesssion
  SESSION,
  isForm,
) {
  try {
    if (!SESSIONANDSETTING) {
      throw new Error("Session and setting is required");
    }

    if (!session) {
      throw new Error("MongoDB session is required");
    }

    // if (!SESSION) {
    //   throw new Error(" Session is required");
    // }
    if (
      !isForm ||
      !isForm.sessionYear ||
      isForm.formNumber === undefined ||
      isForm.formNumber === null
    ) {
      throw new Error("Invalid Form Details");
    }

    let COUNTER = "";
    const COURSE = isForm?.course?.trim()?.toLowerCase(); // get the course name in the correct format
    if (!COURSE) {
      throw new Error("Course is required");
    }
    if (COURSE === "enthuse" || COURSE === "nurture") {
      // Generate roll number atomtically
      const updated = await Counter.findOneAndUpdate(
        { key: "N_E_ROLL" },
        { $inc: { seq: 1 } },
        { new: true, upsert: true, session, setDefaultsOnInsert: true },
      );
      if (!updated?.seq) {
        throw new Error("Roll number counter failure");
      }
      // COUNTER = updated.counter; // roll number value

      // const rollNoPrefix = SESSIONANDSETTING.rollNumberPrefix || ""; // prefix

      return `${updated?.seq}`;
    } else if (COURSE === "achiever") {
      const counter = await Counter.findOneAndUpdate(
        { key: "ACHIEVER_ROLL_NO" },
        { $inc: { seq: 1 } },
        { new: true, upsert: true, session },
      );

      if (!counter?.seq) {
        throw new Error("Achiever roll number counter failure");
      }

      COUNTER = counter.seq;

      // const rollNoPrefix = SESSION.rollNumberPrefix || "";

      return `${COUNTER}`;
    } else if (COURSE === "study-material") {
      COUNTER = isForm?.formNumber;
      // const rollNoPrefix = "";
      return `${COUNTER}`;
    } else if (COURSE === "cw-nts" || COURSE.startsWith("cw-nts")) {
      const counter = await Counter.findOneAndUpdate(
        { key: "NTS_ROLL_NO" },
        { $inc: { seq: 1 } },
        { new: true, upsert: true, session },
      ).lean();

      if (!counter?.seq) {
        throw new Error("NTS roll number counter failure");
      }

      COUNTER = counter.seq;
      console.log("COUNTER", COUNTER);

      // rollNoPrefix = SESSIONANDSETTING.rollNumberPrefix;

      return `${COUNTER}`;
    } else {
      throw new Error("Invalid course");
    }
  } catch (error) {
    throw error;
  }
};

exports.generateBatchNameAndRollNumberSuffix = async (
  course,
  sessionYear,
  isForm, // form
  SESSION, // session Year in DB
  session,
) => {
  try {
    const COURSE = course?.trim()?.toLowerCase();
    if (!COURSE) {
      throw new Error("Course is required");
    }

    if (!sessionYear) {
      throw new Error("Session Year is required");
    }

    if (!isForm) {
      throw new Error("Form is required");
    }

    if (!isForm.formNumber) {
      throw new Error("Form Number is required");
    }

    if (!isForm.sessionYear) {
      throw new Error("Session Year is required");
    }

    if (!SESSION) {
      throw new Error("Session is required");
    }

    if (!session) {
      throw new Error("MongoDB session is required");
    }

    let batchName = "";
    let rollNoSuffix = "";

    if (COURSE === "nurture") {
      // fetch the active nurture batch
      const BATCH = await Batch.findOne({
        name: { $regex: "^mnp", $options: "i" },
        isAdmissionOpen: true,
      }).session(session);

      if (!BATCH) {
        throw new Error("No active nurture batch found");
      }

      const SESSION_YEAR_NAME = SESSION.sessionYear;

      // count the number of students enro
      const STUDENTS_ENROLLED = await Student.countDocuments({
        batch: BATCH.name?.toUpperCase(),
        sessionYear: SESSION_YEAR_NAME,
      }).session(session);
      const STUDENTS_INACTIVE = await AdmissionCancellations.countDocuments({
        batch: BATCH.name?.toUpperCase(),
        sessionYear: SESSION_YEAR_NAME,
      }).session(session);

      const TOTAL_STUDENTS = STUDENTS_ENROLLED + (STUDENTS_INACTIVE || 0);

      // if (TOTAL_STUDENTS < 180) {
      //   batchName = BATCH.name;

      //   // rollNumber suffix
      //   if (TOTAL_STUDENTS < 90) {
      //     rollNoSuffix = `A/${String(TOTAL_STUDENTS + 1).padStart(2, "0")}`;
      //   } else {
      //     rollNoSuffix = `B/${String(TOTAL_STUDENTS - 90 + 1).padStart(2, "0")}`;
      //   }
      // } else {
      //   throw new Error(`Batch ${BATCH.name} is full`);
      // }
      const BATCH_SUFFIX = getMySuffixChar(TOTAL_STUDENTS / 90, TOTAL_STUDENTS);
      // batchName = BATCH_TO_ASSIGN.name;
      // rollNoSuffix = BATCH_SUFFIX;

      return {
        batchName: BATCH.name,
        rollNoSuffix: BATCH_SUFFIX,
      };
    } else if (COURSE === "enthuse") {
      // fetch the active enthuse batch
      // fetch the active nurture batch
      const BATCH = await Batch.findOne({
        name: { $regex: "^mep", $options: "i" },
        isAdmissionOpen: true,
      }).session(session);

      if (!BATCH) {
        throw new Error(`No active ${COURSE} batch found`);
      }

      const SESSION_YEAR_NAME = SESSION.sessionYear;

      // count the number of students enro
      const STUDENTS_ENROLLED = await Student.countDocuments({
        batch: BATCH?.name?.toUpperCase(),
        sessionYear: SESSION_YEAR_NAME,
      }).session(session);
      const STUDENTS_INACTIVE = await AdmissionCancellations.countDocuments({
        batch: BATCH.name?.toUpperCase(),
        sessionYear: SESSION_YEAR_NAME,
      }).session(session);

      const TOTAL_STUDENTS = STUDENTS_ENROLLED + (STUDENTS_INACTIVE || 0);

      if (TOTAL_STUDENTS < 200) {
        batchName = BATCH.name;

        // rollNumber suffix
        if (TOTAL_STUDENTS < 90) {
          rollNoSuffix = `A/${String(TOTAL_STUDENTS + 1).padStart(2, "0")}`;
        } else if (TOTAL_STUDENTS < 180) {
          rollNoSuffix = `B/${String(TOTAL_STUDENTS - 90 + 1).padStart(2, "0")}`;
        } else {
          rollNoSuffix = `C/${String(TOTAL_STUDENTS - 180 + 1).padStart(2, "0")}`;
        }
      } else {
        throw new Error(`Batch ${BATCH.name} is full`);
      }

      return {
        batchName,
        rollNoSuffix,
      };
    } else if (COURSE === "achiever") {
      // medium
      const MED = isForm.medium?.toUpperCase() ?? "ENGLISH";

      // batch timing
      const BATCH_TIMING = isForm.batchTiming?.toUpperCase() ?? "EVENING";

      // gender
      const GENDER = isForm.gender?.toUpperCase() ?? "MALE";

      // fetch the active nurture batch

      let BATCH = null;
      let BATCH_TO_ASSIGN = null;
      let STUDENT_COUNT = 0;

      if (GENDER === "FEMALE" && MED === "ENGLISH") {
        BATCH = await Batch.find({
          name: { $regex: "^maz", $options: "i" },
          gender: { $in: ["FEMALE", "COMBINED"] },
          timing: "MORNING",
          medium: "ENGLISH",
          isAdmissionOpen: true,
        })
          .sort({ priority: 1 }) // ascending order sort
          .session(session);

        if (!BATCH || BATCH.length === 0) {
          throw new Error(`No active ${COURSE} batch found`);
        }

        // check which batch is available
        for (let b of BATCH) {
          const isFull = await isBatchFull(
            b.name,
            b.capacity,
            SESSION.sessionYear,
            session,
            b,
          );
          if (!isFull.isFull) {
            BATCH_TO_ASSIGN = b;
            STUDENT_COUNT = isFull.count;
            break;
          }
        }

        if (!BATCH_TO_ASSIGN) {
          throw new Error(`No active ${COURSE} batch found`);
        }
      } else if (GENDER === "MALE" && MED === "ENGLISH") {
        // BATCH
        BATCH = await Batch.find({
          name: { $regex: "^maz", $options: "i" },
          gender: { $in: ["MALE", "COMBINED"] },
          timing: BATCH_TIMING,
          medium: "ENGLISH",
          isAdmissionOpen: true,
        })
          .sort({ priority: 1 })
          .session(session);

        if (!BATCH || BATCH.length === 0) {
          throw new Error(`No active ${COURSE} batch found`);
        }

        // check which batch is available
        for (let b of BATCH) {
          const isFull = await isBatchFull(
            b.name,
            b.capacity,
            SESSION.sessionYear,
            session,
            b,
          );
          if (!isFull.isFull) {
            BATCH_TO_ASSIGN = b;
            STUDENT_COUNT = isFull.count;
            break;
          }
        }
        if (!BATCH_TO_ASSIGN) {
          throw new Error(`No active ${COURSE} batch found`);
        }
      } else if (MED === "HINDI") {
        BATCH = await Batch.findOne({
          name: { $regex: "^maz", $options: "i" },
          gender: { $in: ["COMBINED"] },
          timing: "MORNING",
          medium: "HINDI",
          isAdmissionOpen: true,
        })
          .sort({ priority: 1 })
          .session(session);
        if (!BATCH) {
          throw new Error(`No active ${COURSE} batch found`);
        }

        const isFull = await isBatchFull(
          BATCH.name,
          BATCH.capacity,
          SESSION.sessionYear,
          session,
          BATCH,
        );

        if (!isFull.isFull) {
          BATCH_TO_ASSIGN = BATCH;
          STUDENT_COUNT = isFull.count;
        } else {
          throw new Error(`Batch ${BATCH.name} is full`);
        }
      } else {
        throw new Error(`No active ${COURSE} batch found`);
      }

      const SESSION_YEAR_NAME = SESSION.sessionYear;

      const STUDENTS_INACTIVE = await AdmissionCancellations.countDocuments({
        batch: BATCH_TO_ASSIGN.name?.toUpperCase(),
        sessionYear: SESSION_YEAR_NAME,
      }).session(session);

      // const TOTAL_STUDENTS = STUDENT_COUNT + (STUDENTS_INACTIVE || 0);
      const current_student_number = await Batch.findOneAndUpdate(
        {
          _id: BATCH_TO_ASSIGN._id,
          currentStrength: { $lt: BATCH_TO_ASSIGN.capacity },
        },

        {
          $inc: { currentStrength: 1 },
        },
        {
          new: true,
          // upsert: true,
          session,
        },
      );

      const BATCH_SUFFIX = getMySuffixChar(
        (current_student_number.currentStrength + STUDENTS_INACTIVE) / 90,
        current_student_number.currentStrength + STUDENTS_INACTIVE,
      );
      batchName = BATCH_TO_ASSIGN.name;
      rollNoSuffix = BATCH_SUFFIX;

      return {
        batchName,
        rollNoSuffix,
      };
    } else if (COURSE === "study-material") {
      const SESSION_YEAR_NAME = SESSION.sessionYear;

      // count the number of students enro
      const STUDENTS_ENROLLED = await Student.countDocuments({
        batch: "study-material",
        sessionYear: SESSION_YEAR_NAME,
      }).session(session);
      return {
        batchName: "study-material",
        rollNoSuffix: STUDENTS_ENROLLED,
      };
    } else if (COURSE === "cw-nts" || COURSE.startsWith("cw-nts")) {
      const SESSION_YEAR_NAME = SESSION.sessionYear;
      const BATCH = await Batch.findOneAndUpdate(
        {
          name: { $regex: "^cw-nts", $options: "i" },
          isAdmissionOpen: true,
        },

        {
          $inc: { currentStrength: 1 },
        },
        {
          new: true,
          // upsert: true,
          session,
        },
      );
      return {
        batchName: BATCH?.name?.toUpperCase(),
        rollNoSuffix: "",
      };
    } else {
      throw new Error("Invalid course");
    }
  } catch (error) {
    throw error;
  }
};

const isBatchFull = async (name, capacty, sessionYear, session, batch) => {
  try {
    const B_NAME = name?.trim()?.toUpperCase();
    // const SESSION_YEAR =

    const STUDENTS = await Student.countDocuments({
      batch: B_NAME,
      sessionYear,
    }).session(session);

    if (STUDENTS >= capacty) {
      if (batch.isAdmissionOpen) {
        batch.isAdmissionOpen = false;
        await batch.save({ session });
      }

      return { isFull: true, count: STUDENTS };
    }

    return { isFull: false, count: STUDENTS };
  } catch (error) {
    throw error; // or return proper structure
  }
};

exports.assignBatchToStudent = async (
  admission_form,
  session_year,
  trans_session,
  pref_batch,
) => {
  try {
    // Validate session year
    if (!session_year) {
      throw new Error("Invalid Session Year / Session Year Not Provided");
    }

    // Validate transaction session
    if (!trans_session) {
      throw new Error("Invalid MongoDB Transaction Session");
    }

    // Validate admission form
    if (
      !admission_form ||
      !admission_form.course ||
      !admission_form.gender ||
      !admission_form.batchTiming
    ) {
      throw new Error("Invalid Admission Form");
    }

    if (!pref_batch?._id || !pref_batch?.name) {
      throw new Error("Invalid Batch Selection");
    }

    // Validate course
    const course = admission_form.course.toLowerCase();

    const allowedCourses = [
      "nurture",
      "enthuse",
      "achiever",
      "cw-nts",
      "study-material",
    ];

    if (!allowedCourses.includes(course)) {
      throw new Error("Invalid Course");
    }

    // Validate gender
    const gender = admission_form.gender.trim().toLowerCase();

    if (!["male", "female"].includes(gender)) {
      throw new Error("Invalid Gender");
    }

    // Validate batch timing
    const batchTiming = admission_form.batchTiming.trim().toUpperCase();

    if (!["MORNING", "EVENING"].includes(batchTiming)) {
      throw new Error("Invalid Batch Timing");
    }
    // check selected batch is okay or not
    // Validate medium
    const admissionMedium = admission_form.medium?.trim().toLowerCase();
    const batchMedium = pref_batch.medium?.trim().toLowerCase();

    if (!batchMedium || ![admissionMedium, "combined"].includes(batchMedium)) {
      throw new Error("Invalid Batch Selection: Medium Does Not Match");
    }

    // Validate batch gender, if the batch has a gender restriction
    const batchGender = pref_batch.gender?.trim().toLowerCase();

    if (batchGender && !["combined", gender].includes(batchGender)) {
      throw new Error("Invalid Batch Selection: Gender Does Not Match");
    }

    const [TOTAL_STUDENTS_IN_THAT_BATCH_SESSION, ADMISSION_CANCELS] =
      await Promise.all([
        Student.countDocuments({
          sessionYear: session_year,
          batch: pref_batch?.name?.toUpperCase(),
        }).session(trans_session),
        AdmissionCancellations.countDocuments({
          sessionYear: session_year,
          batch: pref_batch?.name?.toUpperCase(),
        }).session(trans_session),
      ]);

    if (
      pref_batch.capacity != null &&
      TOTAL_STUDENTS_IN_THAT_BATCH_SESSION >= pref_batch.capacity
    ) {
      throw new Error("Capacity is full in the selected batch");
    }

    // batch prefix
    // const TOTAL_STUDENTS = STUDENT_COUNT + (STUDENTS_INACTIVE || 0);
    // Increment batch strength with capacity protection
    const updatedBatch = await Batch.findOneAndUpdate(
      {
        _id: pref_batch._id,
        ...(pref_batch.capacity != null && {
          currentStrength: { $lt: pref_batch.capacity },
        }),
      },
      {
        $inc: { currentStrength: 1 },
      },
      {
        new: true,
        session: trans_session,
      },
    );

    if (!updatedBatch) {
      throw new Error("Batch Not Found Or Capacity Is Full");
    }

    // Calculate total students for roll number suffix
    const TOTAL_STUDENTS =
      TOTAL_STUDENTS_IN_THAT_BATCH_SESSION + ADMISSION_CANCELS;

    const BATCH_SUFFIX = getMySuffixChar(TOTAL_STUDENTS / 90, TOTAL_STUDENTS);

    return {
      batchName: pref_batch.name,
      b_code: pref_batch.machine_code,
      rollNoSuffix: BATCH_SUFFIX,
    };
  } catch (error) {
    throw error;
  }
};

exports.getMyBatchRollNumberAndRollNoPrefix = async (
  admission_form,
  mongo_session,
  SESSION_DB,
) => {
  const PHASE_BATCHES = await Phases.findById(admission_form?.phaseid)
    .populate("course batches sessionYear")
    .session(mongo_session)
    .lean();

  if (!PHASE_BATCHES) {
    throw new Error("Phase Not Found");
  }

  const normalize = (value) => value?.trim()?.toUpperCase();

  if (
    PHASE_BATCHES?.course?.name?.toLowerCase() !==
    admission_form?.course?.trim()?.toLowerCase()
  ) {
    throw new Error("Invalid Phase");
  }

  const timing = normalize(admission_form?.batchTiming);
  const medium = normalize(admission_form?.medium);
  const gender = normalize(admission_form?.gender);
  const course = admission_form?.course?.trim()?.toLowerCase();

  const isCompatibleBatch = (batch) =>
    batch.isAdmissionOpen &&
    batch.capacity > batch.currentStrength &&
    normalize(batch.timing) === timing &&
    ["COMBINED", medium].includes(normalize(batch.medium)) &&
    ["COMBINED", gender].includes(normalize(batch.gender));

  // 1. Prefer an available batch from the selected phase.
  const preferredBatch = PHASE_BATCHES.batches?.find(isCompatibleBatch);

  let selectedBatch = preferredBatch;

  // 2. Otherwise, find another compatible batch.
  if (!selectedBatch) {
    selectedBatch = await Batch.findOne({
      isAdmissionOpen: true,
      $expr: {
        $gt: ["$capacity", "$currentStrength"],
      },
      timing,
      medium: { $in: ["COMBINED", medium] },
      gender: { $in: ["COMBINED", gender] },
    })
      .sort({ priority: 1 })
      .session(mongo_session)
      .lean();
  }

  if (!selectedBatch) {
    throw new Error("No Available Batch Found");
  }

  // 3. Atomically reserve one seat.
  const updatedBatch = await Batch.findOneAndUpdate(
    {
      _id: selectedBatch._id,
      isAdmissionOpen: true,
      $expr: {
        $gt: ["$capacity", "$currentStrength"],
      },
    },
    {
      $inc: { currentStrength: 1 },
    },
    {
      new: true,
      session: mongo_session,
    },
  );

  if (!updatedBatch) {
    throw new Error("Batch Capacity Full. Please Retry.");
  }

  // 4. Generate the roll number.
  const ROLL_NUMBER = await this.generateRollNumber(
    SESSION_DB,
    mongo_session,
    null,
    admission_form,
  );

  // 5. Count students and cancellations in the selected batch.
  const sessionYear = admission_form?.sessionYear?.sessionYear;
  const batchName = updatedBatch.name.toUpperCase();

  const [TOTAL_STUDENTS_IN_THAT_BATCH_SESSION, ADMISSION_CANCELS] =
    await Promise.all([
      Student.countDocuments({
        sessionYear,
        batch: batchName,
      }).session(mongo_session),

      AdmissionCancellations.countDocuments({
        sessionYear,
        batch: batchName,
      }).session(mongo_session),
    ]);

  const TOTAL_STUDENTS =
    TOTAL_STUDENTS_IN_THAT_BATCH_SESSION + ADMISSION_CANCELS;

  const BATCH_SUFFIX = getMySuffixChar(TOTAL_STUDENTS / 90, TOTAL_STUDENTS);

  return {
    rollNo: ROLL_NUMBER,
    batch: updatedBatch.name,
    b_code: updatedBatch.machine_code,
    suffix: BATCH_SUFFIX,
    first_due_date: updatedBatch?.startDate,
    second_due_date: updatedBatch?.feeDueDateMaxLimit,
  };
};
