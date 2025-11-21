const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;
const os = require('os');

app.use(cors());
app.use(bodyParser.json());

// --- High Performance Optimization ---

// 1. In-Memory Cache for Game List (Expires every 60 seconds)
let gamesCache = null;
let cacheTime = 0;
const CACHE_DURATION = 60 * 1000; // 60 seconds

// 2. Write Buffer for Views/Likes (Flush every 5 seconds)
// Structure: { id: { plus: 0, minus: 0, view: 0 } }
let updateBuffer = {}; 

// Function to flush buffer to DB
const flushBuffer = () => {
    const updates = Object.entries(updateBuffer);
    if (updates.length === 0) return;

    // Clear buffer immediately to prepare for new data
    updateBuffer = {};

    db.serialize(() => {
        db.run("BEGIN TRANSACTION");
        const stmt = db.prepare("UPDATE games SET plus_count = plus_count + ?, minus_count = minus_count + ?, view_count = view_count + ? WHERE id = ?");
        
        updates.forEach(([id, counts]) => {
            stmt.run(counts.plus, counts.minus, counts.view, id);
        });
        
        stmt.finalize();
        db.run("COMMIT", (err) => {
            if (err) console.error("Buffer flush error:", err.message);
            else console.log(`[Buffer] Flushed updates for ${updates.length} games`);
        });
    });
};

// Flush every 5 seconds
setInterval(flushBuffer, 5000);

// Helper to clear cache when data changes
const invalidateCache = () => {
    gamesCache = null;
};

// Helper to format game object
const formatGame = (row) => {
    return {
        id: row.id,
        title: row.title,
        provider: row.provider,
        demo_link: row.demo_link,
        image_url: row.image_url,
        details: {
            rtp: row.rtp,
            volatility: row.volatility,
            maxWin: row.max_win,
            paylines: row.paylines,
            theme: row.theme,
            releaseDate: row.release_date
        },
        plus_count: row.plus_count,
        minus_count: row.minus_count,
        view_count: row.view_count,
        last_reset_date: row.last_reset_date,
        created_at: row.created_at
    };
};

// GET /api/games - Get all games (Cached + Pagination)
app.get('/api/games', (req, res) => {
    // Pagination params
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 100; // Default 100 games
    const offset = (page - 1) * limit;

    const serveResponse = (games) => {
        const paginatedGames = games.slice(offset, offset + limit);
        const providers = [...new Set(games.map(g => g.provider).filter(Boolean))];
        
        res.json({
            success: true,
            total: games.length,
            page: page,
            limit: limit,
            games: paginatedGames,
            metadata: {
                api_version: "v1",
                last_updated: new Date().toISOString(),
                providers: providers,
                cached: !!gamesCache
            }
        });
    };

    // Serve from cache if valid
    if (gamesCache && (Date.now() - cacheTime < CACHE_DURATION)) {
        return serveResponse(gamesCache);
    }

    // Fetch from DB
    const sql = "SELECT * FROM games";
    db.all(sql, [], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        
        const games = rows.map(formatGame);
        
        // Update Cache
        gamesCache = games;
        cacheTime = Date.now();
        
        serveResponse(games);
    });
});

// GET /api/games/:id - Get game by ID
app.get('/api/games/:id', (req, res) => {
    // Check buffer first for real-time counts
    const buffered = updateBuffer[req.params.id];
    
    const sql = "SELECT * FROM games WHERE id = ?";
    db.get(sql, [req.params.id], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!row) return res.status(404).json({ error: "Game not found" });
        
        const game = formatGame(row);
        
        // Add pending counts from buffer to response (for accuracy)
        if (buffered) {
            game.plus_count += buffered.plus;
            game.minus_count += buffered.minus;
            game.view_count += buffered.view;
        }
        
        res.json(game);
    });
});

// POST /api/games - Add new game
app.post('/api/games', (req, res) => {
    const { title, provider, demo_link, image_url, details } = req.body;
    const rtp = details?.rtp || '';
    const volatility = details?.volatility || '';
    const maxWin = details?.maxWin || '';
    const paylines = details?.paylines || '';
    const theme = details?.theme || '';
    const releaseDate = details?.releaseDate || '';
    
    const now = new Date().toISOString();
    
    const sql = `INSERT INTO games (title, provider, demo_link, image_url, rtp, volatility, max_win, paylines, theme, release_date, last_reset_date, created_at) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
                 
    const params = [title, provider, demo_link, image_url, rtp, volatility, maxWin, paylines, theme, releaseDate, now.split('T')[0], now];
    
    db.run(sql, params, function(err) {
        if (err) return res.status(500).json({ error: err.message });
        
        invalidateCache(); // Clear cache
        
        db.get("SELECT * FROM games WHERE id = ?", [this.lastID], (err, row) => {
            if (err) return res.status(500).json({ success: true, id: this.lastID });
            res.status(201).json(formatGame(row));
        });
    });
});

// PUT /api/games/:id - Update game
app.put('/api/games/:id', (req, res) => {
    const { title, provider, demo_link, image_url, details } = req.body;
    
    let updates = [];
    let params = [];
    
    if (title) { updates.push("title = ?"); params.push(title); }
    if (provider) { updates.push("provider = ?"); params.push(provider); }
    if (demo_link) { updates.push("demo_link = ?"); params.push(demo_link); }
    if (image_url) { updates.push("image_url = ?"); params.push(image_url); }
    
    if (details) {
        if (details.rtp) { updates.push("rtp = ?"); params.push(details.rtp); }
        if (details.volatility) { updates.push("volatility = ?"); params.push(details.volatility); }
        if (details.maxWin) { updates.push("max_win = ?"); params.push(details.maxWin); }
        if (details.paylines) { updates.push("paylines = ?"); params.push(details.paylines); }
        if (details.theme) { updates.push("theme = ?"); params.push(details.theme); }
        if (details.releaseDate) { updates.push("release_date = ?"); params.push(details.releaseDate); }
    }
    
    if (updates.length === 0) return res.status(400).json({ error: "No fields to update" });
    
    params.push(req.params.id);
    const sql = `UPDATE games SET ${updates.join(", ")} WHERE id = ?`;
    
    db.run(sql, params, function(err) {
        if (err) return res.status(500).json({ error: err.message });
        if (this.changes === 0) return res.status(404).json({ error: "Game not found" });
        
        invalidateCache(); // Clear cache
        
        db.get("SELECT * FROM games WHERE id = ?", [req.params.id], (err, row) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json(formatGame(row));
        });
    });
});

// DELETE /api/games/:id - Delete game
app.delete('/api/games/:id', (req, res) => {
    const sql = "DELETE FROM games WHERE id = ?";
    db.run(sql, [req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        if (this.changes === 0) return res.status(404).json({ error: "Game not found" });
        
        invalidateCache(); // Clear cache
        res.json({ success: true, message: "Game deleted" });
    });
});

// DELETE /api/games - Delete all games
app.delete('/api/games', (req, res) => {
    const sql = "DELETE FROM games";
    db.run(sql, [], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        
        invalidateCache(); // Clear cache
        res.json({ success: true, message: "All games deleted", count: this.changes });
    });
});

// --- Buffered Rating & View APIs ---
// Instead of writing to DB immediately, we add to memory buffer and save every 5s

const addToBuffer = (id, type) => {
    if (!updateBuffer[id]) {
        updateBuffer[id] = { plus: 0, minus: 0, view: 0 };
    }
    updateBuffer[id][type]++;
};

// POST /api/games/:id/plus
app.post('/api/games/:id/plus', (req, res) => {
    addToBuffer(req.params.id, 'plus');
    res.json({ success: true, message: "Plus count buffered" });
});

// POST /api/games/:id/minus
app.post('/api/games/:id/minus', (req, res) => {
    addToBuffer(req.params.id, 'minus');
    res.json({ success: true, message: "Minus count buffered" });
});

// POST /api/games/:id/view
app.post('/api/games/:id/view', (req, res) => {
    addToBuffer(req.params.id, 'view');
    res.json({ success: true, message: "View count buffered" });
});

// POST /api/reset-counts
app.post('/api/reset-counts', (req, res) => {
    const today = new Date().toISOString().split('T')[0];
    const sql = "UPDATE games SET plus_count = 0, minus_count = 0, last_reset_date = ?";
    db.run(sql, [today], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        
        updateBuffer = {}; // Clear buffer
        invalidateCache();
        res.json({ success: true, message: "All vote counts reset" });
    });
});

// POST /api/reset-view-counts
app.post('/api/reset-view-counts', (req, res) => {
    const sql = "UPDATE games SET view_count = 0";
    db.run(sql, [], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        
        updateBuffer = {}; // Clear buffer
        invalidateCache();
        res.json({ success: true, message: "All view counts reset" });
    });
});

app.listen(PORT, '0.0.0.0', () => {
    // Find local IP address
    const interfaces = os.networkInterfaces();
    let localIP = 'localhost';
    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            if (iface.family === 'IPv4' && !iface.internal) {
                localIP = iface.address;
                break;
            }
        }
    }

    console.log(`\n===================================================`);
    console.log(`🚀 Server is running!`);
    console.log(`🏠 Local Access:   http://localhost:${PORT}`);
    console.log(`🌐 Network Access: http://${localIP}:${PORT}`);
    console.log(`===================================================\n`);
});
