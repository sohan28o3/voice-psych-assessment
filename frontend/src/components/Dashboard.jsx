import React, { useEffect, useMemo, useState } from "react";
import { DASHBOARD_EXPORT_URL, fetchDashboardData } from "../api";
import "../dashboard.css";

const LANGUAGE_FILTERS = [
  ["all", "All languages"],
  ["en", "English"],
  ["hi", "Hindi"],
  ["te", "Telugu"]
];

function formatDate(value) {
  if (!value) return "—";
  const normalized = value.includes("T") ? value : `${value.replace(" ", "T")}Z`;
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(normalized));
}

function MetricCard({ label, value, note, tone }) {
  return (
    <article className={`metric-card metric-${tone}`}>
      <p>{label}</p>
      <strong>{value}</strong>
      <span>{note}</span>
    </article>
  );
}

function BarGroup({ items, total, type }) {
  return (
    <div className="bar-group">
      {items.map((item) => {
        const label = item.name || item.category;
        const percent = total ? Math.round((item.count / total) * 100) : 0;
        return (
          <div className="bar-row" key={label}>
            <div className="bar-label">
              <span>{label}</span>
              <strong>{item.count}</strong>
            </div>
            <div className="bar-track" aria-label={`${label}: ${item.count}`}>
              <span
                className={`bar-value bar-${type}-${(item.code || label).toLowerCase()}`}
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [language, setLanguage] = useState("all");
  const [status, setStatus] = useState("all");
  const [query, setQuery] = useState("");
  const [expandedId, setExpandedId] = useState(null);

  async function loadData() {
    try {
      setLoading(true);
      setError("");
      setData(await fetchDashboardData());
    } catch (loadError) {
      setError(loadError.message || "Could not load dashboard data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const sessions = useMemo(() => {
    if (!data) return [];
    const normalizedQuery = query.trim().toLowerCase();

    return data.sessions.filter((session) => {
      const matchesLanguage = language === "all" || session.language === language;
      const matchesStatus =
        status === "all" || session.status.toLowerCase().replace(" ", "-") === status;
      const matchesQuery =
        !normalizedQuery ||
        String(session.userId).includes(normalizedQuery) ||
        session.languageName.toLowerCase().includes(normalizedQuery);
      return matchesLanguage && matchesStatus && matchesQuery;
    });
  }, [data, language, query, status]);

  if (loading && !data) {
    return <main className="dashboard-state">Loading assessment dashboard…</main>;
  }

  if (error && !data) {
    return (
      <main className="dashboard-state dashboard-error">
        <h1>Dashboard unavailable</h1>
        <p>{error}</p>
        <button type="button" onClick={loadData}>Try again</button>
      </main>
    );
  }

  const { summary } = data;

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <div>
          <a className="eyebrow-link" href="/">← Assessment app</a>
          <p className="dashboard-kicker">PSS-10 • Local data</p>
          <h1>Assessment overview</h1>
          <p className="dashboard-subtitle">
            A live view of sessions recorded in your local SQLite database.
          </p>
        </div>
        <div className="header-actions">
          <button type="button" className="refresh-button" onClick={loadData} disabled={loading}>
            {loading ? "Refreshing…" : "Refresh data"}
          </button>
          <a className="export-button" href={DASHBOARD_EXPORT_URL}>
            Download Excel CSV
          </a>
        </div>
      </header>

      {error && <div className="dashboard-notice">Latest refresh failed: {error}</div>}

      <section className="metric-grid" aria-label="Assessment summary">
        <MetricCard label="Total sessions" value={summary.totalSessions} note="Assessments started" tone="indigo" />
        <MetricCard label="Completed" value={summary.completedSessions} note="All 10 responses saved" tone="green" />
        <MetricCard label="In progress" value={summary.inProgressSessions} note="Fewer than 10 responses" tone="amber" />
        <MetricCard label="Average score" value={summary.averageScore ?? "—"} note="Among complete sessions" tone="blue" />
      </section>

      <section className="insight-grid">
        <article className="panel">
          <div className="panel-heading">
            <div><p className="panel-label">Participation</p><h2>Sessions by language</h2></div>
            <span>{summary.totalSessions} total</span>
          </div>
          <BarGroup items={data.languages} total={summary.totalSessions} type="language" />
        </article>
        <article className="panel">
          <div className="panel-heading">
            <div><p className="panel-label">Completed assessments</p><h2>Stress categories</h2></div>
            <span>{summary.completedSessions} scored</span>
          </div>
          <BarGroup items={data.scoreBands} total={summary.completedSessions} type="score" />
        </article>
      </section>

      <section className="panel sessions-panel">
        <div className="sessions-heading">
          <div><p className="panel-label">Session log</p><h2>Recorded assessments</h2></div>
          <span className="result-count">{sessions.length} shown</span>
        </div>

        <div className="filter-row">
          <label className="search-field">
            <span className="sr-only">Search sessions</span>
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search session ID…" />
          </label>
          <select value={language} onChange={(event) => setLanguage(event.target.value)} aria-label="Filter by language">
            {LANGUAGE_FILTERS.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
          </select>
          <select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter by status">
            <option value="all">All statuses</option>
            <option value="complete">Complete</option>
            <option value="in-progress">In progress</option>
          </select>
        </div>

        <div className="table-wrap">
          <table>
            <thead><tr><th>Session</th><th>Started</th><th>Language</th><th>Progress</th><th>Score</th><th>Category</th><th><span className="sr-only">Details</span></th></tr></thead>
            <tbody>
              {sessions.map((session) => (
                <React.Fragment key={session.userId}>
                  <tr>
                    <td><strong>#{session.userId}</strong></td>
                    <td>{formatDate(session.startedAt)}</td>
                    <td>{session.languageName}</td>
                    <td><span className={`status-pill status-${session.status === "Complete" ? "complete" : "progress"}`}>{session.responseCount}/10</span></td>
                    <td className="score-cell">{session.total ?? "—"}</td>
                    <td>{session.category ? <span className={`risk-pill risk-${session.category.toLowerCase()}`}>{session.category}</span> : "—"}</td>
                    <td><button type="button" className="detail-button" onClick={() => setExpandedId(expandedId === session.userId ? null : session.userId)} aria-expanded={expandedId === session.userId}>{expandedId === session.userId ? "Hide" : "View"}</button></td>
                  </tr>
                  {expandedId === session.userId && (
                    <tr className="detail-row"><td colSpan="7"><div className="answer-grid">
                      {Array.from({ length: 10 }, (_, index) => {
                        const answer = session.answers.find((item) => item.question === index + 1);
                        return <div className="answer-card" key={index + 1}><span>Q{index + 1}</span><strong>{answer?.answer ?? "—"}</strong><p>{answer?.transcript || "No response saved"}</p></div>;
                      })}
                    </div></td></tr>
                  )}
                </React.Fragment>
              ))}
              {!sessions.length && <tr><td colSpan="7" className="empty-row">No sessions match these filters.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <footer className="dashboard-footer">
        Data stays on this computer • Last refreshed {formatDate(data.generatedAt)}
      </footer>
    </main>
  );
}
