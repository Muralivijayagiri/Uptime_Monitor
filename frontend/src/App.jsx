import { useState, useEffect } from "react";
import axios from "axios";
import { LineChart, Line, XAxis, YAxis, Tooltip } from "recharts";
import "./App.css";

function App() {

  const [websites, setWebsites] = useState([]);
  const [logs, setLogs] = useState([]);
  const [selectedSite, setSelectedSite] = useState(null);
  const [loadError, setLoadError] = useState(null);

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

  // 1. If a website was clicked, show its chart
  if (selectedSite) {
    const chartData = (logs || [])
      .filter((log) => log.website_url === selectedSite.url)
      .reverse()
      .map((log) => ({
        time: new Date(log.timestamp).toLocaleTimeString(),
        latency: parseFloat(log.latency)
      }));

    return (
      <div className="container">
        <button className="back-btn" onClick={() => setSelectedSite(null)}>Back</button>
        <h1>{selectedSite.name}</h1>
        <p>{selectedSite.url}</p>
        <LineChart width={550} height={250} data={chartData}>
          <XAxis dataKey="time" tick={false} tickLine={false} label="Time" />
          <YAxis
            label={{
              value: "Latency (seconds)",
              angle: -90,
              position: "insideLeft",
              textAnchor: "middle",
            }}
            tickFormatter={(value) => Number(value).toFixed(2)}
          />
          <Tooltip
            labelFormatter={(time) => `Time: ${time}`}
            formatter={(value) => [`${Number(value).toFixed(2)} sec`, "Latency"]}
          />
          <Line dataKey="latency" stroke="#2563eb" />
        </LineChart>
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
              <li className="website-item">
                <div className="website-info" onClick={() => setSelectedSite(site)}>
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
