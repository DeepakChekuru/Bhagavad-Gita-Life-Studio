import React, { useState } from 'react';
import { Verse, SavedJournalEntry, Language } from '../types';
import { X, Save, MessageSquare, Trash2 } from 'lucide-react';

interface JournalModalProps {
  verse: Verse | null;
  onClose: () => void;
  onSaveJournal: (entry: SavedJournalEntry) => void;
  existingNote?: string;
  onDeleteJournal?: (id: string) => void;
  existingEntryId?: string;
  language: Language;
}

export const JournalModal: React.FC<JournalModalProps> = ({
  verse,
  onClose,
  onSaveJournal,
  existingNote = '',
  onDeleteJournal,
  existingEntryId,
  language,
}) => {
  const [noteText, setNoteText] = useState<string>(existingNote);

  if (!verse) return null;

  const isTelugu = language === 'te';

  const handleSave = () => {
    if (!noteText.trim()) return;

    const entry: SavedJournalEntry = {
      id: existingEntryId || `note_${Date.now()}`,
      verseId: verse.id,
      chapter: verse.chapter,
      verseNumber: verse.verseNumber,
      sanskritText: verse.sanskritDevanagari,
      note: noteText.trim(),
      createdAt: new Date().toLocaleDateString(isTelugu ? 'te-IN' : 'en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }),
    };

    onSaveJournal(entry);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1A1612]/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-[#FDFCF8] rounded-3xl max-w-lg w-full border border-[#E8E2D2] shadow-2xl p-6 sm:p-7 space-y-4 relative">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 text-[#8E867D] hover:text-[#2D241E] p-1.5 rounded-full hover:bg-[#F7F3EA] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center space-x-3 pb-3 border-b border-[#E8E2D2]">
          <div className="w-10 h-10 rounded-full bg-[#D47A2B] text-white flex items-center justify-center">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <h3 className={`text-base font-bold text-[#1A1612] ${isTelugu ? 'font-telugu' : ''}`}>
              {isTelugu ? 'ధ్యాన నోట్ రాయండి' : 'Personal Reflection Journal'}
            </h3>
            <p className="text-xs text-[#D47A2B] font-semibold">
              {isTelugu
                ? `అధ్యాయం ${verse.chapter}, శ్లోకం ${verse.verseNumber}`
                : `Chapter ${verse.chapter}, Verse ${verse.verseNumber}`}
            </p>
          </div>
        </div>

        {/* Verse Reference snippet */}
        <div className="bg-[#F7F3EA] p-3 rounded-xl border border-[#E8E2D2] text-xs font-serif-sacred text-[#2D241E] text-center italic">
          "{verse.sanskritDevanagari.split('\n')[0]}..."
        </div>

        {/* Text Area */}
        <div>
          <label className={`block text-xs font-bold text-[#2D241E] mb-1.5 ${isTelugu ? 'font-telugu' : ''}`}>
            {isTelugu
              ? 'ఈ శ్లోకం మీ నేటి జీవితానికి ఎలా సహాయపడింది? మీ భావాలను రాయండి:'
              : 'How will you apply this verse to your life today? Write your notes:'}
          </label>
          <textarea
            rows={4}
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder={
              isTelugu
                ? 'ఉదాహరణ: రేపటి ప్రెజెంటేషన్ గురించి భయపడకుండా ఫలితాన్ని శ్రీకృష్ణునికి వదిలేసి ప్రశాంతంగా సిద్ధమవుతాను...'
                : 'e.g. Before tomorrow\'s team meeting, I will stay composed and focus purely on execution...'
            }
            className={`w-full bg-white border border-[#E8E2D2] rounded-xl p-3 text-sm text-[#2D241E] placeholder-[#8E867D] focus:outline-none focus:ring-2 focus:ring-[#D47A2B]/40 focus:border-[#D47A2B] ${isTelugu ? 'font-telugu' : ''}`}
          />
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between pt-2">
          {existingEntryId && onDeleteJournal ? (
            <button
              onClick={() => {
                onDeleteJournal(existingEntryId);
                onClose();
              }}
              className="text-xs font-bold text-rose-600 hover:text-rose-800 flex items-center gap-1 px-3 py-2 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{isTelugu ? 'తొలగించు' : 'Delete Note'}</span>
            </button>
          ) : <div />}

          <div className="flex space-x-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-[#6D655E] hover:bg-[#F7F3EA] rounded-full transition-colors cursor-pointer"
            >
              {isTelugu ? 'రద్దు' : 'Cancel'}
            </button>
            <button
              onClick={handleSave}
              disabled={!noteText.trim()}
              className="bg-[#1A1612] hover:bg-[#D47A2B] disabled:opacity-50 text-white font-bold text-xs px-5 py-2 rounded-full flex items-center space-x-1.5 shadow-md transition-all cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isTelugu ? 'భద్రపరుచు' : 'Save Reflection'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
