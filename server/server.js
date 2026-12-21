const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const connectDB = require("./config/db");
const userRoutes = require("./routes/userRoutes");
const taskRoutes = require("./routes/taskRoutes");
const studySessionRoutes = require("./routes/studySessionRoutes");
const studyMaterialRoutes = require("./routes/studyMaterialRoutes");
const courseRoutes = require("./routes/courseRoutes");

dotenv.config();

const app = express();

const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());


app.get("/", (req, res) => {
    res.send("HilcoeLearn API is running");
});
app.get("/test", (req, res) => {
    res.send("TEST ROUTE WORKING");
});
app.use("/api/users", userRoutes);

app.use("/api/tasks", taskRoutes);
app.use("/api/study-sessions", studySessionRoutes);
app.use("/api/study-materials", studyMaterialRoutes);
app.use("/api/courses", courseRoutes);

// Unknown API routes should return JSON, not an HTML page
app.use("/api", (req, res) => {
    res.status(404).json({
        message: "Route not found"
    });
});

// Final error handler: the client always parses responses as JSON,
// so every error must come back as JSON too.
app.use((error, req, res, next) => {
    // Malformed JSON body
    if (error.type === "entity.parse.failed") {
        return res.status(400).json({
            message: "Invalid request body."
        });
    }

    // Errors we raised ourselves (e.g. unsupported file type)
    if (error.statusCode) {
        return res.status(error.statusCode).json({
            message: error.message
        });
    }

    // multer limit errors: file too big, too many files, wrong field
    if (error.name === "MulterError") {
        const messages = {
            LIMIT_FILE_SIZE: "Each file must be 10 MB or smaller.",
            LIMIT_FILE_COUNT: "You can upload up to 10 files at once.",
            LIMIT_UNEXPECTED_FILE: "Too many files selected."
        };

        return res.status(400).json({
            message: messages[error.code] || "File upload failed. Please try again."
        });
    }

    console.error(error);
    res.status(500).json({
        message: "Something went wrong on the server."
    });
});

connectDB();

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});