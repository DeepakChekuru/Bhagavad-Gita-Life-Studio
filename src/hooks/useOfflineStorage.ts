import { useState, useEffect } from 'react';
import { indexedDBStorage, SavedVerseItem, OfflineNoteItem } from '../utils/indexedDBStorage';

export function useOfflineStorage() {
  const [savedVerses, setSavedVerses] = useState<SavedVerseItem[]>([]);
  const [notes, setNotes] = useState<OfflineNoteItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const reloadData = async () => {
    setLoading(true);
    const verses = await indexedDBStorage.getSavedVerses();
    const userNotes = await indexedDBStorage.getNotes();
    setSavedVerses(verses);
    setNotes(userNotes);
    setLoading(false);
  };

  useEffect(() => {
    reloadData();
  }, []);

  const toggleSaveVerse = async (verse: {
    chapter: number;
    verseNumber: number;
    sanskritDevanagari: string;
    englishTranslation: string;
    teluguTranslation: string;
  }) => {
    const verseId = `${verse.chapter}_${verse.verseNumber}`;
    const exists = savedVerses.some((v) => v.id === verseId);

    if (exists) {
      await indexedDBStorage.removeSavedVerse(verseId);
    } else {
      await indexedDBStorage.saveVerse({
        id: verseId,
        chapter: verse.chapter,
        verseNumber: verse.verseNumber,
        sanskritDevanagari: verse.sanskritDevanagari || '',
        englishTranslation: verse.englishTranslation || '',
        teluguTranslation: verse.teluguTranslation || '',
        savedAt: new Date().toISOString(),
      });
    }
    await reloadData();
  };

  const isVerseSaved = (chapter: number, verseNumber: number): boolean => {
    return savedVerses.some((v) => v.id === `${chapter}_${verseNumber}`);
  };

  const saveNote = async (
    chapter: number,
    verseNumber: number,
    noteText: string
  ) => {
    const id = `${chapter}_${verseNumber}`;
    await indexedDBStorage.saveNote({
      id,
      verseKey: id,
      chapter,
      verseNumber,
      noteText,
      updatedAt: new Date().toISOString(),
    });
    await reloadData();
  };

  const deleteNote = async (id: string) => {
    await indexedDBStorage.deleteNote(id);
    await reloadData();
  };

  return {
    savedVerses,
    notes,
    loading,
    toggleSaveVerse,
    isVerseSaved,
    saveNote,
    deleteNote,
    reloadData,
  };
}
