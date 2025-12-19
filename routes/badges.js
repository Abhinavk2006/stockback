const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');

router.get('/my-badges', auth, async (req, res) => {
    try {
        const User = require('../models/User');
        const user = await User.findById(req.user.userId);
        
        const availableBadges = [
            {
                id: 'first_trade',
                name: 'First Trade',
                description: 'Execute your first trade',
                icon: '🎯',
                unlocked: user.tradingStats.totalTrades > 0
            },
            {
                id: 'profit_maker',
                name: 'Profit Maker',
                description: 'Make 10 profitable trades',
                icon: '💰',
                unlocked: user.tradingStats.winningTrades >= 10
            },
            {
                id: 'risk_master',
                name: 'Risk Master',
                description: 'Complete Risk Management lesson',
                icon: '🛡️',
                unlocked: user.learningProgress.completedLessons.includes('3')
            },
            {
                id: 'prediction_king',
                name: 'Prediction King',
                description: '5 correct predictions in a row',
                icon: '👑',
                unlocked: user.predictionStats?.streak >= 5
            },
            {
                id: 'volume_giant',
                name: 'Volume Giant',
                description: 'Trade 10,000+ shares total',
                icon: '📈',
                unlocked: user.tradeHistory?.reduce((sum, trade) => sum + trade.quantity, 0) >= 10000
            }
        ];
        
        res.json({
            badges: availableBadges,
            unlockedCount: availableBadges.filter(b => b.unlocked).length
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error' });
    }
});
module.exports = router;