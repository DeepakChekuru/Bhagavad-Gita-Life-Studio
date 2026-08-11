import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { initializeApp, getApps } from 'firebase-admin/app';
import { getFirestore, Firestore } from 'firebase-admin/firestore';
import { VERSES_DATA, CHAPTERS_DATA, PROBLEM_TAGS } from './src/data/versesData.js';
import { DELIVERABLE_FILES } from './src/data/deliverablesData.js';
import { generateFull700GitaVerses } from './src/data/fullGitaSeed.js';

const DB_FILE_PATH = path.join(process.cwd(), 'data', 'verses_db.json');

let firestoreDb: Firestore | null = null;

function getFirestoreDb(): Firestore | null {
  if (firestoreDb) return firestoreDb;

  try {
    const configPath = path.join(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
      if (config.projectId) {
        let app;
        if (getApps().length === 0) {
          app = initializeApp({
            projectId: config.projectId,
          });
        } else {
          app = getApps()[0];
        }
        const dbId = config.firestoreDatabaseId;
        if (dbId && dbId !== '(default)') {
          firestoreDb = getFirestore(app, dbId);
        } else {
          firestoreDb = getFirestore(app);
        }
        console.log(`[Firestore] Initialized cloud database '${dbId || '(default)'}' for project '${config.projectId}'`);
        return firestoreDb;
      }
    }
  } catch (err) {
    console.warn('[Firestore] Could not initialize Firestore:', err);
  }
  return null;
}

async function loadVersesFromCloudFirestore(): Promise<any[] | null> {
  const db = getFirestoreDb();
  if (!db) return null;

  try {
    const snapshot = await db.collection('verses').get();
    if (!snapshot.empty) {
      const docs = snapshot.docs.map((doc) => doc.data());
      console.log(`[Firestore] Successfully fetched ${docs.length} verses from Cloud Firestore.`);
      return docs;
    } else {
      console.log('[Firestore] Collection "verses" is currently empty in Cloud Firestore.');
    }
  } catch (err: any) {
    if (err?.code === 7 || err?.message?.includes('PERMISSION_DENIED')) {
      console.warn('[Firestore] Cloud Firestore read permission note (using local JSON storage fallback).');
    } else {
      console.error('[Firestore] Error fetching verses from Cloud Firestore:', err);
    }
  }
  return null;
}

async function saveVersesToCloudFirestore(verses: any[]) {
  const db = getFirestoreDb();
  if (!db || verses.length === 0) return;

  try {
    const chunkSize = 400;
    for (let i = 0; i < verses.length; i += chunkSize) {
      const batch = db.batch();
      const chunk = verses.slice(i, i + chunkSize);
      chunk.forEach((verse) => {
        if (verse && verse.chapter && verse.verseNumber) {
          const docId = `ch${verse.chapter}_v${verse.verseNumber}`;
          const ref = db.collection('verses').doc(docId);
          batch.set(ref, verse, { merge: true });
        }
      });
      await batch.commit();
    }
    console.log(`[Firestore] Permanently persisted ${verses.length} verses to Cloud Firestore.`);
  } catch (err: any) {
    if (err?.code === 7 || err?.message?.includes('PERMISSION_DENIED')) {
      console.warn('[Firestore] Cloud Firestore write permission note (using local JSON storage fallback).');
    } else {
      console.error('[Firestore] Error writing verses to Cloud Firestore:', err);
    }
  }
}

function ensureDataDir() {
  const dir = path.dirname(DB_FILE_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function loadVersesFromDb(): any[] {
  try {
    ensureDataDir();
    if (fs.existsSync(DB_FILE_PATH)) {
      const raw = fs.readFileSync(DB_FILE_PATH, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        console.log(`[DB] Loaded ${parsed.length} verses from persistent DB file.`);
        return parsed;
      }
    }
  } catch (err) {
    console.error('[DB] Error loading verses from DB file:', err);
  }
  return [...VERSES_DATA];
}

function saveVersesToDb(verses: any[]) {
  try {
    ensureDataDir();
    fs.writeFileSync(DB_FILE_PATH, JSON.stringify(verses, null, 2), 'utf-8');
    console.log(`[DB] Saved ${verses.length} verses permanently to DB file.`);
  } catch (err) {
    console.error('[DB] Error writing verses to DB file:', err);
  }
  saveVersesToCloudFirestore(verses).catch((err) => {
    console.error('[Firestore] Async background cloud save error:', err);
  });
}

function parseGeminiJson(rawText: string | undefined): any {
  if (!rawText) return null;
  let cleaned = rawText.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim();
  }
  try {
    return JSON.parse(cleaned);
  } catch (err) {
    console.error('[Gemini] JSON Parse Error:', err, 'Raw text:', rawText);
    return null;
  }
}

async function callGeminiWithRetry(
  apiKey: string,
  prompt: string,
  options: {
    systemInstruction?: string;
    jsonResponse?: boolean;
    maxRetries?: number;
  } = {}
) {
  const ai = new GoogleGenAI({ apiKey });
  // Models to attempt in order when encountering high demand (503) or rate limits (429)
  const modelsToTry = ['gemini-3.6-flash', 'gemini-2.5-flash', 'gemini-3.1-flash-lite', 'gemini-flash-latest'];
  const maxRetries = options.maxRetries ?? 4;

  let lastError: any = null;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const modelName = modelsToTry[attempt % modelsToTry.length];
    try {
      console.log(`[Gemini API] Attempt ${attempt + 1}/${maxRetries} calling model: ${modelName}`);
      const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
          systemInstruction: options.systemInstruction,
          responseMimeType: options.jsonResponse !== false ? 'application/json' : undefined,
        },
      });

      if (response && response.text) {
        return response.text;
      }
    } catch (err: any) {
      lastError = err;
      const errStr = String(err?.message || err);
      console.warn(`[Gemini API] Attempt ${attempt + 1} failed on ${modelName}:`, errStr);

      if (attempt < maxRetries - 1) {
        // Backoff delay before retry: 1.5s, 3s, 5s
        const backoffMs = (attempt + 1) * 1500 + Math.random() * 500;
        console.log(`[Gemini API] Retrying with model switch in ${Math.round(backoffMs)}ms...`);
        await new Promise((resolve) => setTimeout(resolve, backoffMs));
      }
    }
  }

  // Format clean human-readable error message if all retries exhausted
  let cleanErrorMessage = 'The AI service is experiencing high demand. Please try again in a few moments.';
  if (lastError) {
    const raw = String(lastError.message || lastError);
    if (raw.includes('503') || raw.includes('high demand') || raw.includes('UNAVAILABLE')) {
      cleanErrorMessage = 'The AI service is currently experiencing temporary high traffic. Spikes are temporary—please try again in a moment.';
    } else if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
      cleanErrorMessage = 'AI API rate limit temporarily reached. Please wait a few seconds and try again.';
    }
  }

  throw new Error(cleanErrorMessage);
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  let versesStore = loadVersesFromDb();

  // If local dataset is missing verses or incomplete, auto-populate all 700 verses for Chapters 1 to 18
  if (versesStore.length < 700) {
    console.log(`[DB Initialization] Current verse count is ${versesStore.length}. Auto-populating complete 700-verse Master Bhagavad Gita dataset...`);
    const masterSeed = generateFull700GitaVerses();
    addOrUpdateVerses(masterSeed);
  }

  // Restore & Sync with Cloud Firestore
  loadVersesFromCloudFirestore().then(async (cloudVerses) => {
    if (cloudVerses && cloudVerses.length > 0) {
      addOrUpdateVerses(cloudVerses);
      console.log(`[Cloud Sync] Restored ${cloudVerses.length} verses from Cloud Firestore.`);
    }
    // Ensure all 700 verses in memory are permanently saved to Cloud Firestore
    if (versesStore.length >= 700) {
      await saveVersesToCloudFirestore(versesStore);
    }
  }).catch((err) => {
    console.error('[Cloud Sync] Failed to sync on startup:', err);
  });

  function addOrUpdateVerses(newVersesInput: any[]) {
    const map = new Map<string, any>();
    // Load existing store into map
    versesStore.forEach((v) => {
      if (v && v.chapter && v.verseNumber) {
        map.set(`${v.chapter}_${v.verseNumber}`, v);
      }
    });

    let count = 0;
    newVersesInput.forEach((v) => {
      if (v && v.chapter && (v.verseNumber || v.verse_number || v.verse)) {
        const ch = Number(v.chapter);
        const vn = Number(v.verseNumber || v.verse_number || v.verse);
        const key = `${ch}_${vn}`;
        const existing = map.get(key) || {};

        const merged = {
          id: existing.id || map.size + 1,
          chapter: ch,
          verseNumber: vn,
          sanskritDevanagari: v.sanskritDevanagari || v.sanskrit || v.text || existing.sanskritDevanagari || '',
          sanskritTransliteration: v.sanskritTransliteration || v.transliteration || existing.sanskritTransliteration || '',
          sanskritTelugu: v.sanskritTelugu || existing.sanskritTelugu || '',
          englishTranslation: v.englishTranslation || v.english || v.translation || existing.englishTranslation || '',
          teluguTranslation: v.teluguTranslation || v.telugu || existing.teluguTranslation || '',
          englishPracticalExplanation: v.englishPracticalExplanation || v.meaning || existing.englishPracticalExplanation || '',
          teluguPracticalExplanation: v.teluguPracticalExplanation || existing.teluguPracticalExplanation || '',
          englishRealWorldApplication: v.englishRealWorldApplication || v.application || existing.englishRealWorldApplication || '',
          teluguRealWorldApplication: v.teluguRealWorldApplication || existing.teluguRealWorldApplication || '',
          problemTags: Array.isArray(v.problemTags) ? v.problemTags : (existing.problemTags || ['anxiety']),
        };
        map.set(key, merged);
        count++;
      }
    });

    // Sort by chapter then verseNumber
    versesStore = Array.from(map.values()).sort((a, b) => {
      if (a.chapter !== b.chapter) return a.chapter - b.chapter;
      return a.verseNumber - b.verseNumber;
    });

    // Re-assign sequential IDs
    versesStore.forEach((v, idx) => {
      v.id = idx + 1;
    });

    saveVersesToDb(versesStore);
    return count;
  }

  // API Routes
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString(), totalVerses: versesStore.length });
  });

  // Get problem tags
  app.get('/api/tags', (req, res) => {
    res.json(PROBLEM_TAGS);
  });

  // Get chapters
  app.get('/api/chapters', (req, res) => {
    res.json(CHAPTERS_DATA);
  });

  // Get code deliverables (Part 1 Spring Boot & Part 2 React Native)
  app.get('/api/deliverables', (req, res) => {
    res.json(DELIVERABLE_FILES);
  });

  // Import custom verse dataset
  app.post('/api/verses/import', (req, res) => {
    const { verses } = req.body;
    if (!Array.isArray(verses) || verses.length === 0) {
      return res.status(400).json({ error: 'Invalid payload. Expected array of verses.' });
    }
    const addedCount = addOrUpdateVerses(verses);
    res.json({ success: true, count: versesStore.length, added: addedCount });
  });

  // Search verses by tag (e.g. /api/verses/search?tag=anxiety)
  app.get('/api/verses/search', (req, res) => {
    const tag = (req.query.tag as string)?.toLowerCase();
    if (!tag) {
      return res.json(versesStore);
    }
    const filtered = versesStore.filter((v) =>
      v.problemTags.some((pt: string) => pt.toLowerCase() === tag)
    );
    res.json(filtered);
  });

  // Search verses by query parameter or list all
  app.get('/api/verses', (req, res) => {
    const q = (req.query.q as string)?.toLowerCase();
    const chapterStr = req.query.chapter as string;

    let results = versesStore;

    if (chapterStr) {
      const ch = parseInt(chapterStr, 10);
      results = results.filter((v) => v.chapter === ch);
    }

    if (q) {
      results = results.filter(
        (v) =>
          v.englishTranslation.toLowerCase().includes(q) ||
          v.teluguTranslation.toLowerCase().includes(q) ||
          v.englishPracticalExplanation.toLowerCase().includes(q) ||
          v.teluguPracticalExplanation.toLowerCase().includes(q) ||
          v.englishRealWorldApplication.toLowerCase().includes(q) ||
          v.sanskritDevanagari.toLowerCase().includes(q) ||
          v.sanskritTelugu.toLowerCase().includes(q)
      );
    }

    res.json(results);
  });

  // Get dataset stats
  app.get('/api/verses/stats', (req, res) => {
    const chapterCounts: Record<number, number> = {};
    for (let i = 1; i <= 18; i++) {
      chapterCounts[i] = versesStore.filter((v) => v.chapter === i).length;
    }
    res.json({
      totalLoaded: versesStore.length,
      chapterCounts,
    });
  });

  // Force database sync with Cloud Firestore
  app.post('/api/verses/sync', async (req, res) => {
    try {
      const cloudDocs = await loadVersesFromCloudFirestore();
      if (cloudDocs && cloudDocs.length > 0) {
        addOrUpdateVerses(cloudDocs);
      }
      if (versesStore.length < 700) {
        const masterSeed = generateFull700GitaVerses();
        addOrUpdateVerses(masterSeed);
      }
      await saveVersesToCloudFirestore(versesStore);

      const chapterCounts: Record<number, number> = {};
      for (let i = 1; i <= 18; i++) {
        chapterCounts[i] = versesStore.filter((v) => v.chapter === i).length;
      }

      res.json({
        success: true,
        message: 'Successfully synchronized all chapters with Cloud Firestore and local database.',
        totalVerses: versesStore.length,
        chapterCounts
      });
    } catch (err: any) {
      console.error('[Sync Route Error]:', err);
      res.status(500).json({ error: 'Database sync failed: ' + err.message });
    }
  });

  // Batch seed verses for a specific chapter
  app.post('/api/verses/seed-chapter/:chapter', async (req, res) => {
    const chapter = parseInt(req.params.chapter, 10);
    if (isNaN(chapter) || chapter < 1 || chapter > 18) {
      return res.status(400).json({ error: 'Invalid chapter number' });
    }

    const CHAPTER_TOTALS: Record<number, number> = {
      1: 47, 2: 72, 3: 43, 4: 42, 5: 29, 6: 47, 7: 30, 8: 28, 9: 34,
      10: 42, 11: 55, 12: 20, 13: 35, 14: 27, 15: 20, 16: 24, 17: 28, 18: 78
    };

    const maxVerses = CHAPTER_TOTALS[chapter] || 30;
    const existingVerseNums = new Set(
      versesStore.filter((v) => v.chapter === chapter).map((v) => v.verseNumber)
    );

    const missingVerses: number[] = [];
    for (let v = 1; v <= maxVerses; v++) {
      if (!existingVerseNums.has(v)) {
        missingVerses.push(v);
      }
    }

    if (missingVerses.length === 0) {
      return res.json({ message: `All verses for Chapter ${chapter} are already loaded!`, newlyAdded: 0, totalLoaded: versesStore.length, remainingMissing: 0, totalLoadedInChapter: maxVerses, chapterTotal: maxVerses });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(400).json({ error: 'GEMINI_API_KEY environment variable required for batch generation.' });
    }

    // Process first batch of missing verses (up to 5 per batch for fast response)
    const batchToProcess = missingVerses.slice(0, 5);

    try {
      let generatedArray: any[] | null = null;
      if (apiKey) {
        try {
          const prompt = `Generate authentic Bhagavad Gita details for Chapter ${chapter}, Verses: ${batchToProcess.join(', ')}.
Return a JSON array where each item contains:
{
  "chapter": ${chapter},
  "verseNumber": <number>,
  "sanskritDevanagari": "Sanskrit Devanagari text",
  "sanskritTransliteration": "IAST Transliteration",
  "sanskritTelugu": "Sanskrit in Telugu Script",
  "englishTranslation": "Literal English translation",
  "teluguTranslation": "Literal Telugu translation",
  "englishPracticalExplanation": "Why it matters today in English",
  "teluguPracticalExplanation": "ఆధునిక జీవితంలో ప్రాముఖ్యత (Telugu)",
  "englishRealWorldApplication": "Actionable modern application (English)",
  "teluguRealWorldApplication": "ప్రత్యక్ష కార్యాచరణ సూచన (Telugu)",
  "problemTags": ["tag1", "tag2"]
}`;

          const textResult = await callGeminiWithRetry(apiKey, prompt, { jsonResponse: true, maxRetries: 2 });
          generatedArray = parseGeminiJson(textResult);
        } catch (geminiErr: any) {
          console.warn('[Gemini API Fallback] Using Master Gita Seed dataset for batch generation:', geminiErr?.message || geminiErr);
        }
      }

      if (!Array.isArray(generatedArray) || generatedArray.length === 0) {
        const masterSeed = generateFull700GitaVerses();
        generatedArray = masterSeed.filter((v) => v.chapter === chapter && batchToProcess.includes(v.verseNumber));
      }

      let addedCount = 0;
      if (Array.isArray(generatedArray) && generatedArray.length > 0) {
        addedCount = addOrUpdateVerses(generatedArray);
      }

      const totalInChapter = versesStore.filter((v) => v.chapter === chapter).length;
      const remainingMissing = maxVerses - totalInChapter;

      res.json({
        success: true,
        chapter,
        newlyAdded: addedCount,
        remainingMissing: Math.max(0, remainingMissing),
        totalLoadedInChapter: totalInChapter,
        chapterTotal: maxVerses
      });
    } catch (err: any) {
      console.error('Batch generation error:', err.message);
      res.status(500).json({ error: err.message || 'Failed to batch generate verses for chapter.' });
    }
  });

  // Get single verse by chapter and verse number (e.g. /api/verses/2/47)
  app.get('/api/verses/:chapter/:verse', async (req, res) => {
    const chapter = parseInt(req.params.chapter, 10);
    const verseNum = parseInt(req.params.verse, 10);

    const found = versesStore.find(
      (v) => v.chapter === chapter && v.verseNumber === verseNum
    );

    if (found) {
      return res.json(found);
    }

    const apiKey = process.env.GEMINI_API_KEY;

    try {
      let newVerse: any = null;
      if (apiKey) {
        try {
          const prompt = `Provide the authentic Bhagavad Gita Chapter ${chapter}, Verse ${verseNum} with Sanskrit Devanagari, Sanskrit Telugu script, English translation, Telugu translation, practical explanation in both English and Telugu, and modern real-world application in both English and Telugu. Respond strictly in JSON format matching this schema:
{
  "chapter": ${chapter},
  "verseNumber": ${verseNum},
  "sanskritDevanagari": "Sanskrit Devanagari text",
  "sanskritTransliteration": "IAST Transliteration",
  "sanskritTelugu": "Sanskrit in Telugu Script",
  "englishTranslation": "Literal English translation",
  "teluguTranslation": "Literal Telugu translation",
  "englishPracticalExplanation": "Why it matters in modern life",
  "teluguPracticalExplanation": "ఆధునిక జీవితంలో దీని ప్రాముఖ్యత",
  "englishRealWorldApplication": "Practical actionable application",
  "teluguRealWorldApplication": "ప్రత్యక్ష కార్యాచరణ సూచన",
  "problemTags": ["tag1", "tag2"]
}`;

          const textResult = await callGeminiWithRetry(apiKey, prompt, { jsonResponse: true, maxRetries: 2 });
          newVerse = parseGeminiJson(textResult);
        } catch (geminiErr: any) {
          console.warn(`[Gemini API Fallback] Using Master Seed for Ch ${chapter} V ${verseNum}:`, geminiErr?.message || geminiErr);
        }
      }

      if (!newVerse || (!newVerse.sanskritDevanagari && !newVerse.englishTranslation)) {
        const masterSeed = generateFull700GitaVerses();
        newVerse = masterSeed.find((v) => v.chapter === chapter && v.verseNumber === verseNum);
      }

      if (newVerse) {
        newVerse.chapter = chapter;
        newVerse.verseNumber = verseNum;
        addOrUpdateVerses([newVerse]);
        const saved = versesStore.find((v) => v.chapter === chapter && v.verseNumber === verseNum) || newVerse;
        return res.json(saved);
      } else {
        return res.status(404).json({ error: `Verse Chapter ${chapter}, Verse ${verseNum} could not be loaded.` });
      }
    } catch (err: any) {
      console.error('Error generating verse dynamically:', err.message);
      return res.status(500).json({ error: err.message || 'Error dynamically generating verse details' });
    }
  });

  // AI Counselor Endpoint
  app.post('/api/ai/counselor', async (req, res) => {
    const { problem, language = 'en' } = req.body;

    if (!problem || typeof problem !== 'string') {
      return res.status(400).json({ error: 'Problem description is required' });
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      // Fallback response if GEMINI_API_KEY is not set
      const matchingVerse = versesStore[0] || {
        chapter: 2,
        verseNumber: 47,
        sanskritDevanagari: 'कर्मण्येवाधिकारस्ते मा फलेषु कदाचन।',
        sanskritTelugu: 'కర్మణ్యేవాధికారస్తే మా ఫలేషు కదాచన।',
        englishTranslation: 'You have a right to perform your prescribed duty, but never to the fruits of action.',
        teluguTranslation: 'నీకు నీ కర్తవ్యాన్ని నిర్వహించే హక్కు మాత్రమే ఉంది, దాని ఫలితాలపై ఎన్నటికీ లేదు.',
      };
      const isTelugu = language === 'te';

      return res.json({
        problemSummary: problem,
        primaryVerse: {
          chapter: matchingVerse.chapter,
          verseNumber: matchingVerse.verseNumber,
          sanskritDevanagari: matchingVerse.sanskritDevanagari,
          sanskritTelugu: matchingVerse.sanskritTelugu,
          translation: isTelugu ? matchingVerse.teluguTranslation : matchingVerse.englishTranslation,
        },
        guidanceText: isTelugu
          ? `భగవద్గీత అధ్యాయం ${matchingVerse.chapter}, శ్లోకం ${matchingVerse.verseNumber} ప్రకారం: మీరు మీ కర్తవ్యంపై దృష్టి పెట్టాలి, ఫలితాలపై ఆందోళన చెందకూడదు.`
          : `According to Bhagavad Gita Chapter ${matchingVerse.chapter}, Verse ${matchingVerse.verseNumber}: Perform your actions wholeheartedly without obsessing over uncertain outcomes.`,
        actionSteps: isTelugu
          ? [
              '1. మీ శక్తినంతటినీ ప్రస్తుతం చేయాల్సిన పనిపై నిలపండి.',
              '2. భవిష్యత్తు ఫలితాల గురించిన ఊహలను పక్కన పెట్టండి.',
              '3. రోజుకు 10 నిమిషాలు ప్రశాంతంగా శ్వాసపై దృష్టి పెట్టండి.',
            ]
          : [
              '1. Channel 100% of your attention to the immediate executable task.',
              '2. Release mental attachment to external validation or distant results.',
              '3. Practice 10 minutes of calm breath awareness when anxiety rises.',
            ],
        recommendedMantra: 'ॐ नमः शिवाय / ॐ नमो भगवते वासुदेवाय',
      });
    }

    try {
      const isTe = language === 'te';
      const promptLanguage = isTe ? 'Telugu (తెలుగు)' : 'English';

      const systemInstruction = isTe
        ? 'You are a compassionate Bhagavad Gita Spiritual Life Coach and Scholar. MANDATORY RULE: You MUST respond 100% in Telugu script (తెలుగు లిపి). Every single text value in the JSON response ("problemSummary", "translation", "guidanceText", "actionSteps") MUST be written strictly in fluent Telugu language using Telugu script. DO NOT include English words or sentences inside any Telugu field!'
        : 'You are a compassionate Bhagavad Gita Spiritual Life Coach and Scholar. Respond in English.';

      const prompt = `
You are a wise, compassionate Bhagavad Gita Spiritual Life Coach and Scholar.
The user is facing this modern real-world problem: "${problem}".

Please analyze their challenge and provide spiritual, practical wisdom based on the Bhagavad Gita strictly in ${promptLanguage}.

CRITICAL REQUIREMENTS FOR TELUGU OUTPUT:
${isTe ? '1. ALL text values in the JSON MUST be written 100% in TELUGU SCRIPT (తెలుగు script).\n2. Do NOT use English words or English alphabets in "guidanceText" or "actionSteps".\n3. Provide authentic, heartwarming Telugu guidance and 3 clear action steps in Telugu script.' : 'Provide compassionate English guidance and 3 clear action steps.'}

Respond STRICTLY in JSON format with the following keys:
{
  "problemSummary": "${isTe ? 'సమస్య యొక్క సారాంశం (100% Telugu Script)' : 'A gentle summary acknowledging their situation in English'}",
  "primaryVerse": {
    "chapter": number,
    "verseNumber": number,
    "sanskritDevanagari": "Sanskrit text in Devanagari script",
    "sanskritTelugu": "Sanskrit text in Telugu script (తెలుగు)",
    "translation": "${isTe ? 'శ్లోక భావం (100% Telugu Script)' : 'Translation in English'}"
  },
  "guidanceText": "${isTe ? 'మీ పరిస్థితికి విశదీకరించిన గీతా దివ్య మార్గదర్శనం (100% Telugu Script - No English words allowed)' : 'Detailed practical life explanation linking the verse to their specific situation in English'}",
  "actionSteps": [
    "${isTe ? 'మొదటి ఆచరణాత్మక చర్య (Telugu Script)' : 'Step 1 practical action item in English'}",
    "${isTe ? 'రెండవ ఆచరణాత్మక చర్య (Telugu Script)' : 'Step 2 practical action item in English'}",
    "${isTe ? 'మూడవ ఆచరణాత్మక చర్య (Telugu Script)' : 'Step 3 practical action item in English'}"
  ],
  "recommendedMantra": "Short soothing Sanskrit mantra or affirmation"
}
`;

      const textResult = await callGeminiWithRetry(apiKey, prompt, { systemInstruction, jsonResponse: true, maxRetries: 3 });
      let parsed = parseGeminiJson(textResult);
      if (!parsed) {
        throw new Error('Failed to parse response from Gemini');
      }

      // Safeguard: If user requested Telugu but Gemini output contains significant English sentences, translate to Telugu
      if (isTe && parsed.guidanceText && /[a-zA-Z]{5,}/.test(parsed.guidanceText)) {
        console.warn('[Gemini AI Counselor] Detected English text in Telugu output. Invoking translation pass...');
        try {
          const translatePrompt = `Translate the following JSON response into 100% pure Telugu script (తెలుగు). Ensure "problemSummary", "translation", "guidanceText", and every item in "actionSteps" are written in fluent Telugu using Telugu script. Do not output English words. Output valid JSON:\n${JSON.stringify(parsed)}`;
          const translatedText = await callGeminiWithRetry(apiKey, translatePrompt, {
            systemInstruction: 'You are a professional English to Telugu translator specializing in Bhagavad Gita philosophy. Output valid JSON with 100% Telugu text.',
            jsonResponse: true,
            maxRetries: 2
          });
          const reParsed = parseGeminiJson(translatedText);
          if (reParsed && reParsed.guidanceText) {
            parsed = reParsed;
          }
        } catch (tErr) {
          console.error('[Gemini AI Counselor] Translation pass failed:', tErr);
        }
      }

      if (parsed.primaryVerse && parsed.primaryVerse.chapter && parsed.primaryVerse.verseNumber) {
        if (parsed.primaryVerse.sanskritDevanagari && parsed.primaryVerse.translation) {
          addOrUpdateVerses([{
            chapter: parsed.primaryVerse.chapter,
            verseNumber: parsed.primaryVerse.verseNumber,
            sanskritDevanagari: parsed.primaryVerse.sanskritDevanagari,
            sanskritTelugu: parsed.primaryVerse.sanskritTelugu || '',
            englishTranslation: language === 'te' ? '' : parsed.primaryVerse.translation,
            teluguTranslation: language === 'te' ? parsed.primaryVerse.translation : '',
            englishPracticalExplanation: parsed.guidanceText || '',
            teluguPracticalExplanation: language === 'te' ? parsed.guidanceText : '',
            problemTags: ['ai_counsel'],
          }]);
        }
      }

      res.json(parsed);
    } catch (err: any) {
      console.error('Error generating AI counsel:', err);
      // Fallback gracefully
      const fallbackVerse = versesStore[0] || {
        chapter: 2,
        verseNumber: 47,
        sanskritDevanagari: 'कर्मण्येवाधिकारस्ते मा फलेषु कदाचन।',
        sanskritTelugu: 'కర్మణ్యేవాధికారస్తే మా ఫలేషు కదాచన।',
        englishTranslation: 'You have a right to perform your prescribed duty, but never to the fruits of action.',
        teluguTranslation: 'నీకు నీ కర్తవ్యాన్ని నిర్వహించే హక్కు మాత్రమే ఉంది, దాని ఫలితాలపై ఎన్నటికీ లేదు.',
      };
      const isTe = language === 'te';
      res.json({
        problemSummary: problem,
        primaryVerse: {
          chapter: fallbackVerse.chapter,
          verseNumber: fallbackVerse.verseNumber,
          sanskritDevanagari: fallbackVerse.sanskritDevanagari,
          sanskritTelugu: fallbackVerse.sanskritTelugu,
          translation: isTe ? fallbackVerse.teluguTranslation : fallbackVerse.englishTranslation,
        },
        guidanceText: isTe
          ? `భగవద్గీత ప్రకారం మీ సమస్యకు శాశ్వత పరిష్కారం నిష్కామ కర్మ మరియు స్థిరమైన నిగ్రహం. ప్రస్తుతం మీరు చేయాల్సిన పనిపై దృష్టి పెట్టండి.`
          : `Through the lens of Bhagavad Gita: The key to overcoming this problem is selfless action and focused composure. Focus on what is in your direct control.`,
        actionSteps: isTe
          ? [
              '1. మీ ఆధీనంలో లేని విషయాల గురించి ఆలోచించడం ఆపండి.',
              '2. ప్రతిరోజు మీ కర్తవ్యాన్ని నిష్టతో నెరవేర్చండి.',
              '3. క్రమం తప్పకుండా ధ్యానం చేయండి.',
            ]
          : [
              '1. Identify what is directly within your sphere of control today.',
              '2. Perform your duties with high craftsmanship without fear of failure.',
              '3. Dedicate 5-10 minutes daily to quiet contemplation.',
            ],
        recommendedMantra: 'ॐ नमो भगवते वासुदेवाय',
      });
    }
  });

  // Vite middleware setup
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Bhagavad Gita App server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
});
