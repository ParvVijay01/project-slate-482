const express = require("express");
const router = express.Router();
const testScoreController = require("../controller/testScoreController");
const { basicLimiter, bulkLimiter } = require("../config/ratelimiters");
const { verifyToken } = require("../middleware/jwt");

// POST /api/test-scores
router.post(
  "/create-test-score",
  basicLimiter,
  testScoreController.createTestScore,
);

// GET /api/test-scores
router.get(
  "/get-all-test-scores",
  basicLimiter,
  testScoreController.getAllTestScores,
);

// GET /api/test-scores/:id
router.get(
  "/get-test-scores/:id",
  basicLimiter,
  testScoreController.getTestScoreById,
);

// GET /api/test-scores/student/:student
router.get(
  "/get-scores/student/:student",
  basicLimiter,
  testScoreController.getScoresByStudent,
);

// PUT /api/test-scores/:id
router.put(
  "/update-test-scores/:id",
  basicLimiter,
  testScoreController.updateTestScore,
);

// DELETE /api/test-scores/:id
router.delete(
  "/delete-test-scores/:id",
  basicLimiter,
  testScoreController.deleteTestScore,
);

router.get(
  "/search-test-scores",
  basicLimiter,
  testScoreController.searchTestScore,
);

router.get(
  "/get-students-test-count",
  basicLimiter,
  testScoreController.getNumberOfStudentsAttendedTheTest,
);

router.get(
  "/get-all-attended-tests/:rollNumber",
  basicLimiter,
  testScoreController.getAllTestScoresByRollNumber,
);

// GET /api/test-score/get-distinct-test-names
router.get(
  "/get-distinct-test-names",
  bulkLimiter,
  testScoreController.getDistinctTestNames,
);

// POST /api/test-score/get-tests-by-name
router.post(
  "/get-tests-by-name",
  basicLimiter,
  testScoreController.getTestsByName,
);

// POST /api/test-score/delete-tests-by-name
router.post(
  "/delete-tests-by-name",
  basicLimiter,
  testScoreController.deleteTestsByName,
);

router.post(
  "/get-topper-by-test-name",
  basicLimiter,
  testScoreController.getRankerAndStudentCountByName,
);

router.post(
  "/test-result-by-test-name-roll-number",
  basicLimiter,
  testScoreController.searchTestScoreFromRollNo,
);

router.post(
  "/get-test-analysis-by-testname-and-roll-number",
  basicLimiter,
  verifyToken,
  testScoreController.getMyDetailAnalysisByRollNumberAndTestName,
);

router.delete(
  "/delete-test-analysis-by-rollNumber/:id/:rollNumber",
  basicLimiter,
  verifyToken,
  testScoreController.deleteDetailExamAnalysisByIDANdRollNumber,
);

router.post(
  "/send-test-result-message",
  basicLimiter,
  verifyToken,
  testScoreController.sendTestResultSMS,
);

router.post(
  "/fetch-service-completion",
  basicLimiter,
  verifyToken,
  testScoreController.fetchTestServiceCompletions,
);

module.exports = router;
