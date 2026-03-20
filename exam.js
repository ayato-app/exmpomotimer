let questions = [];
let currentIdx = 0;
let timeLeft = 0;
let totalTimeSet = 0;
let timerId = null;
let phaseStartTime = 0; 
let isPaused = false; 

const timerDisplay = document.getElementById('exam-timer-text');
const modeLabel = document.getElementById('display-q-label');
const timerPath = document.getElementById('exam-path-remaining');
const setupArea = document.getElementById('setup-area');
const timerDisplayArea = document.getElementById('exam-timer-display');
const alarmSound = document.getElementById('alarm-sound');
const statsBody = document.getElementById('exam-stats-body');
const statsContainer = document.getElementById('exam-stats-container');
const switchToIndexBtn = document.getElementById('switch-to-index');
// 背景色の管理
function updateBackground(isAlarm = false) {
    document.body.classList.remove('alarm-bg');
    if (isAlarm) {
        document.body.classList.add('alarm-bg');
    }
}

// 時間のフォーマット (分:秒)
function formatTime(totalSeconds) {
    const absSec = Math.abs(totalSeconds);
    const m = Math.floor(absSec / 60);
    const s = absSec % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
}

// 大問追加
document.getElementById('add-q-btn').addEventListener('click', () => {
    const row = document.createElement('div');
    row.className = 'q-input-row';
    row.innerHTML = `
        <input type="text" class="q-name" placeholder="大問${document.querySelectorAll('.q-input-row').length + 1}" style="width:100px">
        <input type="number" class="q-min" placeholder="分" value='0' style="width:60px">分
        <input type="number" class="q-sec" placeholder="秒" value="0" style="width:60px">秒
    `;
    document.getElementById('questions-list').appendChild(row);
});

// シミュレーション開始
document.getElementById('start-exam').addEventListener('click', () => {
    const testTitleInput = document.getElementById('exam-title').value;
    const displayTitle = document.getElementById('display-test-title');
    displayTitle.textContent = testTitleInput || "テスト";
    if (switchToIndexBtn) switchToIndexBtn.style.display = 'none';

    const names = document.querySelectorAll('.q-name');
    const mins = document.querySelectorAll('.q-min');
    const secs = document.querySelectorAll('.q-sec');
    
    questions = Array.from(names).map((n, i) => {
        const m = parseInt(mins[i].value) || 0;
        const s = parseInt(secs[i].value) || 0;
        return {
            label: n.value || `大問${i+1}`,
            seconds: (m * 60) + s
        };
    }).filter(q => q.seconds > 0);

    if (questions.length === 0) return alert("時間を入力してください");

    setupArea.style.display = 'none';
    timerDisplayArea.style.display = 'block';
    statsContainer.style.display = 'block';
    statsBody.innerHTML = ''; 
    
    currentIdx = 0;
    startQuestion();
});

// ★タイマーを動かす核心部分
function startQuestion() {
    updateBackground(false); 
    const q = questions[currentIdx];
    timeLeft = q.seconds;
    totalTimeSet = q.seconds;
    phaseStartTime = q.seconds;
    
    // 次の設問へ行く際に一時停止を解除
    isPaused = false;
    const pauseBtn = document.getElementById('pause-exam');
    if (pauseBtn) {
        pauseBtn.textContent = "Pause";
        pauseBtn.classList.remove('paused-btn');
    }

    modeLabel.textContent = q.label;
    
    if (timerId) clearInterval(timerId);
    timerId = setInterval(tick, 1000); // 1秒ごとに実行
    updateDisplay();
}

function tick() {
    timeLeft--;
    updateDisplay();

    if (timeLeft === 0) {
        if (alarmSound) alarmSound.play().catch(e => console.log(e));
        updateBackground(true); 
    }
}

function updateDisplay() {
    timerDisplay.textContent = (timeLeft < 0 ? '-' : '') + formatTime(timeLeft);
    
    if (timerPath) {
        const progress = timeLeft > 0 ? (timeLeft / totalTimeSet) * 283 : 0;
        timerPath.setAttribute("stroke-dasharray", `${progress} 283`);
    }
    timerDisplay.style.color = timeLeft < 0 ? "#ff4757" : "inherit";
}

// 一時停止・再開ボタン
const pauseBtn = document.getElementById('pause-exam');
if (pauseBtn) {
    pauseBtn.addEventListener('click', function() {
        if (!isPaused) {
            clearInterval(timerId);
            timerId = null;
            isPaused = true;
            this.textContent = "Resume";
            this.classList.add('paused-btn');
        } else {
            timerId = setInterval(tick, 1000);
            isPaused = false;
            this.textContent = "Pause";
            this.classList.remove('paused-btn');
        }
    });
}

function recordPhaseStats() {
    const q = questions[currentIdx];
    const timeUsed = phaseStartTime - timeLeft; 
    
    const targetStr = formatTime(q.seconds);
    const usedStr = formatTime(timeUsed);
    
    let resultHTML = usedStr;
    let cellStyle = "color: #28a745"; 

    if (timeLeft < 0) {
        const overTime = Math.abs(timeLeft);
        resultHTML = `${usedStr}<br><span class="over-text" style="color: #ff4757; font-size: 0.8em;">(+${formatTime(overTime)} オーバー)</span>`;
        cellStyle = "color: #ff4757"; 
    }

    const row = document.createElement('tr');
    row.innerHTML = `
        <td>${q.label}</td>
        <td>${targetStr}</td>
        <td style="${cellStyle}; line-height: 1.2;">${resultHTML}</td>
    `;
    statsBody.appendChild(row);
}

function goToNextQuestion() {
    recordPhaseStats(); 

    if (currentIdx < questions.length - 1) {
        currentIdx++;
        startQuestion(); 
    } else {
        if (timerId) clearInterval(timerId);
        setTimeout(() => {
            alert("試験終了！");
            backToSetup();
        }, 100);
    }
}

function backToSetup() {
    if (timerId) clearInterval(timerId);
    updateBackground(false);
    setupArea.style.display = 'block';
    timerDisplayArea.style.display = 'none';
    statsContainer.style.display = 'none';
    if (switchToIndexBtn) switchToIndexBtn.style.display = 'inline-block';
}

document.getElementById('next-q').addEventListener('click', goToNextQuestion);

document.getElementById('reset-exam').addEventListener('click', () => {
    if(confirm("中断しますか？")) {
        backToSetup();
    }
});

// ダークモード
const darkModeToggle = document.getElementById('dark-mode-toggle');
if (localStorage.getItem('darkMode') === 'enabled') {
    document.body.classList.add('dark-mode');
    darkModeToggle.textContent = '☀️';
}
darkModeToggle.addEventListener('click', () => {
    const isDark = document.body.classList.toggle('dark-mode');
    localStorage.setItem('darkMode', isDark ? 'enabled' : 'disabled');
    darkModeToggle.textContent = isDark ? '☀️' : '🌙';
});
// --- ミュート機能の追加 ---
let isMuted = localStorage.getItem('examMuted') === 'enabled';
const muteToggle = document.getElementById('mute-toggle');

// 初期状態の反映
if (isMuted) {
    alarmSound.muted = true;
    muteToggle.textContent = '🔕';
    muteToggle.classList.add('is-muted');
}

muteToggle.addEventListener('click', () => {
    isMuted = !isMuted;
    alarmSound.muted = isMuted; // 音声要素をミュート
    
    // アイコンの切り替え
    muteToggle.textContent = isMuted ? '🔕' : '🔔';
    muteToggle.classList.toggle('is-muted', isMuted);
    
    // 設定を保存
    localStorage.setItem('examMuted', isMuted ? 'enabled' : 'disabled');
});

// tick関数内はそのままでOK（alarmSound.play()を呼んでもmuted=trueなら音は鳴りません）