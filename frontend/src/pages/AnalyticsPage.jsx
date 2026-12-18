import { useEffect, useMemo, useState } from "react";
import SiteGraphs from "../components/SiteGraphs";
import "./AnalyticsPage.css";
import { API_BASE } from "../config/api";

const TIME_RANGES = ["Last 24h", "7d", "30d", "All"];

const RANGE_LENGTHS = {
  "Last 24h": 24 * 60 * 60 * 1000,
  "7d": 7 * 24 * 60 * 60 * 1000,
  "30d": 30 * 24 * 60 * 60 * 1000,
};

function AnalyticsPage({ selectedSite, onBack }) {
  const [timeRange, setTimeRange] = useState("All");
  const [logs, setLogs] = useState([]);
  const [logError, setLogError] = useState(null);

  // Load this website's logs now and refresh them every 30 seconds.
  useEffect(() => {
    let cancelled = false;
    const query = new URLSearchParams({ website_url: selectedSite.url });

    async function fetchSiteLogs() {
      try {
        const response = await fetch(`${API_BASE}/logs?${query.toString()}`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const data = await response.json();
        if (!cancelled) {
          setLogs(data);
          setLogError(null);
        }
      } catch (error) {
        console.error("Failed to load website logs:", error);
        if (!cancelled) setLogError("Could not refresh this website's checks.");
      }
    }

    fetchSiteLogs();
    const refreshInterval = setInterval(fetchSiteLogs, 30_000);

    return () => {
      cancelled = true;
      clearInterval(refreshInterval);
    };
  }, [selectedSite.url]);

  // Keep this website's logs, convert latency to milliseconds, and sort by time.
  const siteLogs = useMemo(() => {
    return logs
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

  // Filter this website's logs by the selected time range.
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

  // Show individual checks for small histories and hourly groups for larger ones.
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

  const currentStatus = summary.latestLog?.status;
  const statusLabel = currentStatus === "UP" ? "Operational" : currentStatus === "DOWN" ? "Down" : "No data";
  const statusClass = currentStatus === "UP" ? "is-up" : currentStatus === "DOWN" ? "is-down" : "is-empty";

  return (
    <main className="container detail-dashboard">
      <button className="back-btn" onClick={onBack}>Back</button>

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

      {logError && <p className="analytics-error">{logError}</p>}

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

      <SiteGraphs graphData={{ heartbeatBars, filteredLogs }} />
    </main>
  );
}

export default AnalyticsPage;
