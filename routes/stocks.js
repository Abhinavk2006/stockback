const express = require("express");
const router = express.Router();
const Stock = require("../models/Stock");
const User = require("../models/User");
const auth = require("../middleware/auth");

router.get("/", async (req, res) => {
    try {
        const stocks = await Stock.find().sort({ symbol: 1 });
        res.json(stocks);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Server error" });
    }
});

router.get("/:symbol", async (req, res) => {
    try {
        const stock = await Stock.findOne({ symbol: req.params.symbol.toUpperCase() });
        
        if (!stock) {
            return res.status(404).json({ error: "Stock not found" });
        }
        
        res.json(stock);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Server error" });
    }
});

router.post("/watchlist", auth, async (req, res) => {
    try {
        const { symbol, name } = req.body;
        const user = await User.findById(req.user.userId);

        const alreadyAdded = user.watchlist.some(item => item.symbol === symbol);
        if (alreadyAdded) {
            return res.status(400).json({ error: "Stock already in watchlist" });
        }

        user.watchlist.push({ symbol, name });
        await user.save();

        res.json({ message: "Stock added to watchlist", watchlist: user.watchlist });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Server error" });
    }
});

router.delete("/watchlist/:symbol", auth, async (req, res) => {
    try {
        const user = await User.findById(req.user.userId);
        
        user.watchlist = user.watchlist.filter(item => item.symbol !== req.params.symbol);
        await user.save();

        res.json({ message: "Stock removed from watchlist", watchlist: user.watchlist });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Server error" });
    }
});

router.get("/watchlist/me", auth, async (req, res) => {
    try {
        const user = await User.findById(req.user.userId).select("watchlist");
        res.json(user.watchlist);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Server error" });
    }
});

module.exports = router;
