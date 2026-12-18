const Batch = require("../../models/Batch");
const SessionYears = require("../../models/SessionYears");

exports.getAllBatchNames = async (req, res) => {
  try {
    const [SESSION_YEARS, BATCHES] = await Promise.all([
      SessionYears.find().select("sessionYear").lean(),
      Batch.find().select("name").lean(),
    ]);

    if (
      !Array.isArray(SESSION_YEARS) ||
      !Array.isArray(BATCHES) ||
      SESSION_YEARS.length < 1 ||
      BATCHES.length < 1
    ) {
      return res.status(404).json({
        success: false,
        message: "No Batches/Session Year Found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Session Year and Batch Names Fetched Succesfully",
      data: {
        sessionYears: SESSION_YEARS,
        batch_names: BATCHES,
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Getting Batch Names ",
      error: error.message,
    });
  }
};
