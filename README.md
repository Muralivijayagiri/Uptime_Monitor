# Website Uptime Monitor

A full‑stack web application that lets you add, view, and delete monitored websites, with a backend cron job that pings each site every minute and stores uptime/latency logs.

### Key Features
- Add new websites via a simple form (validates URL format)
- List all saved websites and view their status
- View latency charts per website using Recharts
- Delete websites with confirmation
- Automatic health checks every minute via a Node‑cron job
- Persists data in MongoDB Atlas

### Tech Stack
- **Frontend:** React 18, Vite, axios, Recharts
- **Backend:** Node.js, Express, Mongoose
- **Scheduling:** node‑cron
- **Database:** MongoDB Atlas (websites & logs collections)
- **Environment:** dotenv for configuration

### Project Structure
```
backend/
│   server.js      # Express routes (POST /add-website, GET /websites, GET /logs, DELETE /websites/:id)
│   cron.js        # Cron job that pings all websites every minute
│   models.js      # Mongoose schemas for Website & Log
│   .env.example # Environment variable template
frontend/
│   src/
│       App.jsx    # Main React component with forms, lists, and charts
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

## Screenshots

![Home page](./screenshots/home.png)
*Add and manage monitored websites.*

![Website analytics](./screenshots/analytics.png)
*View uptime status history and response-time analytics for a website.*

### Known Limitations
- No authentication – anyone with the URL can add/delete websites.
- Cron job currently runs every minute; adjust the schedule in `cron.js` for different intervals.
- Frontend only supports one chart per site; multiple simultaneous views are not implemented.
