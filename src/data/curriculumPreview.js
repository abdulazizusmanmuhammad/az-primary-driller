/**
 * Read-only academic catalog definitions for public pages (Primary 1–5 & 10 core subjects).
 * Will integrate cleanly with LocalStorage-backed data modules in Phase 5+.
 */

export const PRIMARY_CLASSES = [
  {
    id: 'primary-1',
    name: 'Primary 1',
    ageRange: 'Ages 5–6',
    focus: 'Foundational counting, phonics, simple sentences, living things, and good habits.',
    sampleTopics: ['Counting 1–100', 'Alphabet & Phonics', 'Living & Non-Living Things', 'Our Family'],
  },
  {
    id: 'primary-2',
    name: 'Primary 2',
    ageRange: 'Ages 6–7',
    focus: 'Two-digit addition & subtraction, reading comprehension, hygiene, and community helpers.',
    sampleTopics: ['Place Value & Tens', 'Nouns & Verbs', 'Clean Water & Air', 'Nigerian Values'],
  },
  {
    id: 'primary-3',
    name: 'Primary 3',
    ageRange: 'Ages 7–8',
    focus: 'Multiplication tables, fractions, parts of plants, safety rules, and early keyboard skills.',
    sampleTopics: ['Fractions & Halves', 'Tenses & Punctuation', 'Parts of a Plant', 'Computer Parts'],
  },
  {
    id: 'primary-4',
    name: 'Primary 4',
    ageRange: 'Ages 8–9',
    focus: 'Decimals, word problems, grammar mastery, energy & simple machines, and reasoning drills.',
    sampleTopics: ['Decimals & Percentages', 'Comprehension Skills', 'Simple Machines', 'Word Analogies'],
  },
  {
    id: 'primary-5',
    name: 'Primary 5',
    ageRange: 'Ages 9–11',
    focus: 'Common Entrance readiness, ratios, speed & geometry, civic duties, and timed mock exams.',
    sampleTopics: ['Ratio & Proportion', 'Essay & Grammar', 'Human Body Systems', 'Number Series'],
  },
];

export const SUBJECT_CATALOG = [
  {
    id: 'mathematics',
    name: 'Mathematics',
    shortDesc: 'Numbers, arithmetic, fractions, geometry, and word problems.',
    color: '#2563EB',
    bg: '#EFF6FF',
    iconName: 'Calculator',
  },
  {
    id: 'english',
    name: 'English Language',
    shortDesc: 'Phonics, grammar, vocabulary, spelling, and comprehension.',
    color: '#10B981',
    bg: '#ECFDF5',
    iconName: 'BookOpen',
  },
  {
    id: 'basic-science',
    name: 'Basic Science and Technology',
    shortDesc: 'Living things, energy, weather, health, and everyday technology.',
    color: '#0EA5E9',
    bg: '#F0F9FF',
    iconName: 'FlaskConical',
  },
  {
    id: 'social-studies',
    name: 'Social Studies',
    shortDesc: 'Family life, Nigerian culture, transport, and community roles.',
    color: '#F59E0B',
    bg: '#FFFBEB',
    iconName: 'Globe',
  },
  {
    id: 'civic-education',
    name: 'Civic Education',
    shortDesc: 'Citizenship, national symbols, rights, duties, and respect.',
    color: '#8B5CF6',
    bg: '#F5F3FF',
    iconName: 'ShieldCheck',
  },
  {
    id: 'computer-studies',
    name: 'Computer Studies',
    shortDesc: 'Hardware, keyboard skills, digital safety, and basic computing.',
    color: '#06B6D4',
    bg: '#ECFEFF',
    iconName: 'Monitor',
  },
  {
    id: 'verbal-reasoning',
    name: 'Verbal Reasoning',
    shortDesc: 'Word patterns, analogies, synonyms, and logical sequencing.',
    color: '#EC4899',
    bg: '#FDF2F8',
    iconName: 'SpellCheck',
  },
  {
    id: 'quantitative-reasoning',
    name: 'Quantitative Reasoning',
    shortDesc: 'Number puzzles, sequences, coded math, and logic patterns.',
    color: '#2563EB',
    bg: '#EFF6FF',
    iconName: 'Binary',
  },
  {
    id: 'crs-irs',
    name: 'CRS / IRS',
    shortDesc: 'Moral stories, kindness, honesty, obedience, and faith values.',
    color: '#10B981',
    bg: '#ECFDF5',
    iconName: 'HeartHandshake',
  },
  {
    id: 'nigerian-languages',
    name: 'Nigerian Languages',
    shortDesc: 'Everyday greetings, proverbs, numbers, and cultural vocabulary.',
    color: '#D97706',
    bg: '#FEFCE8',
    iconName: 'Languages',
  },
];
