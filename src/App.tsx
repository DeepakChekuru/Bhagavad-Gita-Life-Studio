import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import './i18n/i18n';
import { Verse, Language, SavedJournalEntry } from './types';
import { indexedDBStorage } from './utils/indexedDBStorage';
import { Navbar } from './components/Navbar';
import { ProblemSolver } from './components/ProblemSolver';
import { ChapterBrowser } from './components/ChapterBrowser';
import { AiCounselor } from './components/AiCounselor';
import { SavedVersesView } from './components/SavedVersesView';
import { JournalModal } from './components/JournalModal';

export default function App() {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<string>('problem_solver');
  const [language, setLanguage] = useState<Language>('en');

  // Bookmarks & Journal state stored in LocalStorage
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<number>>(() => {
    try {
      const saved = localStorage.getItem('gita_bookmarked_ids');
      return saved ? new Set(JSON.parse(saved)) : new Set();
    } catch {
      return new Set();
    }
  });

  const [journalEntries, setJournalEntries] = useState<SavedJournalEntry[]>(() => {
    try {
      const saved = localStorage.getItem('gita_journal_entries');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Active Journal Modal state
  const [journalVerse, setJournalVerse] = useState<Verse | null>(null);

  // Sync Bookmarks to LocalStorage and IndexedDB
  useEffect(() => {
    try {
      localStorage.setItem('gita_bookmarked_ids', JSON.stringify(Array.from(bookmarkedIds)));
    } catch (e) {
      console.error('Failed to save bookmarks:', e);
    }
  }, [bookmarkedIds]);

  // Sync Journal to LocalStorage and IndexedDB
  useEffect(() => {
    try {
      localStorage.setItem('gita_journal_entries', JSON.stringify(journalEntries));
    } catch (e) {
      console.error('Failed to save journal:', e);
    }
  }, [journalEntries]);

  // Load from IndexedDB on startup if available
  useEffect(() => {
    const loadIndexedDBData = async () => {
      try {
        const saved = await indexedDBStorage.getSavedVerses();
        if (saved && saved.length > 0) {
          const ids = new Set(saved.map((s) => Number(s.id) || s.chapter * 1000 + s.verseNumber));
          setBookmarkedIds((prev) => new Set([...Array.from(prev), ...Array.from(ids)]));
        }
        const notes = await indexedDBStorage.getNotes();
        if (notes && notes.length > 0) {
          const mappedNotes: SavedJournalEntry[] = notes.map((n) => ({
            id: n.id,
            verseId: n.chapter * 1000 + n.verseNumber,
            chapter: n.chapter,
            verseNumber: n.verseNumber,
            note: n.noteText,
            sanskritText: `Chapter ${n.chapter}, Verse ${n.verseNumber}`,
            createdAt: n.updatedAt ? new Date(n.updatedAt).toLocaleDateString() : new Date().toLocaleDateString(),
          }));
          setJournalEntries((prev) => {
            const combined = [...mappedNotes];
            prev.forEach((p) => {
              if (!combined.some((c) => c.id === p.id)) combined.push(p);
            });
            return combined;
          });
        }
      } catch (e) {
        console.warn('IndexedDB initial sync note:', e);
      }
    };
    loadIndexedDBData();
  }, []);

  const toggleBookmark = (verse: Verse) => {
    const vId = verse.id || (verse.chapter * 1000 + verse.verseNumber);
    setBookmarkedIds((prev) => {
      const next = new Set(prev);
      if (next.has(vId)) {
        next.delete(vId);
        indexedDBStorage.removeSavedVerse(`${verse.chapter}_${verse.verseNumber}`);
      } else {
        next.add(vId);
        indexedDBStorage.saveVerse({
          id: `${verse.chapter}_${verse.verseNumber}`,
          chapter: verse.chapter,
          verseNumber: verse.verseNumber,
          sanskritDevanagari: verse.sanskritDevanagari || '',
          englishTranslation: verse.englishTranslation || '',
          teluguTranslation: verse.teluguTranslation || '',
          savedAt: new Date().toISOString(),
        });
      }
      return next;
    });
  };

  const handleSaveJournal = (entry: SavedJournalEntry) => {
    setJournalEntries((prev) => {
      const existingIdx = prev.findIndex((e) => e.id === entry.id || e.verseId === entry.verseId);
      if (existingIdx >= 0) {
        const updated = [...prev];
        updated[existingIdx] = entry;
        return updated;
      }
      return [entry, ...prev];
    });

    indexedDBStorage.saveNote({
      id: entry.id,
      verseKey: `${entry.chapter}_${entry.verseNumber}`,
      chapter: entry.chapter,
      verseNumber: entry.verseNumber,
      noteText: entry.note,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleDeleteJournal = (id: string) => {
    setJournalEntries((prev) => prev.filter((e) => e.id !== id));
    indexedDBStorage.deleteNote(id);
  };

  const isTelugu = language === 'te';

  const existingJournalEntryForModal = journalVerse
    ? journalEntries.find((e) => e.verseId === journalVerse.id)
    : undefined;

  return (
    <div className="min-h-screen bg-[#FDFCF8] text-[#2D241E] flex flex-col font-sans selection:bg-[#D47A2B]/20 selection:text-[#D47A2B]">
      {/* Sticky Header Navbar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        language={language}
        setLanguage={setLanguage}
        savedCount={bookmarkedIds.size}
      />

      {/* Main Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Tab 1: Problem Solver */}
        {activeTab === 'problem_solver' && (
          <ProblemSolver
            language={language}
            onBookmarkToggle={toggleBookmark}
            bookmarkedIds={bookmarkedIds}
            onOpenJournal={setJournalVerse}
          />
        )}

        {/* Tab 2: 18 Chapters */}
        {activeTab === 'chapters' && (
          <ChapterBrowser
            language={language}
            onBookmarkToggle={toggleBookmark}
            bookmarkedIds={bookmarkedIds}
            onOpenJournal={setJournalVerse}
          />
        )}

        {/* Tab 3: AI Counselor */}
        {activeTab === 'ai_counselor' && <AiCounselor language={language} />}

        {/* Tab 4: Saved Verses & Notes */}
        {activeTab === 'saved' && (
          <SavedVersesView
            language={language}
            bookmarkedIds={bookmarkedIds}
            onBookmarkToggle={toggleBookmark}
            journalEntries={journalEntries}
            onOpenJournal={setJournalVerse}
            onDeleteJournal={handleDeleteJournal}
          />
        )}
      </main>

      {/* Journal Modal */}
      {journalVerse && (
        <JournalModal
          verse={journalVerse}
          onClose={() => setJournalVerse(null)}
          onSaveJournal={handleSaveJournal}
          existingNote={existingJournalEntryForModal?.note || ''}
          existingEntryId={existingJournalEntryForModal?.id}
          onDeleteJournal={handleDeleteJournal}
          language={language}
        />
      )}

      {/* Sacred Footer */}
      <footer className="bg-[#F7F3EA] text-[#2D241E] border-t border-[#E8E2D2] py-8 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-3">
          <p className="text-sm font-serif-sacred text-[#D47A2B] font-bold tracking-wider">
            यत्र योगेश्वरः कृष्णो यत्र पार्थो धनुर्धरः। तत्र श्रीर्विजयो भूतिर्ध्रुवा नीतिर्मतिर्मम॥
          </p>
          <p className="text-xs text-[#6D655E] font-telugu">
            {isTelugu
              ? 'ఎక్కడ యోగేశ్వరుడైన శ్రీకృష్ణుడు మరియు ధనుర్థరుడైన అర్జునుడు ఉంటారో అక్కడ విజయం, ఐశ్వర్యమూ లభిస్తాయి.'
              : 'Where there is Krishna, the Lord of Yoga, and Arjuna, the supreme archer, there will ever be victory, wealth, and righteous leadership.'}
          </p>
          <div className="pt-4 border-t border-[#E8E2D2] text-[11px] text-[#8E867D]">
            Bhagavad Gita Life Guide &bull; Bilingual English &amp; Telugu Wisdom Application with Spring Boot 3 &amp; React Native Reference Architecture
          </div>
        </div>
      </footer>
    </div>
  );
}
