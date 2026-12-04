const { default: makeWASocket, useMultiFileAuthState, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys');
const pino = require('pino');
const express = require('express');

const app = express();
const port = process.env.PORT || 3000;

const phoneNumber = "201111932416"; 

app.get('/', (req, res) => res.send('البوت شغال بنجاح! 🚀'));
app.listen(port, () => console.log(`Server running on port ${port}`));

async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState('session');
    const { version } = await fetchLatestBaileysVersion();

    const sock = makeWASocket({
        version,
        logger: pino({ level: 'silent' }),
        printQRInTerminal: false,
        auth: state,
        browser: ["Ubuntu", "Chrome", "20.0.04"]
    });

    if (!sock.authState.creds.registered) {
        setTimeout(async () => {
            let code = await sock.requestPairingCode(phoneNumber);
            code = code?.match(/.{1,4}/g)?.join("-") || code;
            console.log(`\n=== كود ربط الواتساب الخاص بك هو: ${code} ===\n`);
        }, 3000);
    }

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('messages.upsert', async ({ messages }) => {
        const msg = messages[0];
        if (!msg.message || msg.key.fromMe) return;

        const from = msg.key.remoteJid;
        const text = msg.message.conversation || msg.message.extendedTextMessage?.text || "";
        const command = text.trim().toLowerCase();

        if (command === '.بوت') {
            await sock.sendMessage(from, { text: 'أهلاً 😍 إزاي أقدر أساعدك؟' }, { quoted: msg });
        } 
        else if (command === '.اوامر') {
            const menu = `*قائمة الأوامر المتاحة:*\n\n🔹 *.بوت* : للترحيب\n🔹 *.مطور* : لمعرفة مبرمج البوت`;
            await sock.sendMessage(from, { text: menu }, { quoted: msg });
        }
        else if (command === '.مطور') {
            await sock.sendMessage(from, { text: 'تم تطوير هذا البوت بواسطتي 😎💻' }, { quoted: msg });
        }
    });

    sock.ev.on('connection.update', (update) => {
        const { connection } = update;
        if (connection === 'close') {
            console.log('انقطع الاتصال، جاري إعادة المحاولة...');
            startBot();
        } else if (connection === 'open') {
            console.log('تم ربط البوت بالواتساب بنجاح! ✅');
        }
    });
}

startBot();
      
