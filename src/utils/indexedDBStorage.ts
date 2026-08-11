// IndexedDB Utility for Offline Bhagavad Gita App
// Manages offline saved bookmarks, personal notes, and reading progress

const DB_NAME = 'BhagavadGitaOfflineDB';
const DB_VERSION = 1;

export interface SavedVerseItem {
  id: string; // e.g. "1_1"
  chapter: number;
  verseNumber: number;
  sanskritDevanagari: string;
  englishTranslation: string;
  teluguTranslation: string;
  savedAt: string;
}

export interface OfflineNoteItem {
  id: string;
  verseKey: string; // "1_1"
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
    if (typeof window === 'undefined' || !window.indexedDB) {
      console.warn('IndexedDB not available, falling back to localStorage.');
      return Promise.resolve(null);
    }

    return new Promise((resolve) => {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = (event) => {
        console.error('IndexedDB open error:', event);
        resolve(null);
      };

      request.onsuccess = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        resolve(db);
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains('savedVerses')) {
          db.createObjectStore('savedVerses', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('notes')) {
          db.createObjectStore('notes', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('readingProgress')) {
          db.createObjectStore('readingProgress', { keyPath: 'chapter' });
        }
      };
    });
  }

  // --- SAVED VERSES / BOOKMARKS ---
  async getSavedVerses(): Promise<SavedVerseItem[]> {
    const db = await this.dbPromise;
    if (!db) {
      const raw = localStorage.getItem('bg_saved_verses');
      return raw ? JSON.parse(raw) : [];
    }

    return new Promise((resolve) => {
      const tx = db.transaction('savedVerses', 'readonly');
      const store = tx.objectStore('savedVerses');
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });
  }

  async saveVerse(verse: SavedVerseItem): Promise<boolean> {
    const db = await this.dbPromise;
    if (!db) {
      const current = await this.getSavedVerses();
      const updated = [...current.filter(v => v.id !== verse.id), verse];
      localStorage.setItem('bg_saved_verses', JSON.stringify(updated));
      return true;
    }

    return new Promise((resolve) => {
      const tx = db.transaction('savedVerses', 'readwrite');
      const store = tx.objectStore('savedVerses');
      const req = store.put(verse);
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
    });
  }

  async removeSavedVerse(id: string): Promise<boolean> {
    const db = await this.dbPromise;
    if (!db) {
      const current = await this.getSavedVerses();
      const updated = current.filter(v => v.id !== id);
      localStorage.setItem('bg_saved_verses', JSON.stringify(updated));
      return true;
    }

    return new Promise((resolve) => {
      const tx = db.transaction('savedVerses', 'readwrite');
      const store = tx.objectStore('savedVerses');
      const req = store.delete(id);
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
    });
  }

  // --- PERSONAL NOTES ---
  async getNotes(): Promise<OfflineNoteItem[]> {
    const db = await this.dbPromise;
    if (!db) {
      const raw = localStorage.getItem('bg_offline_notes');
      return raw ? JSON.parse(raw) : [];
    }

    return new Promise((resolve) => {
      const tx = db.transaction('notes', 'readonly');
      const store = tx.objectStore('notes');
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });
  }

  async saveNote(note: OfflineNoteItem): Promise<boolean> {
    const db = await this.dbPromise;
    if (!db) {
      const current = await this.getNotes();
      const updated = [...current.filter(n => n.id !== note.id), note];
      localStorage.setItem('bg_offline_notes', JSON.stringify(updated));
      return true;
    }

    return new Promise((resolve) => {
      const tx = db.transaction('notes', 'readwrite');
      const store = tx.objectStore('notes');
      const req = store.put(note);
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
    });
  }

  async deleteNote(id: string): Promise<boolean> {
    const db = await this.dbPromise;
    if (!db) {
      const current = await this.getNotes();
      const updated = current.filter(n => n.id !== id);
      localStorage.setItem('bg_offline_notes', JSON.stringify(updated));
      return true;
    }

    return new Promise((resolve) => {
      const tx = db.transaction('notes', 'readwrite');
      const store = tx.objectStore('notes');
      const req = store.delete(id);
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
    });
  }
}

export const indexedDBStorage = new GitaIndexedDB();
