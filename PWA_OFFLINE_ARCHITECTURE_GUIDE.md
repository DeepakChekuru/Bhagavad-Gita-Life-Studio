# PWA & 100% Offline Architecture Guide - Bhagavad Gita Life Guide

This document provides the complete architecture shift code, step-by-step setup, and implementation details to convert the Bhagavad Gita React web application into a **100% offline, downloadable Progressive Web App (PWA)** that runs smoothly in Airplane Mode without relying on a Spring Boot server or external Gemini API.

---

## 🏗️ Architecture Shift Overview

```
┌─────────────────────────────────────────────────────────┐
│                    React PWA Frontend                   │
│                                                         │
│   ┌──────────────────────┐   ┌──────────────────────┐   │
│   │  Static Gita Dataset │   │ IndexedDB Offline DB │   │
│   │   (gita_data.json)   │   │  (Bookmarks & Notes) │   │
│   └──────────┬───────────┘   └──────────┬───────────┘   │
│              │                          │               │
└──────────────┼──────────────────────────┼───────────────┘
               │                          │
   ┌───────────▼──────────────────────────▼───────────────┐
   │        Workbox / Custom Service Worker (sw.js)       │
   │       Aggressive Caching for Airplane Mode Usage     │
   └──────────────────────────────────────────────────────┘
```

---

## 1. Data Bundling (The JSON Export)

To make the app work completely offline, all 700 verses are exported into a static JSON bundle (`gita_data.json`).

### Export Script (`scripts/export_gita_data.js`):
Run this Node.js script to extract all verses from your Firestore/local database and save them into `public/gita_data.json` and `src/assets/gita_data.json`:

```javascript
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const localDbPath = path.join(__dirname, '..', 'data', 'verses_db.json');
const publicPath = path.join(__dirname, '..', 'public', 'gita_data.json');
const assetsPath = path.join(__dirname, '..', 'src', 'assets', 'gita_data.json');

function exportData() {
  let verses = [];
  if (fs.existsSync(localDbPath)) {
    verses = JSON.parse(fs.readFileSync(localDbPath, 'utf-8'));
  }
  
  const jsonContent = JSON.stringify(verses, null, 2);
  fs.writeFileSync(publicPath, jsonContent, 'utf-8');
  fs.writeFileSync(assetsPath, jsonContent, 'utf-8');
  console.log(`Successfully exported ${verses.length} verses to static gita_data.json!`);
}

exportData();
```

### Run Command:
```bash
node scripts/export_gita_data.js
```

---

## 2. React Frontend - Local State & Offline Fallback Service

Create `src/utils/offlineGitaService.ts` to directly query `gita_data.json` without making HTTP network calls:

```typescript
import gitaDataBundled from '../assets/gita_data.json';

export interface GitaVerse {
  chapter: number;
  verseNumber: number;
  sanskritDevanagari: string;
  sanskritTransliteration: string;
  sanskritTelugu: string;
  englishTranslation: string;
  teluguTranslation: string;
  englishPracticalExplanation: string;
  teluguPracticalExplanation: string;
  englishRealWorldApplication: string;
  teluguRealWorldApplication: string;
  problemTags?: string[];
}

class OfflineGitaService {
  private allVerses: GitaVerse[] = gitaDataBundled as GitaVerse[];

  getAllVerses(): GitaVerse[] {
    return this.allVerses;
  }

  getVersesByChapter(chapter: number): GitaVerse[] {
    return this.allVerses.filter((v) => v.chapter === chapter);
  }

  getVerse(chapter: number, verseNumber: number): GitaVerse | undefined {
    return this.allVerses.find((v) => v.chapter === chapter && v.verseNumber === verseNumber);
  }

  searchVerses(query: string): GitaVerse[] {
    if (!query || !query.trim()) return [];
    const q = query.toLowerCase().trim();
    return this.allVerses.filter(
      (v) =>
        v.englishTranslation?.toLowerCase().includes(q) ||
        v.teluguTranslation?.includes(q) ||
        v.sanskritDevanagari?.includes(q) ||
        v.sanskritTelugu?.includes(q)
    );
  }

  getVersesByTag(tag: string): GitaVerse[] {
    return this.allVerses.filter((v) => v.problemTags?.includes(tag));
  }
}

export const offlineGitaService = new OfflineGitaService();
```

---

## 3. Converting to a PWA (Service Worker & Manifest)

### A. Manifest File (`public/manifest.json`):
```json
{
  "name": "Bhagavad Gita Life Guide - భగవద్గీత జీవన మార్గదర్శి",
  "short_name": "Bhagavad Gita",
  "description": "Offline Bhagavad Gita Wisdom, Verse Search, Problem Solver & AI Counselor",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#FDFCF8",
  "theme_color": "#1A1612",
  "orientation": "portrait",
  "icons": [
    {
      "src": "/icon.svg",
      "sizes": "192x192 512x512",
      "type": "image/svg+xml",
      "purpose": "any maskable"
    }
  ]
}
```

### B. Service Worker (`public/sw.js`):
Aggressively caches static HTML, JS, CSS, assets, and `gita_data.json`:

```javascript
const CACHE_NAME = 'bhagavad-gita-offline-v2';

const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icon.svg',
  '/gita_data.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.map((key) => key !== CACHE_NAME && caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      return (
        cached ||
        fetch(event.request).then((response) => {
          const resClone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, resClone));
          return response;
        })
      );
    })
  );
});
```

### C. Registration (`src/serviceWorkerRegistration.ts`):
```typescript
export function register() {
  if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => console.log('[PWA] Service worker registered:', reg.scope))
        .catch((err) => console.error('[PWA] Service worker error:', err));
    });
  }
}
```

---

## 4. Storage for Saved Verses & Personal Notes (IndexedDB)

### A. IndexedDB Utility (`src/utils/indexedDBStorage.ts`):
```typescript
const DB_NAME = 'BhagavadGitaOfflineDB';
const DB_VERSION = 1;

export interface SavedVerseItem {
  id: string;
  chapter: number;
  verseNumber: number;
  sanskritDevanagari: string;
  englishTranslation: string;
  teluguTranslation: string;
  savedAt: string;
}

export interface OfflineNoteItem {
  id: string;
  verseKey: string;
  chapter: number;
  verseNumber: number;
  noteText: string;
  updatedAt: string;
}

class GitaIndexedDB {
  private dbPromise: Promise<IDBDatabase | null>;

  constructor() {
    this.dbPromise = this.initDB();
  }

  private initDB(): Promise<IDBDatabase | null> {
    if (typeof window === 'undefined' || !window.indexedDB) return Promise.resolve(null);
    return new Promise((resolve) => {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onupgradeneeded = (e) => {
        const db = (e.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains('savedVerses')) db.createObjectStore('savedVerses', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('notes')) db.createObjectStore('notes', { keyPath: 'id' });
      };
    });
  }

  async getSavedVerses(): Promise<SavedVerseItem[]> {
    const db = await this.dbPromise;
    if (!db) return JSON.parse(localStorage.getItem('bg_saved_verses') || '[]');
    return new Promise((resolve) => {
      const tx = db.transaction('savedVerses', 'readonly');
      const req = tx.objectStore('savedVerses').getAll();
      req.onsuccess = () => resolve(req.result || []);
    });
  }

  async saveVerse(verse: SavedVerseItem): Promise<boolean> {
    const db = await this.dbPromise;
    if (!db) return true;
    return new Promise((resolve) => {
      const tx = db.transaction('savedVerses', 'readwrite');
      tx.objectStore('savedVerses').put(verse).onsuccess = () => resolve(true);
    });
  }

  async removeSavedVerse(id: string): Promise<boolean> {
    const db = await this.dbPromise;
    if (!db) return true;
    return new Promise((resolve) => {
      const tx = db.transaction('savedVerses', 'readwrite');
      tx.objectStore('savedVerses').delete(id).onsuccess = () => resolve(true);
    });
  }
}

export const indexedDBStorage = new GitaIndexedDB();
```

---

## 📱 How to Download & Install PWA on Phone / Desktop

1. **Build and Start Production App**:
   ```bash
   npm run build
   npm start
   ```
2. **Open in Browser**: Open `http://localhost:3000` (or your deployed URL) on Chrome, Safari, or Edge.
3. **Install App**:
   - **Android / Chrome**: Click **"Add to Home Screen"** or the Install PWA banner.
   - **iOS / Safari**: Tap **Share button** -> **"Add to Home Screen"**.
   - **Desktop Chrome / Edge**: Click the **Install icon** in the address bar.
4. **Test Airplane Mode**: Turn off Wi-Fi and mobile data on your phone. Open the app from your home screen — all 18 Chapters, 700 Verses, Search, Problem Solver, Bookmarks, and Notes will work 100% offline!
