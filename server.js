require('dotenv').config();
const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const axios = require('axios');

const app = express();
const PORT = process.env.PORT || 5000;

// 1. Security Middleware & Static File Serving
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: '*' }));
app.use(express.json());
app.use(express.static('public')); // Serves index.html, style.css, and app.js

// 2. High-Performance Rate-Limiter (DDoS/Spam Defense)
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 15,
    message: { error: "Too many requests. Please try again later." }
});
app.use('/api/contact', apiLimiter);

// 3. Initialize SQLite Database
const db = new sqlite3.Database('./database.sqlite', (err) => {
    if (err) console.error('Database connection failed:', err);
    else console.log('SQLite database connected successfully.');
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

// 4. Fully Connected Contact API Endpoint
app.post('/api/contact', async (req, res) => {
    const { name, email, message } = req.body;

    if (!name || !email || !message) {
        return res.status(400).json({ error: 'All fields are required.' });
    }

    // A. Save submission into SQLite Database
    const sql = 'INSERT INTO messages (name, email, message) VALUES (?, ?, ?)';
    db.run(sql, [name, email, message], function (err) {
        if (err) {
            console.error('Database write error:', err);
        }
    });

    // B. Dispatch direct message to your Discord account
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
                    color: 0x000000, // Sleek Monochrome Black Accent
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

// 5. Start Server
app.listen(PORT, () => {
    console.log(`🚀 SaaS Backend running securely on http://localhost:${PORT}`);
});