import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { 
  Compass, 
  Sparkles, 
  Bookmark, 
  Grid,
  Smartphone,
  Download,
  X,
  Share,
  CheckCircle2
} from 'lucide-react';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  language: 'en' | 'te';
  setLanguage: (lang: 'en' | 'te') => void;
  savedCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  language,
  setLanguage,
  savedCount,
}) => {
  const { t, i18n } = useTranslation();
  const [showMobileModal, setShowMobileModal] = useState<boolean>(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(false);
  const [isOnline, setIsOnline] = useState<boolean>(() => typeof navigator !== 'undefined' ? navigator.onLine : true);

  const isTelugu = language === 'te';

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const handleOnlineStatus = () => setIsOnline(navigator.onLine);

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('online', handleOnlineStatus);
    window.addEventListener('offline', handleOnlineStatus);

    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('online', handleOnlineStatus);
      window.removeEventListener('offline', handleOnlineStatus);
    };
  }, []);

  const handleInstallPWA = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstalled(true);
      }
      setDeferredPrompt(null);
    } else {
      setShowMobileModal(true);
    }
  };

  const navItems = [
    { id: 'problem_solver', labelKey: 'tabs.problem_solver', icon: Compass },
    { id: 'chapters', labelKey: 'tabs.chapters', icon: Grid },
    { id: 'ai_counselor', labelKey: 'tabs.ai_counselor', icon: Sparkles, badge: 'AI' },
    { id: 'saved', labelKey: 'tabs.saved', icon: Bookmark, count: savedCount },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#FDFCF8]/95 backdrop-blur-md text-[#2D241E] border-b border-[#E8E2D2] shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 sm:h-20">
            
            {/* App Logo & Title */}
            <div 
              className="flex items-center space-x-3.5 cursor-pointer group"
              onClick={() => setActiveTab('problem_solver')}
            >
              <div className="w-10 h-10 sm:w-11 sm:h-11 bg-[#D47A2B] rounded-full flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                <span className="text-xl sm:text-2xl text-white">🪷</span>
              </div>
              <div>
                <h1 className="text-lg sm:text-xl font-bold tracking-tight text-[#1A1612] font-serif-sacred flex items-center gap-2">
                  {t('app_title')}
                </h1>
                <p className="text-[10px] uppercase tracking-widest text-[#D47A2B] font-semibold hidden sm:block">
                  {t('app_subtitle')}
                </p>
              </div>
            </div>

            {/* Language, Offline Badge & Install Mobile App */}
            <div className="flex items-center space-x-2 sm:space-x-3">
              {/* Offline Ready Status Badge */}
              <div 
                className={`hidden md:flex items-center space-x-1.5 px-3 py-1 rounded-full text-[11px] font-bold shadow-2xs border ${
                  isOnline 
                    ? 'bg-[#15803D]/10 text-[#15803D] border-[#15803D]/20' 
                    : 'bg-[#D47A2B]/10 text-[#D47A2B] border-[#D47A2B]/30'
                }`}
                title={isTelugu ? 'ఇంటర్నెట్ లేకుండా 700 శ్లోకాలు పనిచేస్తాయి' : '100% Offline Capable - 700 Verses Pre-loaded'}
              >
                <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-[#15803D] animate-pulse' : 'bg-[#D47A2B]'}`} />
                <span>
                  {isOnline 
                    ? (isTelugu ? '700 శ్లోకాలు ఆఫ్‌లైన్ సిద్ధం' : '700 Verses Offline Ready') 
                    : (isTelugu ? 'ఆఫ్‌లైన్ మోడ్ (700 శ్లోకాలు)' : 'Offline Mode (700 Verses)')}
                </span>
              </div>

              {/* Install Mobile App Button */}
              <button
                onClick={handleInstallPWA}
                className="bg-[#1A1612] hover:bg-[#D47A2B] text-white px-3 sm:px-4 py-1.5 rounded-full text-xs font-bold flex items-center space-x-1.5 transition-all cursor-pointer shadow-xs"
                title={isTelugu ? 'మొబైల్ యాప్‌గా ఇన్‌స్టాల్ చేసుకోండి' : 'Install as Mobile App'}
              >
                <Smartphone className="w-3.5 h-3.5 text-[#D47A2B]" />
                <span className="hidden sm:inline">
                  {isInstalled
                    ? isTelugu ? 'యాప్ ఇన్‌స్టాల్ అయింది' : 'App Installed'
                    : isTelugu ? 'యాప్ ఇన్‌స్టాల్ చేయండి' : 'Install Mobile App'}
                </span>
                <span className="sm:hidden">
                  {isTelugu ? 'యాప్' : 'App'}
                </span>
              </button>

              {/* Global Language Pill Toggle */}
              <div className="flex bg-[#E8E2D2] rounded-full p-1 shadow-inner items-center">
                <button
                  onClick={() => {
                    if (language !== 'en') {
                      setLanguage('en');
                      i18n.changeLanguage('en');
                    }
                  }}
                  className={`px-3 sm:px-4 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    language === 'en'
                      ? 'bg-white text-[#1A1612] shadow-sm'
                      : 'text-[#6D655E] hover:bg-white/50'
                  }`}
                >
                  EN
                </button>
                <button
                  onClick={() => {
                    if (language !== 'te') {
                      setLanguage('te');
                      i18n.changeLanguage('te');
                    }
                  }}
                  className={`px-3 sm:px-4 py-1 rounded-full text-xs font-bold font-telugu transition-all cursor-pointer ${
                    language === 'te'
                      ? 'bg-white text-[#1A1612] shadow-sm'
                      : 'text-[#6D655E] hover:bg-white/50'
                  }`}
                >
                  తెలుగు
                </button>
              </div>
            </div>
          </div>

          {/* Tab Navigation */}
          <nav className="flex space-x-1 sm:space-x-2 overflow-x-auto pb-2 scrollbar-none pt-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center space-x-2 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#D47A2B] text-white shadow-sm'
                      : 'text-[#6D655E] hover:text-[#D47A2B] hover:bg-[#F7F3EA]'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-[#D47A2B]'}`} />
                  <span>{t(item.labelKey)}</span>
                  {item.badge && (
                    <span className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-full ${isActive ? 'bg-white text-[#D47A2B]' : 'bg-[#D47A2B]/10 text-[#D47A2B]'}`}>
                      {item.badge}
                    </span>
                  )}
                  {item.count !== undefined && item.count > 0 && (
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${isActive ? 'bg-white text-[#D47A2B]' : 'bg-[#D47A2B] text-white'}`}>
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Mobile App Install Instructions Modal */}
      {showMobileModal && (
        <div className="fixed inset-0 z-50 bg-[#1A1612]/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-[#FDFCF8] rounded-3xl max-w-lg w-full border border-[#E8E2D2] shadow-2xl p-6 sm:p-7 space-y-5 relative">
            <button
              onClick={() => setShowMobileModal(false)}
              className="absolute right-4 top-4 text-[#8E867D] hover:text-[#2D241E] p-1.5 rounded-full hover:bg-[#F7F3EA] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center space-x-3.5 border-b border-[#E8E2D2] pb-4">
              <div className="w-12 h-12 rounded-2xl bg-[#D47A2B] text-white flex items-center justify-center shadow-md">
                <Smartphone className="w-6 h-6" />
              </div>
              <div>
                <h3 className={`text-lg font-bold text-[#1A1612] ${isTelugu ? 'font-telugu' : ''}`}>
                  {isTelugu ? 'ఈ యాప్‌ను మీ మొబైల్‌లో ఇన్స్టాల్ చేసుకోండి' : 'Use Bhagavad Gita as a Mobile App'}
                </h3>
                <p className="text-xs text-[#D47A2B] font-semibold">
                  {isTelugu ? 'ప్లేస్టోర్ లేదా క్రోమ్ లేకుండా నేరుగా యాప్‌లా పనిచేస్తుంది' : 'Full-screen app mode with launcher icon'}
                </p>
              </div>
            </div>

            <div className="space-y-4 text-xs text-[#2D241E]">
              {/* Option 1: Chrome / Android */}
              <div className="bg-[#F7F3EA] p-4 rounded-2xl border border-[#E8E2D2] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-[#1A1612] flex items-center gap-1.5 text-xs">
                    <Download className="w-4 h-4 text-[#D47A2B]" />
                    <span>{isTelugu ? '1. ఆండ్రాయిడ్ (Chrome) లో ఇన్స్టాల్ చేయడం:' : '1. Android (Google Chrome):'}</span>
                  </span>
                  <span className="text-[10px] bg-[#D47A2B]/10 text-[#D47A2B] font-bold px-2 py-0.5 rounded-full">
                    Recommended
                  </span>
                </div>
                <ol className="list-decimal pl-4 space-y-1 text-[#6D655E] leading-relaxed">
                  <li>
                    {isTelugu
                      ? 'క్రోమ్ బ్రౌజర్ కుడి వైపు పైన ఉన్న 3 చుక్కలు (⋮) పై క్లిక్ చేయండి.'
                      : 'Tap the 3 dots (⋮) in the top-right corner of Chrome.'}
                  </li>
                  <li>
                    {isTelugu
                      ? '‘Add to Home screen’ లేదా ‘Install app’ ఎంచుకోండి.'
                      : 'Select "Add to Home screen" or "Install app".'}
                  </li>
                  <li>
                    {isTelugu
                      ? '‘Add’ నొక్కగానే మీ మొబైల్ హోమ్ స్క్రీన్‌పై శ్రీమద్భగవద్గీత యాప్ పగలు వచ్చి నేరుగా రన్ అవుతుంది.'
                      : 'Tap "Install" / "Add". A Bhagavad Gita app icon will be added to your phone!'}
                  </li>
                </ol>
              </div>

              {/* Option 2: iOS / Safari */}
              <div className="bg-[#F7F3EA] p-4 rounded-2xl border border-[#E8E2D2] space-y-2">
                <span className="font-extrabold text-[#1A1612] flex items-center gap-1.5 text-xs">
                  <Share className="w-4 h-4 text-[#D47A2B]" />
                  <span>{isTelugu ? '2. ఐఫోన్ / ఐప్యాడ్ (iOS Safari):' : '2. iPhone / iPad (iOS Safari):'}</span>
                </span>
                <ol className="list-decimal pl-4 space-y-1 text-[#6D655E] leading-relaxed">
                  <li>
                    {isTelugu
                      ? 'సఫారీ (Safari) బ్రౌజర్‌లో క్రింది భాగంలో ఉన్న షేర్ బటన్ (Share icon) నొక్కండి.'
                      : 'Tap the Share icon at the bottom of Safari.'}
                  </li>
                  <li>
                    {isTelugu
                      ? '‘Add to Home Screen’ ఎంచుకోండి.'
                      : 'Scroll down and select "Add to Home Screen".'}
                  </li>
                  <li>
                    {isTelugu
                      ? 'కుడి పైన ‘Add’ నొక్కండి.'
                      : 'Tap "Add" in the top-right corner.'}
                  </li>
                </ol>
              </div>

              {/* Option 3: Android APK / App Store */}
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl space-y-1">
                <p className="font-bold text-[#1A1612] flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>{isTelugu ? '3. స్థానిక Android/iOS .APK ప్యాకేజ్:' : '3. Building Native Android APK (.apk):'}</span>
                </p>
                <p className="text-[11px] text-[#6D655E] leading-normal">
                  {isTelugu
                    ? 'ఈ వెబ్ యాప్ Capacitor లేదా React Native ద్వారా పూర్తి స్థాయి Android APK గా కూడా మార్చవచ్చు. PWA ఉపయోగించి మీరు బ్రౌజర్ ఐకాన్ లేకుండానే యాప్‌లా వాడవచ్చు.'
                    : 'This app is standard web + PWA standard. You can also package it into an Android .APK using Capacitor or WebToNative to distribute on Google Play Store.'}
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-[#E8E2D2]">
              <button
                onClick={() => setShowMobileModal(false)}
                className="bg-[#D47A2B] hover:bg-[#B6621D] text-white px-5 py-2 text-xs font-bold rounded-full transition-colors cursor-pointer"
              >
                {isTelugu ? 'అర్థమైంది' : 'Got it!'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

