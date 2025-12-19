const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');

// Generate unique daily challenges based on date and userId
function generateDailyChallenges(userId) {
    const today = new Date();
    const dateStr = today.toISOString().split('T')[0]; // YYYY-MM-DD
    const dayOfYear = Math.floor((today - new Date(today.getFullYear(), 0, 0)) / 1000 / 60 / 60 / 24);
    
    // Create unique seed from userId and date
    let seed = 0;
    for (let i = 0; i < userId.length; i++) {
        seed += userId.charCodeAt(i);
    }
    seed += dayOfYear;
    
    // Different challenge types
    const challengeTemplates = [
        {
            type: 'TRADE_COUNT',
            titles: ['Trade Marathon', 'Active Trader', 'Volume King'],
            descriptions: ['Complete {target} trades', 'Make {target} trading actions', 'Execute {target} buy/sell orders'],
            rewards: [300, 500, 700],
            targets: [3, 5, 8]
        },
        {
            type: 'PROFIT_TARGET',
            titles: ['Profit Seeker', 'Money Maker', 'Wealth Builder'],
            descriptions: ['Earn ${target} profit', 'Make ${target} in gains', 'Generate ${target} net profit'],
            rewards: [400, 600, 900],
            targets: [200, 500, 1000]
        },
        {
            type: 'PREDICTION',
            titles: ['Crystal Ball', 'Market Oracle', 'Fortune Teller'],
            descriptions: ['Make {target} correct predictions', 'Predict {target} market movements', 'Get {target} predictions right'],
            rewards: [250, 450, 700],
            targets: [2, 4, 6]
        },
        {
            type: 'LEARNING',
            titles: ['Knowledge Seeker', 'Quick Learner', 'Trading Scholar'],
            descriptions: ['Complete {target} lessons', 'Finish {target} learning modules', 'Master {target} topics'],
            rewards: [200, 400, 600],
            targets: [1, 2, 3]
        }
    ];
    
    const challenges = [];
    
    // Generate 3 unique challenges
    for (let i = 0; i < 3; i++) {
        // Deterministic but unique per day/user
        const templateIndex = (seed + i * 7) % challengeTemplates.length;
        const difficulty = (seed + i * 11) % 3; // 0=easy, 1=medium, 2=hard
        
        const template = challengeTemplates[templateIndex];
        
        challenges.push({
            id: `daily_${dateStr}_${userId.substring(0, 4)}_${i}`,
            title: template.titles[difficulty],
            description: template.descriptions[difficulty].replace('{target}', template.targets[difficulty]),
            reward: template.rewards[difficulty],
            target: template.targets[difficulty],
            type: template.type,
            progress: 0,
            completed: false,
            expiresAt: new Date(today.getTime() + 24 * 60 * 60 * 1000), // 24 hours
            difficulty: ['Easy', 'Medium', 'Hard'][difficulty]
        });
    }
    
    return challenges;
}

// GET/POST Daily Challenges
router.post('/challenge/daily', auth, async (req, res) => {
    try {
        const User = require('../models/User');
        const user = await User.findById(req.user.userId);
        
        const today = new Date().toDateString();
        
        // Initialize gameProgress if not exists
        if (!user.gameProgress) {
            user.gameProgress = {};
        }
        
        // Check if we need new challenges
        if (user.gameProgress.lastDailyChallengesDate !== today || !user.gameProgress.dailyChallenges) {
            // Generate new daily challenges
            user.gameProgress.dailyChallenges = generateDailyChallenges(req.user.userId);
            user.gameProgress.lastDailyChallengesDate = today;
            await user.save();
        }
        
        res.json({
            success: true,
            date: today,
            challenges: user.gameProgress.dailyChallenges || [],
            stats: {
                completedToday: user.gameProgress.dailyChallengesCompleted || 0,
                totalRewards: user.gameProgress.totalChallengeRewards || 0,
                streak: user.gameProgress.loginStreak?.current || 0
            }
        });
    } catch (error) {
        console.error('Daily challenges error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Update challenge progress
router.post('/challenge/:challengeId/progress', auth, async (req, res) => {
    try {
        const { progress } = req.body;
        const User = require('../models/User');
        const user = await User.findById(req.user.userId);
        
        if (!user.gameProgress?.dailyChallenges) {
            return res.status(400).json({ error: 'No challenges found' });
        }
        
        // Find the challenge
        const challengeIndex = user.gameProgress.dailyChallenges.findIndex(
            c => c.id === req.params.challengeId
        );
        
        if (challengeIndex === -1) {
            return res.status(404).json({ error: 'Challenge not found' });
        }
        
        const challenge = user.gameProgress.dailyChallenges[challengeIndex];
        
        // Update progress
        challenge.progress = Math.min(progress, challenge.target);
        challenge.completed = challenge.progress >= challenge.target;
        
        // If newly completed
        if (challenge.completed && !challenge.rewardClaimed) {
            challenge.rewardClaimed = true;
            challenge.completedAt = new Date();
            
            // Give rewards
            user.tradingStats.virtualBalance += challenge.reward;
            user.learningProgress.points += Math.floor(challenge.reward / 5);
            
            // Update stats
            user.gameProgress.dailyChallengesCompleted = 
                (user.gameProgress.dailyChallengesCompleted || 0) + 1;
            user.gameProgress.totalChallengeRewards = 
                (user.gameProgress.totalChallengeRewards || 0) + challenge.reward;
        }
        
        await user.save();
        
        res.json({
            success: true,
            challenge,
            rewards: {
                balance: challenge.reward,
                points: Math.floor(challenge.reward / 5)
            },
            newBalance: user.tradingStats.virtualBalance
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Trading Tournament (changes weekly)
router.get('/tournament/current', auth, async (req, res) => {
    try {
        const now = new Date();
        const weekNumber = Math.floor(now / (7 * 24 * 60 * 60 * 1000));
        
        // Different tournaments each week
        const tournaments = [
            {
                id: `tournament_${weekNumber}_1`,
                name: ['Weekend Warrior', 'Midweek Madness', 'Friday Frenzy'][weekNumber % 3],
                description: ['Highest profit wins!', 'Best risk management wins', 'Most active trader wins'][weekNumber % 3],
                prize: [5000, 3000, 4000][weekNumber % 3],
                entryFee: [100, 50, 0][weekNumber % 3],
                participants: 150 + (weekNumber * 23) % 200,
                endDate: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
                rules: 'Trade as much as you can! Higher profits = higher rank.',
                week: weekNumber
            },
            {
                id: `tournament_${weekNumber}_2`,
                name: ['Risk-Free Rookie', 'Pro Challenge', 'Beginner Battle'][weekNumber % 3],
                description: 'Perfect for beginners - no entry fee!',
                prize: [1000, 2000, 1500][weekNumber % 3],
                entryFee: 0,
                participants: 80 + (weekNumber * 17) % 150,
                endDate: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000),
                rules: 'Focus on consistent profits, not just big wins.',
                week: weekNumber
            }
        ];
        
        res.json({
            success: true,
            tournaments,
            currentWeek: weekNumber,
            timeRemaining: 'Tournaments refresh every Monday'
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Prediction Game
router.post('/predict', auth, async (req, res) => {
    try {
        const { symbol, prediction, timeframe = '1h' } = req.body;
        const User = require('../models/User');
        
        // Available symbols
        const symbols = ['AAPL', 'GOOGL', 'TSLA', 'MSFT', 'AMZN', 'NVDA', 'META', 'NFLX'];
        
        // If no symbol, suggest one
        if (!symbol) {
            const hour = new Date().getHours();
            const suggestedSymbol = symbols[hour % symbols.length];
            return res.json({
                suggestion: `Try predicting ${suggestedSymbol}. Will it go UP or DOWN in the next hour?`,
                availableSymbols: symbols
            });
        }
        
        // Simulate market movement (more realistic)
        const now = Date.now();
        const marketSeed = now % 1000 + symbol.charCodeAt(0);
        const movement = (marketSeed % 100) / 100; // 0-1%
        const actualMovement = movement > 0.5 ? 'UP' : 'DOWN';
        const movementAmount = (movement * 2).toFixed(2) + '%';
        
        const isCorrect = prediction.toUpperCase() === actualMovement;
        
        const user = await User.findById(req.user.userId);
        
        // Initialize prediction stats
        if (!user.predictionStats) {
            user.predictionStats = {
                total: 0,
                correct: 0,
                streak: 0,
                bestStreak: 0,
                symbols: {},
                totalPointsEarned: 0
            };
        }
        
        // Update stats
        user.predictionStats.total += 1;
        
        if (isCorrect) {
            user.predictionStats.correct += 1;
            user.predictionStats.streak += 1;
            if (user.predictionStats.streak > user.predictionStats.bestStreak) {
                user.predictionStats.bestStreak = user.predictionStats.streak;
            }
            user.predictionStats.totalPointsEarned += 50;
            user.learningProgress.points += 50;
            user.tradingStats.virtualBalance += 25;
        } else {
            user.predictionStats.streak = 0;
        }
        
        // Track by symbol
        if (!user.predictionStats.symbols[symbol]) {
            user.predictionStats.symbols[symbol] = { total: 0, correct: 0 };
        }
        user.predictionStats.symbols[symbol].total += 1;
        if (isCorrect) user.predictionStats.symbols[symbol].correct += 1;
        
        await user.save();
        
        res.json({
            success: true,
            prediction: {
                symbol,
                timeframe,
                yourPrediction: prediction,
                actual: actualMovement,
                movementAmount,
                isCorrect,
                timestamp: new Date()
            },
            stats: {
                accuracy: user.predictionStats.total > 0 ? 
                    Math.round((user.predictionStats.correct / user.predictionStats.total) * 100) : 0,
                currentStreak: user.predictionStats.streak,
                bestStreak: user.predictionStats.bestStreak,
                totalPredictions: user.predictionStats.total
            },
            reward: isCorrect ? {
                points: 50,
                balance: 25,
                message: 'Great prediction!'
            } : {
                message: 'Better luck next time!'
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Prediction Leaderboard
router.get('/predict/leaderboard', auth, async (req, res) => {
    try {
        const User = require('../models/User');
        
        // For now, return sample data
        const leaderboard = [
            { username: 'MarketWizard', accuracy: 87, streak: 12, predictions: 156 },
            { username: 'CrystalBall', accuracy: 82, streak: 8, predictions: 89 },
            { username: 'FortuneTeller', accuracy: 79, streak: 5, predictions: 112 },
            { username: 'Oracle', accuracy: 76, streak: 3, predictions: 67 },
            { username: 'Prophet', accuracy: 72, streak: 6, predictions: 94 }
        ];
        
        // Add current user if they have predictions
        const user = await User.findById(req.user.userId);
        if (user.predictionStats && user.predictionStats.total > 0) {
            leaderboard.push({
                username: user.username + ' (You)',
                accuracy: Math.round((user.predictionStats.correct / user.predictionStats.total) * 100),
                streak: user.predictionStats.streak,
                predictions: user.predictionStats.total,
                isCurrentUser: true
            });
        }
        
        // Sort by accuracy
        leaderboard.sort((a, b) => b.accuracy - a.accuracy);
        
        res.json({
            success: true,
            leaderboard,
            updatedAt: new Date()
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Simulated Trade
router.post('/simulator/trade', auth, async (req, res) => {
    try {
        const { symbol, action, quantity, price } = req.body;
        const User = require('../models/User');
        const user = await User.findById(req.user.userId);
        
        // Validate
        if (!['BUY', 'SELL'].includes(action)) {
            return res.status(400).json({ error: 'Action must be BUY or SELL' });
        }
        
        if (quantity <= 0) {
            return res.status(400).json({ error: 'Quantity must be positive' });
        }
        
        // Calculate costs
        const cost = quantity * price;
        const commission = cost * 0.001; // 0.1% commission
        
        if (action === 'BUY' && cost + commission > user.tradingStats.virtualBalance) {
            return res.status(400).json({ error: 'Insufficient balance' });
        }
        
        // Simulate price movement
        const exitPrice = price * (1 + (Math.random() * 0.1 - 0.05)); // ±5%
        const profitLoss = action === 'BUY' ? 
            (exitPrice - price) * quantity - commission : 
            (price - exitPrice) * quantity - commission;
        
        // Update user
        user.tradingStats.virtualBalance += profitLoss;
        user.tradingStats.totalTrades += 1;
        
        if (profitLoss > 0) {
            user.tradingStats.winningTrades += 1;
        }
        
        // Record trade
        const trade = {
            tradeId: `SIM_${Date.now()}`,
            symbol,
            action,
            quantity,
            entryPrice: price,
            exitPrice: parseFloat(exitPrice.toFixed(2)),
            profitLoss: parseFloat(profitLoss.toFixed(2)),
            profitLossPercent: parseFloat(((profitLoss / (price * quantity)) * 100).toFixed(2)),
            commission: parseFloat(commission.toFixed(2)),
            entryTime: new Date(),
            exitTime: new Date(Date.now() + 1000), // 1 second later
            duration: 1,
            status: 'CLOSED'
        };
        
        if (!user.tradeHistory) user.tradeHistory = [];
        user.tradeHistory.push(trade);
        
        await user.save();
        
        res.json({
            success: true,
            trade,
            newBalance: parseFloat(user.tradingStats.virtualBalance.toFixed(2)),
            message: profitLoss >= 0 ? '✅ Trade successful!' : '⚠️ Trade completed'
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;