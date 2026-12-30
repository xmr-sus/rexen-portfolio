const sqlite3 = require('sqlite3').verbose();
const axios = require('axios');

// Initialize database in Vercel's writable temp folder
const dbPath = '/tmp/database.sqlite';
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) console.error('Database connection failed:', err);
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

module.exports = async (req, res) => {
    // Only allow POST requests for contact transmission
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method Not Allowed' });
    }

    const { name, email, message } = req.body;

    if (!name || !email || !message) {
        return res.status(400).json({ error: 'All fields are required.' });
    }

    // Save submission into SQLite
    const sql = 'INSERT INTO messages (name, email, message) VALUES (?, ?, ?)';
    db.run(sql, [name, email, message], function (err) {
        if (err) {
            console.error('Database write error:', err);
        }
    });

    // Send payload directly to your Discord DMs [2, 5]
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
                    title: "📥 Incoming Portfolio Message",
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

    return res.status(200).json({ success: true, message: 'Message sent directly to Discord DMs!' });
};