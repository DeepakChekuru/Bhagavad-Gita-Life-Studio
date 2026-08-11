// Offline Service for Bhagavad Gita Data
// Directly loads bundled static dataset (gita_data.json) as primary or offline fallback source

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

  // Get all verses
  getAllVerses(): GitaVerse[] {
    return this.allVerses;
  }

  // Get verses for a specific chapter
  getVersesByChapter(chapter: number): GitaVerse[] {
    return this.allVerses.filter((v) => v.chapter === chapter);
  }

  // Get specific verse
  getVerse(chapter: number, verseNumber: number): GitaVerse | undefined {
    return this.allVerses.find(
      (v) => v.chapter === chapter && v.verseNumber === verseNumber
    );
  }

  // Search verses by query (English, Telugu, Sanskrit)
  searchVerses(query: string): GitaVerse[] {
    if (!query || !query.trim()) return [];
    const q = query.toLowerCase().trim();
    return this.allVerses.filter(
      (v) =>
        v.englishTranslation?.toLowerCase().includes(q) ||
        v.teluguTranslation?.includes(q) ||
        v.sanskritDevanagari?.includes(q) ||
        v.sanskritTelugu?.includes(q) ||
        v.englishPracticalExplanation?.toLowerCase().includes(q) ||
        v.teluguPracticalExplanation?.includes(q) ||
        `ch${v.chapter}`.includes(q) ||
        `chapter ${v.chapter}`.includes(q)
    );
  }

  // Filter verses by problem tag
  getVersesByTag(tag: string): GitaVerse[] {
    if (!tag) return [];
    return this.allVerses.filter((v) =>
      v.problemTags && Array.isArray(v.problemTags)
        ? v.problemTags.includes(tag)
        : false
    );
  }
}

export const offlineGitaService = new OfflineGitaService();
