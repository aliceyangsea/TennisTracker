import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  BarChart3,
  Brain,
  History,
  Loader2,
  MessageSquare,
  NotebookPen,
  RefreshCcw,
  Save,
  Send,
  Target,
  Trash2,
  Trophy,
  Wifi,
  WifiOff,
} from "lucide-react";
import { createClient } from "@supabase/supabase-js";

const STORAGE_KEY = "tennis-match-tracker-history-v3";
const AI_MESSAGES_KEY = "tennis-match-tracker-ai-chat-v1";

const statDefinitions = [
  { key: "aces", label: "Aces", hint: "Free points from your serve." },
  { key: "doubleFaults", label: "Double Faults", hint: "A lower number is usually better." },
  { key: "firstServeMade", label: "1st Serves Made", hint: "How many first serves landed in." },
  { key: "firstServeAttempts", label: "1st Serve Attempts", hint: "Usually total service points played." },
  { key: "winners", label: "Winners", hint: "Aggressive points finished by you." },
  { key: "unforcedErrors", label: "Unforced Errors", hint: "Mistakes under little pressure." },
  { key: "breakPointsWon", label: "Break Points Won", hint: "Break chances you converted." },
  { key: "breakPointChances", label: "Break Point Chances", hint: "Total break chances earned." },
  { key: "netPointsWon", label: "Net Points Won", hint: "Points won when moving forward." },
  { key: "netPointChances", label: "Net Point Chances", hint: "Times you came to net." },
];

const initialStats = {
  aces: 2,
  doubleFaults: 4,
  firstServeMade: 28,
  firstServeAttempts: 46,
  winners: 16,
  unforcedErrors: 23,
  breakPointsWon: 3,
  breakPointChances: 9,
  netPointsWon: 10,
  netPointChances: 18,
};

const initialNotes = {
  matchDate: new Date().toISOString().slice(0, 10),
  opponentName: "Opponent",
  opponentUtr: "6.5",
  opponentRanking: "USTA 4.0",
  playerUtr: "6.8",
  playerRanking: "USTA 4.5",
  whatWentWell: "My forehand felt solid and I stayed aggressive on short balls.",
  whatToImprove: "Need fewer double faults and better focus on important points.",
  matchReflection:
    "I started slowly but competed better in the second half of the match. I missed too many easy balls when I rushed.",
  askAi:
    "Based on this match, what should I improve first, and what should I practice before my next one?",
};

function getRuntimeEnv() {
  try {
    return typeof import.meta !== "undefined" && import.meta?.env ? import.meta.env : {};
  } catch {
    return {};
  }
}

const env = getRuntimeEnv();
const supabase =
  env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY
    ? createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY)
    : null;

function clampNumber(value) {
  const parsed = Number(value);
  if (Number.isNaN(parsed) || parsed < 0) return 0;
  return parsed;
}

function getPercent(numerator, denominator) {
  if (!denominator || denominator <= 0) return 0;
  return Math.round((numerator / denominator) * 100);
}

function uid() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function safeLower(value) {
  return typeof value === "string" ? value.toLowerCase() : "";
}

function getCoachSuggestions(stats, notes) {
  const suggestions = [];
  const firstServePct = getPercent(stats.firstServeMade, stats.firstServeAttempts);
  const breakConversionPct = getPercent(stats.breakPointsWon, stats.breakPointChances);
  const netPct = getPercent(stats.netPointsWon, stats.netPointChances);
  const winnerErrorRatio =
    stats.unforcedErrors > 0 ? (stats.winners / stats.unforcedErrors).toFixed(2) : "∞";

  if (stats.doubleFaults >= 5) {
    suggestions.push({
      area: "Second-serve stability",
      level: "High priority",
      advice:
        "Your double-fault count is high. Use a safer second-serve target, higher net clearance, and the same toss shape on pressure points.",
    });
  }

  if (firstServePct < 55) {
    suggestions.push({
      area: "First-serve consistency",
      level: "High priority",
      advice: `Your first-serve percentage is ${firstServePct}%. Build more rhythm and target quality before adding pace. Aim for 60–65% first.`,
    });
  } else if (firstServePct >= 65) {
    suggestions.push({
      area: "Serve foundation",
      level: "Strength",
      advice: `Your first-serve percentage is ${firstServePct}%, which is a strong base. Keep pairing your serve with a clear next-ball pattern.`,
    });
  }

  if (breakConversionPct < 40 && stats.breakPointChances >= 4) {
    suggestions.push({
      area: "Big-point execution",
      level: "Medium priority",
      advice: `You converted ${breakConversionPct}% of break chances. On break points, commit to your most repeatable return pattern instead of forcing a hero shot.`,
    });
  }

  if (stats.unforcedErrors > stats.winners) {
    suggestions.push({
      area: "Shot tolerance",
      level: "High priority",
      advice: `You had ${stats.unforcedErrors} unforced errors and ${stats.winners} winners (ratio ${winnerErrorRatio}). Try building one extra neutral ball before you attack.`,
    });
  } else {
    suggestions.push({
      area: "Controlled aggression",
      level: "Strength",
      advice:
        "Your winner-to-error profile is encouraging. Keep selecting the right short ball rather than forcing offense too early in the rally.",
    });
  }

  if (netPct >= 65 && stats.netPointChances >= 8) {
    suggestions.push({
      area: "Net play",
      level: "Strength",
      advice: `You won ${netPct}% of your net points. Coming forward looks effective, so look for more chances to finish points there.`,
    });
  } else if (stats.netPointChances >= 6 && netPct < 50) {
    suggestions.push({
      area: "Transition game",
      level: "Medium priority",
      advice: `You won ${netPct}% at net. Approach behind a better ball and make your first volley simpler and safer.`,
    });
  }

  if (safeLower(notes.whatWentWell).includes("forehand")) {
    suggestions.push({
      area: "Use your forehand more",
      level: "Opportunity",
      advice:
        "Your notes mention the forehand as a strength. Build more patterns that let you run around your backhand and attack with it.",
    });
  }

  if (safeLower(notes.whatToImprove).includes("mental") || safeLower(notes.whatToImprove).includes("focus")) {
    suggestions.push({
      area: "Mental reset routine",
      level: "Opportunity",
      advice:
        "You mentioned focus or mental consistency. Try a between-point routine: turn away, breathe, pick a target, and commit before the next point.",
    });
  }

  if (suggestions.length === 0) {
    suggestions.push({
      area: "General review",
      level: "Balanced",
      advice:
        "Your numbers look fairly balanced. Keep tracking more matches so the trends become clearer and more actionable.",
    });
  }

  return {
    firstServePct,
    breakConversionPct,
    netPct,
    winnerErrorRatio,
    suggestions,
    summary:
      suggestions[0]?.level === "Strength"
        ? "You have strengths to build around. The next step is turning them into repeatable match patterns."
        : "Your match data points to a few clear improvement areas. Fix the biggest leak first, then review again after a few matches.",
  };
}

function normalizeRecord(match) {
  if (!match || typeof match !== "object") return null;

  return {
    id: match.id || uid(),
    match_title: match.match_title || match.matchTitle || "Practice Match",
    player_name: match.player_name || match.playerName || "Player 1",
    opponent_name: match.opponent_name || match.opponentName || "Opponent",
    match_date: match.match_date || match.matchDate || new Date().toISOString().slice(0, 10),
    stats: { ...initialStats, ...(match.stats || {}) },
    notes: { ...initialNotes, ...(match.notes || {}) },
    summary: match.summary || "No coach summary saved.",
    created_at: match.created_at || match.createdAt || new Date().toISOString(),
  };
}

function saveLocalHistory(matches) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(matches));
  } catch {}
}

function loadLocalHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(normalizeRecord).filter(Boolean) : [];
  } catch {
    return [];
  }
}

function loadLocalMessages() {
  try {
    const raw = localStorage.getItem(AI_MESSAGES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalMessages(messages) {
  try {
    localStorage.setItem(AI_MESSAGES_KEY, JSON.stringify(messages));
  } catch {}
}

function runSelfChecks() {
  console.assert(getPercent(3, 6) === 50, "getPercent should return 50 for 3/6");
  console.assert(getPercent(3, 0) === 0, "getPercent should avoid division by zero");
  console.assert(clampNumber(-1) === 0, "clampNumber should clamp negatives");
  const normalized = normalizeRecord({ matchTitle: "Legacy title", notes: {} });
  console.assert(normalized.match_title === "Legacy title", "normalizeRecord should map legacy title");
  console.assert(normalized.notes.playerUtr === initialNotes.playerUtr, "normalizeRecord should backfill notes");
}

runSelfChecks();

function Badge({ children, tone = "dark" }) {
  return <span className={`badge ${tone}`}>{children}</span>;
}

function Panel({ title, description, icon, children, className = "", bodyClassName = "" }) {
  return (
    <section className={`panel ${className}`}>
      {(title || description) && (
        <div className="panel-header">
          <h2 className="section-title">
            {icon}
            {title}
          </h2>
          {description ? <p className="section-copy">{description}</p> : null}
        </div>
      )}
      <div className={`panel-body ${bodyClassName}`}>{children}</div>
    </section>
  );
}

function StatCard({ label, hint, value, onChange }) {
  return (
    <div className="panel">
      <div className="panel-body">
        <div className="stack">
          <div>
            <strong>{label}</strong>
            <div className="section-copy">{hint}</div>
          </div>
          <input
            className="input"
            type="number"
            min="0"
            value={value}
            onChange={(event) => onChange(clampNumber(event.target.value))}
          />
        </div>
      </div>
    </div>
  );
}

function KpiCard({ title, value, progress }) {
  return (
    <div className="kpi">
      <h3>{title}</h3>
      <div className="section-copy">Quick match performance snapshot</div>
      <div className="big">{value}</div>
      <div className="progress">
        <div style={{ width: `${Math.max(0, Math.min(progress, 100))}%` }} />
      </div>
    </div>
  );
}

function MiniBarChart({ data, dataKey, label, formatter = (value) => value }) {
  const maxValue = Math.max(...data.map((item) => Number(item[dataKey]) || 0), 1);

  return (
    <section className="panel">
      <div className="panel-header">
        <h2 className="section-title">
          <BarChart3 size={18} />
          {label}
        </h2>
        <p className="section-copy">Trend across saved matches</p>
      </div>
      <div className="chart-wrap">
        {data.length === 0 ? (
          <div className="chart-empty">Save a few matches to see your trends here.</div>
        ) : (
          <div className="chart-bars">
            {data.map((item) => {
              const rawValue = Number(item[dataKey]) || 0;
              const height = Math.max((rawValue / maxValue) * 100, rawValue > 0 ? 8 : 2);

              return (
                <div key={item.id} className="chart-bar-col">
                  <div className="small-muted" style={{ fontWeight: 700 }}>
                    {formatter(rawValue)}
                  </div>
                  <div style={{ height: 150, display: "flex", alignItems: "end" }}>
                    <div className="chart-bar" style={{ height: `${height}%` }} />
                  </div>
                  <div className="small-muted">{item.dateLabel}</div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

export default function App() {
  const [activeTab, setActiveTab] = useState("stats");
  const [playerName, setPlayerName] = useState("Player 1");
  const [opponentName, setOpponentName] = useState("Opponent");
  const [matchTitle, setMatchTitle] = useState("Practice Match");
  const [matchDate, setMatchDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [stats, setStats] = useState(initialStats);
  const [notes, setNotes] = useState(initialNotes);
  const [matchHistory, setMatchHistory] = useState([]);
  const [saveState, setSaveState] = useState("idle");
  const [statusMessage, setStatusMessage] = useState("");
  const [cloudMode, setCloudMode] = useState(Boolean(supabase));
  const [chatMessages, setChatMessages] = useState(() => {
    const local = loadLocalMessages();
    return local.length
      ? local
      : [
          {
            role: "assistant",
            content:
              "Hi — I’m your AI tennis coach. Ask me about your serve, break points, confidence under pressure, patterns, or what to practice next.",
          },
        ];
  });
  const [chatInput, setChatInput] = useState(initialNotes.askAi);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState("");

  const analysis = useMemo(() => getCoachSuggestions(stats, notes), [stats, notes]);

  useEffect(() => {
    saveLocalMessages(chatMessages);
  }, [chatMessages]);

  useEffect(() => {
    async function loadHistory() {
      if (supabase) {
        try {
          const { data, error } = await supabase.from("matches").select("*").order("match_date", { ascending: false });
          if (!error) {
            setMatchHistory(Array.isArray(data) ? data.map(normalizeRecord).filter(Boolean) : []);
            setStatusMessage("Cloud sync is active with Supabase.");
            setCloudMode(true);
            return;
          }
        } catch {}
      }

      setMatchHistory(loadLocalHistory());
      setCloudMode(Boolean(supabase));
      setStatusMessage(
        supabase
          ? "Cloud sync could not load, so local browser storage is being used."
          : "Supabase is not configured, so matches are being saved in this browser only."
      );
    }

    loadHistory();
  }, []);

  useEffect(() => {
    if (!supabase) {
      saveLocalHistory(matchHistory);
    }
  }, [matchHistory]);

  const kpis = [
    { title: "1st Serve %", value: `${analysis.firstServePct}%`, progress: analysis.firstServePct },
    { title: "Break Point Conversion", value: `${analysis.breakConversionPct}%`, progress: analysis.breakConversionPct },
    { title: "Net Success", value: `${analysis.netPct}%`, progress: analysis.netPct },
  ];

  const chartData = [...matchHistory]
    .sort((a, b) => new Date(a.match_date) - new Date(b.match_date))
    .map((match) => ({
      id: match.id,
      dateLabel: new Date(match.match_date).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      playerUtr: Number(match.notes.playerUtr) || 0,
      firstServePct: getPercent(match.stats.firstServeMade, match.stats.firstServeAttempts),
      breakConversionPct: getPercent(match.stats.breakPointsWon, match.stats.breakPointChances),
      doubleFaults: match.stats.doubleFaults,
      unforcedErrors: match.stats.unforcedErrors,
    }));

  function resetDemo() {
    setStats(initialStats);
    setNotes(initialNotes);
    setMatchTitle("Practice Match");
    setPlayerName("Player 1");
    setOpponentName("Opponent");
    setMatchDate(new Date().toISOString().slice(0, 10));
    setSaveState("idle");
    setStatusMessage(
      cloudMode
        ? "Ready to save the current match to cloud storage."
        : "Ready to save the current match locally in this browser."
    );
  }

  async function saveMatch() {
    const record = normalizeRecord({
      id: uid(),
      match_title: matchTitle,
      player_name: playerName,
      opponent_name: opponentName,
      match_date: matchDate,
      stats,
      notes: { ...notes, matchDate, opponentName },
      summary: analysis.summary,
      created_at: new Date().toISOString(),
    });

    setSaveState("saving");

    if (supabase) {
      try {
        const { error } = await supabase.from("matches").insert(record);
        if (!error) {
          setMatchHistory((prev) => [record, ...prev]);
          setSaveState("saved");
          setCloudMode(true);
          setStatusMessage("Saved to Supabase cloud storage.");
          return;
        }
      } catch {}
    }

    setMatchHistory((prev) => [record, ...prev]);
    setSaveState("saved");
    setStatusMessage(
      supabase
        ? "Cloud save failed, so the match was saved locally in this browser."
        : "Saved locally in this browser. Add Supabase keys to sync across devices."
    );
  }

  async function deleteMatch(id) {
    setMatchHistory((prev) => prev.filter((match) => match.id !== id));

    if (supabase) {
      try {
        await supabase.from("matches").delete().eq("id", id);
      } catch {}
    }
  }

  async function clearHistory() {
    setMatchHistory([]);

    if (supabase) {
      try {
        await supabase.from("matches").delete().neq("id", "");
      } catch {}
    } else {
      saveLocalHistory([]);
    }

    setStatusMessage("Match history cleared.");
  }

  async function sendChat() {
    const trimmed = chatInput.trim();
    if (!trimmed || chatLoading) return;

    const userMessage = { role: "user", content: trimmed };
    const nextMessages = [...chatMessages, userMessage];
    setChatMessages(nextMessages);
    setChatInput("");
    setChatError("");
    setChatLoading(true);

    try {
      const response = await fetch("/api/tennis-coach-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages,
          matchContext: {
            playerName,
            opponentName,
            matchTitle,
            matchDate,
            stats,
            notes,
            analysis,
          },
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.error || "The AI coach endpoint returned an error.");
      }

      const reply = typeof data.reply === "string" ? data.reply.trim() : "";
      if (!reply) throw new Error("The AI coach returned an empty reply.");

      setChatMessages((prev) => [...prev, { role: "assistant", content: reply }]);
    } catch (error) {
      setChatError(
        error instanceof Error
          ? error.message
          : "Unable to reach the AI coach right now."
      );
    } finally {
      setChatLoading(false);
    }
  }

  function clearChat() {
    const starter = [
      {
        role: "assistant",
        content:
          "Hi — I’m your AI tennis coach. Ask me about your serve, break points, confidence under pressure, patterns, or what to practice next.",
      },
    ];
    setChatMessages(starter);
    setChatError("");
    saveLocalMessages(starter);
  }

  function renderTabButton(key, label, icon) {
    return (
      <button
        className={`tab ${activeTab === key ? "active" : ""}`}
        onClick={() => setActiveTab(key)}
      >
        {icon}
        {label}
      </button>
    );
  }

  return (
    <div className="app-shell">
      <motion.div
        className="hero-grid"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <section className="panel soft">
          <div className="panel-body stack">
            <div className="eyebrow-row">
              <Badge>Tennis Match Tracker</Badge>
              <Badge tone="light">AI Match Coach</Badge>
              <Badge tone="light">
                {cloudMode ? (
                  <>
                    <Wifi size={13} /> Cloud ready
                  </>
                ) : (
                  <>
                    <WifiOff size={13} /> Local only
                  </>
                )}
              </Badge>
            </div>

            <div>
              <h1 className="hero-title">Track your match. Learn from it. Improve faster.</h1>
              <p className="hero-copy">
                Log match stats like double faults and break points won, keep match notes like a notebook,
                review charts over time, and optionally sync everything to Supabase so the same data is
                available on your phone and laptop.
              </p>
            </div>

            <div className="status-box">
              {statusMessage || "Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to sync across devices."}
            </div>
          </div>
        </section>

        <section className="panel dark">
          <div className="panel-header">
            <h2 className="section-title">
              <Trophy size={20} />
              Match Info
            </h2>
            <p className="section-copy">Personalize the session, then save it into your match history.</p>
          </div>

          <div className="panel-body stack">
            <div className="field">
              <label className="label">Match Title</label>
              <input className="input" value={matchTitle} onChange={(e) => setMatchTitle(e.target.value)} />
            </div>

            <div className="field">
              <label className="label">Match Date</label>
              <input className="input" type="date" value={matchDate} onChange={(e) => setMatchDate(e.target.value)} />
            </div>

            <div className="grid-2">
              <div className="field">
                <label className="label">Player</label>
                <input className="input" value={playerName} onChange={(e) => setPlayerName(e.target.value)} />
              </div>
              <div className="field">
                <label className="label">Opponent</label>
                <input className="input" value={opponentName} onChange={(e) => setOpponentName(e.target.value)} />
              </div>
            </div>

            <div className="session-box">
              <div className="small-muted" style={{ color: "rgba(255,255,255,0.72)", textAlign: "left" }}>
                Current session
              </div>
              <div className="session-title">
                {playerName} vs {opponentName}
              </div>
              <div className="small-muted" style={{ color: "rgba(255,255,255,0.72)", textAlign: "left" }}>
                {matchTitle}
              </div>
            </div>

            <div className="button-row">
              <button className="button primary" onClick={saveMatch} disabled={saveState === "saving"}>
                <Save size={16} />
                {saveState === "saving" ? "Saving..." : "Save Match"}
              </button>
              <button className="button secondary" onClick={resetDemo}>
                <RefreshCcw size={16} />
                Reset Demo Data
              </button>
            </div>
          </div>
        </section>
      </motion.div>

      <div className="tabs-row">
        {renderTabButton("stats", "Match Stats", <Target size={16} />)}
        {renderTabButton("notebook", "Notebook", <NotebookPen size={16} />)}
        {renderTabButton("coach", "AI Coach", <Brain size={16} />)}
        {renderTabButton("history", "History & Charts", <History size={16} />)}
      </div>

      {activeTab === "stats" && (
        <>
          <div className="grid-stats">
            {statDefinitions.map((stat) => (
              <StatCard
                key={stat.key}
                label={stat.label}
                hint={stat.hint}
                value={stats[stat.key]}
                onChange={(value) => setStats((prev) => ({ ...prev, [stat.key]: value }))}
              />
            ))}
          </div>

          <div className="grid-3">
            {kpis.map((kpi) => (
              <KpiCard key={kpi.title} {...kpi} />
            ))}
          </div>
        </>
      )}

      {activeTab === "notebook" && (
        <>
          <div className="grid-2">
            <Panel title="Match Details" description="Log the context of the match like a notebook entry.">
              <div className="grid-2">
                <div className="field">
                  <label className="label">Date</label>
                  <input
                    className="input"
                    type="date"
                    value={notes.matchDate}
                    onChange={(e) => {
                      const value = e.target.value;
                      setNotes((prev) => ({ ...prev, matchDate: value }));
                      setMatchDate(value);
                    }}
                  />
                </div>

                <div className="field">
                  <label className="label">Opponent Name</label>
                  <input
                    className="input"
                    value={notes.opponentName}
                    onChange={(e) => {
                      const value = e.target.value;
                      setNotes((prev) => ({ ...prev, opponentName: value }));
                      setOpponentName(value);
                    }}
                  />
                </div>

                <div className="field">
                  <label className="label">Opponent UTR</label>
                  <input
                    className="input"
                    value={notes.opponentUtr}
                    onChange={(e) => setNotes((prev) => ({ ...prev, opponentUtr: e.target.value }))}
                  />
                </div>

                <div className="field">
                  <label className="label">Opponent Ranking</label>
                  <input
                    className="input"
                    value={notes.opponentRanking}
                    onChange={(e) => setNotes((prev) => ({ ...prev, opponentRanking: e.target.value }))}
                  />
                </div>

                <div className="field">
                  <label className="label">Your UTR</label>
                  <input
                    className="input"
                    value={notes.playerUtr}
                    onChange={(e) => setNotes((prev) => ({ ...prev, playerUtr: e.target.value }))}
                  />
                </div>

                <div className="field">
                  <label className="label">Your Ranking</label>
                  <input
                    className="input"
                    value={notes.playerRanking}
                    onChange={(e) => setNotes((prev) => ({ ...prev, playerRanking: e.target.value }))}
                  />
                </div>
              </div>
            </Panel>

            <Panel title="What did you do well?" description="Capture strengths you want to repeat next match.">
              <textarea
                className="textarea"
                value={notes.whatWentWell}
                onChange={(e) => setNotes((prev) => ({ ...prev, whatWentWell: e.target.value }))}
              />
            </Panel>

            <Panel title="What can improve?" description="Be honest and specific about the next areas to work on.">
              <textarea
                className="textarea"
                value={notes.whatToImprove}
                onChange={(e) => setNotes((prev) => ({ ...prev, whatToImprove: e.target.value }))}
              />
            </Panel>
          </div>

          <Panel
            title="Match Reflection"
            icon={<MessageSquare size={18} />}
            description="Use this like a tennis notebook after each match."
          >
            <textarea
              className="textarea"
              style={{ minHeight: 220 }}
              value={notes.matchReflection}
              onChange={(e) => setNotes((prev) => ({ ...prev, matchReflection: e.target.value }))}
            />
          </Panel>
        </>
      )}

      {activeTab === "coach" && (
        <div className="two-col">
          <Panel
            title="AI Coach Chat"
            icon={<Brain size={18} />}
            description="Get a real coaching conversation powered by your stats and notes."
          >
            <div className="stack">
              <div className="summary-box">
                <div className="label">AI summary</div>
                <div style={{ marginTop: 8, lineHeight: 1.6 }}>{analysis.summary}</div>
              </div>

              <div className="notice">
                The chat calls <code>/api/tennis-coach-chat</code>. Keep your OpenAI API key on the server,
                not in the browser. If the backend is not configured yet, the rest of the app still works.
              </div>

              <div className="chat-scroll">
                {chatMessages.map((message, index) => (
                  <div key={`${message.role}-${index}`} className={`bubble ${message.role}`}>
                    {message.content}
                  </div>
                ))}

                {chatLoading && (
                  <div className="bubble assistant" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <Loader2 size={16} className="spin" />
                    Thinking...
                  </div>
                )}
              </div>

              {chatError ? <div className="notice" style={{ background: "#fef3f2", borderColor: "#f1c2bf", color: "#8c1d18" }}>{chatError}</div> : null}

              <textarea
                className="textarea"
                style={{ minHeight: 120 }}
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask about pressure points, serve patterns, return targets, or what to practice this week."
              />

              <div className="button-row">
                <button className="button primary" onClick={sendChat} disabled={chatLoading}>
                  <Send size={16} />
                  Send to AI Coach
                </button>
                <button className="button secondary" onClick={clearChat}>
                  <Trash2 size={16} />
                  Clear Chat
                </button>
              </div>
            </div>
          </Panel>

          <Panel title="Stat Highlights" description="Quick numbers the coach is reacting to" className="soft">
            <div className="stack">
              <div className="kpi">
                <div className="label">1st Serve %</div>
                <div className="big">{analysis.firstServePct}%</div>
              </div>
              <div className="kpi">
                <div className="label">Break Point Conversion</div>
                <div className="big">{analysis.breakConversionPct}%</div>
              </div>
              <div className="kpi">
                <div className="label">Net Success</div>
                <div className="big">{analysis.netPct}%</div>
              </div>
              <div className="kpi">
                <div className="label">Winner / Error Ratio</div>
                <div className="big">{analysis.winnerErrorRatio}</div>
              </div>
            </div>

            <div className="advice-list" style={{ marginTop: 14 }}>
              {analysis.suggestions.map((item, index) => (
                <motion.div
                  key={`${item.area}-${index}`}
                  className="advice-card"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                    <strong>{item.area}</strong>
                    <span className={`pill ${item.level === "High priority" ? "strong" : ""}`}>{item.level}</span>
                  </div>
                  <div className="section-copy" style={{ marginTop: 8, color: "#314341", lineHeight: 1.55 }}>
                    {item.advice}
                  </div>
                </motion.div>
              ))}
            </div>
          </Panel>
        </div>
      )}

      {activeTab === "history" && (
        <>
          <div className="grid-2">
            <MiniBarChart data={chartData} dataKey="playerUtr" label="Your UTR Trend" formatter={(value) => value.toFixed(1)} />
            <MiniBarChart data={chartData} dataKey="firstServePct" label="1st Serve %" formatter={(value) => `${value}%`} />
            <MiniBarChart data={chartData} dataKey="breakConversionPct" label="Break Point Conversion" formatter={(value) => `${value}%`} />
            <MiniBarChart data={chartData} dataKey="doubleFaults" label="Double Faults" />
            <MiniBarChart data={chartData} dataKey="unforcedErrors" label="Unforced Errors" />
          </div>

          <Panel title="Saved Match History" description="Your saved matches sync to Supabase when configured, or stay in local browser storage otherwise.">
            <div className="button-row" style={{ marginBottom: 14 }}>
              <button className="button secondary" onClick={clearHistory}>
                <Trash2 size={16} />
                Clear History
              </button>
            </div>

            {matchHistory.length === 0 ? (
              <div className="chart-empty">No saved matches yet. Enter your match stats and click Save Match.</div>
            ) : (
              <div className="history-list">
                {matchHistory.map((match) => (
                  <div key={match.id} className="history-card">
                    <div className="history-top">
                      <div>
                        <div style={{ fontSize: 20, fontWeight: 900 }}>{match.match_title}</div>
                        <div className="section-copy">
                          {match.player_name} vs {match.opponent_name} • {new Date(match.match_date).toLocaleDateString()}
                        </div>
                      </div>

                      <button className="button ghost" onClick={() => deleteMatch(match.id)}>
                        <Trash2 size={16} />
                      </button>
                    </div>

                    <div className="grid-history-stats" style={{ marginTop: 14 }}>
                      <div className="kpi">
                        <div className="label">Your UTR</div>
                        <div className="big" style={{ fontSize: 28 }}>{match.notes.playerUtr || "—"}</div>
                      </div>
                      <div className="kpi">
                        <div className="label">Your Ranking</div>
                        <div className="big" style={{ fontSize: 28 }}>{match.notes.playerRanking || "—"}</div>
                      </div>
                      <div className="kpi">
                        <div className="label">Opponent UTR</div>
                        <div className="big" style={{ fontSize: 28 }}>{match.notes.opponentUtr || "—"}</div>
                      </div>
                      <div className="kpi">
                        <div className="label">Opponent Ranking</div>
                        <div className="big" style={{ fontSize: 28 }}>{match.notes.opponentRanking || "—"}</div>
                      </div>
                      <div className="kpi">
                        <div className="label">1st Serve %</div>
                        <div className="big" style={{ fontSize: 28 }}>
                          {getPercent(match.stats.firstServeMade, match.stats.firstServeAttempts)}%
                        </div>
                      </div>
                      <div className="kpi">
                        <div className="label">Break Conversion</div>
                        <div className="big" style={{ fontSize: 28 }}>
                          {getPercent(match.stats.breakPointsWon, match.stats.breakPointChances)}%
                        </div>
                      </div>
                      <div className="kpi">
                        <div className="label">Double Faults</div>
                        <div className="big" style={{ fontSize: 28 }}>{match.stats.doubleFaults}</div>
                      </div>
                      <div className="kpi">
                        <div className="label">Winners / Errors</div>
                        <div className="big" style={{ fontSize: 28 }}>
                          {match.stats.winners} / {match.stats.unforcedErrors}
                        </div>
                      </div>
                    </div>

                    <div className="note-box">
                      <strong>Notebook note:</strong> {match.notes.whatToImprove || "No improvement note saved."}
                    </div>

                    <div className="note-box success">
                      <strong>Coach summary:</strong> {match.summary}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </>
      )}

      <div className="footer-note">
        This project is production-leaning: it runs without Supabase or OpenAI configured, falls back safely to
        local storage, and includes a Vercel-ready API route for AI chat.
      </div>
    </div>
  );
}
