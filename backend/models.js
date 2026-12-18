import mongoose from "mongoose";

// 1. Schema for the 'websites' collection
const websiteSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  url: {
    type: String,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// 2. Schema for the 'logs' collection
const logSchema = new mongoose.Schema({
  website_url: {
    type: String,
    required: true
  },
  status: {
    type: String,
    required: true
  },
  latency: {
    type: String,
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
});

// Export both models using modern syntax
export const Website = mongoose.model("Website", websiteSchema);
export const Log = mongoose.model("Log", logSchema);
