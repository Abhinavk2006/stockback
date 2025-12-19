const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');

// Trading Lessons Data
const lessons = [
    {
        id: "1",
        title: "Trading vs Investing",
        description: "Understand the key differences between trading and long-term investing",
        content: `
            <h4>Key Differences:</h4>
            <ul>
                <li><strong>Trading:</strong> Short-term (minutes to months), focused on price movements</li>
                <li><strong>Investing:</strong> Long-term (years), focused on company growth</li>
                <li>Traders aim for quick profits, investors aim for wealth accumulation</li>
            </ul>
            
            <h4>Trading Timeframes:</h4>
            <ol>
                <li><strong>Scalping:</strong> Seconds to minutes</li>
                <li><strong>Day Trading:</strong> Same day only</li>
                <li><strong>Swing Trading:</strong> Days to weeks</li>
                <li><strong>Position Trading:</strong> Weeks to months</li>
            </ol>
        `,
        duration: "10 min",
        level: "BEGINNER",
        quiz: {
            questions: [
                {
                    question: "What is the main goal of trading?",
                    options: ["Long-term wealth", "Quick profits", "Dividend income", "Company ownership"],
                    answer: 1
                },
                {
                    question: "Which timeframe is typical for day trading?",
                    options: ["Months", "Weeks", "Same day", "Years"],
                    answer: 2
                }
            ]
        }
    },
    {
        id: "2",
        title: "Understanding Stock Charts",
        description: "Learn how to read candlestick charts and basic patterns",
        content: `
            <h4>Candlestick Basics:</h4>
            <ul>
                <li><strong>Green/White Candle:</strong> Price closed higher than it opened (BULLISH)</li>
                <li><strong>Red/Black Candle:</strong> Price closed lower than it opened (BEARISH)</li>
                <li><strong>Upper Shadow:</strong> Highest price reached</li>
                <li><strong>Lower Shadow:</strong> Lowest price reached</li>
                <li><strong>Body:</strong> Difference between open and close</li>
            </ul>
            
            <h4>Common Patterns:</h4>
            <ol>
                <li><strong>Doji:</strong> Indecision in the market</li>
                <li><strong>Hammer:</strong> Potential bullish reversal</li>
                <li><strong>Shooting Star:</strong> Potential bearish reversal</li>
                <li><strong>Engulfing Pattern:</strong> Strong reversal signal</li>
            </ol>
        `,
        duration: "15 min",
        level: "BEGINNER",
        quiz: {
            questions: [
                {
                    question: "What does a green candlestick indicate?",
                    options: ["Price went down", "Price went up", "No change", "Market closed"],
                    answer: 1
                }
            ]
        }
    },
    {
        id: "3",
        title: "Risk Management",
        description: "Learn how to protect your capital with proper risk management",
        content: `
            <h4>Golden Rules of Risk Management:</h4>
            <ul>
                <li><strong>Never risk more than 2% per trade</strong></li>
                <li><strong>Always use stop-loss orders</strong></li>
                <li><strong>Risk/Reward ratio should be at least 1:2</strong></li>
                <li><strong>Don't put all capital in one trade</strong></li>
            </ul>
            
            <h4>Calculating Position Size:</h4>
            <p>Formula: (Account Balance × Risk %) ÷ (Entry Price - Stop Loss) = Number of Shares</p>
            <p>Example: $10,000 account, 2% risk ($200), stock at $50, stop loss at $48</p>
            <p>Position Size = ($10,000 × 0.02) ÷ ($50 - $48) = 100 shares</p>
        `,
        duration: "20 min",
        level: "INTERMEDIATE",
        quiz: {
            questions: [
                {
                    question: "What is the maximum recommended risk per trade?",
                    options: ["10%", "5%", "2%", "1%"],
                    answer: 2
                }
            ]
        }
    }
];

// Get all lessons
router.get('/', auth, (req, res) => {
    res.json(lessons);
});

// Get single lesson
router.get('/:id', auth, (req, res) => {
    const lesson = lessons.find(l => l.id === req.params.id);
    if (!lesson) {
        return res.status(404).json({ error: 'Lesson not found' });
    }
    res.json(lesson);
});

// Mark lesson as completed
router.post('/:id/complete', auth, async (req, res) => {
    try {
        const User = require('../models/User');
        const userId = req.user.userId;
        
        const user = await User.findById(userId);
        if (!user.learningProgress.completedLessons.includes(req.params.id)) {
            user.learningProgress.completedLessons.push(req.params.id);
            user.learningProgress.points += 100;
            
            // Check for level up
            if (user.learningProgress.completedLessons.length >= 5) {
                user.learningProgress.currentLevel = 'INTERMEDIATE';
            }
            if (user.learningProgress.completedLessons.length >= 10) {
                user.learningProgress.currentLevel = 'ADVANCED';
            }
            
            await user.save();
        }
        
        res.json({ 
            message: 'Lesson marked as completed',
            points: user.learningProgress.points,
            level: user.learningProgress.currentLevel
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;