const Batch = require("../models/Batch");
const Student = require("../models/Student");
const { getMySuffixChar } = require("./batchsuffixmapper");
const BATCHES_NEEDED = [
  "mnp-1",
  "mep-1",
  "mep-2",

  "maza-1",
  "maza-2",
  "maza-3",
  "maza-4",

  "mazb-1",
  "mazb-2",
  "mazb-3",
  "mazb-4",

  "mazc-1",
  "mazc-2",
  "mazc-3",
  "mazc-4",

  "mazd-1",
];

const updateBatchStrength = async () => {
  try {
    // const batches = await Batch.find({
    //   name: { $regex: "^maz", $options: "i" },
    // }).sort({ priority: 1 });
    return;

    for (const batch of BATCHES_NEEDED) {
      const studentCount = await Student.countDocuments({
        batch: batch.toUpperCase(),
        sessionYear: "2026-2027",
      });

      await Batch.findOneAndUpdate(
        { name: batch },
        { $set: { currentStrength: studentCount } },
        {
          new: true,
          upsert: true,
        },
      );

      // batch.currentStrength = studentCount;

      // await batch.save();
    }

    console.log("Batch strengths updated successfully");
  } catch (error) {
    console.error("Error updating batch strengths:", error);
  }
};

// module.exports = {
//   updatePerstudentRollNoSuffix,
//   // updateBatchStrength,
// };
module.exports = updateBatchStrength;
