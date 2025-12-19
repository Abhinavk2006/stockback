const path = require("path");
const dotenv = require("dotenv");
const fs = require("fs");

console.log("=== Testing .env file loading ===");

// Check if .env exists
const envPath = path.resolve(__dirname, ".env");
console.log("1. Looking for .env at:", envPath);
console.log("2. File exists:", fs.existsSync(envPath));

if (fs.existsSync(envPath)) {
    console.log("\n3. .env file content:");
    const content = fs.readFileSync(envPath, "utf8");
    console.log("--- START .env ---");
    console.log(content);
    console.log("--- END .env ---");
    
    // Check each line
    console.log("\n4. Parsing each line:");
    const lines = content.split("\n");
    lines.forEach((line, i) => {
        if (line.trim() && !line.startsWith("#")) {
            console.log(`   Line ${i+1}: "${line}"`);
            const parts = line.split("=");
            if (parts.length >= 2) {
                console.log(`     Key: "${parts[0]}"`);
                console.log(`     Value: "${parts.slice(1).join("=")}"`);
            }
        }
    });
    
    // Try to load it
    console.log("\n5. Loading with dotenv...");
    const result = dotenv.config({ path: envPath });
    if (result.error) {
        console.log("   ERROR:", result.error.message);
    } else {
        console.log("   Success! Loaded environment variables:");
    }
    
    console.log("\n6. Process environment variables:");
    console.log("   process.env.PORT:", process.env.PORT || "(undefined)");
    console.log("   process.env.MONGODB_URI:", process.env.MONGODB_URI || "(undefined)");
    console.log("   process.env.JWT_SECRET:", process.env.JWT_SECRET ? "***HIDDEN***" : "(undefined)");
    
    console.log("\n7. All process.env keys starting with 'MONGO':");
    Object.keys(process.env).forEach(key => {
        if (key.toUpperCase().includes("MONGO")) {
            console.log(`   ${key}: ${process.env[key]}`);
        }
    });
} else {
    console.log("ERROR: .env file NOT found!");
}
