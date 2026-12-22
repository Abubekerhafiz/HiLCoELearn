const express = require("express");

const router = express.Router();

const {
    getCourses,
    createCourse
} = require("../controllers/courseController");

const protect = require("../middleware/authMiddleware");

// Reading the catalogue is public; adding to it still needs an account.
router.get("/", getCourses);

router.post("/", protect, createCourse);

module.exports = router;
