const { WebcastPushConnection } = require('tiktok-live-connector');
const axios = require('axios');
const express = require('express');

const TIKTOK_USERNAME = "rcvyxen012"; 
const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwHogarfxCLq7z7u9Ie2fews_khD_QPBIo-aun8Duc8MBkQwWUiIla_RTzzBnV164GH/exec"; 
const PORT = process.env.PORT || 3000;

const app = express();
app.get('/', (req, res) => res.send('TikTok Tracker is Running!'));
app.listen(PORT, () => console.log(`📡 Server mồi đang chạy trên cổng ${PORT}`));

let tiktokLiveConnection = new WebcastPushConnection(TIKTOK_USERNAME);

function connectToTikTok() {
    tiktokLiveConnection.connect()
        .then(state => console.log(`✅ Đã kết nối: ${TIKTOK_USERNAME}`))
        .catch(err => {
            console.error('❌ Lỗi kết nối, thử lại sau 10 giây...', err.message);
            setTimeout(connectToTikTok, 10000);
        });
}

tiktokLiveConnection.on('gift', data => {
    // Luôn gửi dữ liệu khi kết thúc combo quà tặng
    if (data.repeatEnd) {
        let badgeLevel = 0;
        if (data.userDetails && data.userDetails.badgeLevel) {
            badgeLevel = data.userDetails.badgeLevel;
        } else if (data.extendedGiftInfo && data.extendedGiftInfo.level) {
            badgeLevel = data.extendedGiftInfo.level;
        }

        const giftPayload = {
            senderLevel: badgeLevel,
            senderUser: data.uniqueId,
            receiverUser: TIKTOK_USERNAME,
            giftName: data.giftName,
            giftIcon: data.giftPictureUrl,
            amount: data.repeatCount,
            // Lấy chính xác giá trị xu từ diamondCount của món quà đó
            totalCoins: data.diamondCount * data.repeatCount 
        };

        console.log(`🎁 [LV ${badgeLevel}] ${giftPayload.senderUser} tặng ${giftPayload.amount}x ${giftPayload.giftName} (${giftPayload.totalCoins} xu)`);

        axios.post(GOOGLE_SCRIPT_URL, giftPayload).catch(e => console.error("Lỗi gửi Sheet"));
    }
});

tiktokLiveConnection.on('disconnected', () => connectToTikTok());
connectToTikTok();
