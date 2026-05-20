// content.js - Friendly & Rounded UI Version
let rawMessages = [];
let seenKeys = new Set();
let isAutoScrolling = false;
let scrollTimer = null;
let mainTimer = null;
let overlay = null;
let currentLang = 'vi';

const translations = {
    vi: {
        title: "Lưu tin nhắn Messenger",
        countDesc: "tin nhắn đã được nhặt",
        btnAuto: "TỰ CUỘN",
        btnStop: "DỪNG LẠI",
        btnExport: "TẢI FILE",
        btnClose: "Đóng",
        scrolling: "Đang tìm tin nhắn cũ...",
        stopped: "Đã dừng cuộn."
    },
    en: {
        title: "Messenger Saver",
        countDesc: "messages collected",
        btnAuto: "AUTO SCROLL",
        btnStop: "STOP",
        btnExport: "DOWNLOAD",
        btnClose: "Close",
        scrolling: "Finding older messages...",
        stopped: "Stopped."
    }
};

// Inject font Nunito into the host page
const fontLink = document.createElement('link');
fontLink.href = 'https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;800&display=swap';
fontLink.rel = 'stylesheet';
document.head.appendChild(fontLink);

function parseLabel(label) {
    let time = "", sender = "", text = "";
    if (label.startsWith("Lúc") || label.startsWith("At")) {
        const parts = label.match(/^(?:Lúc|At) (.*?), (.*?): (.*)$/);
        if (parts) { [_, time, sender, text] = parts; }
    } else if (label.includes("Tin nhắn do") || label.includes("Message from")) {
        const parts = label.match(/(?:Tin nhắn do|Message from) (.*?) (?:gửi lúc|at) (.*?): (.*)$/);
        if (parts) { [_, sender, time, text] = parts; }
    }
    if (text && !text.includes("Hành động") && !text.includes("bày tỏ cảm xúc") && !text.includes("reaction")) {
        return { time, sender, text };
    }
    return null;
}

function scrape() {
    const elements = Array.from(document.querySelectorAll('div[aria-label]'));
    let added = 0;
    for (let i = elements.length - 1; i >= 0; i--) {
        const label = elements[i].getAttribute('aria-label');
        const msg = parseLabel(label);
        if (msg) {
            const key = `${msg.sender}_${msg.time}_${msg.text}`;
            if (!seenKeys.has(key)) {
                seenKeys.add(key);
                rawMessages.unshift(msg);
                added++;
            }
        }
    }
    if (added > 0 && overlay) {
        document.getElementById('msg-count').innerText = rawMessages.length;
    }
}

function forceScrollUp() {
    document.querySelectorAll('div').forEach(el => {
        if (el.scrollHeight > el.clientHeight && window.getComputedStyle(el).overflowY !== 'hidden') {
            el.scrollTop -= 600;
        }
    });
    const rows = document.querySelectorAll('div[role="row"]');
    if (rows.length > 0) rows[0].scrollIntoView();
    window.scrollBy(0, -600);
}

function initOverlay(lang) {
    currentLang = lang;
    const t = translations[lang];
    
    if (document.getElementById('messenger-saver-overlay')) {
        updateOverlayStrings();
        return;
    }

    overlay = document.createElement('div');
    overlay.id = 'messenger-saver-overlay';
    overlay.style = "position:fixed;top:20px;right:20px;z-index:999999;background:#ffffff;color:#333333;padding:20px;border-radius:24px;font-family:'Nunito',sans-serif;box-shadow:0 10px 40px rgba(0,0,0,0.1);width:300px;border:1px solid #e4e6eb;display:flex;flex-direction:column;align-items:center;text-align:center;";
    overlay.innerHTML = `
        <h4 style="margin:0 0 15px 0;color:#0084ff;font-size:18px;font-weight:800;display:flex;align-items:center;gap:8px;">
            <span id="ov-title">${t.title}</span>
            <span id="scroll-indicator" style="width:10px;height:10px;border-radius:50%;background:#e4e6eb;display:inline-block;"></span>
        </h4>
        <div style="margin-bottom:20px;">
            <div id="msg-count" style="font-size:42px;font-weight:900;color:#0084ff;line-height:1">0</div>
            <div id="ov-desc" style="font-size:13px;color:#65676b;margin-top:5px;font-weight:600;">${t.countDesc}</div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;width:100%;margin-bottom:12px;">
            <button id="ext-autoscroll-btn" style="background:#f0f2f5;color:#050505;border:none;padding:12px;border-radius:18px;cursor:pointer;font-size:13px;font-weight:700;transition:0.2s;">${isAutoScrolling ? t.btnStop : t.btnAuto}</button>
            <button id="ext-export-btn" style="background:#0084ff;color:white;border:none;padding:12px;border-radius:18px;cursor:pointer;font-size:13px;font-weight:700;transition:0.2s;">${t.btnExport}</button>
        </div>
        <button id="ext-close-btn" style="background:transparent;color:#8e8e8e;border:none;margin-top:5px;cursor:pointer;width:100%;font-size:12px;font-weight:600;">${t.btnClose}</button>
    `;
    document.body.appendChild(overlay);

    const autoBtn = document.getElementById('ext-autoscroll-btn');
    autoBtn.onmouseover = () => autoBtn.style.background = '#e4e6eb';
    autoBtn.onmouseout = () => autoBtn.style.background = isAutoScrolling ? '#ff4444' : '#f0f2f5';

    autoBtn.onclick = () => {
        isAutoScrolling = !isAutoScrolling;
        const indicator = document.getElementById('scroll-indicator');
        const currentT = translations[currentLang];
        if (isAutoScrolling) {
            autoBtn.innerText = currentT.btnStop;
            autoBtn.style.background = "#ff4444";
            autoBtn.style.color = "white";
            indicator.style.background = "#4caf50";
            scrollTimer = setInterval(forceScrollUp, 1500);
        } else {
            autoBtn.innerText = currentT.btnAuto;
            autoBtn.style.background = "#f0f2f5";
            autoBtn.style.color = "#050505";
            indicator.style.background = "#e4e6eb";
            clearInterval(scrollTimer);
        }
    };

    document.getElementById('ext-export-btn').onclick = () => {
        const output = rawMessages.map(m => `[${m.time}] ${m.sender}: ${m.text}`).join('\n');
        const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `messenger_history_${Date.now()}.txt`;
        a.click();
    };

    document.getElementById('ext-close-btn').onclick = () => {
        stopAll();
        document.body.removeChild(overlay);
        overlay = null;
    };
}

function updateOverlayStrings() {
    const t = translations[currentLang];
    if (!overlay) return;
    document.getElementById('ov-title').innerText = t.title;
    document.getElementById('ov-desc').innerText = t.countDesc;
    const autoBtn = document.getElementById('ext-autoscroll-btn');
    autoBtn.innerText = isAutoScrolling ? t.btnStop : t.btnAuto;
    document.getElementById('ext-export-btn').innerText = t.btnExport;
    document.getElementById('ext-close-btn').innerText = t.btnClose;
}

function stopAll() {
    clearInterval(mainTimer);
    clearInterval(scrollTimer);
    isAutoScrolling = false;
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "START_EXPORT") {
        stopAll();
        rawMessages = [];
        seenKeys = new Set();
        initOverlay(request.lang || 'vi');
        mainTimer = setInterval(scrape, 800);
        sendResponse({status: "started"});
    }
    if (request.action === "CHANGE_LANG") {
        currentLang = request.lang;
        updateOverlayStrings();
    }
});
