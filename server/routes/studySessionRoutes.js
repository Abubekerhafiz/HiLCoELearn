const express = require("express");

const router = express.Router();

const {
    createStudySession,
    getStudySessions,
    updateStudySession,
    deleteStudySession
} = require("../controllers/studySessionController");

const protect = require("../middleware/authMiddleware");

router.post("/", protect, createStudySession);

router.get("/", protect, getStudySessions);

router.put("/:id", protect, updateStudySession);

router.delete("/:id", protect, deleteStudySession);

module.exports = router;