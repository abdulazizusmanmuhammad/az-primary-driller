/**
 * Structured Nigerian Primary School curriculum topics (Primary 1–5 × 10 subjects).
 * Organised for Class -> Subject -> Topic -> Question hierarchy.
 */

const TOPIC_BLUEPRINT = {
  mathematics: {
    'primary-1': [
      ['Counting Numbers 1–100', 'Read, count, and order whole numbers up to 100.', 'Beginner', 10],
      ['Simple Addition & Subtraction', 'Add and subtract single-digit numbers using objects.', 'Beginner', 12],
    ],
    'primary-2': [
      ['Place Value: Hundreds, Tens & Units', 'Identify digits in tens and units up to 200.', 'Beginner', 12],
      ['Two-Digit Addition & Subtraction', 'Solve vertical two-digit sums without and with regrouping.', 'Intermediate', 15],
    ],
    'primary-3': [
      ['Multiplication Tables (2 to 10)', 'Practise times tables and repeated addition.', 'Intermediate', 12],
      ['Introduction to Fractions', 'Recognise halves, quarters, and shaded parts of shapes.', 'Intermediate', 15],
    ],
    'primary-4': [
      ['Fractions & Equivalent Forms', 'Compare, simplify, and add like fractions.', 'Intermediate', 15],
      ['Decimals, Money & Measurement', 'Work with Naira & Kobo, length, and decimal tenths.', 'Challenge', 18],
    ],
    'primary-5': [
      ['Ratios, Percentages & Proportions', 'Convert fractions to percentages and solve ratio problems.', 'Challenge', 20],
      ['Perimeter, Area & Word Problems', 'Calculate shapes and solve Common Entrance problems.', 'Challenge', 20],
    ],
  },
  english: {
    'primary-1': [
      ['Alphabet Sounds & Phonics', 'Match letter sounds, vowels, and three-letter words.', 'Beginner', 10],
      ['Naming Words (Nouns)', 'Identify names of people, animals, places, and things.', 'Beginner', 10],
    ],
    'primary-2': [
      ['Singular & Plural Nouns', 'Form plurals with -s and -es in short sentences.', 'Beginner', 12],
      ['Action Words (Verbs)', 'Spot doing words and match them to pictures and subjects.', 'Intermediate', 12],
    ],
    'primary-3': [
      ['Past, Present & Future Tenses', 'Use correct verb tenses in everyday writing.', 'Intermediate', 15],
      ['Punctuation & Capital Letters', 'Use full stops, question marks, commas, and capitals.', 'Intermediate', 12],
    ],
    'primary-4': [
      ['Short Passage Comprehension', 'Read short stories and answer inference questions.', 'Intermediate', 15],
      ['Adjectives, Adverbs & Conjunctions', 'Describe actions and join sentences clearly.', 'Challenge', 15],
    ],
    'primary-5': [
      ['Grammar & Sentence Structure', 'Master active voice, prepositions, and reported speech.', 'Challenge', 18],
      ['Synonyms, Antonyms & Idioms', 'Expand vocabulary for Common Entrance English.', 'Challenge', 18],
    ],
  },
  'basic-science': {
    'primary-1': [
      ['Living & Non-Living Things', 'Tell the difference between plants, animals, and objects.', 'Beginner', 10],
      ['Our Five Senses', 'Match eyes, ears, nose, tongue, and skin to their uses.', 'Beginner', 10],
    ],
    'primary-2': [
      ['Clean Water, Air & Soil', 'Learn why clean air and safe water keep us healthy.', 'Beginner', 12],
      ['Domestic & Wild Animals', 'Identify animals around our homes and in the wild.', 'Beginner', 12],
    ],
    'primary-3': [
      ['Parts of a Flowering Plant', 'Explore roots, stems, leaves, and flowers.', 'Intermediate', 14],
      ['Forms of Energy & Light', 'Discover light, heat, and sound in daily life.', 'Intermediate', 14],
    ],
    'primary-4': [
      ['Simple Machines & Work', 'Learn how levers, pulleys, and inclined planes help us.', 'Intermediate', 15],
      ['Weather Instruments & Seasons', 'Understand rain gauges, thermometers, and Nigeria’s seasons.', 'Challenge', 15],
    ],
    'primary-5': [
      ['Human Body Systems', 'Explore digestion, breathing, and blood circulation.', 'Challenge', 18],
      ['Magnetism & Basic Electricity', 'Learn circuits, conductors, and magnetic poles.', 'Challenge', 18],
    ],
  },
  'social-studies': {
    'primary-1': [
      ['My Family & Home', 'Understand nuclear and extended family members.', 'Beginner', 10],
      ['Good Manners & Respect', 'Practise greeting elders and sharing kindly.', 'Beginner', 10],
    ],
    'primary-2': [
      ['Our School & Neighbourhood', 'Recognise teachers, nurses, farmers, and community helpers.', 'Beginner', 12],
      ['Foods We Eat in Nigeria', 'Explore popular Nigerian foods and healthy eating.', 'Beginner', 12],
    ],
    'primary-3': [
      ['Traditional Nigerian Cultures', 'Learn clothing, festivals, and customs across regions.', 'Intermediate', 14],
      ['Means of Transportation', 'Compare road, rail, water, and air transport.', 'Intermediate', 12],
    ],
    'primary-4': [
      ['Local & State Government', 'Understand community leadership and public services.', 'Intermediate', 15],
      ['Saving, Trade & Occupations', 'Learn why families save and how communities trade.', 'Intermediate', 15],
    ],
    'primary-5': [
      ['National Unity & Cooperation', 'Explore peaceful coexistence across Nigerian states.', 'Challenge', 16],
      ['Natural Resources & Environment', 'Identify minerals, crops, and caring for our environment.', 'Challenge', 16],
    ],
  },
  'civic-education': {
    'primary-1': [
      ['Rules at Home & School', 'Follow simple rules that keep everyone safe and happy.', 'Beginner', 10],
      ['Being Honest & Obedient', 'Tell the truth and listen to parents and teachers.', 'Beginner', 10],
    ],
    'primary-2': [
      ['Nigerian National Symbols', 'Recognise the green-white-green flag and coat of arms.', 'Beginner', 12],
      ['Keeping Our Surroundings Clean', 'Learn personal hygiene and tidy classrooms.', 'Beginner', 10],
    ],
    'primary-3': [
      ['The National Anthem & Pledge', 'Understand the meaning of loyalty and service to Nigeria.', 'Intermediate', 12],
      ['Traffic Signs & Road Safety', 'Recognise zebra crossings and traffic light colours.', 'Intermediate', 12],
    ],
    'primary-4': [
      ['Rights & Duties of a Child', 'Know every child’s right to education, care, and safety.', 'Intermediate', 15],
      ['Respect for Public Property', 'Protect school desks, boreholes, and community parks.', 'Intermediate', 14],
    ],
    'primary-5': [
      ['Democracy & Good Leadership', 'Learn voting, fairness, and honest leadership qualities.', 'Challenge', 16],
      ['Rule of Law & Civic Duties', 'Understand why citizens obey laws and pay taxes.', 'Challenge', 16],
    ],
  },
  'computer-studies': {
    'primary-1': [
      ['What Is a Computer?', 'Spot computers, tablets, and phones around us.', 'Beginner', 10],
      ['Main Parts of a Computer', 'Identify monitor, keyboard, mouse, and system unit.', 'Beginner', 10],
    ],
    'primary-2': [
      ['Using the Mouse & Keyboard', 'Learn clicking, double-clicking, and typing letters.', 'Beginner', 12],
      ['Caring for Computer Devices', 'Keep liquids away and handle screens gently.', 'Beginner', 10],
    ],
    'primary-3': [
      ['Input & Output Devices', 'Sort keyboards, microphones, monitors, and printers.', 'Intermediate', 12],
      ['Storage Devices', 'Learn about hard drives, flash drives, and memory cards.', 'Intermediate', 14],
    ],
    'primary-4': [
      ['Word Processing Basics', 'Create, format, and save simple school documents.', 'Intermediate', 15],
      ['Introduction to the Internet', 'Understand web browsers and safe searching with adults.', 'Challenge', 15],
    ],
    'primary-5': [
      ['Digital Safety & Cyber Ethics', 'Protect passwords and stay safe online.', 'Challenge', 16],
      ['Basic Coding & Logic Blocks', 'Practise sequences, loops, and step-by-step algorithms.', 'Challenge', 18],
    ],
  },
  'verbal-reasoning': {
    'primary-1': [
      ['Alphabet Order (A–Z)', 'Arrange letters and simple words in alphabetical order.', 'Beginner', 10],
      ['Odd Word Out', 'Spot the word that does not belong in a group.', 'Beginner', 10],
    ],
    'primary-2': [
      ['Rhyming Words & Word Families', 'Match words with similar ending sounds.', 'Beginner', 12],
      ['Simple Word Opposites', 'Pair words like hot/cold, tall/short, and big/small.', 'Beginner', 12],
    ],
    'primary-3': [
      ['Word Analogies', 'Complete pairs like Bird : Fly :: Fish : Swim.', 'Intermediate', 14],
      ['Hidden Words & Anagrams', 'Rearrange letters or find small words inside larger words.', 'Intermediate', 14],
    ],
    'primary-4': [
      ['Code Words & Letter Patterns', 'Decode words using letter-shift and number rules.', 'Intermediate', 15],
      ['Logical Word Sequencing', 'Order events or words from smallest to largest.', 'Challenge', 15],
    ],
    'primary-5': [
      ['Common Entrance Verbal Puzzles', 'Solve multi-step word codes and sentence logic.', 'Challenge', 18],
      ['Prefix, Suffix & Word Logic', 'Build new words and spot nuanced meanings.', 'Challenge', 18],
    ],
  },
  'quantitative-reasoning': {
    'primary-1': [
      ['Missing Numbers (1–50)', 'Fill missing numbers in simple counting strips.', 'Beginner', 10],
      ['Shape & Number Matching', 'Count objects and match totals to digits.', 'Beginner', 10],
    ],
    'primary-2': [
      ['Skip Counting Patterns', 'Count forward and backward in 2s, 5s, and 10s.', 'Beginner', 12],
      ['Simple Number Bonds', 'Find missing numbers that add up to 10 or 20.', 'Intermediate', 12],
    ],
    'primary-3': [
      ['Number Pyramids & Boxes', 'Discover how top and bottom numbers relate.', 'Intermediate', 14],
      ['Multiplication Pattern Grids', 'Complete number tables using multiplication rules.', 'Intermediate', 15],
    ],
    'primary-4': [
      ['Coded Arithmetic Samples', 'Study worked examples and apply the hidden rule.', 'Intermediate', 16],
      ['Fraction & Shape Puzzles', 'Solve visual number-and-fraction relationship diagrams.', 'Challenge', 16],
    ],
    'primary-5': [
      ['Common Entrance Number Series', 'Predict next terms in multi-operation sequences.', 'Challenge', 20],
      ['Complex Quantitative Samples', 'Combine operations to solve timed reasoning diagrams.', 'Challenge', 20],
    ],
  },
  'crs-irs': {
    'primary-1': [
      ['Creation & Thankfulness', 'Learn about God’s creation and saying thank you.', 'Beginner', 10],
      ['Love & Kindness to Others', 'Practise helping siblings, classmates, and neighbours.', 'Beginner', 10],
    ],
    'primary-2': [
      ['Obedience & Respect', 'Follow good guidance from parents and elders.', 'Beginner', 12],
      ['Honesty & Truthfulness', 'Understand why telling the truth builds trust.', 'Beginner', 12],
    ],
    'primary-3': [
      ['Prayer & Good Character', 'Learn humility, patience, and daily gratitude.', 'Intermediate', 12],
      ['Forgiveness & Peacemaking', 'Resolve quarrels peacefully with classmates.', 'Intermediate', 14],
    ],
    'primary-4': [
      ['Stories of Faith & Courage', 'Draw moral lessons from faithful leaders in Scripture.', 'Intermediate', 15],
      ['Charity & Helping the Needy', 'Understand generosity and caring for the vulnerable.', 'Intermediate', 14],
    ],
    'primary-5': [
      ['Leadership, Justice & Integrity', 'Apply fairness and moral courage in school life.', 'Challenge', 16],
      ['Living in Harmony', 'Promote peace, tolerance, and service in the community.', 'Challenge', 16],
    ],
  },
  'nigerian-languages': {
    'primary-1': [
      ['Polite Greetings (Morning & Evening)', 'Learn common greetings in Hausa, Igbo, and Yoruba.', 'Beginner', 10],
      ['Counting 1–10 in Nigerian Languages', 'Match everyday number words across local languages.', 'Beginner', 10],
    ],
    'primary-2': [
      ['Family & Home Vocabulary', 'Learn words for mother, father, sibling, and home.', 'Beginner', 12],
      ['Common Foods & Fruits', 'Recognise local names of popular foods and fruits.', 'Beginner', 12],
    ],
    'primary-3': [
      ['Days of the Week & Nature', 'Identify sun, rain, market days, and week vocabulary.', 'Intermediate', 14],
      ['Simple Polite Requests', 'Practise asking politely and saying thank you.', 'Intermediate', 14],
    ],
    'primary-4': [
      ['Short Proverbs & Meanings', 'Explore wise Nigerian sayings and moral lessons.', 'Intermediate', 15],
      ['Festivals & Cultural Names', 'Learn terms for traditional attire, music, and celebrations.', 'Intermediate', 15],
    ],
    'primary-5': [
      ['Folktales & Comprehension', 'Read short cultural stories and identify key lessons.', 'Challenge', 16],
      ['Numbers, Time & Conversations', 'Build everyday sentences and count up to 100.', 'Challenge', 18],
    ],
  },
};

export const DEFAULT_TOPICS = Object.entries(TOPIC_BLUEPRINT).flatMap(
  ([subjectId, classesMap]) =>
    Object.entries(classesMap).flatMap(([classId, topics]) =>
      topics.map(([title, description, difficulty, estimatedMinutes], index) => ({
        id: `${classId}-${subjectId}-topic-${index + 1}`,
        classId,
        subjectId,
        title,
        description,
        difficulty,
        estimatedMinutes,
        learningObjective: description,
      }))
    )
);
