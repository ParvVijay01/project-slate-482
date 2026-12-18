const express = require("express");
const router = express.Router();
const {
  createCourse,
  getAllCourses,
  getCourseById,
  updateCourse,
  deleteCourse,
} = require("../controller/CoursesController");
const { basicLimiter } = require("../config/ratelimiters");
const { verifyToken } = require("../middleware/jwt");

router.post("/create", basicLimiter, verifyToken, createCourse);
router.get("/get-all", basicLimiter, verifyToken, getAllCourses);
router.get("/get/:id", basicLimiter, verifyToken, getCourseById);
router.put("/update/:id", basicLimiter, verifyToken, updateCourse);
router.delete("/delete/:id", basicLimiter, verifyToken, deleteCourse);

module.exports = router;
