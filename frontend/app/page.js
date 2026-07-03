"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

function generateSessionId() {
  return Math.random().toString(36).substring(2, 15);
}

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

function timestamp() {
  return new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
}

const SUGGESTIONS = [
  { label: "Gerakan pemula", q: "Gerakan apa yang bagus untuk pemula?" },
  { label: "Pola makan otot", q: "Bagaimana pola makan untuk membentuk otot?" },
  { label: "Frekuensi latihan", q: "Berapa kali seminggu harus latihan?" },
];

function Typewriter({ html, onDone }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!ref.current) return;
    const el = ref.current;
    const container = el.closest(".chat-messages");
    let pos = 0;
    let timer;

    function tick() {
      if (pos < html.length) {
        if (html[pos] === "<") {
          const end = html.indexOf(">", pos);
          pos = end !== -1 ? end + 1 : pos + 1;
        } else {
          pos++;
        }
        el.innerHTML = html.substring(0, pos) + '<span class="tw-cursor"></span>';
        if (container) container.scrollTop = container.scrollHeight;
        timer = setTimeout(tick, Math.random() * 12 + 5);
      } else {
        el.innerHTML = html;
        if (container) container.scrollTop = container.scrollHeight;
        if (onDone) onDone();
      }
    }

    tick();
    return () => clearTimeout(timer);
  }, [html, onDone]);

  return <div ref={ref} className="msg-bubble" />;
}

export default function ChatPage() {
  const router = useRouter();
  const [sessionId, setSessionId] = useState("");
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [showWelcome, setShowWelcome] = useState(true);
  const [typingId, setTypingId] = useState(null);
  const [mode, setMode] = useState("zero_shot");
  const chatRef = useRef(null);

  useEffect(() => {
    const existing = sessionStorage.getItem("fitbot_session_id");
    if (existing) {
      setSessionId(existing);
      const savedMsgs = sessionStorage.getItem("fitbot_messages");
      if (savedMsgs) {
        try {
          const parsed = JSON.parse(savedMsgs);
          if (parsed.length > 0) {
            setMessages(parsed);
            setShowWelcome(false);
          }
        } catch (e) {}
      }
    } else {
      const id = generateSessionId();
      sessionStorage.setItem("fitbot_session_id", id);
      setSessionId(id);
    }
  }, []);

  useEffect(() => {
    if (messages.length > 0) {
      const toSave = messages.filter((m) => m.role !== "loading");
      sessionStorage.setItem("fitbot_messages", JSON.stringify(toSave));
    }
  }, [messages]);

  const scrollBottom = useCallback(() => {
    requestAnimationFrame(() => {
      if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
    });
  }, []);

  useEffect(() => { scrollBottom(); }, [messages, scrollBottom]);

  async function send(text) {
    if (!text.trim() || sending) return;
    setSending(true);
    setShowWelcome(false);

    const userMsg = { id: Date.now(), role: "user", text, time: timestamp(), mode };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");

    const loadingId = Date.now() + 1;
    setMessages((prev) => [...prev, { id: loadingId, role: "loading" }]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, mode, session_id: sessionId }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      const botId = Date.now() + 2;
      setMessages((prev) =>
        prev
          .filter((m) => m.id !== loadingId)
          .concat({ id: botId, role: "bot", text: data.reply, time: timestamp(), mode: data.mode })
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
            time: timestamp(),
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

  async function goHome() {
    if (sessionId) {
      await fetch("/api/reset-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: sessionId }),
      }).catch(() => {});
    }
    const newId = generateSessionId();
    sessionStorage.setItem("fitbot_session_id", newId);
    sessionStorage.removeItem("fitbot_messages");
    setSessionId(newId);
    setMessages([]);
    setShowWelcome(true);
    setTypingId(null);
    setSending(false);
  }

  return (
    <>
      <div className="bg-ambient" />
      <div className="app-window">

        <header className="chat-header">
          <div className="brand-wrapper">
            <div className="brand-icon">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
              </svg>
            </div>
            <span className="chat-title">FitBotAI</span>
          </div>

          <div className="header-actions">
            <Link href="/evaluation" className="btn-nav-secondary">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="20" x2="18" y2="10" />
                <line x1="12" y1="20" x2="12" y2="4" />
                <line x1="6" y1="20" x2="6" y2="14" />
              </svg>
              Evaluasi
            </Link>
            {!showWelcome && (
              <button className="btn-nav-primary" onClick={goHome}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                  <polyline points="9 22 9 12 15 12 15 22" />
                </svg>
                Home
              </button>
            )}
          </div>
        </header>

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
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="11" width="18" height="10" rx="2" />
                      <circle cx="12" cy="5" r="2" />
                      <path d="M12 7v4" />
                    </svg>
                  </div>
                  <div className="msg-content">
                    <div className="msg-bubble">
                      <div className="dots">
                        <div className="dot" />
                        <div className="dot" />
                        <div className="dot" />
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
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                  </div>
                  <div className="msg-content">
                    <div className="msg-bubble" dangerouslySetInnerHTML={{ __html: fmt(m.text) }} />
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <span className="msg-time">{m.time}</span>
                      {m.mode && (
                        <span className="msg-mode-tag">
                          {m.mode === "zero_shot" ? "0-shot" : "few-shot"}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            }

            const isTyping = m.id === typingId && !m.instant;
            return (
              <div key={m.id} className="msg-wrapper bot">
                <div className="avatar bot">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="11" width="18" height="10" rx="2" />
                    <circle cx="12" cy="5" r="2" />
                    <path d="M12 7v4" />
                  </svg>
                </div>
                <div className="msg-content">
                  {isTyping
                    ? <Typewriter html={fmt(m.text)} onDone={handleTypeDone} />
                    : <div className="msg-bubble" dangerouslySetInnerHTML={{ __html: fmt(m.text) }} />
                  }
                  <span className="msg-time">{m.time}</span>
                </div>
              </div>
            );
          })}
        </div>

        <footer className="chat-input-area">
          {showWelcome && (
            <div className="suggestions-row">
              {SUGGESTIONS.map((s, i) => (
                <button key={i} className="suggestion-btn" onClick={() => setInput(s.q)}>
                  {s.label}
                </button>
              ))}
            </div>
          )}

          <div className="input-container">
            <div className="mode-toggle-pill-container">
              <span className="mode-label">Mode AI:</span>
              <div className="mode-toggle-pills">
                <button
                  className={`mode-pill ${mode === "zero_shot" ? "active" : ""}`}
                  onClick={() => setMode("zero_shot")}
                >
                  Zero-shot
                </button>
                <button
                  className={`mode-pill ${mode === "few_shot" ? "active" : ""}`}
                  onClick={() => setMode("few_shot")}
                >
                  Few-shot
                </button>
              </div>
            </div>

            <div className="input-box">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") send(input); }}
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
          </div>
        </footer>

      </div>
    </>
  );
}
