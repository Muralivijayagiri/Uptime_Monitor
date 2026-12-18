import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import { Website, Log } from "./models.js";

const app = express();

// 1. Connect to MongoDB and start the server
async function startServer() {
  const mongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/uptime_monitor";
  await mongoose.connect(mongoUri);
  console.log("Server connected to MongoDB using Mongoose!");

  app.listen(5000, function () {
    console.log("Website Monitor is running on http://localhost:5000");
  });
}

// 2. Basic middleware
app.use(cors());
app.use(express.json());

// 3. Route to save a new website from the frontend
app.post("/add-website", async function (request, response) {
  try {
    const websiteName = request.body.name;
    const websiteUrl = request.body.url;

    if (!websiteUrl) {
      return response.status(400).json({ message: "Website URL is required" });
    }

    // Reject bad URLs outright
    try {
      new URL(websiteUrl);
    } catch (error) {
      return response.status(400).json({ message: "Invalid website URL format" });
    }

    const newWebsite = new Website({
      name: websiteName,
      url: websiteUrl
    });

    await newWebsite.save();
    console.log("Saved new website:", newWebsite);

    response.status(201).json({
      message: "Website saved successfully!",
      website: newWebsite
    });
  } catch (error) {
    console.error("Error saving website:", error);
    response.status(500).json({ message: "Server error" });
  }
});

// 4. Route to send all saved websites to the frontend
app.get("/websites", async function (request, response) {
  try {
    const allWebsites = await Website.find({});
    response.json(allWebsites);
  } catch (error) {
    console.error("Error fetching websites:", error);
    response.status(500).json({ message: "Server error" });
  }
});

// 5. Route to send the latest 50 logs to the frontend
app.get("/logs", async function (request, response) {
  try {
    const websiteUrl = request.query.website_url;
    const filter = websiteUrl ? { website_url: websiteUrl } : {};
    const logsQuery = Log.find(filter).sort({ timestamp: -1 });

    // Keep the regular logs page small, but return all logs for one website.
    if (!websiteUrl) logsQuery.limit(50);

    const recentLogs = await logsQuery;
    response.json(recentLogs);
  } catch (error) {
    console.error("Error fetching logs:", error);
    response.status(500).json({ message: "Server error" });
  }
});

// 6. Route to delete a website by its ID
app.delete("/websites/:id", async function (request, response) {
  try {
    const deletedWebsite = await Website.findByIdAndDelete(request.params.id);
    if (!deletedWebsite) {
      return response.status(404).json({ message: "Website not found" });
    }
    await Log.deleteMany({ website_url: deletedWebsite.url });
    response.json({ message: "Website deleted" });
  } catch (error) {
    console.error("Error deleting website:", error);
    response.status(500).json({ message: "Server error" });
  }
});

// Friendly health response when opening the root backend URL in a browser
app.get("/", (req, res) => {
  res.json({
    status: "🟢 Healthy",
    intro: "👋 Hi there! The monitor is up and running.",
    what_i_do: "⏱️ Checking your websites on schedule and saving logs to MongoDB.",
    punchline: "🚀 Everything looks good from here!",
    endpoints: ["/websites", "/logs"],
  });
});


startServer();
