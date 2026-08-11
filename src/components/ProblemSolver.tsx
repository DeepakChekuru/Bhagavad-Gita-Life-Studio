import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Verse, ProblemTag, Language } from '../types';
import { PROBLEM_TAGS } from '../data/versesData';
import { offlineGitaService } from '../utils/offlineGitaService';
import { VerseCard } from './VerseCard';
import { 
  Search, 
  Brain, 
  Flame, 
  Compass, 
  Target, 
  BatteryLow, 
  ShieldAlert, 
  Heart, 
  Link, 
  Zap, 
  Sparkles,
  FilterX
} from 'lucide-react';

interface ProblemSolverProps {
  language: Language;
  onBookmarkToggle: (verse: Verse) => void;
  bookmarkedIds: Set<number>;
  onOpenJournal: (verse: Verse) => void;
}

const ICON_MAP: Record<string, React.ElementType> = {
  Brain,
  Flame,
  Compass,
  Target,
  BatteryLow,
  ShieldAlert,
  HeartBreak: Heart,
  Link,
  Zap,
};

export const ProblemSolver: React.FC<ProblemSolverProps> = ({
  language,
  onBookmarkToggle,
  bookmarkedIds,
  onOpenJournal,
}) => {
  const { t } = useTranslation();
  const [selectedTag, setSelectedTag] = useState<string | null>('anxiety');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [verses, setVerses] = useState<Verse[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  const isTelugu = language === 'te';

  // Fetch Verses based on tag or search query
  const fetchVerses = async (tag: string | null, query: string) => {
    setLoading(true);
    try {
      let url = '/api/verses';
      if (query.trim()) {
        url = `/api/verses?q=${encodeURIComponent(query.trim())}`;
      } else if (tag) {
        url = `/api/verses/search?tag=${encodeURIComponent(tag)}`;
      }

      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          setVerses(data);
          setLoading(false);
          return;
        }
      }
    } catch (err) {
      console.log('[Offline Mode] Searching/filtering from static bundled dataset.');
    }

    // Offline static dataset fallback
    if (query.trim()) {
      setVerses(offlineGitaService.searchVerses(query) as any);
    } else if (tag) {
      const tagged = offlineGitaService.getVersesByTag(tag);
      setVerses(tagged.length > 0 ? (tagged as any) : (offlineGitaService.getAllVerses().slice(0, 10) as any));
    } else {
      setVerses(offlineGitaService.getAllVerses().slice(0, 15) as any);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchVerses(selectedTag, searchQuery);
  }, [selectedTag, searchQuery]);

  const handleTagClick = (tagId: string) => {
    setSearchQuery('');
    if (selectedTag === tagId) {
      setSelectedTag(null);
    } else {
      setSelectedTag(tagId);
    }
  };

  return (
    <div className="space-y-6">
      {/* Search Bar & Hero Callout */}
      <div className="bg-[#F7F3EA] border border-[#E8E2D2] rounded-3xl p-6 sm:p-8 text-[#2D241E] shadow-sm relative overflow-hidden">
        {/* Sacred Watermark Background Pattern */}
        <div className="absolute -right-10 -bottom-10 text-9xl opacity-10 pointer-events-none select-none font-serif-sacred text-[#D47A2B]">
          🕉️
        </div>

        <div className="max-w-2xl">
          <div className="inline-flex items-center space-x-2 bg-[#D47A2B]/10 text-[#D47A2B] border border-[#D47A2B]/20 px-3 py-1 rounded-full text-xs font-bold mb-3">
            <Sparkles className="w-3.5 h-3.5 text-[#D47A2B]" />
            <span>{isTelugu ? 'భగవద్గీత జీవిత మార్గదర్శి' : 'Ancient Gita Wisdom Engine'}</span>
          </div>
          <h2 className={`text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1A1612] ${isTelugu ? 'font-telugu' : 'font-serif-sacred'}`}>
            {t('select_emotion')}
          </h2>
          <p className={`mt-2 text-sm sm:text-base text-[#6D655E] leading-relaxed ${isTelugu ? 'font-telugu' : ''}`}>
            {isTelugu
              ? 'ఆందోళన, కెరీర్ అయోమయం లేదా కోపం వంటి మీ ప్రస్తుత పరిస్థితికి అనుగుణంగా భగవద్గీత దివ్య శ్లోకాలు మరియు అనువర్తనాలు పొందండి.'
              : 'Select an emotional challenge or type your issue to receive direct Sanskrit slokas with actionable modern solutions.'}
          </p>

          {/* Search Bar */}
          <div className="mt-5 relative">
            <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#D47A2B]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (e.target.value.trim()) setSelectedTag(null);
              }}
              placeholder={t('search_placeholder')}
              className={`w-full bg-white border border-[#E8E2D2] rounded-full pl-11 pr-16 py-3 text-sm text-[#2D241E] placeholder-[#8E867D] focus:outline-none focus:ring-2 focus:ring-[#D47A2B]/40 focus:border-[#D47A2B] shadow-2xs ${isTelugu ? 'font-telugu' : ''}`}
            />
            {searchQuery && (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedTag('anxiety');
                }}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#D47A2B] hover:text-[#B35E17] text-xs font-bold cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Emotion Chips Section */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className={`text-xs font-bold text-[#D47A2B] uppercase tracking-widest ${isTelugu ? 'font-telugu' : ''}`}>
            {isTelugu ? 'మానసిక సమస్యల ఆప్షన్లు:' : 'How are you feeling?'}
          </h3>
          {selectedTag && (
            <button
              onClick={() => setSelectedTag(null)}
              className="text-xs text-[#D47A2B] hover:text-[#B35E17] flex items-center gap-1 font-semibold cursor-pointer"
            >
              <FilterX className="w-3.5 h-3.5" />
              {isTelugu ? 'అన్నీ చూపు' : 'Show All Verses'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3">
          {PROBLEM_TAGS.map((tag: ProblemTag) => {
            const Icon = ICON_MAP[tag.iconName] || Brain;
            const isSelected = selectedTag === tag.id;

            return (
              <button
                key={tag.id}
                onClick={() => handleTagClick(tag.id)}
                className={`flex flex-col items-start p-3 sm:p-3.5 rounded-full border text-left transition-all duration-150 cursor-pointer ${
                  isSelected
                    ? 'bg-white border-[#D47A2B] text-[#D47A2B] font-semibold shadow-xs'
                    : 'bg-white border-[#E8E2D2] text-[#6D655E] hover:border-[#D47A2B] hover:text-[#2D241E]'
                }`}
              >
                <div className="flex items-center space-x-2 w-full justify-between">
                  <div className="flex items-center space-x-2">
                    <div className={`p-1 rounded-full ${isSelected ? 'bg-[#D47A2B] text-white' : 'bg-[#F7F3EA] text-[#D47A2B]'}`}>
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <span className={`text-xs sm:text-sm font-medium ${isTelugu ? 'font-telugu' : ''}`}>
                      {isTelugu ? tag.labelTe : tag.labelEn}
                    </span>
                  </div>
                  {isSelected && (
                    <span className="w-2 h-2 rounded-full bg-[#D47A2B]" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Daily Reflection Callout Banner */}
      <div className="p-6 bg-[#D47A2B]/10 rounded-2xl border border-[#D47A2B]/20 flex items-center justify-between gap-4">
        <div>
          <span className="text-[10px] uppercase font-bold tracking-widest text-[#D47A2B]">Daily Reflection</span>
          <p className="mt-1 text-sm italic text-[#2D241E] font-serif-sacred">
            "A man is made by his belief. As he believes, so he is." &bull; Chapter 17, Verse 3
          </p>
        </div>
        <span className="text-2xl hidden sm:inline">🪷</span>
      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between pt-2">
        <h3 className="text-base sm:text-lg font-bold text-[#1A1612] flex items-center gap-2">
          <span>📜</span>
          {selectedTag
            ? isTelugu
              ? `ఎంచుకున్న సమస్య: "${PROBLEM_TAGS.find((t) => t.id === selectedTag)?.labelTe}"`
              : `Verses for "${PROBLEM_TAGS.find((t) => t.id === selectedTag)?.labelEn}"`
            : searchQuery
            ? isTelugu
              ? `ఫలితాలు: "${searchQuery}"`
              : `Search Results for "${searchQuery}"`
            : isTelugu
            ? 'అన్ని భగవద్గీత మార్గదర్శక శ్లోకాలు'
            : 'All Guided Gita Verses'}
        </h3>
        <span className="text-xs font-bold bg-[#E8E2D2] text-[#2D241E] px-3 py-1 rounded-full">
          {verses.length} {isTelugu ? 'శ్లోకాలు' : 'Verses'}
        </span>
      </div>

      {/* Verses List */}
      {loading ? (
        <div className="py-12 text-center space-y-3">
          <div className="w-10 h-10 border-4 border-amber-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium text-amber-800 animate-pulse">
            {isTelugu ? 'దివ్య శ్లోకాలు లోడ్ అవుతున్నాయి...' : 'Fetching divine wisdom...'}
          </p>
        </div>
      ) : verses.length === 0 ? (
        <div className="bg-amber-50/60 border border-dashed border-amber-300 rounded-2xl p-8 text-center my-6">
          <div className="text-4xl mb-2">🔍</div>
          <h4 className="text-base font-bold text-amber-900">
            {isTelugu ? 'ఏ శ్లోకాలు కనుగొనబడలేదు' : 'No Verses Found'}
          </h4>
          <p className="text-xs text-amber-700 mt-1">
            {isTelugu
              ? 'మరొక సెర్చ్ పదాన్ని లేదా మానసిక సమస్యను ఎంచుకోండి.'
              : 'Try searching for another keyword or selecting an emotional tag.'}
          </p>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedTag('anxiety');
            }}
            className="mt-4 bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs px-4 py-2 rounded-xl transition-colors"
          >
            {isTelugu ? 'తిరిగి ప్రారంభించు' : 'Reset Search'}
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {verses.map((verse) => (
            <VerseCard
              key={verse.id}
              verse={verse}
              language={language}
              onBookmarkToggle={onBookmarkToggle}
              isBookmarked={bookmarkedIds.has(verse.id)}
              onOpenJournal={onOpenJournal}
            />
          ))}
        </div>
      )}
    </div>
  );
};
