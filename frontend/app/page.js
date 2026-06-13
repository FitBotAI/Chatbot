"use client";

import { useState, useRef, useEffect, useCallback } from "react";

/* ─── Formatter ─── */
function fmt(text) {
  let h = text
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/g, "<em>$1</em>")
    .replace(/\n/g, "<br>");

  const lines = h.split("<br>");
  let inList = false;
  const out = [];

  for (const l of lines) {
    const t = l.trim();
    if (t.startsWith("- ")) {
      if (!inList) { out.push("<ul>"); inList = true; }
      out.push(`<li>${t.slice(2)}</li>`);
    } else {
      if (inList) { out.push("</ul>"); inList = false; }
      if (t) out.push(`<p>${t}</p>`);
    }
  }
  if (inList) out.push("</ul>");
  return out.join("");
}

function now() {
  return new Date().toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

const SUGGESTIONS = [
  { label: "Gerakan pemula", q: "Gerakan apa yang bagus untuk pemula?" },
  { label: "Pola makan otot", q: "Bagaimana pola makan untuk membentuk otot?" },
  { label: "Frekuensi latihan", q: "Berapa kali seminggu harus latihan?" }
];

/* ─── Typewriter ─── */
function Typewriter({ html, onDone }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!ref.current) return;
    const el = ref.current;
    const chatContainer = el.closest(".chat-messages");

    let pos = 0;
    let raf;

    function tick() {
      if (pos < html.length) {
        if (html[pos] === "<") {
          const end = html.indexOf(">", pos);
          pos = end !== -1 ? end + 1 : pos + 1;
        } else {
          pos++;
        }
        el.innerHTML = html.substring(0, pos) + '<span class="tw-cursor"></span>';
        if (chatContainer) chatContainer.scrollTop = chatContainer.scrollHeight;
        raf = setTimeout(tick, Math.random() * 12 + 5);
      } else {
        el.innerHTML = html;
        if (chatContainer) chatContainer.scrollTop = chatContainer.scrollHeight;
        if (onDone) onDone();
      }
    }

    tick();
    return () => clearTimeout(raf);
  }, [html, onDone]);

  return <div ref={ref} className="msg-bubble" />;
}

/* ─── Main ─── */
export default function Home() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [showWelcome, setShowWelcome] = useState(true);
  const [typingId, setTypingId] = useState(null);
  const chatRef = useRef(null);

  const scrollBottom = useCallback(() => {
    if (chatRef.current) {
      requestAnimationFrame(() => {
        chatRef.current.scrollTop = chatRef.current.scrollHeight;
      });
    }
  }, []);

  useEffect(scrollBottom, [messages, scrollBottom]);

  async function send(text) {
    if (!text.trim() || sending) return;
    setSending(true);
    setShowWelcome(false);

    const userMsg = { id: Date.now(), role: "user", text, time: now() };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");

    const loadingId = Date.now() + 1;
    setMessages((prev) => [...prev, { id: loadingId, role: "loading" }]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      const botId = Date.now() + 2;
      setMessages((prev) =>
        prev
          .filter((m) => m.id !== loadingId)
          .concat({ id: botId, role: "bot", text: data.reply, time: now() })
      );
      setTypingId(botId);
    } catch {
      setMessages((prev) =>
        prev
          .filter((m) => m.id !== loadingId)
          .concat({
            id: Date.now() + 3,
            role: "bot",
            text: "Koneksi terputus. Silakan periksa jaringan Anda.",
            time: now(),
            instant: true,
          })
      );
      setSending(false);
    }
  }

  function handleTypeDone() {
    setTypingId(null);
    setSending(false);
  }

  function resetSession() {
    setMessages([]);
    setShowWelcome(true);
    setTypingId(null);
    setSending(false);
  }

  return (
    <>
      <div className="bg-ambient"></div>
      
      <div className="app-window">
        {/* ================= HEADER ================= */}
        <header className="chat-header">
          <div className="brand-wrapper">
            <div className="brand-icon">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
              </svg>
            </div>
            <span className="chat-title">FitBotAI</span>
          </div>

          <div className="header-actions">
            {!showWelcome ? (
              <>
                <div className="session-badge">Active Session</div>
                <button className="btn-reset" onClick={resetSession}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M15 18l-6-6 6-6" />
                  </svg>
                  Back to Home
                </button>
              </>
            ) : (
              <div className="session-badge" style={{background: 'rgba(255,255,255,0.05)', color: 'var(--text-muted)', border: '1px solid rgba(255,255,255,0.1)', boxShadow: 'none'}}>
                Ready
              </div>
            )}
          </div>
        </header>

        {/* ================= CHAT AREA ================= */}
        <div className="chat-messages" ref={chatRef}>
          {showWelcome && (
            <div className="welcome-overlay">
              <div className="welcome-logo-large">FITBOT</div>
              <h2>Advanced Fitness AI</h2>
              <p>Your personalized assistant for strength training, volume tracking, and sports nutrition based on verified literature.</p>
            </div>
          )}

          {!showWelcome && messages.map((m) => {
            if (m.role === "loading") {
              return (
                <div key={m.id} className="msg-wrapper bot">
                  <div className="avatar bot">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="10" rx="2"></rect><circle cx="12" cy="5" r="2"></circle><path d="M12 7v4"></path></svg>
                  </div>
                  <div className="msg-content">
                    <div className="msg-bubble">
                      <div className="dots">
                        <div className="dot"></div>
                        <div className="dot"></div>
                        <div className="dot"></div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            }

            if (m.role === "user") {
              return (
                <div key={m.id} className="msg-wrapper user">
                  <div className="avatar">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                  </div>
                  <div className="msg-content">
                    <div className="msg-bubble" dangerouslySetInnerHTML={{ __html: fmt(m.text) }} />
                    <span className="msg-time">{m.time}</span>
                  </div>
                </div>
              );
            }

            const isTyping = m.id === typingId && !m.instant;
            return (
              <div key={m.id} className="msg-wrapper bot">
                <div className="avatar bot">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="10" rx="2"></rect><circle cx="12" cy="5" r="2"></circle><path d="M12 7v4"></path></svg>
                </div>
                <div className="msg-content">
                  {isTyping ? (
                    <Typewriter html={fmt(m.text)} onDone={handleTypeDone} />
                  ) : (
                    <div className="msg-bubble" dangerouslySetInnerHTML={{ __html: fmt(m.text) }} />
                  )}
                  <span className="msg-time">{m.time}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* ================= INPUT AREA ================= */}
        <footer className="chat-input-area">
          <div className="suggestions-row">
            {showWelcome && SUGGESTIONS.map((s, i) => (
              <button key={i} className="suggestion-btn" onClick={() => send(s.q)}>
                {s.label}
              </button>
            ))}
          </div>

          <div className="input-box">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") send(input);
              }}
              placeholder="Ask about exercises, routines, or nutrition..."
              disabled={sending}
            />
            
            <button
              className="action-btn send"
              disabled={!input.trim() || sending}
              onClick={() => send(input)}
            >
              SEND
            </button>
          </div>
        </footer>
      </div>
    </>
  );
}
