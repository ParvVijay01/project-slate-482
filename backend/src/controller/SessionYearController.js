const mongoose = require("mongoose");
const SessionDatabaseManager = require("../models/SessionDatabaseManager");
const SessionYears = require("../models/SessionYears");
const RollNumberCounter = require("../models/RollNumberCounter");
const Counter = require("../models/Counter");
const WebsiteSetting = require("../models/WebsiteSetting");

exports.createNewSessionYear = async (req, res) => {
  try {
    // console.log(req.body);
    console.log(req.body);
    const { sessionYear, counter, rollNumberPrefix } = req.body;

    if (!sessionYear || sessionYear?.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: `invalid session year name`,
      });
    }

    // if (
    //   counter === null ||
    //   counter === undefined ||
    //   rollNumberPrefix === null ||
    //   rollNumberPrefix === undefined
    // ) {
    //   return res.status(400).json({
    //     success: false,
    //     message: `invalid counter or roll number prefix`,
    //   });
    // }

    // const COUNTER = Number(counter);
    // const ROLL_NUMBER_PREFIX = Number(rollNumberPrefix);

    // console.log(COUNTER, typeof COUNTER, isNaN(COUNTER));
    // console.log(
    //   ROLL_NUMBER_PREFIX,
    //   typeof ROLL_NUMBER_PREFIX,
    //   isNaN(ROLL_NUMBER_PREFIX)
    // );

    // if (isNaN(COUNTER) || isNaN(ROLL_NUMBER_PREFIX)) {
    //   return res.status(400).json({
    //     success: false,
    //     message: `invalid counter or roll number NaN`,
    //   });
    // }

    const [SESSION_YEAR_BY_NAME] = await Promise.all([
      SessionYears.findOne({ sessionYear: sessionYear.toLowerCase().trim() }),
      // SessionYears.findOne({ rollNumberPrefix: ROLL_NUMBER_PREFIX }),
    ]);
    // console.log(SESSION_YEAR_BY_ROLL_PREFIX);

    if (SESSION_YEAR_BY_NAME) {
      return res.status(400).json({
        success: false,
        message: `Session Year Already Exists`,
      });
    }

    // if (SESSION_YEAR_BY_ROLL_PREFIX) {
    //   return res.status(400).json({
    //     success: false,
    //     message: `Roll Number Prefix Already Exists`,
    //   });
    // }

    await SessionYears.create({
      sessionYear: sessionYear.toLowerCase().trim(),
      // counter: COUNTER,
      // rollNumberPrefix: ROLL_NUMBER_PREFIX,
    });

    const SESSION_YEARS = await SessionYears.find();
    return res.status(201).json({
      success: true,
      message: "Session Year Created",
      data: SESSION_YEARS,
    });
  } catch (err) {
    console.error("Error creating new session:", err);
    return res.status(500).json({
      message: "Unable to create session",
      error: err.message,
    });
  }
};

exports.getAllSessionAndCurrentSessions = async (req, res) => {
  try {
    const ALL_SESSIONS = await SessionYears.find();
    const [CURRENT_SESSION, counters, websettings] = await Promise.all([
      SessionDatabaseManager.findOne()
        .populate(
          "sessionYear sessionYearForFormSubmissions sessionYearForDataFetch",
        )
        .populate([
          {
            path: "formSubmissionSessionYears.nurture",
            model: "SessionYears",
          },
          {
            path: "formSubmissionSessionYears.enthuse",
            model: "SessionYears",
          },
          {
            path: "formSubmissionSessionYears.achiever",
            model: "SessionYears",
          },
          {
            path: "formSubmissionSessionYears.nts",
            model: "SessionYears",
          },
          {
            path: "formSubmissionSessionYears.study_material",
            model: "SessionYears",
          },
        ]),
      Counter.find(),
      WebsiteSetting.findOne(),
    ]);

    return res.status(200).json({
      success: true,
      message: "Session Data Found",
      data: { ALL_SESSIONS, CURRENT_SESSION, counters, websettings },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Something went wrong: while fetching session data",
      error: error?.message || undefined,
    });
  }
};

exports.updateSessionDataManager = async (req, res) => {
  try {
    //  const ALL_SESSIONS = await SessionYears.find();
    const {
      sessionYear,
      sessionYearForFormSubmissions,
      sessionYearForDataFetch,
      rollNumberPrefix,
      totalFees,
    } = req.body;

    if (!totalFees.nurture) {
      return res.status(400).json({
        success: false,
        message: `Please provide a valid Nurture Fees `,
      });
    }
    if (!totalFees.achiever) {
      return res.status(400).json({
        success: false,
        message: `Please provide a valid Achiever Fees `,
      });
    }
    if (!totalFees.enthuse) {
      return res.status(400).json({
        success: false,
        message: `Please provide a valid Enthuse Fees `,
      });
    }
    if (!totalFees.formFee) {
      return res.status(400).json({
        success: false,
        message: `Please provide a valid Form Fees `,
      });
    }

    const CURRENT_SESSION = await SessionDatabaseManager.findOne();

    if (CURRENT_SESSION.sessionYear.toString() !== sessionYear.toString()) {
      // current session is different from previous one
      if (
        sessionYearForFormSubmissions.toString() ===
        CURRENT_SESSION.sessionYearForFormSubmissions.toString()
      ) {
        return res.status(400).json({
          success: false,
          message: `Session For Form Submission field must be updated also if Session year updated`,
        });
      }
      if (
        Number(rollNumberPrefix) == Number(CURRENT_SESSION.rollNumberPrefix)
      ) {
        return res.status(400).json({
          success: false,
          message: `IF Current Session Updated, then roll number prefix also need to be updated`,
        });
      }

      const UPDATED = await SessionDatabaseManager.findByIdAndUpdate(
        { _id: CURRENT_SESSION._id },
        { ...req.body },
        { new: true },
      );

      const ROLL_NUMBER_COUNTER = await RollNumberCounter.deleteMany();
      // if (!ROLL_NUMBER_COUNTER) {
      //   await RollNumberCounter.create({ counter: 10000 });
      //   return res.status(200).json({
      //     success: true,
      //     message: "Session Details Updated",
      //     data: UPDATED,
      //   });
      // }
      // ROLL_NUMBER_COUNTER.counter = 11000;
      // await ROLL_NUMBER_COUNTER.save();
      const counter = await RollNumberCounter.create({ counter: 11000 });
      return res.status(200).json({
        success: true,
        message: "Session Details Updated",
        data: counter,
      });
    } else {
      const UPDATED = await SessionDatabaseManager.findByIdAndUpdate(
        { _id: CURRENT_SESSION._id },
        { ...req.body },
        { new: true },
      );

      return res.status(200).json({
        success: true,
        message: "Session Details Updated",
        data: UPDATED,
      });
    }
  } catch (error) {
    console.log(error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong: while fetching session data",
      error: error?.message || undefined,
    });
  }
};

exports.updateCurrentSession = async (req, res) => {
  try {
    const { sessionYear } = req.params;

    if (!sessionYear) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid session year",
      });
    }

    const SESSION_YEAR = await SessionYears.findById(sessionYear);
    if (!SESSION_YEAR) {
      return res.status(400).json({
        success: false,
        message: "Invalid session year",
      });
    }

    const SESSION_DB_MANAGER = await SessionDatabaseManager.findOne();
    if (!SESSION_DB_MANAGER) {
      return res.status(400).json({
        success: false,
        message: `session db manager not found`,
      });
    }

    if (
      SESSION_DB_MANAGER.sessionYear.toString() === SESSION_YEAR._id.toString()
    ) {
      return res.status(400).json({
        success: false,
        message: "Session Year Already Updated",
      });
    }
    SESSION_DB_MANAGER.sessionYear = SESSION_YEAR._id;
    await SESSION_DB_MANAGER.save();
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Something went wrong: unable to update details",
      error: error?.message || undefined,
    });
  }
};

exports.updateSessionYearForCourse = async (req, res) => {
  try {
    const { sessionYear, type } = req.params;

    if (
      !sessionYear ||
      !type ||
      !["nurture", "enthuse", "achiever", "nts", "study_material"].includes(
        type?.trim()?.toLowerCase(),
      )
    ) {
      return res.status(400).json({
        success: false,
        message: `Invalid Session Year or Type`,
      });
    }

    const sessionYearID = await SessionYears.findById(sessionYear);
    if (!sessionYearID) {
      return res.status(400).json({
        success: false,
        message: `Session Year Not Found`,
      });
    }

    const SESSION_DB_MANAGER = await SessionDatabaseManager.findOne();
    if (!SESSION_DB_MANAGER) {
      return res.status(400).json({
        success: false,
        message: `Session DB manager not found`,
      });
    }
    const baseDiscounts = {
      type: {
        nurture: 30000,
        achiever: 30000,
        enthuse: 30000,
        formFee: 30000,
        nts_fees: 30000,
      },
    };

    SESSION_DB_MANAGER.formSubmissionSessionYears[type] = sessionYearID._id;
    if (!SESSION_DB_MANAGER?.baseDiscounts) {
      SESSION_DB_MANAGER.baseDiscounts = baseDiscounts;
    }
    await SESSION_DB_MANAGER.save();
    return res.status(200).json({
      success: true,
      message: "Session Year Updated Successfully",
      data: SESSION_DB_MANAGER,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! updating course session year ",
      error: error.message,
    });
  }
};
