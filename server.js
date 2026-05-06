const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static('public'));
app.use('/assets', express.static('assets')); // Assets klasörünü tarayıcıya aç

// Biyolojik Çeviri Sözlükleri
const dnaMap = { '00': 'A', '01': 'C', '10': 'G', '11': 'T' };
const colorMap = { 'A': 'blue', 'C': 'green', 'G': 'yellow', 'T': 'red' }; // ASCII'ye uyumlu renkler
const ADMIN_PASSWORD = "hayfan777"; // Yönetici paneli şifreniz

// Sunucu durumu
let connectedAgents = new Map(); // socket.id -> { name, status }
let currentWordState = []; // Örn: ['_', '_', '_']
let missionStartTime = null; // Görev başlangıç zamanı

// Ajan listesini güncelleyip yayınlayan yardımcı fonksiyon (ID'ler ile birlikte)
function broadcastAgentList() {
    const list = Array.from(connectedAgents.entries()).map(([id, agent]) => ({ id, name: agent.name, status: agent.status, completionTime: agent.completionTime }));
    io.emit('agent_list_update', list);
}

io.on('connection', (socket) => {
    console.log('Yeni bir bağlantı tespit edildi:', socket.id);

    // Ajan girişini takip et
    socket.on('agent_login', (data) => {
        connectedAgents.set(socket.id, { name: data.name, status: 'Bağlandı' });
        broadcastAgentList();
    });

    // Admin şifre doğrulama
    socket.on('admin_verify', (data) => {
        if(data.password === ADMIN_PASSWORD) {
            socket.emit('admin_verify_result', { success: true });
            broadcastAgentList();
        } else {
            socket.emit('admin_verify_result', { success: false });
        }
    });

    // Admin isim düzenleme işlemi
    socket.on('admin_edit_agent_name', (data) => {
        if (data.password === ADMIN_PASSWORD && connectedAgents.has(data.agentId)) {
            let agent = connectedAgents.get(data.agentId);
            agent.name = data.newName;
            broadcastAgentList(); // Tüm panelleri güncelle
            io.to(data.agentId).emit('name_updated', data.newName); // Öğrencinin kendisini güncelle
        }
    });

    // Admin görevden çıkarma (Kick) işlemi
    socket.on('admin_kick_agent', (data) => {
        if (data.password === ADMIN_PASSWORD && connectedAgents.has(data.agentId)) {
            // Önce öğrenciye atıldığını bildir
            io.to(data.agentId).emit('kicked_by_admin');
            
            // Sonra listeden sil ve herkesi güncelle
            connectedAgents.delete(data.agentId);
            broadcastAgentList();
        }
    });

    // Admin şifre gönderme olayı
    socket.on('admin_send_mission', (data) => {
        if(data.password !== ADMIN_PASSWORD) {
            socket.emit('admin_error', 'Hatalı yönetici şifresi!');
            return;
        }
        const missionData = encodeWord(data.word.toUpperCase());
        currentWordState = Array(missionData.length).fill('_');
        
        // Yeni görev başladığında süreyi başlat ve herkesin durumunu sıfırla
        missionStartTime = Date.now();
        connectedAgents.forEach(agent => {
            agent.status = 'Bekleniyor';
            agent.completionTime = null;
        });
        broadcastAgentList();

        // Küresel panoyu sıfırla
        io.emit('board_update', { answer: currentWordState.join(''), name: 'Yönetici (Yeni Görev)' });

        // Bireysel mod seçiliyse herkese kelimenin tamamını gönder
        if (data.mode === 'individual') {
            io.emit('new_mission', { missionData: missionData, stage: data.stage, totalLength: missionData.length, mode: data.mode });
            return;
        }

        // Aktif ajanlara harfleri dağıt (Sırayla)
        const agentIds = Array.from(connectedAgents.keys());
        if (agentIds.length === 0) {
            socket.emit('admin_error', 'Bağlı ajan yok! Görev dağıtılamadı.');
            return;
        }

        const distributions = {};
        agentIds.forEach(id => distributions[id] = []);

        // Kelimedeki her bir harfi ajanlara round-robin paylaştır
        missionData.forEach((letterData, i) => {
            const targetAgentId = agentIds[i % agentIds.length];
            distributions[targetAgentId].push(letterData);
        });

        // Paylaştırılan paketleri ajanlara özel olarak gönder
        agentIds.forEach(id => {
            if (distributions[id].length > 0) {
                io.to(id).emit('new_mission', { missionData: distributions[id], stage: data.stage, totalLength: missionData.length, mode: data.mode });
            }
        });
    });

    // Öğrenciden gelen doğru cevabı panoda ilgili yere yansıtma
    socket.on('student_submit', (data) => {
        if (data.assignedIndices && Array.isArray(data.answer)) {
            data.assignedIndices.forEach((globalIndex, i) => {
                if (currentWordState[globalIndex] !== undefined) {
                    currentWordState[globalIndex] = data.answer[i];
                }
            });
            io.emit('board_update', { answer: currentWordState.join(''), name: data.name });

            // Cevabı gönderen ajanın durumunu güncelle
            if (connectedAgents.has(socket.id)) {
                let agent = connectedAgents.get(socket.id);
                if (data.isComplete) {
                    agent.status = 'Tamamladı';
                    if (missionStartTime) {
                        let elapsed = Math.floor((Date.now() - missionStartTime) / 1000);
                        let m = Math.floor(elapsed / 60);
                        let s = elapsed % 60;
                        agent.completionTime = m > 0 ? `${m}dk ${s}sn` : `${s}sn`;
                    }
                } else {
                    agent.status = 'Çözüyor...';
                }
                broadcastAgentList();
            }
        }
    });

    // Ajan çıkış yaparsa listeden çıkar
    socket.on('disconnect', () => {
        if (connectedAgents.has(socket.id)) {
            connectedAgents.delete(socket.id);
            broadcastAgentList();
        }
    });
});

// Kelimeyi 8 bitlik kodlara ve renklere bölen biyoinformatik algoritması
function encodeWord(word) {
    let result = [];
    for (let i = 0; i < word.length; i++) {
        let char = word[i];
        let binary = char.charCodeAt(0).toString(2).padStart(8, '0');
        // 8 biti 2'şerli (0.25 byte) paketlere ayır
        let chunks = [binary.slice(0,2), binary.slice(2,4), binary.slice(4,6), binary.slice(6,8)];
        let colors = chunks.map(chunk => colorMap[dnaMap[chunk]]);
        result.push({ char, binary, chunks, colors, globalIndex: i });
    }
    return result;
}

server.listen(3000, () => {
    console.log('====================================================');
    console.log('🚀 Biyoinformatik Kriz Odası Sunucusu Aktif!');
    console.log(`🌐 Sisteme Giriş Linki: http://localhost:3000`);
    console.log(`🔑 Yönetici Şifresi:    ${ADMIN_PASSWORD}`);
    console.log('====================================================');
});