const CenterChange = require("../models/CenterChange");
const ImpLogs = require("../models/ImpLogs");
const Student = require("../models/Student");

cron.schedule(
  "0 23 * * *",
  async () => {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      // 1️⃣ Get expired center changes
      const expiredCenters = await CenterChange.find({
        expireAt: { $lte: today },
      });

      if (!expiredCenters.length) return;

      let centerUpdates = [];

      for (let center of expiredCenters) {
        const tempCenter = center.new_center;

        const students = await Student.updateMany(
          { temporaryCenter: tempCenter },
          { $set: { temporaryCenter: "" } },
        );

        centerUpdates.push({
          center: tempCenter,
          modifiedCount: students.modifiedCount,
        });
      }

      // 2️⃣ Delete after processing
      await CenterChange.deleteMany({
        _id: { $in: expiredCenters.map((c) => c._id) },
      });

      // 3️⃣ Log
      await ImpLogs.create({
        generatedIn: "Center Update job",
        generatedFor: "updating temporary centers",
        message: "TEMP_CENTER_UPDATE",
        logObject: {
          centresProcessed: expiredCenters.length,
          updates: centerUpdates,
          dateTimeIST: new Date().toLocaleString("en-IN", {
            timeZone: "Asia/Kolkata",
          }),
        },
      });
    } catch (error) {
      console.log(error);

      await ImpLogs.create({
        generatedIn: "Center Update job",
        generatedFor: "updating temporary centers",
        message: "TEMP_CENTER_UPDATE_ERROR",
        logObject: {
          errorMessage: error.message,
          dateTimeIST: new Date().toLocaleString("en-IN", {
            timeZone: "Asia/Kolkata",
          }),
        },
      });
    }
  },
  { timezone: "Asia/Kolkata" },
);
