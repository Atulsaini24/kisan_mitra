require('dotenv').config();
console.log("DATABASE_URL length:", process.env.DATABASE_URL ? process.env.DATABASE_URL.length : "undefined");
console.log("First 10 chars:", process.env.DATABASE_URL ? process.env.DATABASE_URL.substring(0, 10) : "N/A");
