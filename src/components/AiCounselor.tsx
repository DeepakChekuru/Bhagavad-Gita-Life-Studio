import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Language, AiCounselorResponse } from '../types';
import { offlineGitaService } from '../utils/offlineGitaService';
import { 
  Sparkles, 
  Send, 
  Bot, 
  Volume2, 
  VolumeX, 
  CheckCircle2, 
  MessageSquareHeart,
  RefreshCw,
  Mic,
  MicOff,
  Globe
} from 'lucide-react';

interface AiCounselorProps {
  language: Language;
}

export const AiCounselor: React.FC<AiCounselorProps> = ({ language }) => {
  const { t } = useTranslation();
  const [problemText, setProblemText] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [response, setResponse] = useState<AiCounselorResponse | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playingSection, setPlayingSection] = useState<string | null>(null);

  // Speech Recognition States
  const [isListening, setIsListening] = useState<boolean>(false);
  const [micLang, setMicLang] = useState<'en-US' | 'te-IN'>(language === 'te' ? 'te-IN' : 'en-US');
  const [micSupported, setMicSupported] = useState<boolean>(true);
  const [micStatusText, setMicStatusText] = useState<string>('');
  const recognitionRef = useRef<any>(null);

  const isTelugu = language === 'te';
  const prevLangRef = useRef<Language>(language);

  useEffect(() => {
    // Check if Speech Recognition is supported by browser
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setMicSupported(false);
    }
  }, []);

  useEffect(() => {
    // Keep mic lang synced if main language changes unless explicitly toggled
    setMicLang(language === 'te' ? 'te-IN' : 'en-US');

    // Automatically re-query counselor when user toggles language if a response or active problem exists
    if (prevLangRef.current !== language) {
      prevLangRef.current = language;
      if (response && problemText.trim()) {
        handleSubmit();
      }
    }
  }, [language]);

  const toggleListening = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert(isTelugu ? 'మీ బ్రౌజర్‌లో వాయిస్ రికగ్నిషన్ లభ్యం కాలేదు.' : 'Speech recognition is not supported in this browser. Please try Chrome or Edge.');
      return;
    }

    if (isListening) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsListening(false);
      setMicStatusText('');
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = micLang;

      recognition.onstart = () => {
        setIsListening(true);
        setMicStatusText(
          micLang === 'te-IN'
            ? 'మాట్లాడండి... మీ మాటలు గ్రహిస్తున్నాము (తెలుగు)'
            : 'Listening... Speak your situation now (English)'
        );
      };

      recognition.onresult = (event: any) => {
        let currentTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          currentTranscript += event.results[i][0].transcript;
        }
        if (currentTranscript) {
          setProblemText(currentTranscript);
        }
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setMicStatusText(
            isTelugu
              ? 'మైక్రోఫోన్ అనుమతి నిరాకరించబడింది. బ్రౌజర్‌లో మైక్రోఫోన్ అనుమతించండి లేదా యాప్‌ను కొత్త ట్యాబ్‌లో తెరిచి ప్రయత్నించండి.'
              : 'Microphone access denied. Please allow microphone permissions in your browser or click "Open in new tab".'
          );
        } else if (event.error === 'no-speech') {
          setMicStatusText(isTelugu ? 'ఏమీ శబ్దం వినపడలేదు. మళ్ళీ మైక్ నొక్కి మాట్లాడండి.' : 'No speech detected. Please tap mic and speak clearly.');
        } else {
          setMicStatusText(isTelugu ? 'వాయిస్ గ్రహించడంలో లోపం వచ్చింది. మళ్ళీ ప్రయత్నించండి.' : 'Voice error occurred. Please tap mic again.');
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        setMicStatusText('');
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.error('Failed to start speech recognition:', err);
      setIsListening(false);
    }
  };

  const quickPrompts = isTelugu
    ? [
        'ఆఫీస్‌లో ప్రాజెక్ట్ డెడ్‌లైన్ మరియు ప్రమోషన్ వస్తుందో రాదో అని భయంగా ఉంది.',
        'కోడింగ్ లేదా చదువులో ఏకాగ్రత కుదరడం లేదు, మనస్సు నిరంతరం వేరే వైపు వెళ్తోంది.',
        'కష్టపడి పనిచేసినా అనుకున్న గుర్తింపు రాకపోవడం వల్ల కోపం మరియు అలసట వస్తోంది.',
        'ఏ కొత్త పని ప్రారంభించినా ఓడిపోతానెమోనన్న ఆత్మసందేహం నన్ను వేధిస్తోంది.'
      ]
    : [
        'I feel anxious about an upcoming product launch and constant risk of failure.',
        'I am struggling with career burnout and cannot concentrate on my daily duties.',
        'I feel intense anger and frustration when teammates do not meet expectations.',
        'I suffer from imposter syndrome and constantly doubt my coding abilities.'
      ];

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!problemText.trim()) return;

    setLoading(true);
    try {
      const res = await fetch('/api/ai/counselor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ problem: problemText.trim(), language }),
      });

      if (res.ok) {
        const data = await res.json();
        setResponse(data);
        setLoading(false);
        return;
      }
    } catch (err) {
      console.log('[Offline Mode] Generating guidance from offline Gita dataset.');
    }

    // Offline guidance generation
    const searchResults = offlineGitaService.searchVerses(problemText.trim());
    const matchedVerse = searchResults[0] || offlineGitaService.getVerse(2, 47) || offlineGitaService.getAllVerses()[0];

    const fallbackResponse: AiCounselorResponse = {
      problemSummary: problemText.trim(),
      guidanceText: isTelugu
        ? `మీరు పంచుకున్న సమస్య గురించి భగవద్గీత అధ్యాయం ${matchedVerse.chapter}, శ్లోకం ${matchedVerse.verseNumber} లోని సత్యం మనశ్శాంతిని ఇస్తుంది. ఫలితాపేక్ష లేకుండా మీ శక్తిమేరకు పని చేయడం మరియు ప్రశాంతంగా ఉండటం శ్రేయస్కరం.`
        : `Regarding your query, Bhagavad Gita Chapter ${matchedVerse.chapter}, Verse ${matchedVerse.verseNumber} offers profound direction. Focus fully on your direct efforts, detach from anxious expectations, and remain steady.`,
      primaryVerse: {
        chapter: matchedVerse.chapter,
        verseNumber: matchedVerse.verseNumber,
        sanskritDevanagari: matchedVerse.sanskritDevanagari || matchedVerse.sanskritTelugu,
        translation: isTelugu ? matchedVerse.teluguTranslation : matchedVerse.englishTranslation,
      },
      actionSteps: isTelugu
        ? [
            'మీ ఆధీనంలో ఉన్న పనులపై మొదటి ప్రాధాన్యత ఇవ్వండి.',
            'ఫలితాలు, ఇతరుల అభిప్రాయాల గురించి అనవసరంగా భయపడవద్దు.',
            'ప్రతిరోజూ 10 నిమిషాలు గీతా శ్లోక పఠనంతో మనస్సును ప్రశాంతపరచండి.'
          ]
        : [
            'Focus your energy entirely on action within your immediate control.',
            'Release anxious attachment to external results or approval.',
            'Practice daily 10-minute mindfulness and verse reflection.'
          ]
    };

    setResponse(fallbackResponse);
    setLoading(false);
  };

  const playSpeechText = (sectionKey: string, textToSpeak: string) => {
    if (!('speechSynthesis' in window)) {
      alert(isTelugu ? 'మీ బ్రౌజర్‌లో ఆడియో వినడానికి మద్దతు లేదు.' : 'Speech synthesis is not supported in this browser.');
      return;
    }

    if (playingSection === sectionKey) {
      window.speechSynthesis.cancel();
      setPlayingSection(null);
      setIsPlaying(false);
      return;
    }

    window.speechSynthesis.cancel();

    // Clean up any markdown asterisks or special noise characters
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

  const handleSpeakAll = () => {
    if (!response) return;
    const fullText = isTelugu
      ? `భగవద్గీత దివ్య ఆదేశము. అధ్యాయం ${response.primaryVerse.chapter}, శ్లోకం ${response.primaryVerse.verseNumber}. శ్లోకం భావం: ${response.primaryVerse.sanskritTelugu || response.primaryVerse.translation}. మీ పరిస్థితికి దివ్య మార్గదర్శనం: ${response.guidanceText}. నేటి నుండి పాటించాల్సిన 3 ప్రత్యక్ష చర్యలు: ${response.actionSteps.map((step, i) => `చర్య ${i + 1}: ${step}`).join('. ')}. ${response.recommendedMantra ? `సాధనా మంత్రం: ${response.recommendedMantra}` : ''}`
      : `Divine Gita Guidance. Chapter ${response.primaryVerse.chapter}, Verse ${response.primaryVerse.verseNumber}. Verse Translation: ${response.primaryVerse.translation}. Personal Spiritual Guidance: ${response.guidanceText}. Three Actionable Steps to Apply Today: ${response.actionSteps.map((step, i) => `Step ${i + 1}: ${step}`).join('. ')}. ${response.recommendedMantra ? `Recommended Mantra: ${response.recommendedMantra}` : ''}`;

    playSpeechText('all', fullText);
  };

  const handleSpeakVerse = () => {
    if (!response) return;
    const text = isTelugu
      ? (response.primaryVerse.sanskritTelugu || response.primaryVerse.sanskritDevanagari) + '. భావం: ' + response.primaryVerse.translation
      : response.primaryVerse.sanskritDevanagari + '. Translation: ' + response.primaryVerse.translation;
    playSpeechText('verse', text);
  };

  const handleSpeakGuidance = () => {
    if (!response) return;
    const text = (isTelugu ? 'మీ పరిస్థితికి గీతా మార్గదర్శనం: ' : 'Personal Spiritual Guidance: ') + response.guidanceText;
    playSpeechText('guidance', text);
  };

  const handleSpeakActions = () => {
    if (!response) return;
    const text = (isTelugu ? 'పాటించాల్సిన 3 ప్రత్యక్ష చర్యలు: ' : 'Actionable steps to apply today: ') +
      response.actionSteps.map((step, i) => (isTelugu ? `చర్య ${i + 1}: ${step}` : `Step ${i + 1}: ${step}`)).join('. ');
    playSpeechText('actions', text);
  };

  const handleSpeakMantraSection = () => {
    if (!response || !response.recommendedMantra) return;
    const text = (isTelugu ? 'సాధనా మంత్రం: ' : 'Recommended Mantra: ') + response.recommendedMantra;
    playSpeechText('mantra', text);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Banner */}
      <div className="bg-[#F7F3EA] rounded-2xl p-6 sm:p-8 border border-[#E8E2D2] shadow-xs text-center space-y-3">
        <div className="w-12 h-12 rounded-full bg-[#D47A2B]/10 text-[#D47A2B] flex items-center justify-center mx-auto mb-1">
          <Sparkles className="w-6 h-6" />
        </div>
        <h2 className={`text-2xl sm:text-3xl font-bold text-[#1A1612] ${isTelugu ? 'font-telugu' : 'font-serif-sacred'}`}>
          {isTelugu ? 'AI గీతా కౌన్సెలర్' : 'AI Gita Counselor'}
        </h2>
        <p className={`text-sm text-[#4A443E] max-w-2xl mx-auto leading-relaxed ${isTelugu ? 'font-telugu' : ''}`}>
          {isTelugu
            ? 'మీ వ్యక్తిగత జీవిత సమస్యలు, ఆందోళనలు లేదా సందేహాలను పంచుకోండి. భగవద్గీత శ్లోకాల ఆధారంగా స్పష్టమైన దివ్య మార్గదర్శకత్వం పొందండి.'
            : 'Share your personal life situations, anxiety, or challenges. Receive direct spiritual wisdom and actionable guidance rooted in the Bhagavad Gita.'}
        </p>
      </div>

      {/* Input Box */}
      <form onSubmit={handleSubmit} className="bg-[#FDFCF8] rounded-2xl p-5 sm:p-6 border border-[#E8E2D2] shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1 border-b border-[#E8E2D2]/60">
          <label className={`block text-xs font-bold uppercase tracking-widest text-[#D47A2B] ${isTelugu ? 'font-telugu' : ''}`}>
            {isTelugu ? 'మీ సమస్యను లేదా ఆందోళనను వివరించండి:' : 'Describe your specific problem or emotional situation:'}
          </label>

          {/* Voice Input Language Selector & Mic Toggle */}
          <div className="flex items-center space-x-2">
            <div className="inline-flex bg-[#F7F3EA] p-0.5 rounded-lg border border-[#E8E2D2] text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setMicLang('en-US')}
                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${micLang === 'en-US' ? 'bg-[#1A1612] text-white shadow-2xs' : 'text-[#6D655E] hover:text-[#1A1612]'}`}
              >
                English Voice
              </button>
              <button
                type="button"
                onClick={() => setMicLang('te-IN')}
                className={`px-2.5 py-1 rounded-md font-telugu transition-colors cursor-pointer ${micLang === 'te-IN' ? 'bg-[#D47A2B] text-white shadow-2xs' : 'text-[#6D655E] hover:text-[#1A1612]'}`}
              >
                తెలుగు వాయిస్
              </button>
            </div>

            <button
              type="button"
              onClick={toggleListening}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-full font-bold text-xs transition-all shadow-sm cursor-pointer ${
                isListening
                  ? 'bg-red-600 text-white animate-pulse shadow-md ring-2 ring-red-300'
                  : 'bg-[#D47A2B] hover:bg-[#b8651f] text-white'
              }`}
              title={isListening ? 'Click to Stop Microphone' : 'Click to Speak (English & Telugu Voice)'}
            >
              {isListening ? (
                <>
                  <MicOff className="w-3.5 h-3.5 animate-bounce" />
                  <span>{isTelugu ? 'ఆపండి' : 'Stop Mic'}</span>
                </>
              ) : (
                <>
                  <Mic className="w-3.5 h-3.5" />
                  <span>{isTelugu ? 'వాయిస్ మాట్లాడండి' : 'Voice Input'}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Live Mic Listening or Error Status Indicator */}
        {micStatusText && (
          <div className={`border text-xs px-3.5 py-2 rounded-xl flex items-center space-x-2 animate-fadeIn ${
            isListening 
              ? 'bg-red-50 border-red-200 text-red-700' 
              : 'bg-amber-50 border-amber-200 text-amber-800'
          }`}>
            <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${isListening ? 'bg-red-600 animate-ping' : 'bg-amber-600'}`} />
            <span className="font-semibold">{micStatusText}</span>
          </div>
        )}

        <div className="relative">
          <textarea
            rows={3}
            value={problemText}
            onChange={(e) => setProblemText(e.target.value)}
            placeholder={
              micLang === 'te-IN'
                ? 'వాయిస్ బటన్ నొక్కి తెలుగులో మాట్లాడండి లేదా మీ సమస్యను ఇక్కడ టైప్ చేయండి...'
                : 'Example: I feel overwhelmed by career choices and anxiety...'
            }
            className={`w-full bg-white border border-[#E8E2D2] rounded-xl p-4 text-sm text-[#2D241E] placeholder-[#8E867D] focus:outline-none focus:ring-2 focus:ring-[#D47A2B]/40 focus:border-[#D47A2B] transition-all resize-none ${isTelugu ? 'font-telugu' : ''}`}
          />
        </div>

        {/* Quick Prompts */}
        <div className="space-y-1.5 pt-1">
          <span className={`text-[11px] font-bold text-[#6D655E] uppercase tracking-wider block ${isTelugu ? 'font-telugu' : ''}`}>
            {isTelugu ? 'ఉదాహరణ ప్రశ్నలు (నొక్కండి):' : 'Common Situations (click to ask):'}
          </span>
          <div className="flex flex-wrap gap-2">
            {quickPrompts.map((prompt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setProblemText(prompt)}
                className={`text-xs text-left px-3 py-1.5 rounded-lg bg-[#F7F3EA] border border-[#E8E2D2] text-[#2D241E] hover:border-[#D47A2B] hover:bg-[#D47A2B]/5 transition-colors cursor-pointer ${isTelugu ? 'font-telugu' : ''}`}
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading || !problemText.trim()}
          className={`w-full py-3.5 px-6 rounded-xl font-bold text-sm flex items-center justify-center space-x-2 transition-all cursor-pointer shadow-sm ${
            loading || !problemText.trim()
              ? 'bg-[#E8E2D2] text-[#8E867D] cursor-not-allowed'
              : 'bg-[#D47A2B] hover:bg-[#b8651f] text-white'
          }`}
        >
          {loading ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
              <span>{isTelugu ? 'దివ్య గీతా ఆదేశాన్ని విశ్లేషిస్తోంది...' : 'Consulting Bhagavad Gita Wisdom...'}</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>{isTelugu ? 'గీతా దివ్య మార్గదర్శనం పొందు' : 'Receive Gita Guidance'}</span>
            </>
          )}
        </button>
      </form>

      {/* Response Card */}
      {response && (
        <div className="bg-[#FDFCF8] border-2 border-[#D47A2B] rounded-2xl p-6 sm:p-8 shadow-md space-y-6 animate-fadeIn relative">
          {/* Header & Master Listen Button */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#E8E2D2] gap-3">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-full bg-[#D47A2B] text-white flex items-center justify-center font-bold text-lg shrink-0">
                🪷
              </div>
              <div>
                <h3 className={`text-lg font-bold text-[#1A1612] ${isTelugu ? 'font-telugu' : 'font-serif-sacred'}`}>
                  {isTelugu ? 'భగవద్గీత దివ్య ఆదేశము' : 'Divine Gita Guidance'}
                </h3>
                <p className="text-xs text-[#D47A2B] font-semibold">
                  {isTelugu ? `అధ్యాయం ${response.primaryVerse.chapter}, శ్లోకం ${response.primaryVerse.verseNumber}` : `Chapter ${response.primaryVerse.chapter}, Verse ${response.primaryVerse.verseNumber}`}
                </p>
              </div>
            </div>

            {/* Master Play Button: Listen to Everything */}
            <button
              onClick={handleSpeakAll}
              className={`px-4 py-2 rounded-full border text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shadow-xs ${
                playingSection === 'all'
                  ? 'bg-[#D47A2B] text-white border-[#D47A2B] animate-pulse'
                  : 'bg-[#F7F3EA] text-[#2D241E] border-[#E8E2D2] hover:bg-[#D47A2B] hover:text-white'
              }`}
              title={isTelugu ? 'మొత్తం సమాధానం వినండి' : 'Listen to entire guidance audio'}
            >
              {playingSection === 'all' ? (
                <>
                  <VolumeX className="w-4 h-4 text-white" />
                  <span>{isTelugu ? 'ఆడియో ఆపండి' : 'Stop Audio'}</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4 text-[#D47A2B]" />
                  <span>{isTelugu ? '🔊 సంపూర్ణ దివ్య ఆదేశం వినండి' : '🔊 Listen to Complete Guidance'}</span>
                </>
              )}
            </button>
          </div>

          {/* Sanskrit Sloka & Section Audio */}
          <div className="bg-[#F7F3EA]/60 border border-[#E8E2D2] rounded-xl p-5 text-center relative group">
            <div className="flex justify-end mb-2">
              <button
                onClick={handleSpeakVerse}
                className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer border ${
                  playingSection === 'verse'
                    ? 'bg-[#D47A2B] text-white border-[#D47A2B]'
                    : 'bg-white text-[#2D241E] border-[#E8E2D2] hover:border-[#D47A2B]'
                }`}
                title={isTelugu ? 'శ్లోకం వినండి' : 'Listen to Sloka'}
              >
                {playingSection === 'verse' ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-[#D47A2B]" />}
                <span>{playingSection === 'verse' ? (isTelugu ? 'ఆపండి' : 'Stop') : (isTelugu ? 'శ్లోకం వినండి' : 'Listen Sloka')}</span>
              </button>
            </div>
            <p className="text-lg sm:text-xl font-bold text-[#1A1612] font-serif-sacred whitespace-pre-line leading-relaxed italic">
              {response.primaryVerse.sanskritDevanagari}
            </p>
            {isTelugu && response.primaryVerse.sanskritTelugu && (
              <p className="mt-2 text-base text-[#2D241E] font-telugu font-semibold whitespace-pre-line">
                {response.primaryVerse.sanskritTelugu}
              </p>
            )}
            <p className={`mt-3 text-sm text-[#4A443E] italic border-t border-[#E8E2D2] pt-2 ${isTelugu ? 'font-telugu' : ''}`}>
              "{response.primaryVerse.translation}"
            </p>
          </div>

          {/* Guidance Explanation Section */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className={`text-xs font-black uppercase tracking-widest text-[#D47A2B] flex items-center gap-2 ${isTelugu ? 'font-telugu' : ''}`}>
                <MessageSquareHeart className="w-4 h-4 text-[#D47A2B]" />
                {isTelugu ? 'మీ పరిస్థితికి గీతా సమాధానం:' : 'Personal Spiritual Guidance:'}
              </h4>
              <button
                onClick={handleSpeakGuidance}
                className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer border ${
                  playingSection === 'guidance'
                    ? 'bg-[#D47A2B] text-white border-[#D47A2B]'
                    : 'bg-[#F7F3EA] text-[#2D241E] border-[#E8E2D2] hover:border-[#D47A2B]'
                }`}
                title={isTelugu ? 'మార్గదర్శనం వినండి' : 'Listen to Guidance'}
              >
                {playingSection === 'guidance' ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-[#D47A2B]" />}
                <span>{playingSection === 'guidance' ? (isTelugu ? 'ఆపండి' : 'Stop') : (isTelugu ? 'మార్గదర్శనం వినండి' : 'Listen Guidance')}</span>
              </button>
            </div>
            <p className={`text-base text-[#2D241E] leading-relaxed bg-[#F7F3EA]/30 p-4 rounded-xl border border-[#E8E2D2] ${isTelugu ? 'font-telugu' : ''}`}>
              {response.guidanceText}
            </p>
          </div>

          {/* Action Steps Section */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className={`text-xs font-black uppercase tracking-widest text-[#8B9D83] flex items-center gap-2 ${isTelugu ? 'font-telugu' : ''}`}>
                <CheckCircle2 className="w-4 h-4 text-[#8B9D83]" />
                {isTelugu ? 'నేటి నుండి పాటించాల్సిన 3 ప్రత్యక్ష చర్యలు:' : '3 Actionable Steps to Apply Today:'}
              </h4>
              <button
                onClick={handleSpeakActions}
                className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer border ${
                  playingSection === 'actions'
                    ? 'bg-[#8B9D83] text-white border-[#8B9D83]'
                    : 'bg-[#F7F3EA] text-[#2D241E] border-[#E8E2D2] hover:border-[#8B9D83]'
                }`}
                title={isTelugu ? 'చర్యలు వినండి' : 'Listen to Action Steps'}
              >
                {playingSection === 'actions' ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-[#8B9D83]" />}
                <span>{playingSection === 'actions' ? (isTelugu ? 'ఆపండి' : 'Stop') : (isTelugu ? '3 చర్యలు వినండి' : 'Listen Steps')}</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {response.actionSteps.map((step, idx) => (
                <div key={idx} className="flex items-start space-x-3 bg-white p-3.5 rounded-xl border border-[#E8E2D2] shadow-2xs">
                  <span className="w-6 h-6 rounded-full bg-[#D47A2B] text-white font-extrabold text-xs flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <p className={`text-sm text-[#2D241E] font-medium ${isTelugu ? 'font-telugu' : ''}`}>
                    {step}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Recommended Mantra Section */}
          {response.recommendedMantra && (
            <div className="bg-[#D47A2B]/10 border border-[#D47A2B]/20 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
              <div>
                <span className={`text-xs font-bold text-[#D47A2B] uppercase tracking-wider block mb-0.5 ${isTelugu ? 'font-telugu' : ''}`}>
                  {isTelugu ? 'సిఫార్సు చేయబడిన సాధనా మంత్రం:' : 'Recommended Contemplation Mantra:'}
                </span>
                <span className="text-base sm:text-lg font-bold text-[#1A1612] font-serif-sacred">
                  {response.recommendedMantra}
                </span>
              </div>
              <button
                onClick={handleSpeakMantraSection}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer border shrink-0 ${
                  playingSection === 'mantra'
                    ? 'bg-[#D47A2B] text-white border-[#D47A2B]'
                    : 'bg-white text-[#2D241E] border-[#E8E2D2] hover:border-[#D47A2B]'
                }`}
                title={isTelugu ? 'మంత్రం వినండి' : 'Listen to Mantra'}
              >
                {playingSection === 'mantra' ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-[#D47A2B]" />}
                <span>{playingSection === 'mantra' ? (isTelugu ? 'ఆపండి' : 'Stop') : (isTelugu ? 'మంత్రం వినండి' : 'Listen Mantra')}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
