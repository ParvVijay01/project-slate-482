const { default: mongoose } = require("mongoose");
const { REDIS_CLIENT } = require("../../config/redis.config");
const { encryptText, decryptText } = require("../../helper/crypto");
const SessionDatabaseManager = require("../../models/SessionDatabaseManager");
const SessionYears = require("../../models/SessionYears");
const Settings = require("../../models/Settings");
const WebsiteSetting = require("../../models/WebsiteSetting");

exports.updateExamCenters = async (req, res) => {
  try {
    const { address, city, admission_open, action } = req.body;
    const ACTION = action.trim().toUpperCase();
    const ADDRESS = address.trim().toUpperCase();
    const CITY = city.trim().toUpperCase();

    if (!["ADD", "REMOVE", "UPDATE"].includes(ACTION)) {
      return res.status(400).json({
        success: false,
        message: `Invalid Update states`,
      });
    }

    if (!ADDRESS || !CITY || typeof admission_open !== "boolean") {
      return res.status(400).json({
        success: false,
        message: `invalid address, city or admission status`,
      });
    }

    const WEB_SETTINGS = await WebsiteSetting.findOne();

    const EXAM_CENTERS = WEB_SETTINGS.exam_centers;
    // console.log(EXAM_CENTERS);

    // if(ACTION === "ADD") {

    if (ACTION === "REMOVE") {
      if (!Array.isArray(EXAM_CENTERS) || !EXAM_CENTERS.length < 1) {
        return res.status(404).json({
          success: false,
          message: "no exam centers found",
        });
      }
      const NEW_EXAM_CENTERS = EXAM_CENTERS.filter(
        (center) => center.address !== ADDRESS && center.city !== CITY,
      );

      WEB_SETTINGS.exam_centers = NEW_EXAM_CENTERS;
      await WEB_SETTINGS.save();
      // found our exam center
    } else {
      if (!Array.isArray(EXAM_CENTERS)) {
        WEB_SETTINGS.exam_centers = [];
      }
      WEB_SETTINGS.exam_centers.push({
        address: ADDRESS,
        city: CITY,
        admission_open,
      });
      await WEB_SETTINGS.save();
    }

    return res.status(200).json({
      success: true,
      message: "exam center updated",
      data: { exam_centers: EXAM_CENTERS },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Updating Exam Center ",
      error: error.message,
    });
  }
};

exports.toggleExamCenter = async (req, res) => {
  try {
    const { center_id, action } = req.body;
    const ACTION = action.trim().toUpperCase();

    if (!mongoose.Types.ObjectId.isValid(center_id)) {
      return res.status(400).json({
        success: false,
        message: `invalid center id`,
      });
    }

    const WEB_SETTINGS = await WebsiteSetting.findOne();

    const EXAM_CENTERS = WEB_SETTINGS.exam_centers;
    // console.log(EXAM_CENTERS);

    // if(ACTION === "ADD") {

    const CENTER = EXAM_CENTERS.find(
      (center) => center._id.toString() === center_id,
    );

    if (!CENTER) {
      return res.status(404).json({
        success: false,
        message: "no exam center found",
      });
    }

    if (ACTION === "REMOVE") {
      CENTER.admission_open = false;
    } else {
      CENTER.admission_open = true;
    }

    await WEB_SETTINGS.save();
    // found our exam center
    return res.status(200).json({
      status: true,
      messsage: "Updated",
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong: while updating center",
      error: error?.message || undefined,
    });
  }
};

exports.addRazorpayKeys = async (req, res) => {
  try {
    const config = {
      razorpay: {
        key: process.env.RAZORPAY_DEFAULT_KEY,
        secret: process.env.RAZORPAY_DEFAULT_SECRET,
      },
    };

    const SETTINGS = await Settings.create(config);

    return res.status(201).json({
      success: true,
      message: "Setting have been updated successfully",
      data: {
        SETTINGS,
      },
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: "Unable to store key and secret",
    });
  }
};
exports.updateRazrpayDetails = async (req, res) => {
  try {
    const { key, secret } = req.body;

    // ✅ Validate key
    if (!key) {
      return res.status(400).json({
        success: false,
        message: `Please provide a valid Razorpay key`,
      });
    }

    // ✅ Validate secret
    if (!secret) {
      return res.status(400).json({
        success: false,
        message: `Please provide a valid Razorpay secret`,
      });
    }

    // ✅ Encrypt secret
    const encryptedSecret = encryptText(secret);

    // ✅ Find settings document
    const settings = await Settings.findOne();

    if (settings) {
      // ✅ Update existing
      settings.razorpay.key = key;
      settings.razorpay.secret = encryptedSecret;

      await settings.save();

      return res.status(200).json({
        success: true,
        message: "Razorpay keys have been updated successfully",
      });
    }

    // ✅ Create new document
    const newSettings = await Settings.create({
      razorpay: {
        key,
        secret: encryptedSecret,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Razorpay keys saved successfully",
      data: newSettings,
    });
  } catch (err) {
    console.error("Error saving Razorpay details:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to store key and secret",
    });
  }
};

exports.getRazorpayDetails = async (req, res) => {
  try {
    const settings = await Settings.findOne();

    if (!settings) {
      return res.status(404).json({
        success: false,
        message: "Razorpay settings not found",
      });
    }

    // ✅ check razorpay object
    if (!settings.razorpay) {
      return res.status(400).json({
        success: false,
        message: "Razorpay configuration is missing",
      });
    }

    // ✅ check secret object exists
    const secretObj = settings.razorpay.secret;

    if (
      !secretObj ||
      !secretObj.cipherTextB64 ||
      !secretObj.ivB64 ||
      !secretObj.tagB64
    ) {
      return res.status(400).json({
        success: false,
        message: "Encrypted Razorpay secret is incomplete or missing",
      });
    }

    // ✅ decrypt safely
    const decryptedSecret = decryptText(
      secretObj.cipherTextB64,
      secretObj.ivB64,
      secretObj.tagB64,
    );

    return res.status(200).json({
      success: true,
      message: "Razorpay details fetched successfully",
      data: {
        key: settings.razorpay.key || null,
        secret: decryptedSecret,
      },
    });
  } catch (err) {
    console.error("Error fetching razorpay details:", err);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch Razorpay details",
    });
  }
};

exports.getSettingsAndSessionAdmissionDetails = async (req, res) => {
  try {
    const SETTING_CACHE_KEY = "settings";
    const SESSION_CACHE_KEY = "session";

    const [SETTINGS_CACHE, SESSION_CACHE] = await Promise.allSettled([
      REDIS_CLIENT.get(SETTING_CACHE_KEY),
      REDIS_CLIENT.get(SESSION_CACHE_KEY),
    ]);

    // console.log(SETTINGS_CACHE, SESSION_CACHE);

    let razor_key;

    if (SETTINGS_CACHE.status === "fulfilled" && SETTINGS_CACHE.value) {
      const SETTINGS_CACHE_VALUE = JSON.parse(SETTINGS_CACHE.value);
      razor_key = SETTINGS_CACHE_VALUE;
    }

    if (!razor_key) {
      razor_key = await Settings.findOne().select("razorpay.key");
      // save the cache
      await REDIS_CLIENT.set(SETTING_CACHE_KEY, JSON.stringify(razor_key), {
        EX: 86400, // 24 hours
      });
    }

    if (SESSION_CACHE.status === "fulfilled" && SESSION_CACHE.value) {
      const SESSION_CACHE_VALUE = JSON.parse(SESSION_CACHE.value);
      return res.status(200).json({
        message: "Data Found",
        data: {
          SETTINGS: razor_key,
          SESSION: SESSION_CACHE_VALUE.SESSION,
          sourse: "redis cache",
        },
      });
    }

    const SESSION = await SessionDatabaseManager.findOne()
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
      ]);
    // console.log({ ...SESSION });

    const sessionYear = SESSION.sessionYear.sessionYear || "N/A";
    const sessionYearForFormSubmissions =
      SESSION.sessionYear.sessionYear || "N/A";
    const sessionYearForDataFetch =
      SESSION.sessionYearForDataFetch.sessionYear || "N/A";

    await REDIS_CLIENT.set(
      SESSION_CACHE_KEY,
      JSON.stringify({
        SESSION: {
          totalFees: SESSION.totalFees,
          _id: SESSION._id,
          sessionYear: { _id: SESSION.sessionYear._id, sessionYear },
          sessionYearForDataFetch: sessionYearForDataFetch,
          sessionYearForFormSubmissions: {
            _id: SESSION.sessionYearForFormSubmissions._id,
            sessionYearForFormSubmissions: sessionYearForFormSubmissions,
          },
          formSubmissionSessionYears: SESSION.formSubmissionSessionYears,
          rollNumberPrefix: SESSION.rollNumberPrefix,
        },
      }),
      {
        EX: 86400, // 24 hours
      },
    );

    return res.status(200).json({
      message: "Data Found",
      data: {
        SETTINGS: razor_key,
        SESSION: {
          totalFees: SESSION.totalFees,
          _id: SESSION._id,
          sessionYear: { _id: SESSION.sessionYear._id, sessionYear },
          sessionYearForDataFetch: sessionYearForDataFetch,
          sessionYearForFormSubmissions: {
            _id: SESSION.sessionYearForFormSubmissions._id,
            sessionYearForFormSubmissions,
          },
          formSubmissionSessionYears: SESSION.formSubmissionSessionYears,
          rollNumberPrefix: SESSION.rollNumberPrefix,
        },
        sourse: "database",
      },
    });
  } catch (error) {
    console.log(error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch settings and session admission data",
    });
  }
};

exports.updateNewSessionYearData = async (req, res) => {
  try {
    const sessionYears = await SessionYears.updateMany(
      {},
      { $set: { counter: 10000, rollNumberPrefix: 26 } },
    );

    const S_DB = await SessionDatabaseManager.findOne();
    const U_S_DB = await SessionDatabaseManager.updateMany(
      {},
      {
        $set: {
          formSubmissionSessionYears: {
            nurture: S_DB.sessionYear,
            enthuse: S_DB.sessionYear,
            achiever: S_DB.sessionYear,
            nts: S_DB.sessionYear,
            study_material: S_DB.sessionYear,
          },
          receiptCounters: {
            nurture: {
              counter: 10000,
              rollNumber: 10000,
            },
            enthuse: {
              counter: 10000,
              rollNumber: 10000,
            },
            achiever: {
              counter: 21000,
              rollNumber: 10000,
            },
            nts: {
              counter: 31,
              rollNumber: 7000,
            },
            study_material: {
              counter: 51,
              rollNumber: 10000,
            },
          },
        },
      },
    );

    return res.status(200).json({
      success: true,
      message: "details updated successfully",
      data: { sessionYears, U_S_DB },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Something went wrong: unable to update session year data",
      error: error?.message || undefined,
    });
  }
};
