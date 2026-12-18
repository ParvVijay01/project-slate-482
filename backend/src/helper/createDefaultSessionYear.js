// import Student from "../models/Student";

const Student = require("../models/Student");
exports.createNewBatchDB = async (year) => {
  try {
    await Student.updateMany({}, { $set: { sessionYear: "cwneetoffline" } });
  } catch (err) {
    throw err;
  }
};
