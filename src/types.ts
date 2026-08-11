export type Language = 'en' | 'te';

export type ProblemTagId = 
  | 'anxiety' 
  | 'anger' 
  | 'focus' 
  | 'career_confusion' 
  | 'grief_loss' 
  | 'burnout' 
  | 'self_doubt' 
  | 'attachment'
  | 'fear';

export interface ProblemTag {
  id: ProblemTagId;
  labelEn: string;
  labelTe: string;
  iconName: string;
  descriptionEn: string;
  descriptionTe: string;
  color: string;
}

export interface Verse {
  id: number;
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
  problemTags: ProblemTagId[];
}

export interface Chapter {
  number: number;
  titleSanskrit: string;
  titleEnglish: string;
  titleTelugu: string;
  summaryEnglish: string;
  summaryTelugu: string;
  versesCount: number;
}

export interface AiCounselorResponse {
  problemSummary: string;
  primaryVerse: {
    chapter: number;
    verseNumber: number;
    sanskritDevanagari: string;
    translation: string;
  };
  guidanceText: string;
  actionSteps: string[];
  recommendedMantra?: string;
}

export interface SavedJournalEntry {
  id: string;
  verseId: number;
  chapter: number;
  verseNumber: number;
  sanskritText: string;
  note: string;
  createdAt: string;
}
