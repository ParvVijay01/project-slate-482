const mongoose = require("mongoose");
const { REDIS_CLIENT } = require("../config/redis.config");

const sessionDatabaseManagerSchema = new mongoose.Schema(
  {
    sessionYear: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SessionYears",
      required: true,
    }, // current session

    sessionYearForFormSubmissions: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SessionYears",
      required: true,
    }, // default

    formSubmissionSessionYears: {
      nurture: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "SessionYears",
      },
      enthuse: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "SessionYears",
      },
      achiever: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "SessionYears",
      },
      nts: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "SessionYears",
      },
      study_material: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "SessionYears",
      },
    },
    receiptCounters: {
      nurture: {
        counter: {
          type: Number,
          default: 10000,
        },
        rollNumber: {
          type: Number,
          default: 10000,
        },
      },
      enthuse: {
        counter: {
          type: Number,
          default: 10000,
        },
        rollNumber: {
          type: Number,
          default: 10000,
        },
      },
      achiever: {
        counter: {
          type: Number,
          default: 10000,
        },
        rollNumber: {
          type: Number,
          default: 10000,
        },
      },
      nts: {
        counter: {
          type: Number,
          default: 10000,
        },
        rollNumber: {
          type: Number,
          default: 10000,
        },
      },
      study_material: {
        counter: {
          type: Number,
          default: 10000,
        },
        rollNumber: {
          type: Number,
          default: 10000,
        },
      },
    },

    sessionYearForDataFetch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SessionYears",
      required: true,
    },

    rollNumberPrefix: {
      type: Number,
      required: true,
      default: 0,
    },

    one_time_pay: {
      type: Number,
      required: true,
      default: 0,
    },
    reg_time_pay: {
      type: Number,
      required: true,
      default: 0,
    },

    totalFees: {
      type: {
        nurture: { type: Number, default: 120000, required: true },
        achiever: { type: Number, default: 120000, required: true },
        enthuse: { type: Number, default: 120000, required: true },
        formFee: { type: Number, default: 100, required: true },
        nts_fees: { type: Number, default: 100, required: true },
      },
      required: true,
      _id: false,
    },
    baseDiscounts: {
      type: {
        nurture: { type: Number, default: 10000, required: true },
        achiever: { type: Number, default: 10000, required: true },
        enthuse: { type: Number, default: 10000, required: true },
        formFee: { type: Number, default: 10000, required: true },
        nts_fees: { type: Number, default: 10000, required: true },
      },
      required: true,
      _id: false,
    },
  },
  { timestamps: true },
);

sessionDatabaseManagerSchema.post("save", async function (doc) {
  try {
    const populatedDoc = await doc.populate([
      "sessionYear",
      "sessionYearForFormSubmissions",
      "sessionYearForDataFetch",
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

    const CACHE_OBJECT = populatedDoc.toObject();

    await REDIS_CLIENT.set(
      "session",
      JSON.stringify({ SESSION: CACHE_OBJECT }),
      {
        EX: 86400,
      },
    );
  } catch (err) {
    console.error("Session cache update failed:", err);
  }
});

module.exports = mongoose.model(
  "SessionDatabaseManager",
  sessionDatabaseManagerSchema,
);
