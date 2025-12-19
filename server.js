const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const dotenv = require("dotenv");

// Load environment variables
dotenv.config({ path: './.env' });

// Import routes
const authRoutes = require("./routes/auth");
const stockRoutes = require("./routes/stocks");
const learningRoutes = require("./routes/learning");

// Import new game routes
const gamesRoutes = require("./routes/games");
const badgesRoutes = require("./routes/badges");
const leaderboardRoutes = require("./routes/leaderboard");

const app = express();

// Middleware
app.use(cors({
    origin: 'http://localhost:3000',
    credentials: true
}));
app.use(express.json());

// Fix MaxListeners warning
require('events').EventEmitter.defaultMaxListeners = 15;

// MongoDB connection
mongoose.connect(process.env.MONGODB_URI || "mongodb://localhost:27017/stock-market-app", {
    useNewUrlParser: true,
    useUnifiedTopology: true,
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
})
.then(() => {
    console.log("✅ MongoDB connected successfully");
    console.log("📊 Database:", mongoose.connection.db.databaseName);
})
.catch(err => {
    console.error("❌ MongoDB connection error:", err.message);
});

// Routes - MAKE SURE THESE ARE ROUTER OBJECTS
app.use("/api/auth", authRoutes);
app.use("/api/stocks", stockRoutes);
app.use("/api/learning", learningRoutes);

// New game routes
app.use("/api/games", gamesRoutes);
app.use("/api/badges", badgesRoutes);
app.use("/api/leaderboard", leaderboardRoutes);

// Basic route
app.get("/", (req, res) => {
    res.json({ 
        message: "Stock Market API is running",
        status: "OK",
        port: process.env.PORT || 5001,
        database: mongoose.connection.readyState === 1 ? "Connected" : "Disconnected"
    });
});

// Health check
app.get("/health", (req, res) => {
    res.json({
        status: "UP",
        timestamp: new Date().toISOString(),
        database: mongoose.connection.readyState === 1 ? "Connected" : "Disconnected"
    });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`🌐 API: http://localhost:${PORT}`);
    console.log(`❤️  Health: http://localhost:${PORT}/health`);
});