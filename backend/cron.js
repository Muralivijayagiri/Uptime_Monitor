import dotenv from "dotenv";
dotenv.config();

import cron from "node-cron";
import mongoose from "mongoose";
import { Website, Log } from "./models.js";

async function startMonitor() {
  try {
    const mongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/uptime_monitor";
    await mongoose.connect(mongoUri);
    console.log("Cron job connected to MongoDB using Mongoose!");

    // Run once immediately after connecting
    await checkAllWebsites();

    // Schedule it to run automatically every 1 minute
    cron.schedule("* * * * *", function () {
      checkAllWebsites();
    });
  } catch (error) {
    console.error("Failed to connect to MongoDB:", error.message);
  }
}

// Define the worker function that checks every website
async function checkAllWebsites() {
  const allWebsites = await Website.find({});

  for (let i = 0; i < allWebsites.length; i = i + 1) {
    const currentWebsite = allWebsites[i];
    const url = currentWebsite.url;

    // Skip invalid URLs
    if (!url) {
      console.warn("Skipping website with empty URL:", currentWebsite._id);
      continue;
    }

    const startTime = Date.now();
    let status = "DOWN";

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000); // 5-second timeout

      const response = await fetch(url, { signal: controller.signal });

      clearTimeout(timeout);

      if (response.ok === true) {
        status = "UP";
      } else {
        status = "DOWN";
      }
    } catch (error) {
      // Network error, timeout, or any fetch failure
      status = "DOWN";
    }

    const endTime = Date.now();
    const totalMilliseconds = endTime - startTime;
    const totalSeconds = (totalMilliseconds / 1000).toFixed(2);
    const latencyText = totalSeconds + " sec";

    const newLog = new Log({
      website_url: url,
      status: status,
      latency: latencyText
    });

    await newLog.save();
    console.log("Saved log:", newLog);
  }
}

// Start the application
startMonitor();