let timeLeft = 25 * 60;
let totalTimeSet = 25 * 60;
let timerId = null;
let isFocusMode = true;

const timerDisplay = document.getElementById('timer');
const modeLabel = document.getElementById('mode-label');
const modeIcon = document.getElementById('mode-icon');
const timerPath = document.getElementById('timer-path-remaining');
const setTimeButton = document.getElementById('set-time');
const focusMinInput = document.getElementById('focus-min');
const focusSecInput = document.getElementById('focus-sec');
const breakMinInput = document.getElementById('break-min');
const breakSecInput = document.getElementById('break-sec');
const todayTimeDisplay = document.getElementById('today-time');
const weekTimeDisplay = document.getElementById('week-time');
const monthTimeDisplay = document.getElementById('month-time');
const totalTimeDisplay = document.getElementById('total-time');
const toggleButton = document.getElementById('toggle');
const alarmSound = document.getElementById('alarm-sound');

// データの読み込み：dailyLog（履歴）をしっかり持たせます
let stats = JSON.parse(localStorage.getItem('studyStats')) || {
    todaySeconds: 0,
    totalSeconds: 0,
    lastDate: new Date().toLocaleDateString(),
    dailyLog: {} 
};

function updateStatsDisplay() {
    const now = new Date();
    const todayStr = now.toLocaleDateString();

    // 日付が変わったら昨日の分を履歴へ移動
    if (stats.lastDate !== todayStr) {
        stats.dailyLog[stats.lastDate] = stats.todaySeconds;
        stats.todaySeconds = 0;
        stats.lastDate = todayStr;
    }

    const formatTime = (totalSeconds) => {
        const h = Math.floor(totalSeconds / 3600);
        const m = Math.floor((totalSeconds % 3600) / 60);
        const s = totalSeconds % 60;
        if (h > 0) return `${h}時間${m}分${s.toString().padStart(2, '0')}秒`;
        return `${m}分${s.toString().padStart(2, '0')}秒`;
    };

    const calculatePeriodTotal = (days) => {
        let sum = stats.todaySeconds; // 今日の分
        for (let i = 1; i < days; i++) {
            const d = new Date();
            d.setDate(now.getDate() - i);
            const dateStr = d.toLocaleDateString();
            sum += stats.dailyLog[dateStr] || 0; // 過去の分を合算
        }
        return sum;
    };

    // 表示の更新（存在しないstats.weekSecondsは使いません）
    if (todayTimeDisplay) todayTimeDisplay.textContent = formatTime(stats.todaySeconds);
    if (totalTimeDisplay) totalTimeDisplay.textContent = formatTime(stats.totalSeconds);
    
    // 計算した結果を直接表示に流し込みます
    if (weekTimeDisplay) weekTimeDisplay.textContent = formatTime(calculatePeriodTotal(7));
    if (monthTimeDisplay) monthTimeDisplay.textContent = formatTime(calculatePeriodTotal(30));

    localStorage.setItem('studyStats', JSON.stringify(stats));
}

// --- 以下、タイマーの基本動作（変更なし） ---

function getTotalSeconds(minEl, secEl) {
    if (!minEl || !secEl) return 0;
    return (parseInt(minEl.value) || 0) * 60 + (parseInt(secEl.value) || 0);
}

function setCircleDasharray() {
    const rawTimeFraction = timeLeft > 0 ? timeLeft / totalTimeSet : 0;
    const circleDasharray = `${(rawTimeFraction * 283).toFixed(0)} 283`;
    if (timerPath) {
        timerPath.setAttribute("stroke-dasharray", circleDasharray);
        timerPath.style.stroke = isFocusMode ? "#00b9ec" : "#2ecc71";
    }
}

function updateDisplay() {
    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;
    timerDisplay.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
    setCircleDasharray();
}

function updateBackground() {
    document.body.classList.toggle('focus-bg', isFocusMode);
    document.body.classList.toggle('break-bg', !isFocusMode);
}

function triggerIconAnimation() {
    if (!modeIcon) return;
    modeIcon.classList.remove('animate-pop');
    void modeIcon.offsetWidth;
    modeIcon.classList.add('animate-pop');
}

setTimeButton.addEventListener('click', () => {
    stopTimer();
    isFocusMode = true;
    modeLabel.textContent = "Focus";
    modeIcon.textContent = "✏️";
    totalTimeSet = getTotalSeconds(focusMinInput, focusSecInput);
    timeLeft = totalTimeSet;
    updateDisplay();
    updateBackground();
});

toggleButton.addEventListener('click', () => {
    if (timerId === null) {
        startTimer();
        toggleButton.textContent = "⏸";
        toggleButton.style.backgroundColor = "#ffc107";
    } else {
        stopTimer();
        toggleButton.textContent = "▶";
        toggleButton.style.backgroundColor = "#28a745";
    }
});

function startTimer() {
    updateBackground();
    timerId = setInterval(() => {
        timeLeft--;
        if (isFocusMode) {
            stats.todaySeconds += 1;
            stats.totalSeconds += 1;
            updateStatsDisplay();
        }
        updateDisplay();
        if (timeLeft <= 0) {
            timeLeft = 0;
            updateDisplay();
            stopTimer();
            if (alarmSound) alarmSound.play().catch(e => console.log(e));
            toggleButton.textContent = "▶";
            toggleButton.style.backgroundColor = "#28a745";
            
            if (isFocusMode) {
                alert("Finish!");
                isFocusMode = false;
                modeLabel.textContent = "Rest";
                modeIcon.textContent = "☕";
                totalTimeSet = getTotalSeconds(breakMinInput, breakSecInput);
            } else {
                alert("Finish!");
                isFocusMode = true;
                modeLabel.textContent = "Focus";
                modeIcon.textContent = "✏️";
                totalTimeSet = getTotalSeconds(focusMinInput, focusSecInput);
            }
            timeLeft = totalTimeSet;
            triggerIconAnimation();
            updateBackground();
            updateDisplay();
        }
    }, 1000);
}

function stopTimer() {
    clearInterval(timerId);
    timerId = null;
}

document.getElementById('reset').addEventListener('click', () => {
    stopTimer();
    toggleButton.textContent = "▶";
    toggleButton.style.backgroundColor = "#28a745";
    timeLeft = isFocusMode ? getTotalSeconds(focusMinInput, focusSecInput) : getTotalSeconds(breakMinInput, breakSecInput);
    updateDisplay();
});

document.getElementById('reset-stats').addEventListener('click', () => {
    if (confirm("リセットしますか？")) {
        stats.todaySeconds = 0;
        stats.totalSeconds = 0;
        stats.dailyLog = {};
        updateStatsDisplay();
    }
});

const darkModeToggle = document.getElementById('dark-mode-toggle');

// 保存された設定を確認して適用
if (localStorage.getItem('darkMode') === 'enabled') {
    document.body.classList.add('dark-mode');
    darkModeToggle.textContent = '☀️';
}

darkModeToggle.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    
    if (document.body.classList.contains('dark-mode')) {
        localStorage.setItem('darkMode', 'enabled');
        darkModeToggle.textContent = '☀️'; // 太陽アイコンに変える
    } else {
        localStorage.setItem('darkMode', 'disabled');
        darkModeToggle.textContent = '🌙'; // 月アイコンに変える
    }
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
// 初期実行
updateDisplay();
updateStatsDisplay();