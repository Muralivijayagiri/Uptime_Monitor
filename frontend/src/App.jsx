import { useEffect, useState } from "react";
import axios from "axios";
import { API_BASE } from "./config/api";
import AnalyticsPage from "./pages/AnalyticsPage";
import "./App.css";

function App() {
  const [websites, setWebsites] = useState([]);
  const [selectedSite, setSelectedSite] = useState(null);
  const [loadError, setLoadError] = useState(null);

  // Load websites and logs once when the page opens.
  useEffect(function () {
    let cancelled = false;

    async function fetchWebsites() {
      try {
        const response = await fetch(`${API_BASE}/websites`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const data = await response.json();
        if (!cancelled) setWebsites(data);
      } catch (error) {
        console.error("Failed to load websites:", error);
        if (!cancelled) setLoadError("Could not reach the backend server.");
      }
    }

    fetchWebsites();

    return function () {
      cancelled = true;
    };
  }, []);

  async function addWebsite(event) {
    event.preventDefault();

    const formValues = Object.fromEntries(new FormData(event.target));

    try {
      const response = await axios.post(`${API_BASE}/add-website`, formValues);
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
      await axios.delete(`${API_BASE}/websites/` + id);
      setWebsites(websites.filter((site) => site._id !== id));
    } catch (error) {
      console.error("Failed to delete website:", error);
      alert(error.response?.data?.message || "Failed to delete website");
    }
  }

  // Show the selected website's analytics page.
  if (selectedSite) {
    return (
      <AnalyticsPage
        selectedSite={selectedSite}
        onBack={() => setSelectedSite(null)}
      />
    );
  }

  return (
    <div className="container">
      <h1>Website Monitor</h1>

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

      {websites.length === 0 ? (
        <p className="empty">No websites added yet.</p>
      ) : (
        <ul className="website-list">
          {[...websites].reverse().map((site) => (
            <li key={site._id} className="website-item">
              <div className="website-info" onClick={() => setSelectedSite(site)}>
                <strong>{site.name}</strong>
                <p>{site.url}</p>
              </div>
              <button className="delete-btn" onClick={() => handleDelete(site._id)}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default App;
