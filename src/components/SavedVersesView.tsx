import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Verse, SavedJournalEntry, Language } from '../types';
import { offlineGitaService } from '../utils/offlineGitaService';
import { VerseCard } from './VerseCard';
import { Bookmark, MessageSquare, Trash2, Edit3, Heart } from 'lucide-react';

interface SavedVersesViewProps {
  language: Language;
  bookmarkedIds: Set<number>;
  onBookmarkToggle: (verse: Verse) => void;
  journalEntries: SavedJournalEntry[];
  onOpenJournal: (verse: Verse) => void;
  onDeleteJournal: (id: string) => void;
}

export const SavedVersesView: React.FC<SavedVersesViewProps> = ({
  language,
  bookmarkedIds,
  onBookmarkToggle,
  journalEntries,
  onOpenJournal,
  onDeleteJournal,
}) => {
  const { t } = useTranslation();
  const [subTab, setSubTab] = useState<'bookmarks' | 'journal'>('bookmarks');

  const isTelugu = language === 'te';

  const allGitaVerses = offlineGitaService.getAllVerses();
  const bookmarkedVerses = allGitaVerses.filter((v: any) => bookmarkedIds.has(v.id || v.chapter * 1000 + v.verseNumber));

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-[#F7F3EA] border border-[#E8E2D2] rounded-3xl p-6 sm:p-8 text-[#2D241E] shadow-sm">
        <div className="max-w-2xl">
          <div className="inline-flex items-center space-x-2 bg-[#D47A2B]/10 text-[#D47A2B] border border-[#D47A2B]/20 px-3 py-1 rounded-full text-xs font-semibold mb-3">
            <Bookmark className="w-3.5 h-3.5 text-[#D47A2B]" />
            <span>{isTelugu ? 'మీ ఆధ్యాత్మిక సేకరణ' : 'Your Spiritual Treasury'}</span>
          </div>
          <h2 className={`text-2xl sm:text-3xl font-extrabold text-[#1A1612] ${isTelugu ? 'font-telugu' : 'font-serif-sacred'}`}>
            {isTelugu ? 'సేవ్ చేసిన శ్లోకాలు & ధ్యాన నోట్స్' : 'Saved Verses & Personal Journal'}
          </h2>
          <p className={`mt-2 text-sm text-[#6D655E] leading-relaxed ${isTelugu ? 'font-telugu' : ''}`}>
            {isTelugu
              ? 'మీరు ఇష్టపడిన భగవద్గీత శ్లోకాలు మరియు రాసుకున్న అనుభవ నోట్స్ ఇక్కడ భద్రంగా ఉంటాయి.'
              : 'Access your favorite verses and personal reflections saved during your daily practice.'}
          </p>
        </div>

        {/* Sub-tabs */}
        <div className="flex space-x-3 mt-6 pt-6 border-t border-[#E8E2D2]">
          <button
            onClick={() => setSubTab('bookmarks')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              subTab === 'bookmarks'
                ? 'bg-[#D47A2B] text-white shadow-xs'
                : 'bg-white text-[#6D655E] hover:text-[#D47A2B] border border-[#E8E2D2]'
            }`}
          >
            <Bookmark className="w-4 h-4" />
            <span>{isTelugu ? `సేవ్ చేసిన శ్లోకాలు (${bookmarkedVerses.length})` : `Saved Verses (${bookmarkedVerses.length})`}</span>
          </button>

          <button
            onClick={() => setSubTab('journal')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              subTab === 'journal'
                ? 'bg-[#D47A2B] text-white shadow-xs'
                : 'bg-white text-[#6D655E] hover:text-[#D47A2B] border border-[#E8E2D2]'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>{isTelugu ? `ధ్యాన నోట్స్ (${journalEntries.length})` : `Journal Notes (${journalEntries.length})`}</span>
          </button>
        </div>
      </div>

      {/* Bookmarks Section */}
      {subTab === 'bookmarks' && (
        <div>
          {bookmarkedVerses.length === 0 ? (
            <div className="bg-[#FDFCF8] border border-dashed border-[#E8E2D2] rounded-2xl p-10 text-center my-6">
              <Bookmark className="w-10 h-10 text-[#D47A2B] mx-auto mb-2 opacity-60" />
              <h4 className={`text-base font-bold text-[#1A1612] ${isTelugu ? 'font-telugu' : ''}`}>
                {isTelugu ? 'ఏ శ్లోకాలూ సేవ్ చేయబడలేదు' : 'No Bookmarked Verses Yet'}
              </h4>
              <p className={`text-xs text-[#6D655E] mt-1 ${isTelugu ? 'font-telugu' : ''}`}>
                {isTelugu
                  ? 'సమస్యల పరిష్కారాల ట్యాబ్ లోని శ్లోకాలపై "సేవ్ చేయి" బటన్ క్లిక్ చేసి ఇక్కడ దాచుకోండి.'
                  : 'Click the bookmark icon on any verse while exploring to save it here for quick daily recall.'}
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {bookmarkedVerses.map((verse: any) => (
                <VerseCard
                  key={verse.id || `${verse.chapter}_${verse.verseNumber}`}
                  verse={verse}
                  language={language}
                  onBookmarkToggle={onBookmarkToggle}
                  isBookmarked={true}
                  onOpenJournal={onOpenJournal}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Journal Notes Section */}
      {subTab === 'journal' && (
        <div>
          {journalEntries.length === 0 ? (
            <div className="bg-[#FDFCF8] border border-dashed border-[#E8E2D2] rounded-2xl p-10 text-center my-6">
              <MessageSquare className="w-10 h-10 text-[#D47A2B] mx-auto mb-2 opacity-60" />
              <h4 className={`text-base font-bold text-[#1A1612] ${isTelugu ? 'font-telugu' : ''}`}>
                {isTelugu ? 'ఏ ధ్యాన నోట్స్ రాయలేదు' : 'No Reflection Notes Recorded'}
              </h4>
              <p className={`text-xs text-[#6D655E] mt-1 ${isTelugu ? 'font-telugu' : ''}`}>
                {isTelugu
                  ? 'ఏదైనా శ్లోకం క్రింద ఉన్న నోట్ ఐకాన్ నొక్కి మీ అనుభవాన్ని రాయండి.'
                  : 'Click the message icon on any verse card to write personal notes and reflections.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {journalEntries.map((entry) => {
                const verse = allGitaVerses.find((v: any) => v.id === entry.verseId || (v.chapter === entry.chapter && v.verseNumber === entry.verseNumber));
                return (
                  <div key={entry.id} className="bg-[#FDFCF8] rounded-2xl p-5 border border-[#E8E2D2] shadow-xs space-y-3 relative group">
                    <div className="flex items-center justify-between pb-2 border-b border-[#E8E2D2]">
                      <span className="text-xs font-bold text-[#D47A2B] bg-[#D47A2B]/10 px-3 py-1 rounded-full border border-[#D47A2B]/20">
                        Ch. {entry.chapter}, Verse {entry.verseNumber}
                      </span>
                      <span className="text-xs text-[#8E867D] font-mono">
                        {entry.createdAt}
                      </span>
                    </div>

                    <p className="text-xs font-serif-sacred text-[#2D241E] italic bg-[#F7F3EA] p-2.5 rounded-xl border border-[#E8E2D2]">
                      "{entry.sanskritText.split('\n')[0]}..."
                    </p>

                    <div className="bg-white p-3.5 rounded-xl border border-[#E8E2D2]">
                      <p className={`text-sm text-[#2D241E] whitespace-pre-line leading-relaxed ${isTelugu ? 'font-telugu' : ''}`}>
                        "{entry.note}"
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      {verse && (
                        <button
                          onClick={() => onOpenJournal(verse)}
                          className="text-xs text-[#D47A2B] hover:text-[#B35E17] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>{isTelugu ? 'సవరించు' : 'Edit Note'}</span>
                        </button>
                      )}

                      <button
                        onClick={() => onDeleteJournal(entry.id)}
                        className="text-xs text-rose-600 hover:text-rose-800 font-bold flex items-center gap-1 p-1 hover:bg-rose-50 rounded cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{isTelugu ? 'తొలగించు' : 'Delete'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
