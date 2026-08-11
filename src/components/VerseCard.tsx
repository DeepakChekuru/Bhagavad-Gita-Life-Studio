import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Verse, Language } from '../types';
import { 
  Volume2, 
  VolumeX, 
  Bookmark, 
  Check, 
  Copy, 
  Sparkles, 
  MessageSquare,
  Tag
} from 'lucide-react';

interface VerseCardProps {
  verse: Verse;
  language: Language;
  onBookmarkToggle?: (verse: Verse) => void;
  isBookmarked?: boolean;
  onOpenJournal?: (verse: Verse) => void;
}

export const VerseCard: React.FC<VerseCardProps> = ({
  verse,
  language,
  onBookmarkToggle,
  isBookmarked = false,
  onOpenJournal,
}) => {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  const [playingSection, setPlayingSection] = useState<string | null>(null);

  const isTelugu = language === 'te';

  // Helper function to speak specific text
  const speakText = (sectionKey: string, textToSpeak: string) => {
    if (!('speechSynthesis' in window)) {
      alert(isTelugu ? 'మీ బ్రౌజర్‌లో ఆడియో సదుపాయం లభ్యం కాలేదు.' : 'Speech synthesis is not supported in this browser.');
      return;
    }

    if (playingSection === sectionKey) {
      window.speechSynthesis.cancel();
      setPlayingSection(null);
      setIsPlaying(false);
      return;
    }

    window.speechSynthesis.cancel();
    const cleanText = textToSpeak.replace(/[*_#]/g, '');
    const utterance = new SpeechSynthesisUtterance(cleanText);

    if (isTelugu) {
      utterance.lang = 'te-IN';
    } else {
      utterance.lang = 'en-US';
    }

    utterance.rate = 0.88;
    utterance.pitch = 1.0;

    utterance.onend = () => {
      setPlayingSection(null);
      setIsPlaying(false);
    };

    utterance.onerror = () => {
      setPlayingSection(null);
      setIsPlaying(false);
    };

    setPlayingSection(sectionKey);
    setIsPlaying(true);
    window.speechSynthesis.speak(utterance);
  };

  // Handle Full Card Text-To-Speech
  const handleSpeakFullCard = () => {
    const fullText = isTelugu
      ? `అధ్యాయం ${verse.chapter}, శ్లోకం ${verse.verseNumber}. శ్లోకం: ${verse.sanskritTelugu || verse.sanskritDevanagari}. ప్రతిపదార్థం మరియు భావం: ${verse.teluguTranslation}. ప్రత్యక్ష ప్రాముఖ్యత: ${verse.teluguPracticalExplanation}. ఆధునిక అనువర్తనం: ${verse.teluguRealWorldApplication}`
      : `Chapter ${verse.chapter}, Verse ${verse.verseNumber}. Verse: ${verse.sanskritTransliteration || verse.sanskritDevanagari}. Translation: ${verse.englishTranslation}. Why it matters: ${verse.englishPracticalExplanation}. Modern application: ${verse.englishRealWorldApplication}`;

    speakText('full', fullText);
  };


  // Copy Verse to Clipboard
  const handleCopy = () => {
    const text = `Bhagavad Gita Chapter ${verse.chapter}, Verse ${verse.verseNumber}\n\n${verse.sanskritDevanagari}\n\nTranslation:\n${isTelugu ? verse.teluguTranslation : verse.englishTranslation}\n\nPractical Application:\n${isTelugu ? verse.teluguRealWorldApplication : verse.englishRealWorldApplication}`;
    
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="bg-[#FDFCF8] rounded-2xl p-6 sm:p-8 border border-[#E8E2D2] shadow-xs hover:border-[#D47A2B]/40 transition-all relative overflow-hidden group space-y-6">
      
      {/* Header Badge & Action Icons */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E8E2D2]">
        <div className="flex items-center space-x-2">
          <span className="text-xs sm:text-sm font-bold tracking-widest uppercase text-[#8B9D83] flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#8B9D83]" />
            {isTelugu
              ? `అధ్యాయం ${verse.chapter} | శ్లోకం ${verse.verseNumber}`
              : `Chapter ${verse.chapter} | Verse ${verse.verseNumber}`}
          </span>
        </div>

        {/* Card Actions */}
        <div className="flex items-center space-x-1 sm:space-x-2">
          <button
            onClick={handleSpeakFullCard}
            className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              playingSection === 'full' 
                ? 'bg-[#D47A2B] text-white animate-pulse shadow-sm' 
                : 'bg-[#F7F3EA] text-[#2D241E] hover:bg-[#D47A2B] hover:text-white border border-[#E8E2D2]'
            }`}
            title={isTelugu ? 'పూర్తి శ్లోకం & భావం వినండి' : 'Listen to Full Verse & Application'}
          >
            {playingSection === 'full' ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-[#D47A2B]" />}
            <span>{playingSection === 'full' ? (isTelugu ? 'ఆపండి' : 'Stop') : (isTelugu ? '🔊 ఆడియో వినండి' : '🔊 Listen All')}</span>
          </button>

          <button
            onClick={handleCopy}
            className="p-2 text-[#6D655E] hover:text-[#D47A2B] hover:bg-[#F7F3EA] rounded-full transition-colors cursor-pointer"
            title={t('actions.copy')}
          >
            {copied ? <Check className="w-4 h-4 text-[#8B9D83]" /> : <Copy className="w-4 h-4" />}
          </button>

          {onOpenJournal && (
            <button
              onClick={() => onOpenJournal(verse)}
              className="p-2 text-[#6D655E] hover:text-[#D47A2B] hover:bg-[#F7F3EA] rounded-full transition-colors cursor-pointer"
              title={t('actions.journal')}
            >
              <MessageSquare className="w-4 h-4" />
            </button>
          )}

          {onBookmarkToggle && (
            <button
              onClick={() => onBookmarkToggle(verse)}
              className={`p-2 rounded-full transition-colors cursor-pointer ${
                isBookmarked 
                  ? 'bg-[#D47A2B] text-white font-bold' 
                  : 'text-[#6D655E] hover:text-[#D47A2B] hover:bg-[#F7F3EA]'
              }`}
              title={isBookmarked ? t('actions.bookmarked') : t('actions.bookmark')}
            >
              <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
            </button>
          )}
        </div>
      </div>

      {/* Sanskrit Sloka Block */}
      <div className="text-center py-4 px-4 bg-[#F7F3EA]/60 rounded-xl border border-[#E8E2D2] relative group">
        <div className="flex justify-end mb-1">
          <button
            onClick={() => speakText('sloka', isTelugu ? (verse.sanskritTelugu || verse.sanskritDevanagari) : verse.sanskritDevanagari)}
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer border ${
              playingSection === 'sloka' ? 'bg-[#D47A2B] text-white border-[#D47A2B]' : 'bg-white text-[#2D241E] border-[#E8E2D2] hover:border-[#D47A2B]'
            }`}
          >
            {playingSection === 'sloka' ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3 text-[#D47A2B]" />}
            <span>{playingSection === 'sloka' ? (isTelugu ? 'ఆపండి' : 'Stop') : (isTelugu ? 'శ్లోకం వినండి' : 'Listen Sloka')}</span>
          </button>
        </div>
        <p className="text-2xl sm:text-3xl leading-relaxed font-serif text-[#1A1612] italic whitespace-pre-line">
          {verse.sanskritDevanagari}
        </p>

        {/* Telugu Script Sloka when in Telugu language */}
        {isTelugu && verse.sanskritTelugu && (
          <div className="mt-3 pt-3 border-t border-[#E8E2D2] text-[#2D241E] font-telugu text-lg sm:text-xl font-medium whitespace-pre-line">
            {verse.sanskritTelugu}
          </div>
        )}

        {/* Sanskrit Transliteration */}
        <p className="mt-2 text-xs sm:text-sm text-[#6D655E] italic font-mono">
          {verse.sanskritTransliteration}
        </p>
      </div>

      {/* Literal Translation */}
      <div className="p-5 sm:p-6 bg-[#FDFCF8] border-l-4 border-[#D47A2B] rounded-r-xl border border-[#E8E2D2] border-l-[#D47A2B] shadow-2xs space-y-2">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-black uppercase tracking-widest text-[#D47A2B] flex items-center gap-1.5">
            <span>📖</span> {t('literal_translation')}
          </h4>
          <button
            onClick={() => speakText('trans', isTelugu ? verse.teluguTranslation : verse.englishTranslation)}
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer border ${
              playingSection === 'trans' ? 'bg-[#D47A2B] text-white border-[#D47A2B]' : 'bg-[#F7F3EA] text-[#2D241E] border-[#E8E2D2] hover:border-[#D47A2B]'
            }`}
          >
            {playingSection === 'trans' ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3 text-[#D47A2B]" />}
            <span>{playingSection === 'trans' ? (isTelugu ? 'ఆపండి' : 'Stop') : (isTelugu ? 'భావాన్ని వినండి' : 'Listen Translation')}</span>
          </button>
        </div>
        <p className={`text-base sm:text-lg leading-relaxed text-[#2D241E] ${isTelugu ? 'font-telugu' : ''}`}>
          {isTelugu ? verse.teluguTranslation : verse.englishTranslation}
        </p>
      </div>

      {/* Two Column Grid for Why it Matters & Modern Application */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
        {/* Practical Explanation ("Why It Matters Today") */}
        <div className="space-y-2 bg-[#F7F3EA]/40 p-5 rounded-xl border border-[#E8E2D2]">
          <div className="flex items-center justify-between">
            <h4 className="flex items-center text-xs font-black uppercase tracking-widest text-[#8B9D83]">
              <span className="w-3 h-3 mr-2 bg-[#8B9D83] rounded-full inline-block" />
              {t('why_it_matters')}
            </h4>
            <button
              onClick={() => speakText('why', isTelugu ? verse.teluguPracticalExplanation : verse.englishPracticalExplanation)}
              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold flex items-center gap-1 cursor-pointer border ${
                playingSection === 'why' ? 'bg-[#8B9D83] text-white border-[#8B9D83]' : 'bg-white text-[#2D241E] border-[#E8E2D2]'
              }`}
            >
              {playingSection === 'why' ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3 text-[#8B9D83]" />}
              <span>{playingSection === 'why' ? 'Stop' : (isTelugu ? 'వినండి' : 'Listen')}</span>
            </button>
          </div>
          <p className={`text-sm text-[#4A443E] leading-relaxed ${isTelugu ? 'font-telugu' : ''}`}>
            {isTelugu ? verse.teluguPracticalExplanation : verse.englishPracticalExplanation}
          </p>
        </div>

        {/* Real-World Modern Application */}
        <div className="space-y-2 bg-[#F7F3EA]/40 p-5 rounded-xl border border-[#E8E2D2]">
          <div className="flex items-center justify-between">
            <h4 className="flex items-center text-xs font-black uppercase tracking-widest text-[#5A5A40]">
              <span className="w-3 h-3 mr-2 bg-[#5A5A40] rounded-full inline-block" />
              {t('practical_application')}
            </h4>
            <button
              onClick={() => speakText('app', isTelugu ? verse.teluguRealWorldApplication : verse.englishRealWorldApplication)}
              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold flex items-center gap-1 cursor-pointer border ${
                playingSection === 'app' ? 'bg-[#5A5A40] text-white border-[#5A5A40]' : 'bg-white text-[#2D241E] border-[#E8E2D2]'
              }`}
            >
              {playingSection === 'app' ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3 text-[#5A5A40]" />}
              <span>{playingSection === 'app' ? 'Stop' : (isTelugu ? 'వినండి' : 'Listen')}</span>
            </button>
          </div>
          <p className={`text-sm text-[#4A443E] leading-relaxed italic ${isTelugu ? 'font-telugu' : ''}`}>
            {isTelugu ? verse.teluguRealWorldApplication : verse.englishRealWorldApplication}
          </p>
        </div>
      </div>

      {/* Problem Tag Chips */}
      <div className="pt-3 border-t border-[#E8E2D2] flex flex-wrap items-center gap-2">
        <Tag className="w-3.5 h-3.5 text-[#8E867D] mr-1" />
        {verse.problemTags.map((tagId) => (
          <span
            key={tagId}
            className="text-[11px] font-semibold bg-[#F7F3EA] text-[#6D655E] px-3 py-1 rounded-full capitalize border border-[#E8E2D2]"
          >
            #{tagId.replace('_', ' ')}
          </span>
        ))}
      </div>
    </div>
  );
};
