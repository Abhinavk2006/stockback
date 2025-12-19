const mongoose = require('mongoose');
const Stock = require('./models/Stock');
const dotenv = require('dotenv');

dotenv.config({ path: './.env' });

const sampleStocks = [
    {
        symbol: 'AAPL',
        name: 'Apple Inc.',
        currentPrice: 175.25,
        change: 2.15,
        changePercent: 1.24,
        volume: 58392000,
        marketCap: 2740000000000,
        sector: 'Technology'
    },
    {
        symbol: 'GOOGL',
        name: 'Alphabet Inc.',
        currentPrice: 135.75,
        change: -0.85,
        changePercent: -0.62,
        volume: 28745000,
        marketCap: 1720000000000,
        sector: 'Technology'
    },
    {
        symbol: 'TSLA',
        name: 'Tesla Inc.',
        currentPrice: 210.50,
        change: 5.25,
        changePercent: 2.56,
        volume: 124560000,
        marketCap: 670000000000,
        sector: 'Automotive'
    },
    {
        symbol: 'MSFT',
        name: 'Microsoft Corporation',
        currentPrice: 330.15,
        change: 3.45,
        changePercent: 1.06,
        volume: 32458000,
        marketCap: 2450000000000,
        sector: 'Technology'
    },
    {
        symbol: 'AMZN',
        name: 'Amazon.com Inc.',
        currentPrice: 145.80,
        change: 1.20,
        changePercent: 0.83,
        volume: 45678000,
        marketCap: 1480000000000,
        sector: 'E-Commerce'
    }
];

async function seedDatabase() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✅ Connected to MongoDB');
        
        // Clear existing stocks
        await Stock.deleteMany({});
        console.log('🧹 Cleared existing stocks');
        
        // Insert sample stocks
        await Stock.insertMany(sampleStocks);
        console.log(`🌱 Seeded ${sampleStocks.length} stocks`);
        
        console.log('✅ Database seeded successfully!');
        process.exit(0);
    } catch (error) {
        console.error('❌ Error seeding database:', error);
        process.exit(1);
    }
}

seedDatabase();