# BiliDigest - Personal Bilibili Recommender Service

A production-style personal Bilibili video recommender service that fetches, ranks, and digests videos based on your preferences.

## Features
- **Automated Fetching:** Daily scheduled fetches from Bilibili.
- **Smart Ranking:** Scoring based on creators, keywords, tags, recency, and popularity.
- **Exclusion Rules:** Filter out unwanted creators or negative keywords.
- **Daily Digests:** Generates beautiful Markdown digests and stores them locally.
- **Web Dashboard:** Manage preferences and view recommendations via a modern React UI.
- **CLI Support:** Run manual fetches or view digests from the terminal.

## Setup

1. **Install Dependencies:**
   ```bash
   npm install
   ```

2. **Start the Service:**
   ```bash
   npm run dev
   ```
   The web dashboard will be available at `http://localhost:3000`.

## CLI Usage

- **Run manual fetch:**
  ```bash
  npm run cli -- run
  ```
- **Initialize default config:**
  ```bash
  npm run cli -- init-config
  ```
- **View latest digest:**
  ```bash
  npm run cli -- digest
  ```

## Project Structure
- `server/`: Backend logic (Express, SQLite, Cron, Fetchers).
- `src/`: Frontend dashboard (React, Tailwind, Motion).
- `data/`: Local database and markdown digests.

## Configuration
Preferences are stored in a local SQLite database and can be managed via the Settings tab in the web dashboard.
- **Tags:** Favorite Bilibili tags.
- **Creators:** Favorite uploaders.
- **Keywords:** Positive keywords for title/description matching.
- **Negative Keywords:** Content to avoid.
- **Excluded Creators:** Uploaders to ignore.
- **Fetch Time:** Daily time to run the automated fetch.
