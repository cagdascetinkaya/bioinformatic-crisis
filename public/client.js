const socket = io();
let assignedTasks = [];
let currentStage = 1;
let currentTaskIndex = 0;
let currentMode = 'collaborative';
let userRole = null;
let adminPassword = "";
let studentName = "Bilinmeyen Ajan";

// --- GİRİŞ YÖNETİMİ ---

function showAdminLogin() {
    document.getElementById('login-buttons').classList.add('hidden');
    document.getElementById('admin-login-section').classList.remove('hidden');
}

function showStudentLogin() {
    document.getElementById('login-buttons').classList.add('hidden');
    document.getElementById('student-login-section').classList.remove('hidden');
}

function backToLogin() {
    document.getElementById('admin-login-section').classList.add('hidden');
    document.getElementById('student-login-section').classList.add('hidden');
    document.getElementById('login-buttons').classList.remove('hidden');
}

function triggerErrorShake() {
    const panel = document.getElementById('login-panel');
    
    // Animasyonu baştan tetiklemek için sınıfı silip ekliyoruz (reflow)
    panel.classList.remove('error-shake');
    void panel.offsetWidth; 
    panel.classList.add('error-shake');
    
    // Aynı zamanda hata sesini de çal (eğer sesler açık kapatılmadıysa)
    if (typeof playErrorSound === 'function') playErrorSound();
    
    setTimeout(() => panel.classList.remove('error-shake'), 400); // 0.4s sonra temizle
}

function adminLogin() {
    const pass = document.getElementById('login-admin-pass').value;
    if (!pass) {
        triggerErrorShake();
        return alert("Lütfen şifre girin!");
    }
    socket.emit('admin_verify', { password: pass });
}

function studentLogin() {
    const name = document.getElementById('login-student-name').value;
    if (!name) {
        triggerErrorShake();
        return alert("Lütfen adınızı girin!");
    }
    studentName = name;
    userRole = 'student';
    
    socket.emit('agent_login', { name: studentName });
    
    document.getElementById('login-panel').classList.add('hidden');
    document.getElementById('global-board-panel').classList.remove('hidden');
    document.getElementById('translation-helper').classList.add('hidden');
    
    // Profil kartını ajan olarak göster
    document.getElementById('profile-name').innerText = studentName;
    document.getElementById('user-profile-card').classList.remove('hidden');
    
    // Öğrenci panelini bekleme modunda aç
    document.getElementById('student-panel').classList.remove('hidden');
    document.getElementById('waiting-mission-section').innerHTML = '<h3>⏳ Görev Bekleniyor...</h3><p style="color: #8b949e;">Yönetici sekans cihazını başlattığında veriler buraya düşecek.</p>';
    document.getElementById('waiting-mission-section').classList.remove('hidden');
    document.getElementById('active-mission-section').classList.add('hidden');
}

// Yöneticinin görevi sunucuya iletmesi
function sendMission() {
    const word = document.getElementById('secret-word').value;
    const stage = document.getElementById('stage-select').value;
    const mode = document.getElementById('game-mode').value;
    
    if(!word) return alert("Lütfen bir kelime girin!");
    socket.emit('admin_send_mission', { password: adminPassword, word: word, stage: parseInt(stage), mode: mode });
    
    // Görev başladığında yönetici kriz müziğini başlat (önceki çalıyorsa durdurup baştan başlatır)
    if (typeof stopAdminMusic === 'function') stopAdminMusic();
    if (typeof playAdminMusic === 'function') playAdminMusic();
}

// Sunucudan yeni görev geldiğinde
socket.on('new_mission', (data) => {
    if (userRole === 'student') {
        document.getElementById('student-panel').classList.remove('hidden');
        document.getElementById('waiting-mission-section').classList.add('hidden');
        document.getElementById('active-mission-section').classList.remove('hidden');
        
        // Buton ve mesajları sıfırla (önceki görevden kalma onayı varsa)
        const feedback = document.getElementById('feedback-message');
        if (feedback) feedback.classList.add('hidden');
        document.getElementById('submit-btn').classList.remove('hidden');
        document.getElementById('next-btn').classList.add('hidden');
        
        // Önceki görevden kalan inputları temizle ve aktif et
        document.querySelectorAll('#active-mission-section input').forEach(input => {
            input.value = '';
            input.disabled = false;
        });
        
        // Görev müziğini başlat
        if (typeof playBattleMusic === 'function') playBattleMusic();
    }
    
    assignedTasks = data.missionData;
    currentStage = data.stage;
    currentMode = data.mode;
    currentTaskIndex = 0; // Her yeni görevde ilk harften başla

    // Panodaki alt çizgileri ayarla
    const totalLength = data.totalLength || assignedTasks.length;
    document.getElementById('global-board').innerText = "_ ".repeat(totalLength);

    renderCurrentTask();
});

// Mevcut duruma ve aşamaya göre ekrana görev basan fonksiyon
function renderCurrentTask() {
    // Ekrana renkleri bas
    const colorDiv = document.getElementById('color-display');
    colorDiv.innerHTML = '';
    
    document.getElementById('stage-1-inputs').classList.add('hidden');
    document.getElementById('stage-2-inputs').classList.add('hidden');
    document.getElementById('stage-3-inputs').classList.add('hidden');

    if (currentStage === 1 || currentStage === 2) {
        // Aşama 1 ve 2: Sadece sıradaki tek harfi göster
        if (currentTaskIndex < assignedTasks.length) {
            let task = assignedTasks[currentTaskIndex];
            let taskWrapper = document.createElement('div');
            task.colors.forEach(color => {
                let dot = document.createElement('div');
                dot.className = `color-dot ${color}`;
                taskWrapper.appendChild(dot);
            });
            colorDiv.appendChild(taskWrapper);
            
            document.getElementById(`stage-${currentStage}-inputs`).classList.remove('hidden');
        } else {
            // Öğrencinin sırası bittiyse görev tamamlandı ekranına geç
            document.getElementById('active-mission-section').classList.add('hidden');
            const successMsg = currentMode === 'individual' ? 'Tüm şifreyi başarıyla merkeze ilettiniz. Yeni görev bekleniyor...' : 'Payınıza düşen tüm parçaları merkeze ilettiniz. Yeni görev bekleniyor...';
            document.getElementById('waiting-mission-section').innerHTML = `<h3>✅ Görev Tamamlandı</h3><p style="color: #39d353;">${successMsg}</p>`;
            document.getElementById('waiting-mission-section').classList.remove('hidden');
            
            // Görev müziğini durdur
            if (typeof stopBattleMusic === 'function') stopBattleMusic();
        }
    } else if (currentStage === 3) {
        // Aşama 3: Tüm harfleri yan yana göster
        assignedTasks.forEach(task => {
            let taskWrapper = document.createElement('div');
            task.colors.forEach(color => {
                let dot = document.createElement('div');
                dot.className = `color-dot ${color}`;
                taskWrapper.appendChild(dot);
            });
            colorDiv.appendChild(taskWrapper);
        });
        document.getElementById('stage-3-inputs').classList.remove('hidden');
    }
}

// Öğrencinin cevabı göndermesi
function submitAnswer() {
    if (currentStage === 1 || currentStage === 2) {
        let currentTask = assignedTasks[currentTaskIndex];
        let isCorrect = false;
        
        if (currentStage === 1) {
            let answer = document.getElementById('s1-letter').value.toUpperCase();
            let binAnswer = Array.from(document.querySelectorAll('.bin-input')).map(input => input.value).join('');
            // Hem harf hem de ikili kod dizilimi tamamen doğru olmak zorunda
            if (answer === currentTask.char && binAnswer === currentTask.binary) {
                isCorrect = true;
            }
        } else if (currentStage === 2) {
            let answer = document.getElementById('s2-letter').value.toUpperCase();
            if (answer === currentTask.char) {
                isCorrect = true;
            }
        }

        if (isCorrect) {
            // Tekil harf başarılı
            socket.emit('student_submit', { 
                name: studentName, 
                answer: [currentTask.char], 
                assignedIndices: [currentTask.globalIndex],
                isComplete: (currentTaskIndex + 1 === assignedTasks.length)
            });
            
            if (currentTaskIndex + 1 < assignedTasks.length) {
                // Devam edecek harf var, geçiş için öğrencinin onayını iste
                const feedback = document.getElementById('feedback-message');
                if (feedback) {
                    feedback.innerText = "✅ Doğru! Sıradaki harf için onay verin.";
                    feedback.classList.remove('hidden');
                }
                
                document.getElementById('submit-btn').classList.add('hidden');
                document.getElementById('next-btn').classList.remove('hidden');
                
                // Öğrenci sonradan değiştiremesin diye inputları kilitle
                document.querySelectorAll('#active-mission-section input').forEach(input => input.disabled = true);
            } else {
                // Görev bitti, arayüzü temizle ve bekleme ekranına geç
                document.getElementById('s1-letter').value = '';
                document.getElementById('s2-letter').value = '';
                document.querySelectorAll('.bin-input').forEach(input => input.value = '');
                
                document.getElementById('active-mission-section').classList.add('hidden');
                const successMsg = currentMode === 'individual' ? 'Tüm şifreyi başarıyla merkeze ilettiniz. Yeni görev bekleniyor...' : 'Payınıza düşen tüm parçaları merkeze ilettiniz. Yeni görev bekleniyor...';
                document.getElementById('waiting-mission-section').innerHTML = `<h3>✅ Görev Tamamlandı</h3><p style="color: #39d353;">${successMsg}</p>`;
                document.getElementById('waiting-mission-section').classList.remove('hidden');
                
                // Görev müziğini durdur
                if (typeof stopBattleMusic === 'function') stopBattleMusic();
            }
        } else {
            if (typeof playErrorSound === 'function') playErrorSound();
            alert("Mutasyon tespit edildi! Kod veya harf uyuşmuyor, tekrar hesapla.");
        }
    } else if (currentStage === 3) {
        let answer = document.getElementById('s3-word').value.toUpperCase();
        let expectedAnswer = assignedTasks.map(m => m.char).join('');
        
        if (answer === expectedAnswer) {
            // Cümle/Kelime komple başarılı
            socket.emit('student_submit', { 
                name: studentName, 
                answer: answer.split(''), 
                assignedIndices: assignedTasks.map(m => m.globalIndex),
                isComplete: true
            });
            
            document.getElementById('active-mission-section').classList.add('hidden');
            const successMsg = currentMode === 'individual' ? 'Tüm şifreyi başarıyla merkeze ilettiniz. Yeni görev bekleniyor...' : 'Payınıza düşen tüm parçaları merkeze ilettiniz. Yeni görev bekleniyor...';
            document.getElementById('waiting-mission-section').innerHTML = `<h3>✅ Görev Tamamlandı</h3><p style="color: #39d353;">${successMsg}</p>`;
            document.getElementById('waiting-mission-section').classList.remove('hidden');
            
            // Görev müziğini durdur
            if (typeof stopBattleMusic === 'function') stopBattleMusic();
        } else {
            if (typeof playErrorSound === 'function') playErrorSound();
            alert("Mutasyon tespit edildi! Cümle uyuşmuyor, tekrar hesapla.");
        }
    }
}

// Öğrenci sıradaki harfe geçmek için "Sıradaki Harfe Geç" butonuna bastığında
function nextTask() {
    document.getElementById('s1-letter').value = '';
    document.getElementById('s2-letter').value = '';
    document.querySelectorAll('.bin-input').forEach(input => input.value = '');
    
    document.getElementById('feedback-message').classList.add('hidden');
    document.getElementById('submit-btn').classList.remove('hidden');
    document.getElementById('next-btn').classList.add('hidden');
    document.querySelectorAll('#active-mission-section input').forEach(input => input.disabled = false);
    
    currentTaskIndex++;
    renderCurrentTask(); // Sonraki harfin renklerini aç
}

// Bir öğrenci doğru cevap verdiğinde herkesin üst panosunun güncellenmesi
socket.on('board_update', (data) => {
    const board = document.getElementById('global-board');
    board.innerText = data.answer.split('').join(' ');
    document.getElementById('solver-info').innerText = `Son şifre kilidi ${data.name} tarafından kırıldı!`;
    
    // Yeşil parlama efekti (flash) ekle
    board.classList.remove('flash-anim');
    void board.offsetWidth; // Animasyonu baştan tetiklemek için yeniden çizim (reflow) zorla
    board.classList.add('flash-anim');
    
    // Eğer pano tamamen çözüldüyse (hiç '_' kalmadıysa) ve biz yöneticiysek müziği durdur
    if (!data.answer.includes('_') && userRole === 'admin') {
        if (typeof stopAdminMusic === 'function') stopAdminMusic();
    }
});

socket.on('admin_error', (msg) => {
    alert(msg);
});

socket.on('admin_verify_result', (data) => {
    if (data.success) {
        userRole = 'admin';
        adminPassword = document.getElementById('login-admin-pass').value;
        document.getElementById('login-panel').classList.add('hidden');
        document.getElementById('admin-panel').classList.remove('hidden');
        document.getElementById('global-board-panel').classList.remove('hidden');
        document.getElementById('translation-helper').classList.add('hidden');
        
        // Profil kartını yönetici olarak mavi temayla göster
        document.getElementById('profile-name').innerText = "YÖNETİCİ";
        document.getElementById('profile-name').style.color = "#58a6ff";
        document.getElementById('profile-role').innerText = "Komuta Merkezi";
        document.getElementById('profile-icon').innerHTML = "👑";
        document.getElementById('user-profile-card').style.borderColor = "#58a6ff";
        document.getElementById('user-profile-card').style.boxShadow = "0 0 10px rgba(88, 166, 255, 0.4)";
        document.getElementById('user-profile-card').classList.remove('hidden');
    } else {
        triggerErrorShake();
        alert("Hatalı yönetici şifresi!");
    }
});

socket.on('agent_list_update', (agents) => {
    const countElement = document.getElementById('active-agent-count');
    const listElement = document.getElementById('active-agent-list');
    const publicListElement = document.getElementById('public-agent-list');
    
    if (countElement) countElement.innerText = agents.length;
    
    if (listElement) {
        listElement.innerHTML = '';
        agents.forEach(agent => {
            let li = document.createElement('li');
            let timeText = agent.completionTime ? ` ⏱️ ${agent.completionTime}` : '';
            li.innerText = `${agent.name} (${agent.status})${timeText}`;
            if (agent.status === 'Tamamladı') {
                li.style.color = '#39d353'; // Başarılı (Yeşil)
            } else if (agent.status === 'Bekleniyor') {
                li.style.color = '#d29922'; // Beklemede (Sarı/Turuncu)
            }
            
            // Admin için isim düzenleme butonu
            if (userRole === 'admin') {
                let editBtn = document.createElement('button');
                editBtn.innerText = '✏️';
                editBtn.style.marginLeft = '10px';
                editBtn.style.padding = '2px 5px';
                editBtn.style.fontSize = '12px';
                editBtn.style.cursor = 'pointer';
                editBtn.style.background = 'transparent';
                editBtn.style.border = 'none';
                editBtn.title = 'İsmi Düzenle';
                editBtn.onclick = () => {
                    let newName = prompt('Yeni ajan ismi:', agent.name);
                    if (newName && newName.trim() !== '') {
                        socket.emit('admin_edit_agent_name', { password: adminPassword, agentId: agent.id, newName: newName.trim() });
                    }
                };
                li.appendChild(editBtn);

                let kickBtn = document.createElement('button');
                kickBtn.innerText = '🥾';
                kickBtn.style.marginLeft = '5px';
                kickBtn.style.padding = '2px 5px';
                kickBtn.style.fontSize = '12px';
                kickBtn.style.cursor = 'pointer';
                kickBtn.style.background = 'transparent';
                kickBtn.style.border = 'none';
                kickBtn.title = 'Görevden Çıkar (Kick)';
                kickBtn.onclick = () => {
                    if (confirm(`"${agent.name}" isimli ajanı görevden çıkarmak istediğinize emin misiniz?`)) {
                        socket.emit('admin_kick_agent', { password: adminPassword, agentId: agent.id });
                    }
                };
                li.appendChild(kickBtn);
            }

            listElement.appendChild(li);
        });
    }

    if (publicListElement) {
        publicListElement.innerHTML = '';
        agents.forEach(agent => {
            let badge = document.createElement('div');
            badge.style.padding = '4px 10px';
            badge.style.borderRadius = '12px';
            badge.style.fontSize = '12px';
            badge.style.border = '1px solid #30363d';
            badge.style.background = '#0d1117';
            let timeText = agent.completionTime ? ` ⏱️ ${agent.completionTime}` : '';
            badge.innerText = `${agent.name}: ${agent.status}${timeText}`;
            
            if (agent.status === 'Tamamladı') {
                badge.style.color = '#39d353';
                badge.style.borderColor = '#39d353';
            } else if (agent.status === 'Bekleniyor') {
                badge.style.color = '#d29922';
                badge.style.borderColor = '#d29922';
            } else {
                badge.style.color = '#8b949e';
            }
            publicListElement.appendChild(badge);
        });
    }
});

socket.on('name_updated', (newName) => {
    studentName = newName;
    document.getElementById('profile-name').innerText = studentName;
    alert(`Yönetici adınızı "${newName}" olarak güncelledi.`);
});

socket.on('kicked_by_admin', () => {
    alert("Yönetici tarafından kriz odasından çıkarıldınız!");
    window.location.reload(); // Sayfayı yenileyip giriş ekranına döndür
});

socket.on('disconnect', () => {
    // O an çalan kriz / savaş müziklerini anında durdur
    if (typeof stopBattleMusic === 'function') stopBattleMusic();
    if (typeof stopAdminMusic === 'function') stopAdminMusic();
    
    alert("Sunucuyla bağlantınız koptu! Sistemden ayrıldınız. Devam etmek için lütfen sayfayı yenileyerek tekrar bağlanın.");
});

// Aşama 1: İkili kod (bit) kutularında 2 rakam girilince otomatik sonrakine geçiş
document.querySelectorAll('.bin-input').forEach((input, index, inputs) => {
    input.addEventListener('input', function() {
        // Sadece 0 ve 1 rakamlarına izin ver, diğer tüm karakterleri anında temizle
        this.value = this.value.replace(/[^01]/g, '');

        if (this.value.length === 2) {
            if (index < inputs.length - 1) {
                inputs[index + 1].focus(); // Sonraki ikili kod kutusuna geç
            } else {
                document.getElementById('s1-letter').focus(); // Son kutuysa 'Bulunan Harf' kutusuna geç
            }
        }
    });

    // Backspace tuşuna basıldığında kutu boşsa bir öncekine geri dön
    input.addEventListener('keydown', function(event) {
        if (event.key === 'Backspace' && this.value.length === 0 && index > 0) {
            inputs[index - 1].focus();
        }
    });
});