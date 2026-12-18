# Website Uptime Monitor

A full‑stack web application that lets you add, view, and delete monitored websites, with a backend cron job that pings each site every minute and stores uptime/latency logs.

### Key Features
- Add new websites via a simple form (validates URL format)  
- List all saved websites and view their status  
- View latency charts per website using Recharts  
- Delete websites
- Automatic health checks every minute via a Node‑cron job  
- Persists data in MongoDB Atlas  

### Tech Stack
- **Frontend:** React 18, Vite, axios, Recharts  
- **Backend:** Node.js, Express, Mongoose  
- **Scheduling:** node‑cron  
- **Database:** MongoDB Atlas (websites & logs collections)  
- **Environment:** dotenv for configuration  

### Project Structure

```text
Uptime_Monitor/
├── backend/
│   ├── .env.example        # Environment variable template
│   ├── cron.js             # Cron job that pings all websites every minute
│   ├── models.js           # Mongoose schemas for Website & Log
│   └── server.js           # Express routes (POST /add-website, GET /websites, GET /logs, DELETE /websites/:id)
├── frontend/
│   └── src/
│       ├── components/
│       │   ├── SiteGraphs.css      # Styling for uptime and latency charts
│       │   └── SiteGraphs.jsx      # Recharts component for rendering per-site latency graphs
│       ├── pages/
│       │   ├── AnalyticsPage.css   # Styling for the analytics dashboard view
│       │   └── AnalyticsPage.jsx   # Page view displaying detailed logs and site analytics
│       └── App.jsx                 # Main React component with forms, lists, and navigation
├── screenshots/
│   ├── analytics.png       # Screenshot of the uptime/latency analytics view
│   └── home.png            # Screenshot of the main website monitoring dashboard
├── .gitignore              # Specifies intentionally untracked files to ignore
└── README.md               # Project documentation and setup instructions
```


### Database Schema
**`websites` collection**
```json
{
  name:          String,   // user‑supplied name
  url:           String,   // validated URL
  createdAt:     Date
}
```

**`logs` collection**
```json
{
  website_url:   String,   // reference to the monitored site
  status:        String,   // "UP" or "DOWN"
  latency:       String,   // e.g. "0.45 sec"
  timestamp:     Date
}
```

### Local Setup & Run Instructions
1. **Clone the repo** and `cd` into the project root.  
2. **Install dependencies**  
   ```bash
   cd backend && npm install
   cd ../frontend && npm install
   ```
3. **Create `backend/.env`** from `backend/.env.example` and set:  
   - `PORT=5000` (or your preferred port)  
   - `MONGO_URI=your_mongodb_atlas_connection_string`  
4. **Start the backend server**  
   ```bash
   cd backend
   node server.js
   ```
5. **Start the cron monitor** (runs in a separate terminal)  
   ```bash
   node cron.js
   ```
6. **Start the frontend dev server**  
   ```bash
   cd frontend
   npm run dev
   ```
7. Open `http://localhost:5173` (Vite default) in your browser.

### Screenshots

![Dashboard](./screenshots/home.png)  
_Overview of websites and quick actions_

![Logs](./screenshots/analytics.png)  
_Recent uptime/latency logs per site_


## AI Development Experience (Code0 & Codex)

I built the core backend and frontend myself and ran the **Code0 VS Code extension** (`frigga.code0`) to audit the project for bugs. I also used **Codex** to generate the analytics view:
* `frontend/src/pages/AnalyticsPage.jsx`
* `frontend/src/pages/AnalyticsPage.css`
* `frontend/src/components/SiteGraphs.jsx`
* `frontend/src/components/SiteGraphs.css`

Here is what Code0 caught and how I fixed and verified each issue:

### 1. Backend Error Handling & Status Codes (`backend/server.js`)
* **Issue:** The API routes (`POST /add-website`, `GET /websites`, `GET /logs`, `DELETE /websites/:id`) lacked `try/catch` blocks, and `DELETE` returned `200` even when an ID didn't exist.
* **Fix & Verification:** Wrapped all routes in `try/catch` to return `500` on server errors, updated `DELETE` to return `404` for missing IDs, and tested with non-existent IDs to confirm the status codes.

### 2. Frontend Request Error Handling (`frontend/src/App.jsx`)
* **Issue:** API helpers (`fetchWebsites`, `fetchLogs`, `addWebsite`, `handleDelete`) parsed failed responses blindly, leaving the UI blank on errors.
* **Fix & Verification:** Added `res.ok` and `error.response?.data` checks to display a red error banner when requests fail. Verified by stopping the backend and triggering each action.

### 3. Request Timeouts & URL Guards (`backend/cron.js`)
* **Issue:** `fetch(url)` inside `checkAllWebsites` had no timeout and didn't filter out empty or invalid database URLs.
* **Fix & Verification:** Added an `AbortController` with a 5-second timeout and skipped invalid URLs with a warning. Tested against slow and invalid entries to ensure the cron loop kept moving.

### 4. Empty-State & Chart Guards
* **Issue:** `LineChart` could receive `undefined` when `logs` was empty, and the UI lacked clear messages when the database had no records.
* **Fix & Verification:** Added guards around the chart input and created empty-state messages so the page stays readable before logs arrive. Tested with an empty database and a newly added website.

### 5. URL Validation (`POST /add-website` in `backend/server.js`)
* **Issue:** Malformed strings like `"not a url"` were accepted and saved, breaking `cron.js` later.
* **Fix & Verification:** Validated inputs using `new URL(websiteUrl)` inside a `try/catch` block to return HTTP `400` (`Invalid website URL format`). Confirmed by sending `"not a url"` and checking that MongoDB Atlas rejected it.
