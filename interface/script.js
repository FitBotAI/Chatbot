// ===========================
// FitBotAI — Chat Logic
// ===========================

const chatArea = document.getElementById('chatArea');
const messagesWrapper = document.getElementById('messagesWrapper');
const welcomeContainer = document.getElementById('welcomeContainer');
const messageInput = document.getElementById('messageInput');
const btnSend = document.getElementById('btnSend');
const btnClear = document.getElementById('btnClear');
const suggestions = document.getElementById('suggestions');
const bgParticles = document.getElementById('bgParticles');

// ===========================
// Background Particles
// ===========================
function createParticles() {
    const count = 18;
    for (let i = 0; i < count; i++) {
        const particle = document.createElement('div');
        particle.classList.add('particle');
        const size = Math.random() * 200 + 60;
        particle.style.width = `${size}px`;
        particle.style.height = `${size}px`;
        particle.style.left = `${Math.random() * 100}%`;
        particle.style.animationDuration = `${Math.random() * 20 + 15}s`;
        particle.style.animationDelay = `${Math.random() * 10}s`;
        bgParticles.appendChild(particle);
    }
}
createParticles();

// ===========================
// Textarea Auto-resize
// ===========================
messageInput.addEventListener('input', () => {
    messageInput.style.height = 'auto';
    messageInput.style.height = Math.min(messageInput.scrollHeight, 120) + 'px';
    btnSend.disabled = messageInput.value.trim() === '';
});

// ===========================
// Send Message
// ===========================
function getTimeString() {
    return new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit'
    });
}

function createMessageElement(role, text) {
    const group = document.createElement('div');
    group.classList.add('message-group', role);

    const avatar = document.createElement('div');
    avatar.classList.add('message-avatar');
    avatar.textContent = role === 'bot' ? '🏋️' : '👤';

    const contentWrapper = document.createElement('div');

    const bubble = document.createElement('div');
    bubble.classList.add('message-bubble');
    bubble.innerHTML = formatMessage(text);

    const time = document.createElement('div');
    time.classList.add('message-time');
    time.textContent = getTimeString();

    contentWrapper.appendChild(bubble);
    contentWrapper.appendChild(time);

    group.appendChild(avatar);
    group.appendChild(contentWrapper);

    return group;
}

function formatMessage(text) {
    // Basic markdown-like formatting
    let html = text
        // Bold
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        // Italic
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        // Line breaks
        .replace(/\n/g, '<br>');

    // Convert lines starting with - to list items
    const lines = html.split('<br>');
    let inList = false;
    let result = [];

    for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.startsWith('- ')) {
            if (!inList) {
                result.push('<ul>');
                inList = true;
            }
            result.push(`<li>${trimmed.substring(2)}</li>`);
        } else {
            if (inList) {
                result.push('</ul>');
                inList = false;
            }
            if (trimmed) {
                result.push(`<p>${trimmed}</p>`);
            }
        }
    }
    if (inList) result.push('</ul>');

    return result.join('');
}

function createTypingIndicator() {
    const container = document.createElement('div');
    container.classList.add('typing-indicator');
    container.id = 'typingIndicator';

    const avatar = document.createElement('div');
    avatar.classList.add('message-avatar');
    avatar.style.background = 'linear-gradient(135deg, #1d4ed8, #3b82f6)';
    avatar.style.boxShadow = '0 4px 24px rgba(59, 130, 246, 0.2)';
    avatar.textContent = '🏋️';

    const bubble = document.createElement('div');
    bubble.classList.add('typing-bubble');

    for (let i = 0; i < 3; i++) {
        const dot = document.createElement('div');
        dot.classList.add('typing-dot');
        bubble.appendChild(dot);
    }

    container.appendChild(avatar);
    container.appendChild(bubble);

    return container;
}

function scrollToBottom() {
    requestAnimationFrame(() => {
        chatArea.scrollTop = chatArea.scrollHeight;
    });
}

async function sendMessage(text) {
    if (!text.trim()) return;

    // Hide welcome screen
    if (welcomeContainer) {
        welcomeContainer.classList.add('hidden');
    }

    // Add user message
    const userMsg = createMessageElement('user', text);
    messagesWrapper.appendChild(userMsg);
    scrollToBottom();

    // Clear input
    messageInput.value = '';
    messageInput.style.height = 'auto';
    btnSend.disabled = true;

    // Show typing indicator
    const typing = createTypingIndicator();
    messagesWrapper.appendChild(typing);
    scrollToBottom();

    // Call API
    try {
        const res = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: text })
        });

        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const data = await res.json();

        // Remove typing indicator
        typing.remove();

        // Add bot message
        const botMsg = createMessageElement('bot', data.reply);
        messagesWrapper.appendChild(botMsg);
        scrollToBottom();

    } catch (err) {
        typing.remove();
        const errorMsg = createMessageElement('bot', 'Maaf, terjadi kesalahan koneksi. Coba lagi ya! 🙏');
        messagesWrapper.appendChild(errorMsg);
        scrollToBottom();
    }
}

// ===========================
// Event Listeners
// ===========================

// Send button
btnSend.addEventListener('click', () => {
    sendMessage(messageInput.value);
});

// Enter to send (Shift+Enter for new line)
messageInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        if (messageInput.value.trim()) {
            sendMessage(messageInput.value);
        }
    }
});

// Suggestion chips
document.querySelectorAll('.suggestion-chip').forEach(chip => {
    chip.addEventListener('click', () => {
        const query = chip.getAttribute('data-query');
        sendMessage(query);
    });
});

// Clear chat
btnClear.addEventListener('click', () => {
    messagesWrapper.innerHTML = '';
    welcomeContainer.classList.remove('hidden');
    messageInput.value = '';
    messageInput.style.height = 'auto';
    btnSend.disabled = true;
});

// Focus input on load
messageInput.focus();
