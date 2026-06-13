// ===========================
// FitBotAI — Chat Logic
// Typing effect + elegant white UI
// ===========================

const chatArea = document.getElementById('chatArea');
const messagesWrapper = document.getElementById('messagesWrapper');
const welcomeContainer = document.getElementById('welcomeContainer');
const messageInput = document.getElementById('messageInput');
const btnSend = document.getElementById('btnSend');
const btnClear = document.getElementById('btnClear');

// ===========================
// Textarea Auto-resize
// ===========================
messageInput.addEventListener('input', () => {
    messageInput.style.height = 'auto';
    messageInput.style.height = Math.min(messageInput.scrollHeight, 120) + 'px';
    btnSend.disabled = messageInput.value.trim() === '';
});

// ===========================
// Helpers
// ===========================
function getTime() {
    return new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}

function scrollToBottom() {
    requestAnimationFrame(() => {
        chatArea.scrollTop = chatArea.scrollHeight;
    });
}

function formatMessage(text) {
    let html = text
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/\n/g, '<br>');

    const lines = html.split('<br>');
    let inList = false;
    let result = [];

    for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.startsWith('- ')) {
            if (!inList) { result.push('<ul>'); inList = true; }
            result.push(`<li>${trimmed.substring(2)}</li>`);
        } else {
            if (inList) { result.push('</ul>'); inList = false; }
            if (trimmed) result.push(`<p>${trimmed}</p>`);
        }
    }
    if (inList) result.push('</ul>');
    return result.join('');
}

// ===========================
// Create Message Elements
// ===========================
function addUserMessage(text) {
    const row = document.createElement('div');
    row.classList.add('message-row', 'user');

    const label = document.createElement('div');
    label.classList.add('message-label');
    label.textContent = 'Kamu';

    const bubble = document.createElement('div');
    bubble.classList.add('message-bubble');
    bubble.innerHTML = formatMessage(text);

    const time = document.createElement('div');
    time.classList.add('message-time');
    time.textContent = getTime();

    row.appendChild(label);
    row.appendChild(bubble);
    row.appendChild(time);

    messagesWrapper.appendChild(row);
    scrollToBottom();
}

function createBotRow() {
    const row = document.createElement('div');
    row.classList.add('message-row', 'bot');

    const label = document.createElement('div');
    label.classList.add('message-label');
    label.textContent = 'FitBotAI';

    const bubble = document.createElement('div');
    bubble.classList.add('message-bubble');

    row.appendChild(label);
    row.appendChild(bubble);

    return { row, bubble };
}

function createTypingIndicator() {
    const wrapper = document.createElement('div');
    wrapper.classList.add('typing-indicator');

    const label = document.createElement('div');
    label.classList.add('message-label');
    label.textContent = 'FitBotAI';

    const bubble = document.createElement('div');
    bubble.classList.add('typing-bubble');

    for (let i = 0; i < 3; i++) {
        const dot = document.createElement('div');
        dot.classList.add('typing-dot');
        bubble.appendChild(dot);
    }

    wrapper.appendChild(label);
    wrapper.appendChild(bubble);
    return wrapper;
}

// ===========================
// Typewriter Effect
// ===========================
function typewrite(bubbleEl, html, onDone) {
    // We reveal the formatted HTML character-by-character.
    // We need to handle HTML tags as atomic units so tags aren't broken.
    bubbleEl.innerHTML = '';

    let pos = 0;
    const cursorSpan = '<span class="tw-cursor"></span>';

    function tick() {
        if (pos < html.length) {
            // If we're at a tag opening, jump to the end of the tag
            if (html[pos] === '<') {
                const closeIdx = html.indexOf('>', pos);
                if (closeIdx !== -1) {
                    pos = closeIdx + 1;
                } else {
                    pos++;
                }
            } else {
                pos++;
            }

            bubbleEl.innerHTML = html.substring(0, pos) + cursorSpan;
            scrollToBottom();

            // Variable typing speed for natural feel
            const speed = Math.random() * 12 + 8;
            setTimeout(tick, speed);
        } else {
            // Done — remove cursor
            bubbleEl.innerHTML = html;
            scrollToBottom();
            if (onDone) onDone();
        }
    }

    tick();
}

// ===========================
// Send Message
// ===========================
let isSending = false;

async function sendMessage(text) {
    if (!text.trim() || isSending) return;
    isSending = true;

    // Hide welcome
    if (welcomeContainer) welcomeContainer.classList.add('hidden');

    // Show user message
    addUserMessage(text);

    // Clear input
    messageInput.value = '';
    messageInput.style.height = 'auto';
    btnSend.disabled = true;

    // Show typing dots
    const typing = createTypingIndicator();
    messagesWrapper.appendChild(typing);
    scrollToBottom();

    try {
        const res = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: text })
        });

        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();

        // Remove typing
        typing.remove();

        // Create bot message row (empty bubble)
        const { row, bubble } = createBotRow();
        messagesWrapper.appendChild(row);

        const formatted = formatMessage(data.reply);

        // Typewrite the answer
        typewrite(bubble, formatted, () => {
            // Add timestamp after done typing
            const time = document.createElement('div');
            time.classList.add('message-time');
            time.textContent = getTime();
            row.appendChild(time);

            isSending = false;
            messageInput.focus();
        });

    } catch (err) {
        typing.remove();

        const { row, bubble } = createBotRow();
        bubble.innerHTML = 'Maaf, terjadi kesalahan koneksi. Coba lagi ya! 🙏';
        messagesWrapper.appendChild(row);

        const time = document.createElement('div');
        time.classList.add('message-time');
        time.textContent = getTime();
        row.appendChild(time);

        scrollToBottom();
        isSending = false;
    }
}

// ===========================
// Event Listeners
// ===========================
btnSend.addEventListener('click', () => sendMessage(messageInput.value));

messageInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        if (messageInput.value.trim() && !isSending) {
            sendMessage(messageInput.value);
        }
    }
});

document.querySelectorAll('.suggestion-chip').forEach(chip => {
    chip.addEventListener('click', () => {
        sendMessage(chip.getAttribute('data-query'));
    });
});

btnClear.addEventListener('click', () => {
    messagesWrapper.innerHTML = '';
    welcomeContainer.classList.remove('hidden');
    messageInput.value = '';
    messageInput.style.height = 'auto';
    btnSend.disabled = true;
    isSending = false;
});

messageInput.focus();
