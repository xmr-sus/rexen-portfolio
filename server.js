require('dotenv').config();
const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const axios = require('axios');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

// 1. Security Middleware & Static File Serving
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: '*' }));
app.use(express.json());

// Resolve files accurately in Vercel's serverless runtime
app.use(express.static(path.join(__dirname, 'public')));

// 2. High-Performance Rate-Limiter
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 15,
    message: { error: "Too many requests. Please try again later." }
});

// Serve index.html explicitly for the root route
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 3. Initialize Database (Using /tmp/ for Vercel's read-only file system)
const dbPath = process.env.NODE_ENV === 'production' ? '/tmp/database.sqlite' : './database.sqlite';
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) console.error('Database connection failed:', err);
    else console.log('SQLite database initialized.');
});

db.serialize(() => {
    db.run(`
        CREATE TABLE IF NOT EXISTS messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL,
            message TEXT NOT NULL,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);
});

// 4. Secure API Endpoint for Contact transmissions
app.post('/api/contact', apiLimiter, async (req, res) => {
    const { name, email, message } = req.body;

    if (!name || !email || !message) {
        return res.status(400).json({ error: 'All fields are required.' });
    }

    const sql = 'INSERT INTO messages (name, email, message) VALUES (?, ?, ?)';
    db.run(sql, [name, email, message], function (err) {
        if (err) {
            console.error('Database write error:', err);
        }
    });

    if (process.env.DISCORD_BOT_TOKEN && process.env.DISCORD_USER_ID) {
        try {
            const dmChannelResponse = await axios.post(
                'https://discord.com/api/v10/users/@me/channels',
                { recipient_id: process.env.DISCORD_USER_ID },
                {
                    headers: {
                        Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}`,
                        'Content-Type': 'application/json'
                    }
                }
            );

            const dmChannelId = dmChannelResponse.data.id;

            const embedPayload = {
                embeds: [{
                    title: "📥 Incoming Portfolio SaaS Message",
                    color: 0x000000,
                    fields: [
                        { name: "👤 Sender", value: name, inline: true },
                        { name: "✉️ Email", value: email, inline: true },
                        { name: "💬 Message Payload", value: message }
                    ],
                    timestamp: new Date()
                }]
            };

            await axios.post(
                `https://discord.com/api/v10/channels/${dmChannelId}/messages`,
                embedPayload,
                {
                    headers: {
                        Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}`,
                        'Content-Type': 'application/json'
                    }
                }
            );
        } catch (discordError) {
            console.error('Discord DM processing failed:', discordError.response ? discordError.response.data : discordError.message);
        }
    }

    return res.status(200).json({ success: true, message: 'Payload securely processed and transmitted.' });
});

// 5. Start server for local running
if (process.env.NODE_ENV !== 'production') {
    app.listen(PORT, () => {
        console.log(`🚀 SaaS Backend running securely on http://localhost:${PORT}`);
    });
}

// 6. EXPORT THE APP INSTANCE (Crucial for Vercel deployment) [3, 4]
module.exports = app;