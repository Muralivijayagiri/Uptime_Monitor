import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import "./SiteGraphs.css";

// App.jsx prepares the data; this component only draws the two graphs.
function SiteGraphs({ graphData }) {
  const { heartbeatBars, filteredLogs } = graphData;

  return (
    <>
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
    </>
  );
}

export default SiteGraphs;
