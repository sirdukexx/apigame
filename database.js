const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Connect to SQLite database
const dbPath = path.resolve(__dirname, 'games.db');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database ' + dbPath, err.message);
    } else {
        console.log('Connected to the SQLite database.');
        // Enable WAL (Write-Ahead Logging) for better concurrency
        db.run('PRAGMA journal_mode = WAL;');
        db.run('PRAGMA synchronous = NORMAL;');
    }
});

// Create table
db.serialize(() => {
    // ... existing table creation ...
    db.run(`CREATE TABLE IF NOT EXISTS games (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        provider TEXT,
        demo_link TEXT,
        image_url TEXT,
        rtp TEXT,
        volatility TEXT,
        max_win TEXT,
        paylines TEXT,
        theme TEXT,
        release_date TEXT,
        plus_count INTEGER DEFAULT 0,
        minus_count INTEGER DEFAULT 0,
        view_count INTEGER DEFAULT 0,
        last_reset_date TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )`, (err) => {
        if (err) {
            console.error("Error creating table:", err.message);
        } else {
            // Create indexes for faster searches
            db.run("CREATE INDEX IF NOT EXISTS idx_provider ON games(provider)");
            console.log("Games table and indexes initialized.");
        }
    });
});

module.exports = db;

