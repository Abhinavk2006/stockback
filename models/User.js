// server/models/User.js
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    
    watchlist: [{
        symbol: String,
        name: String,
        addedAt: { type: Date, default: Date.now }
    }],
    
    tradingStats: {
        virtualBalance: { type: Number, default: 10000 },
        totalTrades: { type: Number, default: 0 },
        winningTrades: { type: Number, default: 0 }
    },
    
    learningProgress: {
        completedLessons: [String],
        currentLevel: { type: String, default: 'BEGINNER' },
        points: { type: Number, default: 0 }
    },
    
    // GAME PROGRESS - ADD THIS
    gameProgress: {
        dailyChallenges: [{
            id: String,
            title: String,
            description: String,
            reward: Number,
            target: Number,
            type: String,
            progress: { type: Number, default: 0 },
            completed: { type: Boolean, default: false },
            rewardClaimed: { type: Boolean, default: false },
            expiresAt: Date
        }],
        lastDailyChallengesDate: String,
        dailyChallengesCompleted: { type: Number, default: 0 },
        totalChallengeRewards: { type: Number, default: 0 }
    },
    
    predictionStats: {
        total: { type: Number, default: 0 },
        correct: { type: Number, default: 0 },
        streak: { type: Number, default: 0 },
        bestStreak: { type: Number, default: 0 },
        symbols: { type: Object, default: {} }
    },
    
    tradeHistory: [{
        tradeId: String,
        symbol: String,
        action: String,
        quantity: Number,
        entryPrice: Number,
        exitPrice: Number,
        profitLoss: Number,
        commission: Number,
        entryTime: Date,
        exitTime: Date
    }],
    
    createdAt: { type: Date, default: Date.now }
});

// Hash password
userSchema.pre('save', async function(next) {
    if (!this.isModified('password')) return next();
    try {
        const salt = await bcrypt.genSalt(10);
        this.password = await bcrypt.hash(this.password, salt);
        next();
    } catch (error) {
        next(error);
    }
});

// Compare password
userSchema.methods.comparePassword = async function(candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);