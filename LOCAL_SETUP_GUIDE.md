# Local Setup Guide - Bhagavad Gita Life Guide (భగవద్గీత జీవన మార్గదర్శి)

This guide provides step-by-step instructions to download, install, configure, and run this application locally on your computer (Windows, macOS, or Linux).

---

## 📋 Prerequisites

Before running the project locally, ensure you have the following installed on your machine:

1. **Node.js** (v18.0.0 or higher recommended)
   - Download Node.js from: [https://nodejs.org/](https://nodejs.org/)
   - Verify installation in terminal:
     ```bash
     node -v
     npm -v
     ```

2. **Google Gemini API Key** (Optional, but recommended for live AI counselor & dynamic verse generation)
   - Get a free API Key from Google AI Studio: [https://aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)

---

## 🚀 Step-by-Step Installation & Running Guide

### Step 1: Download & Extract Code
- Download the project ZIP file from AI Studio / GitHub export.
- Extract the ZIP file into a folder on your computer (e.g., `C:\Projects\bhagavad-gita` or `~/Projects/bhagavad-gita`).

### Step 2: Open Terminal in Project Folder
Open your terminal (Command Prompt, PowerShell, Git Bash, or Terminal on Mac/Linux) and navigate into the project directory:

```bash
cd /path/to/extracted-folder
```

---

### Step 3: Install Dependencies
Run the following command to install all required Node modules and packages:

```bash
npm install
```

---

### Step 4: Set Up Environment Variables
Create a file named `.env` in the root folder of the project (at the same level as `package.json`):

1. Copy the contents of `.env.example` into a new file called `.env`:
   - On Mac/Linux:
     ```bash
     cp .env.example .env
     ```
   - On Windows (PowerShell):
     ```powershell
     Copy-Item .env.example .env
     ```

2. Open the `.env` file in any text editor (VS Code, Notepad, etc.) and add your Gemini API Key:

```env
GEMINI_API_KEY=your_gemini_api_key_here
```

*(Note: If no API key is provided, the application automatically uses the built-in 700-verse Master Bhagavad Gita dataset and local offline storage).*

---

### Step 5: Start Development Server
To launch the full-stack app (Express Backend + React Frontend + Vite):

```bash
npm run dev
```

You will see output similar to:
```text
Server running on http://localhost:3000
```

---

### Step 6: Open Application in Browser
Open your Web Browser (Chrome, Edge, Safari, Firefox) and go to:

👉 **[http://localhost:3000](http://localhost:3000)**

The Bhagavad Gita app will open with all 18 Chapters, 700 Verses, Life Counselor AI, Telugu & English translations, search filters, and audio features working locally!

---

## 🛠️ Production Build & Run (Optional)

If you want to test the production build locally:

1. **Build the application**:
   ```bash
   npm run build
   ```

2. **Start the production server**:
   ```bash
   npm start
   ```

3. Open **[http://localhost:3000](http://localhost:3000)** in your browser.

---

## 📂 Project Structure & Local Storage

- **Local Verse Database**: Stores verses in `data/verses_db.json`. When you run the app locally, generated verses and database updates are saved locally to this file.
- **`server.ts`**: Express server handling API endpoints (`/api/verses`, `/api/ai-counselor`, `/api/verses/sync`).
- **`src/`**: React frontend components, translations, and UI screens.
- **`public/`**: Web manifest (`manifest.json`), service worker (`sw.js`), and app icon (`icon.svg`) for PWA mobile installation.

---

## ⚡ Summary of Commands

| Action | Command |
| :--- | :--- |
| **Install dependencies** | `npm install` |
| **Run in development mode** | `npm run dev` |
| **Build for production** | `npm run build` |
| **Run production build** | `npm start` |

---

Enjoy using **Bhagavad Gita Life Guide - భగవద్గీత జీవన మార్గదర్శి** on your local computer! 🪷
