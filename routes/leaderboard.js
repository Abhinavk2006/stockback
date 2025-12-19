const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');

router.get('/global', auth, async (req, res) => {
    try {
        const User = require('../models/User');
        
        // Get top 10 users by virtual balance
        const topTraders = await User.find({})
            .select('username tradingStats.virtualBalance tradingStats.winningTrades learningProgress.points')
            .sort({ 'tradingStats.virtualBalance': -1 })
            .limit(10);
        
        // Get top predictors
        const topPredictors = await User.find({ 'predictionStats.total': { $gt: 0 } })
            .select('username predictionStats')
            .sort({ 'predictionStats.correct': -1 })
            .limit(10)
            .map(user => ({
                username: user.username,
                accuracy: Math.round((user.predictionStats.correct / user.predictionStats.total) * 100),
                streak: user.predictionStats.streak
            }));
        
        res.json({
            topTraders,
            topPredictors,
            updatedAt: new Date()
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error' });
    }
});

router.get('/friends', auth, async (req, res) => {
    try {
        const User = require('../models/User');
        const currentUser = await User.findById(req.user.userId);
        
        // For now, return demo friends. Later integrate social features
        const friends = [
            {
                username: 'TraderPro',
                avatar: '👨‍💼',
                balance: 15200,
                todayProfit: 320,
                online: true
            },
            {
                username: 'StockQueen',
                avatar: '👩‍💼',
                balance: 13450,
                todayProfit: -150,
                online: false
            },
            {
                username: 'RiskMaster',
                avatar: '🧠',
                balance: 18900,
                todayProfit: 540,
                online: true
            }
        ];
        
        res.json({
            friends,
            myRank: 4,
            totalPlayers: 1247
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error' });
    }
});
module.exports = router;