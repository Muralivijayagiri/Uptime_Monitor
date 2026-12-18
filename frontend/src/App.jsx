import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import "./App.css";

const TIME_RANGES = ["Last 24h", "7d", "30d", "All"];

const RANGE_LENGTHS = {
  "Last 24h": 24 * 60 * 60 * 1000,
  "7d": 7 * 24 * 60 * 60 * 1000,
  "30d": 30 * 24 * 60 * 60 * 1000,
};

function App() {

  const [websites, setWebsites] = useState([]);
  const [logs, setLogs] = useState([]);
  const [selectedSite, setSelectedSite] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [timeRange, setTimeRange] = useState("All");

  // Load websites and logs once when the page opens
  useEffect(function () {
    let cancelled = false;

    async function fetchWebsites() {
      try {
        const res = await fetch("http://localhost:5000/websites");
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (!cancelled) setWebsites(data);
      } catch (error) {
        console.error("Failed to load websites:", error);
        if (!cancelled) setLoadError("Could not reach the backend server.");
      }
    }

    async function fetchLogs() {
      try {
        const res = await fetch("http://localhost:5000/logs");
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (!cancelled) setLogs(data);
      } catch (error) {
        console.error("Failed to load logs:", error);
        if (!cancelled) setLoadError("Could not reach the backend server.");
      }
    }

    fetchWebsites();
    fetchLogs();

    return function () {
      cancelled = true;
    };
  }, []);

  async function addWebsite(event) {
    event.preventDefault();

    const formValues = Object.fromEntries(new FormData(event.target));

    try {
      const response = await axios.post("http://localhost:5000/add-website", formValues);

      setWebsites([...websites, response.data.website]);

      event.target.reset();
      setLoadError(null);
    } catch (error) {
      console.error("Failed to add website:", error);
      alert(error.response?.data?.message || "Failed to add website");
    }
  }

  async function handleDelete(id) {
    try {
      await axios.delete("http://localhost:5000/websites/" + id);

      setWebsites(websites.filter(function (site) {
        return site._id !== id;
      }));
    } catch (error) {
      console.error("Failed to delete website:", error);
      alert(error.response?.data?.message || "Failed to delete website");
    }
  }

  // Convert this website's logs to milliseconds and sort oldest to newest.
  const siteLogs = useMemo(() => {
    if (!selectedSite) return [];

    return (logs || [])
      .filter((log) => log.website_url === selectedSite.url)
      .map((log) => {
        const timestamp = new Date(log.timestamp);

        return {
          ...log,
          timestampMs: timestamp.getTime(),
          timeLabel: timestamp.toLocaleString(),
          latencyMs: Number.parseFloat(log.latency) * 1000,
        };
      })
      .sort((firstLog, secondLog) => firstLog.timestampMs - secondLog.timestampMs);
  }, [logs, selectedSite]);

  // Keep only logs inside the selected time range.
  const filteredLogs = useMemo(() => {
    if (timeRange === "All") return siteLogs;

    const oldestTime = Date.now() - RANGE_LENGTHS[timeRange];
    return siteLogs.filter((log) => log.timestampMs >= oldestTime);
  }, [siteLogs, timeRange]);

  const summary = useMemo(() => {
    const totalChecks = filteredLogs.length;
    const upChecks = filteredLogs.filter((log) => log.status === "UP").length;
    const latestLog = totalChecks > 0 ? filteredLogs[totalChecks - 1] : null;

    const totalLatency = filteredLogs.reduce((total, log) => {
      return total + (Number.isFinite(log.latencyMs) ? log.latencyMs : 0);
    }, 0);

    return {
      latestLog,
      uptime: totalChecks > 0 ? `${((upChecks / totalChecks) * 100).toFixed(2)}%` : "—",
      averageLatency: totalChecks > 0 ? Math.round(totalLatency / totalChecks) : null,
    };
  }, [filteredLogs]);

  // Show each check for normal-sized histories; group very busy hours together.
  const heartbeatBars = useMemo(() => {
    if (filteredLogs.length <= 100) {
      return filteredLogs.map((log) => ({
        key: log._id,
        statusState: log.status === "UP" ? "up" : "down",
        title: `${log.timeLabel} | ${log.status} | ${log.latency}`,
      }));
    }

    const hourlyBuckets = new Map();

    filteredLogs.forEach((log) => {
      const hour = new Date(log.timestampMs);
      hour.setMinutes(0, 0, 0);
      const hourKey = hour.getTime();

      if (!hourlyBuckets.has(hourKey)) {
        hourlyBuckets.set(hourKey, { key: hourKey, checks: [], upCount: 0 });
      }

      const bucket = hourlyBuckets.get(hourKey);
      bucket.checks.push(log);
      if (log.status === "UP") bucket.upCount += 1;
    });

    return Array.from(hourlyBuckets.values()).map((bucket) => {
      let statusState = "degraded";
      if (bucket.upCount === 0) statusState = "down";
      if (bucket.upCount === bucket.checks.length) statusState = "up";

      const title = bucket.checks
        .map((log) => `${log.timeLabel} | ${log.status} | ${log.latency}`)
        .join("\n");

      return { key: bucket.key, statusState, title };
    });
  }, [filteredLogs]);

  // If a website was clicked, show its uptime and response-time dashboard.
  if (selectedSite) {
    const currentStatus = summary.latestLog?.status;
    const statusLabel = currentStatus === "UP" ? "Operational" : currentStatus === "DOWN" ? "Down" : "No data";
    const statusClass = currentStatus === "UP" ? "is-up" : currentStatus === "DOWN" ? "is-down" : "is-empty";

    return (
      <div className="container detail-dashboard">
        <button className="back-btn" onClick={() => setSelectedSite(null)}>Back</button>

        <section className="summary-card">
          <div className="detail-heading">
            <div>
              <h1>{selectedSite.name}</h1>
              <p>{selectedSite.url}</p>
            </div>
            <div className="status-summary">
              <span className="status-label">Current status</span>
              <span className={`status-pill ${statusClass}`}>{statusLabel}</span>
            </div>
          </div>

          <div className="summary-stats">
            <div className="summary-stat">
              <span>Uptime</span>
              <strong>{summary.uptime}</strong>
            </div>
            <div className="summary-stat">
              <span>Avg Response Time</span>
              <strong>{summary.averageLatency === null ? "—" : `${summary.averageLatency} ms`}</strong>
            </div>
            <div className="summary-stat">
              <span>Checks</span>
              <strong>{filteredLogs.length}</strong>
            </div>
          </div>
        </section>

        <div className="time-range-row">
          <span>Time range</span>
          <div className="time-range-buttons">
            {TIME_RANGES.map((range) => (
              <button
                key={range}
                type="button"
                className={timeRange === range ? "range-button active" : "range-button"}
                onClick={() => setTimeRange(range)}
              >
                {range}
              </button>
            ))}
          </div>
        </div>

        <section className="chart-card">
          <div className="chart-heading">
            <h2>Uptime History</h2>
            <span>{filteredLogs.length} checks</span>
          </div>

          {heartbeatBars.length === 0 ? (
            <p className="chart-empty">No checks in this time range.</p>
          ) : (
            <div className="heartbeat-bars" aria-label="Website uptime history">
              {heartbeatBars.map((bar) => (
                <div
                  key={bar.key}
                  className={`heartbeat-bar ${bar.statusState}`}
                  title={bar.title}
                />
              ))}
            </div>
          )}

          <div className="heartbeat-legend">
            <span className="legend-item"><i className="legend-mark up" />Up</span>
            <span className="legend-item"><i className="legend-mark degraded" />Degraded</span>
            <span className="legend-item"><i className="legend-mark down" />Down</span>
          </div>
        </section>

        <section className="chart-card">
          <div className="chart-heading">
            <h2>Response Time</h2>
            <span>Milliseconds</span>
          </div>

          {filteredLogs.length === 0 ? (
            <p className="chart-empty">No response-time data in this time range.</p>
          ) : (
            <div className="latency-chart">
              <ResponsiveContainer width="100%" height={250}>
                <AreaChart
                  data={filteredLogs}
                  margin={{ top: 8, right: 12, bottom: 8, left: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="timeLabel" tick={false} tickLine={false} label="Time" />
                  <YAxis
                    width={72}
                    tickFormatter={(value) => `${Math.round(Number(value))} ms`}
                  />
                  <Tooltip
                    labelFormatter={(time) => `Time: ${time}`}
                    formatter={(value) => [`${Number(value).toFixed(0)} ms`, "Response time"]}
                  />
                  <Area
                    type="monotone"
                    dataKey="latencyMs"
                    stroke="#2563eb"
                    fill="#93c5fd"
                    fillOpacity={0.3}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>
    );
  }

  // 2. Display form and list of websites
  return (
    <div className="container">
      <h1>Uptime Monitor</h1>

      {loadError && (
        <p className="error" style={{ color: "red", marginBottom: "1rem" }}>
          {loadError}
        </p>
      )}

      <form className="add-form" onSubmit={addWebsite}>
        <input type="text" name="name" placeholder="Website Name" required />
        <input type="url" name="url" placeholder="https://google.com" required />
        <button type="submit">Add</button>
      </form>

      <h2>Monitored Websites</h2>

      {websites.length === 0 ? (<p className="empty">No websites added yet.</p>) : (
        <ul className="website-list">
          {[...websites].reverse().map(function (site) {
            return (
              <li key={site._id} className="website-item">
                <div
                  className="website-info"
                  onClick={() => {
                    setTimeRange("All");
                    setSelectedSite(site);
                  }}
                >
                  <strong>{site.name}</strong>
                  <p>{site.url}</p>
                </div>
                <button className="delete-btn" onClick={function () { handleDelete(site._id); }}>
                  Delete
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default App;
