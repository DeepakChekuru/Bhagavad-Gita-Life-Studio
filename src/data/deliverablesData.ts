export interface CodeFile {
  filename: string;
  language: 'java' | 'typescript' | 'json' | 'sql';
  title: string;
  description: string;
  part: 'Part 1: Spring Boot Backend' | 'Part 2: React Native Frontend';
  code: string;
}

export const DELIVERABLE_FILES: CodeFile[] = [
  {
    part: 'Part 1: Spring Boot Backend',
    title: 'Verse JPA Entity (Verse.java)',
    filename: 'Verse.java',
    language: 'java',
    description: 'PostgreSQL entity mapping for Bhagavad Gita verses, including bilingual fields and problem tags collection.',
    code: `package com.gita.life.entity;

import jakarta.persistence.*;
import java.util.HashSet;
import java.util.Set;

/**
 * JPA Entity mapping for Bhagavad Gita Verses in PostgreSQL.
 * Supports bilingual (English and Telugu) translations and practical applications,
 * alongside problem tag associations for targeted emotional search.
 */
@Entity
@Table(name = "gita_verses", indexes = {
    @Index(name = "idx_chapter_verse", columnList = "chapter_number, verse_number", unique = true)
})
public class Verse {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "chapter_number", nullable = false)
    private Integer chapterNumber;

    @Column(name = "verse_number", nullable = false)
    private Integer verseNumber;

    @Column(name = "sanskrit_devanagari", columnDefinition = "TEXT", nullable = false)
    private String sanskritDevanagari;

    @Column(name = "sanskrit_transliteration", columnDefinition = "TEXT")
    private String sanskritTransliteration;

    @Column(name = "sanskrit_telugu", columnDefinition = "TEXT")
    private String sanskritTelugu;

    @Column(name = "english_translation", columnDefinition = "TEXT", nullable = false)
    private String englishTranslation;

    @Column(name = "telugu_translation", columnDefinition = "TEXT", nullable = false)
    private String teluguTranslation;

    @Column(name = "english_practical_explanation", columnDefinition = "TEXT")
    private String englishPracticalExplanation;

    @Column(name = "telugu_practical_explanation", columnDefinition = "TEXT")
    private String teluguPracticalExplanation;

    @Column(name = "english_real_world_application", columnDefinition = "TEXT")
    private String englishRealWorldApplication;

    @Column(name = "telugu_real_world_application", columnDefinition = "TEXT")
    private String teluguRealWorldApplication;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(
        name = "verse_problem_tags",
        joinColumns = @JoinColumn(name = "verse_id")
    )
    @Column(name = "problem_tag")
    private Set<String> problemTags = new HashSet<>();

    // Default Constructor
    public Verse() {}

    // Convenience Constructor
    public Verse(Integer chapterNumber, Integer verseNumber, String sanskritDevanagari, 
                 String englishTranslation, String teluguTranslation) {
        this.chapterNumber = chapterNumber;
        this.verseNumber = verseNumber;
        this.sanskritDevanagari = sanskritDevanagari;
        this.englishTranslation = englishTranslation;
        this.teluguTranslation = teluguTranslation;
    }

    // Getters and Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Integer getChapterNumber() { return chapterNumber; }
    public void setChapterNumber(Integer chapterNumber) { this.chapterNumber = chapterNumber; }

    public Integer getVerseNumber() { return verseNumber; }
    public void setVerseNumber(Integer verseNumber) { this.verseNumber = verseNumber; }

    public String getSanskritDevanagari() { return sanskritDevanagari; }
    public void setSanskritDevanagari(String sanskritDevanagari) { this.sanskritDevanagari = sanskritDevanagari; }

    public String getSanskritTransliteration() { return sanskritTransliteration; }
    public void setSanskritTransliteration(String sanskritTransliteration) { this.sanskritTransliteration = sanskritTransliteration; }

    public String getSanskritTelugu() { return sanskritTelugu; }
    public void setSanskritTelugu(String sanskritTelugu) { this.sanskritTelugu = sanskritTelugu; }

    public String getEnglishTranslation() { return englishTranslation; }
    public void setEnglishTranslation(String englishTranslation) { this.englishTranslation = englishTranslation; }

    public String getTeluguTranslation() { return teluguTranslation; }
    public void setTeluguTranslation(String teluguTranslation) { this.teluguTranslation = teluguTranslation; }

    public String getEnglishPracticalExplanation() { return englishPracticalExplanation; }
    public void setEnglishPracticalExplanation(String englishPracticalExplanation) { this.englishPracticalExplanation = englishPracticalExplanation; }

    public String getTeluguPracticalExplanation() { return teluguPracticalExplanation; }
    public void setTeluguPracticalExplanation(String teluguPracticalExplanation) { this.teluguPracticalExplanation = teluguPracticalExplanation; }

    public String getEnglishRealWorldApplication() { return englishRealWorldApplication; }
    public void setEnglishRealWorldApplication(String englishRealWorldApplication) { this.englishRealWorldApplication = englishRealWorldApplication; }

    public String getTeluguRealWorldApplication() { return teluguRealWorldApplication; }
    public void setTeluguRealWorldApplication(String teluguRealWorldApplication) { this.teluguRealWorldApplication = teluguRealWorldApplication; }

    public Set<String> getProblemTags() { return problemTags; }
    public void setProblemTags(Set<String> problemTags) { this.problemTags = problemTags; }
}
`
  },
  {
    part: 'Part 1: Spring Boot Backend',
    title: 'Spring Data JPA Repository (VerseRepository.java)',
    filename: 'VerseRepository.java',
    language: 'java',
    description: 'Spring Data JPA repository with optimized custom queries to find verses by chapter, verse, and problem tags.',
    code: `package com.gita.life.repository;

import com.gita.life.entity.Verse;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface VerseRepository extends JpaRepository<Verse, Long> {

    Optional<Verse> findByChapterNumberAndVerseNumber(Integer chapterNumber, Integer verseNumber);

    List<Verse> findByChapterNumberOrderByVerseNumberAsc(Integer chapterNumber);

    /**
     * Query to search verses mapped to a specific emotional problem tag.
     */
    @Query("SELECT DISTINCT v FROM Verse v JOIN v.problemTags tag WHERE LOWER(tag) = LOWER(:tag)")
    List<Verse> findByProblemTag(@Param("tag") String tag);

    /**
     * Full-text search or keyword search across translations and practical applications.
     */
    @Query("SELECT v FROM Verse v WHERE " +
           "LOWER(v.englishTranslation) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(v.teluguTranslation) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(v.englishPracticalExplanation) LIKE LOWER(CONCAT('%', :query, '%'))")
    List<Verse> searchVersesByKeyword(@Param("query") String query);
}
`
  },
  {
    part: 'Part 1: Spring Boot Backend',
    title: 'Spring Boot Service Layer (VerseService.java)',
    filename: 'VerseService.java',
    language: 'java',
    description: 'Service implementation handling business logic, verse lookups, and emotional problem tag search.',
    code: `package com.gita.life.service;

import com.gita.life.entity.Verse;
import com.gita.life.repository.VerseRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
@Transactional(readOnly = true)
public class VerseService {

    private final VerseRepository verseRepository;

    @Autowired
    public VerseService(VerseRepository verseRepository) {
        this.verseRepository = verseRepository;
    }

    public Optional<Verse> getVerse(Integer chapter, Integer verse) {
        return verseRepository.findByChapterNumberAndVerseNumber(chapter, verse);
    }

    public List<Verse> getVersesByChapter(Integer chapter) {
        return verseRepository.findByChapterNumberOrderByVerseNumberAsc(chapter);
    }

    public List<Verse> searchVersesByProblemTag(String tag) {
        if (tag == null || tag.trim().isEmpty()) {
            return List.of();
        }
        return verseRepository.findByProblemTag(tag.trim().toLowerCase());
    }

    public List<Verse> searchVersesByQuery(String query) {
        if (query == null || query.trim().isEmpty()) {
            return List.of();
        }
        return verseRepository.searchVersesByKeyword(query.trim());
    }

    @Transactional
    public Verse createVerse(Verse verse) {
        return verseRepository.save(verse);
    }
}
`
  },
  {
    part: 'Part 1: Spring Boot Backend',
    title: 'REST Controller (VerseController.java)',
    filename: 'VerseController.java',
    language: 'java',
    description: 'Spring Boot REST controller exposing endpoints for problem solver search and verse lookups.',
    code: `package com.gita.life.controller;

import com.gita.life.entity.Verse;
import com.gita.life.service.VerseService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/verses")
@CrossOrigin(origins = "*") // Configure specific origins in production
public class VerseController {

    private final VerseService verseService;

    @Autowired
    public VerseController(VerseService verseService) {
        this.verseService = verseService;
    }

    /**
     * Endpoint to fetch a verse by chapter and verse number.
     * GET /api/verses/2/47
     */
    @GetMapping("/{chapter}/{verse}")
    public ResponseEntity<Verse> getVerseByChapterAndNumber(
            @PathVariable("chapter") Integer chapter,
            @PathVariable("verse") Integer verse) {
        return verseService.getVerse(chapter, verse)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    /**
     * Endpoint to fetch all verses in a chapter.
     * GET /api/verses/chapter/2
     */
    @GetMapping("/chapter/{chapter}")
    public ResponseEntity<List<Verse>> getVersesByChapter(@PathVariable("chapter") Integer chapter) {
        return ResponseEntity.ok(verseService.getVersesByChapter(chapter));
    }

    /**
     * Endpoint to search verses by a specific emotional problem tag.
     * GET /api/verses/search?tag=anxiety
     */
    @GetMapping("/search")
    public ResponseEntity<List<Verse>> searchVersesByTag(@RequestParam(value = "tag", required = true) String tag) {
        List<Verse> results = verseService.searchVersesByProblemTag(tag);
        return ResponseEntity.ok(results);
    }

    /**
     * Endpoint for general keyword search across translations and practical explanations.
     * GET /api/verses/query?q=focus
     */
    @GetMapping("/query")
    public ResponseEntity<List<Verse>> searchVersesByQuery(@RequestParam(value = "q", required = true) String query) {
        List<Verse> results = verseService.searchVersesByQuery(query);
        return ResponseEntity.ok(results);
    }
}
`
  },
  {
    part: 'Part 2: React Native Frontend',
    title: 'i18n Configuration (i18n.ts)',
    filename: 'i18n.ts',
    language: 'typescript',
    description: 'react-i18next setup for React Native (Expo) supporting English & Telugu with custom fonts.',
    code: `import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './en.json';
import te from './te.json';

i18n.use(initReactI18next).init({
  compatibilityJSON: 'v3',
  resources: {
    en: { translation: en },
    te: { translation: te },
  },
  lng: 'en',
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false, // React already protects from XSS
  },
});

export default i18n;
`
  },
  {
    part: 'Part 2: React Native Frontend',
    title: 'i18n English Translation (en.json)',
    filename: 'en.json',
    language: 'json',
    description: 'Localization dictionary for English UI strings and emotional problem labels.',
    code: `{
  "app_title": "Bhagavad Gita Life Guide",
  "app_subtitle": "Ancient Wisdom for Modern Solutions",
  "search_placeholder": "Search by problem (e.g., anxiety, career, focus)...",
  "select_emotion": "What emotional or life challenge are you facing?",
  "practical_application": "Real-World Modern Application",
  "why_it_matters": "Why It Matters Today",
  "sanskrit_sloka": "Sanskrit Sloka",
  "literal_translation": "Literal Translation",
  "language_toggle": "తెలుగులోకి మార్చు",
  "problems": {
    "anxiety": "Anxiety & Overthinking",
    "anger": "Anger & Frustration",
    "career_confusion": "Career Confusion",
    "focus": "Distraction & Focus",
    "burnout": "Burnout & Fatigue",
    "self_doubt": "Self-Doubt",
    "grief_loss": "Grief & Loss",
    "attachment": "Toxic Attachment"
  }
}`
  },
  {
    part: 'Part 2: React Native Frontend',
    title: 'i18n Telugu Translation (te.json)',
    filename: 'te.json',
    language: 'json',
    description: 'Localization dictionary for Telugu UI strings and emotional problem labels.',
    code: `{
  "app_title": "భగవద్గీత జీవన మార్గదర్శి",
  "app_subtitle": "ఆధునిక సమస్యలకు ప్రాచీన దివ్య సమాధానాలు",
  "search_placeholder": "సమస్యను టైప్ చేయండి (ఉదా: ఆందోళన, కెరీర్, ఏకాగ్రత)...",
  "select_emotion": "మీరు ప్రస్తుతం ఏ రకమైన సమస్యను ఎదుర్కొంటున్నారు?",
  "practical_application": "ఆధునిక జీవితంలో ప్రత్యక్ష అనువర్తనం",
  "why_it_matters": "నేటి జీవితంలో దీని ప్రాముఖ్యత",
  "sanskrit_sloka": "సంస్కృత శ్లోకం",
  "literal_translation": "అక్షరార్థము",
  "language_toggle": "Switch to English",
  "problems": {
    "anxiety": "ఆందోళన & అతి ఆలోచన",
    "anger": "కోపం & ఆవేశం",
    "career_confusion": "కెరీర్ అయోమయం",
    "focus": "ఏకాగ్రత లోపం",
    "burnout": "అలసట & ఒత్తిడి",
    "self_doubt": "ఆత్మసందేహం",
    "grief_loss": "దుఃఖం & నష్టం",
    "attachment": "అతి అనుబంధం"
  }
}`
  },
  {
    part: 'Part 2: React Native Frontend',
    title: 'Problem-Solver Screen (ProblemSolver.tsx)',
    filename: 'ProblemSolver.tsx',
    language: 'typescript',
    description: 'React Native (Expo) screen component featuring emotional chips and Spring Boot API integration.',
    code: `import React, { useState } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TouchableOpacity, 
  FlatList, 
  ActivityIndicator, 
  ScrollView 
} from 'react-native';
import { useTranslation } from 'react-i18next';
import VerseCard from './VerseCard';

interface VerseData {
  id: number;
  chapterNumber: number;
  verseNumber: number;
  sanskritDevanagari: string;
  sanskritTelugu?: string;
  englishTranslation: string;
  teluguTranslation: string;
  englishPracticalExplanation: string;
  teluguPracticalExplanation: string;
  englishRealWorldApplication: string;
  teluguRealWorldApplication: string;
}

const PROBLEM_TAGS = [
  { id: 'anxiety', labelKey: 'problems.anxiety', color: '#FEF3C7' },
  { id: 'anger', labelKey: 'problems.anger', color: '#FEE2E2' },
  { id: 'career_confusion', labelKey: 'problems.career_confusion', color: '#E0E7FF' },
  { id: 'focus', labelKey: 'problems.focus', color: '#D1FAE5' },
  { id: 'burnout', labelKey: 'problems.burnout', color: '#FFEDD5' },
  { id: 'self_doubt', labelKey: 'problems.self_doubt', color: '#F3E8FF' },
  { id: 'grief_loss', labelKey: 'problems.grief_loss', color: '#E0F2FE' },
  { id: 'attachment', labelKey: 'problems.attachment', color: '#CCFBF1' },
];

export const ProblemSolver: React.FC = () => {
  const { t, i18n } = useTranslation();
  const [selectedTag, setSelectedTag] = useState<string | null>('anxiety');
  const [verses, setVerses] = useState<VerseData[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  const fetchVersesByTag = async (tag: string) => {
    setSelectedTag(tag);
    setLoading(true);
    try {
      // Pointing to the Spring Boot REST Backend
      const response = await fetch(\`http://YOUR_SPRING_BOOT_HOST:8080/api/verses/search?tag=\${tag}\`);
      const data = await response.json();
      setVerses(data);
    } catch (error) {
      console.error('Error fetching verses:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleLanguage = () => {
    const nextLang = i18n.language === 'en' ? 'te' : 'en';
    i18n.changeLanguage(nextLang);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>{t('app_title')}</Text>
          <Text style={styles.subtitle}>{t('app_subtitle')}</Text>
        </View>
        <TouchableOpacity style={styles.langBtn} onPress={toggleLanguage}>
          <Text style={styles.langText}>{t('language_toggle')}</Text>
        </TouchableOpacity>
      </View>

      {/* Emotion Selector Chips */}
      <Text style={styles.sectionLabel}>{t('select_emotion')}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipContainer}>
        {PROBLEM_TAGS.map((tag) => {
          const isSelected = selectedTag === tag.id;
          return (
            <TouchableOpacity
              key={tag.id}
              style={[
                styles.chip,
                { backgroundColor: tag.color },
                isSelected && styles.selectedChip
              ]}
              onPress={() => fetchVersesByTag(tag.id)}
            >
              <Text style={[styles.chipText, isSelected && styles.selectedChipText]}>
                {t(tag.labelKey)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Verse List */}
      {loading ? (
        <ActivityIndicator size="large" color="#D97706" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={verses}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({ item }) => <VerseCard verse={item} />}
          contentContainerStyle={{ paddingBottom: 30 }}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFBEB', padding: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  title: { fontSize: 22, fontWeight: '700', color: '#78350F', fontFamily: 'AnekTelugu-Bold' },
  subtitle: { fontSize: 13, color: '#92400E' },
  langBtn: { backgroundColor: '#F59E0B', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20 },
  langText: { color: '#FFF', fontWeight: '600', fontSize: 12 },
  sectionLabel: { fontSize: 15, fontWeight: '600', color: '#451A03', marginBottom: 10 },
  chipContainer: { maxHeight: 50, marginBottom: 16 },
  chip: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20, marginRight: 8, borderWidth: 1, borderColor: '#FCD34D' },
  selectedChip: { borderColor: '#B45309', borderWidth: 2 },
  chipText: { fontSize: 13, color: '#78350F', fontWeight: '500' },
  selectedChipText: { fontWeight: '700' },
});

export default ProblemSolver;
`
  },
  {
    part: 'Part 2: React Native Frontend',
    title: 'Verse Card Component (VerseCard.tsx)',
    filename: 'VerseCard.tsx',
    language: 'typescript',
    description: 'React Native (Expo) styled card displaying Sanskrit, Telugu script, translations, and modern applications.',
    code: `import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

export interface VerseData {
  id: number;
  chapterNumber: number;
  verseNumber: number;
  sanskritDevanagari: string;
  sanskritTelugu?: string;
  englishTranslation: string;
  teluguTranslation: string;
  englishPracticalExplanation: string;
  teluguPracticalExplanation: string;
  englishRealWorldApplication: string;
  teluguRealWorldApplication: string;
}

export const VerseCard: React.FC<{ verse: VerseData }> = ({ verse }) => {
  const { t, i18n } = useTranslation();
  const isTelugu = i18n.language === 'te';

  return (
    <View style={styles.card}>
      {/* Chapter & Verse Badge */}
      <View style={styles.badge}>
        <Text style={styles.badgeText}>
          {isTelugu ? \`అధ్యాయం \${verse.chapterNumber}, శ్లోకం \${verse.verseNumber}\` : \`Chapter \${verse.chapterNumber}, Verse \${verse.verseNumber}\`}
        </Text>
      </View>

      {/* Sanskrit Sloka */}
      <Text style={styles.sanskritText}>
        {isTelugu && verse.sanskritTelugu ? verse.sanskritTelugu : verse.sanskritDevanagari}
      </Text>

      {/* Translation */}
      <View style={styles.section}>
        <Text style={styles.sectionHeading}>{t('literal_translation')}</Text>
        <Text style={styles.bodyText}>
          {isTelugu ? verse.teluguTranslation : verse.englishTranslation}
        </Text>
      </View>

      {/* Practical Explanation */}
      <View style={styles.section}>
        <Text style={styles.sectionHeading}>{t('why_it_matters')}</Text>
        <Text style={styles.explanationText}>
          {isTelugu ? verse.teluguPracticalExplanation : verse.englishPracticalExplanation}
        </Text>
      </View>

      {/* Modern Real-World Application */}
      <View style={[styles.section, styles.realWorldBox]}>
        <Text style={styles.realWorldHeading}>💡 {t('practical_application')}</Text>
        <Text style={styles.realWorldText}>
          {isTelugu ? verse.teluguRealWorldApplication : verse.englishRealWorldApplication}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FDE68A',
    shadowColor: '#78350F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 12,
  },
  badgeText: { fontSize: 12, fontWeight: '700', color: '#92400E' },
  sanskritText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#451A03',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 24,
    fontFamily: 'AnekTelugu-Medium'
  },
  section: { marginBottom: 12 },
  sectionHeading: { fontSize: 13, fontWeight: '700', color: '#92400E', marginBottom: 4 },
  bodyText: { fontSize: 14, color: '#334155', lineHeight: 20 },
  explanationText: { fontSize: 14, color: '#1E293B', fontStyle: 'italic', lineHeight: 20 },
  realWorldBox: {
    backgroundColor: '#FFFBEB',
    padding: 12,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#F59E0B',
    marginBottom: 0,
  },
  realWorldHeading: { fontSize: 13, fontWeight: '700', color: '#78350F', marginBottom: 4 },
  realWorldText: { fontSize: 13, color: '#451A03', lineHeight: 19 },
});

export default VerseCard;
`
  }
];
