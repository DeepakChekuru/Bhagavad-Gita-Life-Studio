import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Chapter, Verse, Language } from '../types';
import { CHAPTERS_DATA } from '../data/versesData';
import { offlineGitaService } from '../utils/offlineGitaService';
import { VerseCard } from './VerseCard';
import {
  BookOpen,
  Upload,
  FileText,
  CheckCircle2,
  AlertCircle,
  X,
  Sparkles,
  Search,
  ChevronDown,
  ChevronUp,
  Grid,
} from 'lucide-react';

interface ChapterBrowserProps {
  language: Language;
  onBookmarkToggle: (verse: Verse) => void;
  bookmarkedIds: Set<number>;
  onOpenJournal: (verse: Verse) => void;
}

export const ChapterBrowser: React.FC<ChapterBrowserProps> = ({
  language,
  onBookmarkToggle,
  bookmarkedIds,
  onOpenJournal,
}) => {
  const { t } = useTranslation();
  const [selectedChapter, setSelectedChapter] = useState<number>(2);
  const [verses, setVerses] = useState<Verse[]>([]);
  const [allVerses, setAllVerses] = useState<Verse[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  // Collapsible accordion states - Chapter Grid open by default
  const [isAdminBlockOpen, setIsAdminBlockOpen] = useState<boolean>(false);
  const [isChapterGridOpen, setIsChapterGridOpen] = useState<boolean>(true);

  const [showImportModal, setShowImportModal] = useState<boolean>(false);
  const [importStatus, setImportStatus] = useState<string>('');
  const [uploading, setUploading] = useState<boolean>(false);
  const [lookupVerseNum, setLookupVerseNum] = useState<string>('');
  const [generatingVerse, setGeneratingVerse] = useState<boolean>(false);
  const [lookupError, setLookupError] = useState<string>('');

  const [seedingStatus, setSeedingStatus] = useState<string>('');
  const [isSeeding, setIsSeeding] = useState<boolean>(false);
  const [loadedCountMap, setLoadedCountMap] = useState<Record<number, number>>({});
  const [totalLoadedVerses, setTotalLoadedVerses] = useState<number>(0);

  const isTelugu = language === 'te';

  const fetchAllVerses = async () => {
    try {
      const res = await fetch('/api/verses');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          setAllVerses(data);
          return;
        }
      }
    } catch (e) {
      console.log('[Offline Mode] Serving all verses from static bundled dataset.');
    }
    setAllVerses(offlineGitaService.getAllVerses() as any);
  };

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/verses/stats');
      if (res.ok) {
        const data = await res.json();
        setTotalLoadedVerses(data.totalLoaded || 0);
        setLoadedCountMap(data.chapterCounts || {});
        return;
      }
    } catch (e) {
      console.log('[Offline Mode] Calculating stats from static bundled dataset.');
    }
    const allStatic = offlineGitaService.getAllVerses();
    setTotalLoadedVerses(allStatic.length);
    const counts: Record<number, number> = {};
    for (let i = 1; i <= 18; i++) {
      counts[i] = allStatic.filter((v) => v.chapter === i).length;
    }
    setLoadedCountMap(counts);
  };

  const fetchChapterVerses = async (chNumber: number) => {
    setSelectedChapter(chNumber);
    setLoading(true);
    setLookupError('');
    try {
      const res = await fetch(`/api/verses?chapter=${chNumber}`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          setVerses(data);
          setLoading(false);
          fetchStats();
          fetchAllVerses();
          return;
        }
      }
    } catch (err) {
      console.log(`[Offline Mode] Serving Chapter ${chNumber} from static bundled dataset.`);
    }
    const staticChapterVerses = offlineGitaService.getVersesByChapter(chNumber);
    setVerses(staticChapterVerses as any);
    setLoading(false);
    fetchStats();
    fetchAllVerses();
  };

  const handleBatchSeedChapter = async (targetCh: number) => {
    setIsSeeding(true);
    setSeedingStatus(isTelugu ? `అధ్యాయం ${targetCh} శ్లోకాల శోధన & జనరేషన్ ప్రారంభమైంది...` : `Auto-generating verses for Chapter ${targetCh}...`);
    try {
      let missing = true;
      let consecutiveErrors = 0;

      while (missing) {
        const res = await fetch(`/api/verses/seed-chapter/${targetCh}`, { method: 'POST' });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          consecutiveErrors++;
          const errMsg = err.error || 'Server request failed';

          if (consecutiveErrors <= 3) {
            setSeedingStatus(
              isTelugu
                ? `AI సర్వర్ ప్రస్తుతం బిజీగా ఉంది. 3 సెకన్లలో ఆటోమేటిక్ రీట్రై (${consecutiveErrors}/3)...`
                : `AI server busy (high traffic). Auto-retrying batch in 3 seconds (Attempt ${consecutiveErrors}/3)...`
            );
            await new Promise((r) => setTimeout(r, 3000));
            continue;
          } else {
            setSeedingStatus(`Notice: ${errMsg}. Please click "Generate" again in a few moments.`);
            break;
          }
        }

        consecutiveErrors = 0;
        const data = await res.json();
        if (data.newlyAdded !== undefined) {
          setSeedingStatus(
            isTelugu
              ? `అధ్యాయం ${targetCh}: ${data.totalLoadedInChapter}/${data.chapterTotal} శ్లోకాలు సిద్ధమయ్యాయి (+${data.newlyAdded} కొత్తవి)...`
              : `Chapter ${targetCh}: ${data.totalLoadedInChapter}/${data.chapterTotal} verses ready (+${data.newlyAdded} new)...`
          );
          await fetchStats();
          fetchAllVerses();
          if (targetCh === selectedChapter) {
            const freshRes = await fetch(`/api/verses?chapter=${targetCh}`);
            if (freshRes.ok) setVerses(await freshRes.json());
          }
        }
        if (!data.remainingMissing || data.remainingMissing <= 0) {
          missing = false;
          setSeedingStatus(isTelugu ? `అధ్యాయం ${targetCh} లోని అన్ని శ్లోకాలు విజయవంతంగా లోడ్ అయ్యాయి!` : `All verses for Chapter ${targetCh} are completely populated!`);
        }
      }
    } catch (err: any) {
      setSeedingStatus(`Notice: ${err.message || 'Connection interrupted'}. Please try again.`);
    } finally {
      setIsSeeding(false);
      fetchStats();
      fetchAllVerses();
    }
  };

  const handleSyncDatabase = async () => {
    setIsSeeding(true);
    setSeedingStatus(isTelugu ? 'క్లౌడ్ డేటాబేస్ డేటా సింక్రొనైజ్ అవుతోంది...' : 'Synchronizing Cloud Database & Restoring All 18 Chapters...');
    try {
      const res = await fetch('/api/verses/sync', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setSeedingStatus(isTelugu ? `డేటాబేస్ విజయవంతంగా సింక్ అయింది! మొత్తం ${data.totalVerses} శ్లోకాలు సిద్ధంగా ఉన్నాయి.` : `Cloud Database synced! All ${data.totalVerses} verses fully ready across all 18 chapters.`);
        await fetchStats();
        await fetchAllVerses();
        await fetchChapterVerses(selectedChapter);
      } else {
        const err = await res.json().catch(() => ({}));
        setSeedingStatus(`Sync notice: ${err.error || 'Server error'}`);
      }
    } catch (e: any) {
      setSeedingStatus(`Sync error: ${e.message}`);
    } finally {
      setIsSeeding(false);
    }
  };

  const handleSeedAllChapters = async () => {
    await handleSyncDatabase();
  };

  useEffect(() => {
    const initData = async () => {
      await fetchStats();
      await fetchAllVerses();
      await fetchChapterVerses(selectedChapter);

      // Auto-sync database on startup if total verses loaded is less than 700
      try {
        const statsRes = await fetch('/api/verses/stats');
        if (statsRes.ok) {
          const statsData = await statsRes.json();
          if ((statsData.totalLoaded || 0) < 700) {
            await fetch('/api/verses/sync', { method: 'POST' });
            await fetchStats();
            await fetchAllVerses();
            await fetchChapterVerses(selectedChapter);
          }
        }
      } catch (err) {
        console.error('Initial sync check error:', err);
      }
    };

    initData();
  }, []);

  useEffect(() => {
    if (searchQuery.trim()) {
      fetchAllVerses();
    }
  }, [searchQuery]);

  const handleLookupVerse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupVerseNum) return;
    const vNum = parseInt(lookupVerseNum, 10);
    if (isNaN(vNum) || vNum < 1) return;

    setGeneratingVerse(true);
    setLookupError('');

    try {
      const res = await fetch(`/api/verses/${selectedChapter}/${vNum}`);
      if (res.ok) {
        const verseData = await res.json();
        const exists = verses.some((v) => v.verseNumber === verseData.verseNumber);
        if (!exists) {
          setVerses((prev) => [...prev, verseData].sort((a, b) => a.verseNumber - b.verseNumber));
        }
        setLookupVerseNum('');
        fetchAllVerses();
      } else {
        const errData = await res.json().catch(() => ({}));
        setLookupError(errData.error || 'Unable to fetch or generate this verse.');
      }
    } catch (err: any) {
      setLookupError(`Error: ${err.message}`);
    } finally {
      setGeneratingVerse(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setImportStatus('');

    try {
      const text = await file.text();
      let parsed = JSON.parse(text);

      if (!Array.isArray(parsed) && parsed.verses && Array.isArray(parsed.verses)) {
        parsed = parsed.verses;
      }

      if (!Array.isArray(parsed)) {
        setImportStatus('Error: File must contain a JSON array of verses.');
        setUploading(false);
        return;
      }

      const res = await fetch('/api/verses/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ verses: parsed }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setImportStatus(`Success! Imported dataset with ${data.count} total verses.`);
        fetchChapterVerses(selectedChapter);
        fetchAllVerses();
        setTimeout(() => setShowImportModal(false), 2000);
      } else {
        setImportStatus(`Failed: ${data.error || 'Server rejected format'}`);
      }
    } catch (err: any) {
      setImportStatus(`Error parsing JSON: ${err.message}`);
    } finally {
      setUploading(false);
    }
  };

  const currentChapterObj = CHAPTERS_DATA.find((c) => c.number === selectedChapter) || CHAPTERS_DATA[0];

  // Filter search results across all stored verses
  const filteredSearchResults = searchQuery.trim()
    ? allVerses.filter((v) => {
        const q = searchQuery.toLowerCase().trim();
        const inTags = v.problemTags ? v.problemTags.some((tag) => tag.toLowerCase().includes(q)) : false;
        return (
          (v.englishTranslation && v.englishTranslation.toLowerCase().includes(q)) ||
          (v.teluguTranslation && v.teluguTranslation.toLowerCase().includes(q)) ||
          (v.englishPracticalExplanation && v.englishPracticalExplanation.toLowerCase().includes(q)) ||
          (v.teluguPracticalExplanation && v.teluguPracticalExplanation.toLowerCase().includes(q)) ||
          (v.sanskritDevanagari && v.sanskritDevanagari.toLowerCase().includes(q)) ||
          (v.sanskritTransliteration && v.sanskritTransliteration.toLowerCase().includes(q)) ||
          (v.sanskritTelugu && v.sanskritTelugu.toLowerCase().includes(q)) ||
          `chapter ${v.chapter}`.includes(q) ||
          `verse ${v.verseNumber}`.includes(q) ||
          `ch ${v.chapter}`.includes(q) ||
          `${v.chapter}.${v.verseNumber}`.includes(q) ||
          inTags
        );
      })
    : [];

  return (
    <div className="space-y-6">
      {/* =========================================================================
          1. PERMANENT SEARCH BAR (Outside & Above Collapsible Sections)
         ========================================================================= */}
      <div className="bg-[#F7F3EA] border border-[#E8E2D2] rounded-3xl p-5 sm:p-6 text-[#2D241E] shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-3">
          <div>
            <h2 className={`text-xl sm:text-2xl font-extrabold text-[#1A1612] ${isTelugu ? 'font-telugu' : 'font-serif-sacred'}`}>
              {isTelugu ? 'భగవద్గీత శ్లోకాల శోధన & 18 అధ్యాయాలు' : 'Bhagavad Gita Verse Search & 18 Chapters'}
            </h2>
            <p className={`text-xs text-[#6D655E] mt-0.5 ${isTelugu ? 'font-telugu' : ''}`}>
              {isTelugu
                ? 'కీలక పదాలు, భావోద్వేగాలు లేదా శ్లోకాల ద్వారా శ్రీమద్భగవద్గీత శ్లోకాలను తక్షణమే శోధించండి.'
                : 'Search through all loaded Gita verses by emotion, keyword, Sanskrit text or verse number at any time.'}
            </p>
          </div>

          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="text-xs font-bold text-[#D47A2B] hover:underline flex items-center gap-1 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
              <span>{isTelugu ? 'శోధన తొలగించు' : 'Clear Search'}</span>
            </button>
          )}
        </div>

        <div className="relative">
          <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#D47A2B]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isTelugu
                ? 'ఉదా: ఆందోళన, కోపం, అధ్యాయం 2, karma, anxiety, focus, 2.47...'
                : 'Search by emotion (e.g., anxiety, anger, focus), Sanskrit, keyword, or verse number...'
            }
            className={`w-full bg-white border border-[#E8E2D2] rounded-2xl pl-11 pr-10 py-3 text-sm text-[#2D241E] placeholder-[#8E867D] focus:outline-none focus:ring-2 focus:ring-[#D47A2B]/40 focus:border-[#D47A2B] ${
              isTelugu ? 'font-telugu' : ''
            }`}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8E867D] hover:text-[#2D241E] p-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* =========================================================================
          2. COLLAPSIBLE SECTION A: ADMIN / HEADER BLOCK (Default: Closed)
         ========================================================================= */}
      <div className="bg-[#FDFCF8] border border-[#E8E2D2] rounded-3xl overflow-hidden shadow-xs">
        <button
          onClick={() => setIsAdminBlockOpen(!isAdminBlockOpen)}
          className="w-full px-5 py-4 bg-[#F7F3EA]/80 hover:bg-[#F7F3EA] flex items-center justify-between text-left cursor-pointer transition-colors"
        >
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-full bg-[#D47A2B]/15 text-[#D47A2B] flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className={`text-sm font-bold text-[#1A1612] ${isTelugu ? 'font-telugu' : ''}`}>
                {isTelugu ? 'అధ్యాయాల జనరేషన్ & డేటా సెట్ ఉపకరణాలు' : 'Chapter Generator & Data Tools'}
              </h3>
              <p className="text-[11px] text-[#6D655E]">
                {totalLoadedVerses} / 700 {isTelugu ? 'శ్లోకాలు సిద్ధంగా ఉన్నాయి' : 'verses loaded'}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 text-xs font-bold text-[#D47A2B]">
            <span>
              {isAdminBlockOpen
                ? isTelugu ? 'సంక్షేపించు' : 'Collapse'
                : isTelugu ? 'విస్తరించు' : 'Expand Tools'}
            </span>
            {isAdminBlockOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>
        </button>

        {isAdminBlockOpen && (
          <div className="p-6 border-t border-[#E8E2D2] bg-[#FDFCF8] space-y-4 animate-fadeIn">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="max-w-xl">
                <div className="inline-flex items-center space-x-2 bg-[#D47A2B]/10 text-[#D47A2B] border border-[#D47A2B]/20 px-3 py-1 rounded-full text-xs font-semibold mb-2">
                  <BookOpen className="w-3.5 h-3.5 text-[#D47A2B]" />
                  <span>{isTelugu ? '18 అధ్యాయాల దివ్య జ్ఞాన సంపద' : 'Complete 18 Chapters Navigator'}</span>
                </div>
                <h2 className={`text-xl font-bold text-[#1A1612] ${isTelugu ? 'font-telugu' : 'font-serif-sacred'}`}>
                  {isTelugu ? 'శ్రీమద్భగవద్గీత అధ్యాయాల మేనేజర్' : 'Explore All 18 Chapters of Bhagavad Gita'}
                </h2>
                <p className={`mt-1 text-xs text-[#6D655E] leading-relaxed ${isTelugu ? 'font-telugu' : ''}`}>
                  {isTelugu
                    ? 'శ్రీకృష్ణార్జున సంవాదంలోని ప్రతి అధ్యాయం యొక్క సారాంశం మరియు ప్రతి శ్లోకం వివరాలను AI ద్వారా రూపొందించండి లేదా JSON డేటాను అప్‌లోడ్ చేయండి.'
                    : 'Auto-generate missing Gita verses with Gemini AI or upload your complete dataset JSON file directly.'}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2 shrink-0 w-full md:w-auto">
                <button
                  onClick={handleSeedAllChapters}
                  disabled={isSeeding}
                  className="bg-[#D47A2B] hover:bg-[#B6621D] text-white px-4 py-2.5 rounded-full text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-xs disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4 text-amber-200" />
                  <span>{isTelugu ? 'అన్ని 18 అధ్యాయాల శ్లోకాలు ఆటో-జనరేట్ చేయండి' : 'Auto-Generate All 18 Chapters'}</span>
                </button>

                <button
                  onClick={() => setShowImportModal(true)}
                  className="bg-[#1A1612] hover:bg-[#D47A2B] text-white px-4 py-2.5 rounded-full text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-xs"
                >
                  <Upload className="w-4 h-4 text-[#D47A2B]" />
                  <span>{isTelugu ? 'JSON డేటా అప్‌లోడ్' : 'Upload JSON'}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {seedingStatus && (
        <div className="bg-[#D47A2B]/10 border border-[#D47A2B]/30 text-[#1A1612] p-4 rounded-2xl flex items-center justify-between gap-3 text-xs font-semibold animate-fadeIn">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-4 h-4 text-[#D47A2B] animate-spin" />
            <span>{seedingStatus}</span>
          </div>
          {isSeeding && (
            <span className="text-[10px] bg-[#D47A2B] text-white px-2 py-0.5 rounded-full font-mono animate-pulse">
              Processing...
            </span>
          )}
        </div>
      )}

      {/* =========================================================================
          3. COLLAPSIBLE SECTION B: CHAPTER GRID BLOCK (Default: Closed)
         ========================================================================= */}
      <div className="bg-[#FDFCF8] border border-[#E8E2D2] rounded-3xl overflow-hidden shadow-xs">
        <button
          onClick={() => setIsChapterGridOpen(!isChapterGridOpen)}
          className="w-full px-5 py-4 bg-[#F7F3EA]/80 hover:bg-[#F7F3EA] flex items-center justify-between text-left cursor-pointer transition-colors"
        >
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-full bg-[#1A1612] text-white flex items-center justify-center">
              <Grid className="w-4 h-4 text-[#D47A2B]" />
            </div>
            <div>
              <h3 className={`text-sm font-bold text-[#1A1612] ${isTelugu ? 'font-telugu' : ''}`}>
                {isTelugu ? '18 అధ్యాయాల జాబితా (అధ్యాయం ఎంచుకోండి)' : '18 Chapters Grid (Select Chapter)'}
              </h3>
              <p className={`text-[11px] text-[#D47A2B] font-semibold ${isTelugu ? 'font-telugu' : ''}`}>
                {isTelugu
                  ? `ప్రస్తుతం ఎంచుకోబడిన అధ్యాయం: ${currentChapterObj?.number}. ${currentChapterObj?.titleTelugu}`
                  : `Active: Chapter ${currentChapterObj?.number} - ${currentChapterObj?.titleEnglish}`}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 text-xs font-bold text-[#D47A2B]">
            <span>
              {isChapterGridOpen
                ? isTelugu ? 'సంక్షేపించు' : 'Collapse Grid'
                : isTelugu ? 'విస్తరించు' : 'Expand Grid'}
            </span>
            {isChapterGridOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>
        </button>

        {isChapterGridOpen && (
          <div className="p-5 sm:p-6 border-t border-[#E8E2D2] bg-[#FDFCF8] space-y-4 animate-fadeIn">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
              {CHAPTERS_DATA.map((ch: Chapter) => {
                const isSelected = selectedChapter === ch.number;
                const loadedCount = loadedCountMap[ch.number] || 0;
                return (
                  <button
                    key={ch.number}
                    onClick={() => fetchChapterVerses(ch.number)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer relative ${
                      isSelected
                        ? 'bg-[#D47A2B] text-white border-[#D47A2B] shadow-xs font-bold'
                        : 'bg-white hover:bg-[#F7F3EA] text-[#2D241E] border-[#E8E2D2]'
                    }`}
                  >
                    <div className={`text-[11px] font-mono mb-0.5 flex justify-between ${isSelected ? 'text-white/80' : 'text-[#8E867D]'}`}>
                      <span>Ch. {ch.number}</span>
                      <span className={`text-[9px] px-1.5 py-0.2 rounded-full font-mono ${loadedCount === ch.versesCount ? 'bg-emerald-500 text-white' : isSelected ? 'bg-white/20 text-white' : 'bg-[#F7F3EA] text-[#6D655E]'}`}>
                        {loadedCount}/{ch.versesCount}
                      </span>
                    </div>
                    <div className={`text-xs font-bold truncate ${isTelugu ? 'font-telugu' : ''}`}>
                      {isTelugu ? ch.titleTelugu : ch.titleEnglish}
                    </div>
                    <div className={`text-[10px] mt-1 font-mono ${isSelected ? 'text-white/90' : 'text-[#6D655E]'}`}>
                      {ch.versesCount} {isTelugu ? 'శ్లోకాలు' : 'Verses'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* =========================================================================
          4. ACTIVE SEARCH RESULTS OR SELECTED CHAPTER VIEW
         ========================================================================= */}
      {searchQuery.trim() ? (
        <div className="space-y-4">
          <div className="bg-[#D47A2B]/10 border border-[#D47A2B]/30 rounded-2xl p-4 flex items-center justify-between text-xs font-bold text-[#1A1612]">
            <span>
              {isTelugu
                ? `‘${searchQuery}’ కొరకు ${filteredSearchResults.length} శ్లోకాలు కనుగొనబడ్డాయి:`
                : `Found ${filteredSearchResults.length} verse(s) matching "${searchQuery}":`}
            </span>
            <button
              onClick={() => setSearchQuery('')}
              className="text-[#D47A2B] hover:underline cursor-pointer"
            >
              {isTelugu ? 'అన్నింటినీ చూడు' : 'Reset Search'}
            </button>
          </div>

          {filteredSearchResults.length === 0 ? (
            <div className="bg-[#F7F3EA] border border-dashed border-[#E8E2D2] rounded-2xl p-8 text-center text-[#6D655E]">
              <p className="text-sm font-bold text-[#1A1612] mb-1">
                {isTelugu ? 'ఏ శ్లోకాలూ కనుగొనబడలేదు' : 'No matching verses found'}
              </p>
              <p className="text-xs">
                {isTelugu
                  ? 'దయచేసి వేరే పదాలు శోధించి ప్రయత్నించండి.'
                  : 'Try searching with another keyword, emotion (e.g. anxiety, focus), Sanskrit word, or verse number.'}
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {filteredSearchResults.map((verse) => (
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
      ) : (
        <>
          {/* Selected Chapter Details */}
          {currentChapterObj && (
            <div className="bg-[#D47A2B]/10 border border-[#D47A2B]/20 rounded-2xl p-5 sm:p-6 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center space-x-3 text-[#1A1612] font-bold text-lg font-serif-sacred">
                  <span className="w-8 h-8 rounded-full bg-[#D47A2B] text-white flex items-center justify-center text-xs font-sans">
                    {currentChapterObj.number}
                  </span>
                  <span>
                    {currentChapterObj.titleSanskrit} ({isTelugu ? currentChapterObj.titleTelugu : currentChapterObj.titleEnglish})
                  </span>
                </div>

                <button
                  onClick={() => handleBatchSeedChapter(currentChapterObj.number)}
                  disabled={isSeeding || (loadedCountMap[currentChapterObj.number] || 0) >= currentChapterObj.versesCount}
                  className="bg-[#1A1612] hover:bg-[#D47A2B] text-white px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#D47A2B]" />
                  <span>
                    {(loadedCountMap[currentChapterObj.number] || 0) >= currentChapterObj.versesCount
                      ? isTelugu ? 'అన్ని శ్లోకాలు సిద్ధంగా ఉన్నాయి' : 'All Verses Loaded'
                      : isTelugu ? `అధ్యాయం ${currentChapterObj.number} శ్లోకాలు ఆటో-జనరేట్ చేయండి` : `Auto-Fill All Verses for Ch. ${currentChapterObj.number}`}
                  </span>
                </button>
              </div>

              <p className={`text-sm text-[#2D241E] leading-relaxed pl-11 ${isTelugu ? 'font-telugu' : ''}`}>
                {isTelugu ? currentChapterObj.summaryTelugu : currentChapterObj.summaryEnglish}
              </p>
            </div>
          )}

          {/* Verse Generator / Lookup Form Bar */}
          <div className="bg-[#FDFCF8] border border-[#E8E2D2] rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center space-x-2 text-xs font-bold text-[#1A1612]">
              <Sparkles className="w-4 h-4 text-[#D47A2B]" />
              <span>
                {isTelugu
                  ? `అధ్యాయం ${selectedChapter} నుండి నిర్దిష్ట శ్లోకాన్ని AI తో పొందండి / శోధించండి:`
                  : `Fetch or AI Generate any Verse in Chapter ${selectedChapter}:`}
              </span>
            </div>

            <form onSubmit={handleLookupVerse} className="flex items-center space-x-2 w-full sm:w-auto">
              <input
                type="number"
                min="1"
                max="78"
                placeholder={isTelugu ? 'శ్లోకం నంబర్ (ఉదా: 47)' : 'Verse # (e.g. 47)'}
                value={lookupVerseNum}
                onChange={(e) => setLookupVerseNum(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-[#E8E2D2] text-xs focus:outline-none focus:border-[#D47A2B] bg-white w-32 font-mono"
              />
              <button
                type="submit"
                disabled={generatingVerse || !lookupVerseNum}
                className="bg-[#D47A2B] hover:bg-[#B6621D] text-white px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-colors cursor-pointer disabled:opacity-50"
              >
                {generatingVerse ? (
                  <span className="animate-pulse">{isTelugu ? 'జనరేట్ అవుతోంది...' : 'Generating...'}</span>
                ) : (
                  <>
                    <Search className="w-3.5 h-3.5" />
                    <span>{isTelugu ? 'శ్లోకం తెప్పించండి' : 'Load Verse'}</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {lookupError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{lookupError}</span>
            </div>
          )}

          {/* Chapter Verses List */}
          {loading ? (
            <div className="py-12 text-center space-y-3">
              <div className="w-10 h-10 border-4 border-amber-600 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm font-medium text-amber-800 animate-pulse">
                {isTelugu ? 'అధ్యాయ శ్లోకాలు లోడ్ అవుతున్నాయి...' : 'Loading chapter verses...'}
              </p>
            </div>
          ) : verses.length === 0 ? (
            <div className="bg-amber-50 border border-dashed border-amber-300 rounded-2xl p-8 text-center text-amber-800">
              <p className="text-sm font-bold">
                {isTelugu ? 'ఈ అధ్యాయంలో ప్రదర్శించడానికి శ్లోకాలు సిద్ధం చేయండి.' : 'Select another chapter or click "Auto-Fill All Verses" above.'}
              </p>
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
        </>
      )}

      {/* Dataset Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 bg-[#1A1612]/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-[#FDFCF8] rounded-3xl max-w-lg w-full border border-[#E8E2D2] shadow-2xl p-6 sm:p-7 space-y-5 relative">
            <button
              onClick={() => setShowImportModal(false)}
              className="absolute right-4 top-4 text-[#8E867D] hover:text-[#2D241E] p-1.5 rounded-full hover:bg-[#F7F3EA] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center space-x-3 pb-3 border-b border-[#E8E2D2]">
              <div className="w-10 h-10 rounded-full bg-[#D47A2B] text-white flex items-center justify-center">
                <Upload className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#1A1612]">
                  {isTelugu ? 'భగవద్గీత శ్లోకాల డేటాసెట్ అప్‌లోడ్' : 'Upload Full Gita Dataset (JSON)'}
                </h3>
                <p className="text-xs text-[#D47A2B] font-semibold">
                  {isTelugu ? '700 శ్లోకాల శ్లోక డేటాను అప్‌లోడ్ చేయండి' : 'Import your full 700 verses dataset file'}
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-xs text-[#6D655E] leading-relaxed">
                {isTelugu
                  ? 'మీ దగ్గర ఉన్న శ్లోకాలు, అనువాదాల JSON ఫైల్‌ను ఇక్కడ ఎంచుకుని అప్‌లోడ్ చేయండి.'
                  : 'Select a JSON file containing the Gita verses array to populate the cloud database.'}
              </p>

              <div className="border-2 border-dashed border-[#E8E2D2] hover:border-[#D47A2B] rounded-2xl p-6 text-center space-y-2 bg-[#F7F3EA]/30 transition-colors">
                <FileText className="w-8 h-8 text-[#D47A2B] mx-auto opacity-75" />
                <label className="block cursor-pointer">
                  <span className="bg-[#1A1612] hover:bg-[#D47A2B] text-white px-4 py-2 rounded-full text-xs font-bold inline-block transition-colors">
                    {uploading ? 'Processing...' : 'Choose JSON File'}
                  </span>
                  <input
                    type="file"
                    accept=".json,.jsonl,.txt"
                    onChange={handleFileUpload}
                    disabled={uploading}
                    className="hidden"
                  />
                </label>
                <p className="text-[11px] text-[#8E867D]">Supports .json array format</p>
              </div>

              {importStatus && (
                <div
                  className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                    importStatus.startsWith('Success')
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-rose-50 text-rose-800 border border-rose-200'
                  }`}
                >
                  {importStatus.startsWith('Success') ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  )}
                  <span>{importStatus}</span>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-[#E8E2D2]">
              <button
                onClick={() => setShowImportModal(false)}
                className="px-4 py-2 text-xs font-bold text-[#6D655E] hover:bg-[#F7F3EA] rounded-full transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
