const translations = {
    vi: {
        title: "Messenger Saver",
        btnStart: "BẮT ĐẦU THU THẬP",
        statusInitial: "Mở cuộc trò chuyện bạn muốn lưu,<br>sau đó nhấn nút ở trên.",
        statusError: "❌ Lỗi: Hãy F5 trang Messenger và thử lại.",
        statusPreparing: "🚀 Đang chuẩn bị...",
        statusNotMessenger: "⚠️ Vui lòng mở trang Messenger<br>để bắt đầu.",
        openMessengerLink: "Truy cập Messenger ngay"
    },
    en: {
        title: "Messenger Saver",
        btnStart: "START COLLECTING",
        statusInitial: "Open the chat you want to save,<br>then press the button above.",
        statusError: "❌ Error: Please refresh Messenger and try again.",
        statusPreparing: "🚀 Preparing...",
        statusNotMessenger: "⚠️ Please open Messenger<br>to start.",
        openMessengerLink: "Open Messenger Now"
    }
};

async function updateUI(lang) {
    try {
        const t = translations[lang] || translations.vi;
        document.getElementById('title').innerText = t.title;
        document.getElementById('start-btn').innerText = t.btnStart;
        
        // Update active state in UI
        document.querySelectorAll('.lang-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.lang === lang);
        });

        // Check current tab
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        const isMessenger = tab && tab.url && (tab.url.includes("messenger.com") || tab.url.includes("facebook.com/messages"));

        if (!isMessenger) {
            document.getElementById('status').innerHTML = t.statusNotMessenger;
            const link = document.getElementById('msg-link');
            link.innerText = t.openMessengerLink;
            link.style.display = "inline-block";
        } else {
            document.getElementById('status').innerHTML = t.statusInitial;
            document.getElementById('msg-link').style.display = "none";
        }
    } catch (e) {
        console.error("UI Update Error:", e);
    }
}

document.addEventListener('DOMContentLoaded', async () => {
    // Lấy ngôn ngữ đã lưu hoặc mặc định là VI
    chrome.storage.local.get(['lang'], (result) => {
        const lang = result.lang || 'vi';
        updateUI(lang);
    });

    document.querySelectorAll('.lang-btn').forEach(btn => {
        btn.onclick = async () => {
            const newLang = btn.dataset.lang;
            chrome.storage.local.set({ lang: newLang }, () => {
                updateUI(newLang);
                
                // Thông báo cho content script nếu đang ở Messenger
                chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
                    if (tab && tab.id) {
                        chrome.tabs.sendMessage(tab.id, { action: "CHANGE_LANG", lang: newLang }).catch(() => {});
                    }
                });
            });
        };
    });
});

document.getElementById('start-btn').onclick = async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    chrome.storage.local.get(['lang'], (result) => {
        const lang = result.lang || 'vi';
        if (tab && tab.url && (tab.url.includes("messenger.com") || tab.url.includes("facebook.com/messages"))) {
            chrome.tabs.sendMessage(tab.id, { action: "START_EXPORT", lang }, (response) => {
                if (chrome.runtime.lastError) {
                    document.getElementById('status').innerText = translations[lang].statusError;
                } else {
                    document.getElementById('status').innerText = translations[lang].statusPreparing;
                    setTimeout(() => window.close(), 800);
                }
            });
        }
    });
};
