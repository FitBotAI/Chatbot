"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

function ScoreBar({ value }) {
  const pct = Math.round(value * 100);
  const color = pct >= 70 ? "var(--neon-emerald)" : pct >= 50 ? "var(--neon-cyan)" : "#f59e0b";

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <div style={{
        flex: 1, height: 6,
        background: "rgba(255,255,255,0.06)",
        borderRadius: 99, overflow: "hidden",
      }}>
        <div style={{
          width: `${pct}%`, height: "100%",
          background: color, borderRadius: 99,
          transition: "width 1s cubic-bezier(0.16,1,0.3,1)",
          boxShadow: `0 0 8px ${color}55`,
        }} />
      </div>
      <span style={{ fontSize: "0.875rem", fontWeight: 600, color, minWidth: 40, textAlign: "right" }}>
        {pct}%
      </span>
    </div>
  );
}

function MetricBlock({ label, description, zeroVal, fewVal }) {
  const betterMode = fewVal > zeroVal ? "few" : zeroVal > fewVal ? "zero" : null;

  return (
    <div className="eval-metric-card">
      <div className="eval-metric-header">
        <span className="eval-metric-label">{label}</span>
        {betterMode && (
          <span className={`eval-winner-badge ${betterMode}`}>
            {betterMode === "few" ? "Few-shot lebih baik" : "Zero-shot lebih baik"}
          </span>
        )}
      </div>
      <p className="eval-metric-desc">{description}</p>
      <div className="eval-score-row">
        <span className="eval-mode-label zero">Zero-shot</span>
        <ScoreBar value={zeroVal} />
      </div>
      <div className="eval-score-row">
        <span className="eval-mode-label few">Few-shot</span>
        <ScoreBar value={fewVal} />
      </div>
    </div>
  );
}

const METRIC_DESCRIPTIONS = {
  context_relevance:
    "Mengukur kualitas retrieval — seberapa relevan dokumen yang diambil terhadap pertanyaan. Jika ini rendah, maka sumber jawaban tidak tepat.",
  faithfulness:
    "Mengukur grounding — apakah jawaban AI benar-benar bersumber dari dokumen yang diambil, bukan mengarang. Ini mencegah halusinasi.",
  answer_relevance:
    "Mengukur kualitas output — apakah jawaban secara semantik menjawab pertanyaan yang diajukan, bukan melenceng ke topik lain.",
};

export default function EvaluationPage() {
  const router = useRouter();
  const [sessionId, setSessionId] = useState(null);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [expandedRow, setExpandedRow] = useState(null);

  useEffect(() => {
    const sid = sessionStorage.getItem("fitbot_session_id");
    setSessionId(sid);
  }, []);

  async function runEvaluation() {
    if (!sessionId) {
      setError("Tidak ada sesi aktif. Mulai percakapan di halaman Chat terlebih dahulu.");
      return;
    }
    setLoading(true);
    setError(null);
    setData(null);
    try {
      const res = await fetch(`/api/evaluate-session?session_id=${sessionId}`);
      const json = await res.json();
      if (json.error === "no_data") {
        setError("Belum ada percakapan dalam sesi ini. Mulai chat terlebih dahulu, lalu jalankan evaluasi.");
        return;
      }
      if (json.error) throw new Error(json.error);
      setData(json);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function goHome() {
    if (sessionId) {
      await fetch("/api/reset-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: sessionId }),
      }).catch(() => {});
      sessionStorage.removeItem("fitbot_session_id");
      sessionStorage.removeItem("fitbot_messages");
    }
    router.push("/");
  }

  const zeroDetails = data?.details.filter((d) => d.mode === "zero_shot") ?? [];
  const fewDetails = data?.details.filter((d) => d.mode === "few_shot") ?? [];

  function modeAvg(details, key) {
    if (!details.length) return 0;
    return details.reduce((s, d) => s + d.metrics[key], 0) / details.length;
  }

  return (
    <>
      <div className="bg-ambient" />
      <div className="eval-page">

        <header className="eval-header">
          <div className="brand-wrapper">
            <div className="brand-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
              </svg>
            </div>
            <span className="chat-title">FitBotAI</span>
            <span className="eval-page-badge">Evaluation Dashboard</span>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button className="btn-nav-secondary" onClick={() => router.back()}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 18l-6-6 6-6" />
              </svg>
              Back to Chat
            </button>
            <button className="btn-nav-primary" onClick={goHome}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                <polyline points="9 22 9 12 15 12 15 22" />
              </svg>
              Home
            </button>
          </div>
        </header>

        <div className="eval-body">

          {/* Empty / Run State */}
          {!data && !loading && (
            <div className="eval-empty-state">
              <div className="eval-empty-icon">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="20" x2="18" y2="10" />
                  <line x1="12" y1="20" x2="12" y2="4" />
                  <line x1="6" y1="20" x2="6" y2="14" />
                </svg>
              </div>
              <h3>Belum Ada Hasil Evaluasi</h3>
              <p>
                Evaluasi akan menghitung performa AI berdasarkan percakapan yang sudah terjadi
                di sesi ini menggunakan 3 metrik RAGAS: Context Relevance, Faithfulness, dan Answer Relevance.
              </p>
              {error && <p className="eval-error-text">{error}</p>}
              <button className="btn-run-eval" onClick={runEvaluation}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="5 3 19 12 5 21 5 3" />
                </svg>
                Jalankan Evaluasi
              </button>
            </div>
          )}

          {/* Loading */}
          {loading && (
            <div className="eval-center-msg">
              <div className="dots">
                <div className="dot" />
                <div className="dot" />
                <div className="dot" />
              </div>
              <p>Menghitung metrik dari percakapan sesi ini...</p>
            </div>
          )}

          {/* Results */}
          {data && (
            <>
              {/* Header summary */}
              <div className="eval-summary-banner">
                <div className="eval-summary-item">
                  <span className="eval-summary-label">Percakapan Dievaluasi</span>
                  <span className="eval-summary-val">{data.total_turns} pesan</span>
                </div>
                <div className="eval-summary-divider" />
                <div className="eval-summary-item">
                  <span className="eval-summary-label">Dievaluasi pada</span>
                  <span className="eval-summary-val" style={{ fontSize: "0.85rem" }}>{data.evaluated_at}</span>
                </div>
                <div className="eval-summary-divider" />
                <div className="eval-summary-item" style={{ marginLeft: "auto" }}>
                  <button className="btn-run-eval" style={{ padding: "8px 16px", fontSize: "0.8rem" }} onClick={runEvaluation}>
                    Jalankan Ulang
                  </button>
                </div>
              </div>

              {/* Overall metric breakdown */}
              <h2 className="eval-section-title">Metrik Evaluasi — Keseluruhan Sesi</h2>
              <div className="eval-metric-info-box">
                Ketiga metrik ini mengikuti standar RAGAS dan mencakup seluruh pipeline RAG:
                retrieval, grounding, dan output. Tidak memerlukan ground truth — dihitung langsung dari percakapan nyata Anda.
              </div>
              <div className="eval-metrics-grid">
                <MetricBlock
                  label="Context Relevance"
                  description={METRIC_DESCRIPTIONS.context_relevance}
                  zeroVal={modeAvg(zeroDetails, "context_relevance") || data.average.context_relevance}
                  fewVal={modeAvg(fewDetails, "context_relevance") || data.average.context_relevance}
                />
                <MetricBlock
                  label="Faithfulness"
                  description={METRIC_DESCRIPTIONS.faithfulness}
                  zeroVal={modeAvg(zeroDetails, "faithfulness") || data.average.faithfulness}
                  fewVal={modeAvg(fewDetails, "faithfulness") || data.average.faithfulness}
                />
                <MetricBlock
                  label="Answer Relevance"
                  description={METRIC_DESCRIPTIONS.answer_relevance}
                  zeroVal={modeAvg(zeroDetails, "answer_relevance") || data.average.answer_relevance}
                  fewVal={modeAvg(fewDetails, "answer_relevance") || data.average.answer_relevance}
                />
              </div>

              {/* Per-turn table */}
              <h2 className="eval-section-title">Detail Per Percakapan</h2>
              <div className="eval-table-wrapper">
                <table className="eval-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Waktu</th>
                      <th>Mode</th>
                      <th>Pertanyaan</th>
                      <th>Ctx Relevance</th>
                      <th>Faithfulness</th>
                      <th>Ans Relevance</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.details.map((item, i) => {
                      const avg = (item.metrics.context_relevance + item.metrics.faithfulness + item.metrics.answer_relevance) / 3;
                      const isOpen = expandedRow === i;
                      return (
                        <>
                          <tr
                            key={i}
                            className={avg >= 0.65 ? "row-good" : avg >= 0.45 ? "row-mid" : "row-bad"}
                          >
                            <td>{i + 1}</td>
                            <td style={{ color: "var(--text-dim)", fontSize: "0.8rem" }}>{item.timestamp}</td>
                            <td>
                              <span className={`msg-mode-tag ${item.mode === "zero_shot" ? "" : "few"}`}>
                                {item.mode === "zero_shot" ? "0-shot" : "few-shot"}
                              </span>
                            </td>
                            <td className="eval-q-cell">{item.question}</td>
                            <td><span className="score-chip">{Math.round(item.metrics.context_relevance * 100)}%</span></td>
                            <td><span className="score-chip">{Math.round(item.metrics.faithfulness * 100)}%</span></td>
                            <td><span className="score-chip">{Math.round(item.metrics.answer_relevance * 100)}%</span></td>
                            <td>
                              <button className="expand-btn" onClick={() => setExpandedRow(isOpen ? null : i)}>
                                {isOpen ? "▲" : "▼"}
                              </button>
                            </td>
                          </tr>
                          {isOpen && (
                            <tr key={`${i}-detail`} className="detail-row">
                              <td colSpan={8}>
                                <div className="detail-box">
                                  <div className="detail-label">Jawaban AI</div>
                                  <p>{item.answer}</p>
                                </div>
                              </td>
                            </tr>
                          )}
                        </>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

      </div>
    </>
  );
}
