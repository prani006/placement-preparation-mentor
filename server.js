import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import multer from "multer";
import pdfParse from "pdf-parse";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import vm from "vm";
import { fileURLToPath } from "url";
import OpenAI from "openai";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3001);
const DATA_DIR = path.join(__dirname, "data");
const DB_FILE = path.join(DATA_DIR, "store.json");
const JWT_SECRET = process.env.JWT_SECRET || "placementpilot-dev-secret";
const upload = multer({ storage: multer.memoryStorage() });
const app = express();

const companies = [
  "TCS", "Infosys", "Wipro", "Accenture", "Cognizant", "Capgemini", "HCL", "Tech Mahindra",
  "IBM", "Deloitte", "EY", "KPMG", "PwC", "Oracle", "Microsoft", "Google", "Amazon",
  "Zoho", "Cisco", "Adobe", "SAP", "Qualcomm", "Intel", "Nvidia", "PayPal",
  "JPMorgan Chase", "Goldman Sachs", "Flipkart", "Freshworks", "Walmart Global Tech"
];

const jobRoles = [
  "Software Engineer", "Full Stack Developer", "Frontend Developer", "Backend Developer",
  "AI Engineer", "Data Scientist", "Cloud Engineer", "DevOps Engineer", "QA Engineer"
];

const skillMatrix = {
  "Software Engineer": ["Data Structures", "Algorithms", "Java", "Python", "SQL", "Git", "System Design"],
  "Full Stack Developer": ["JavaScript", "React", "Node.js", "Express", "MongoDB", "REST APIs", "Git"],
  "Frontend Developer": ["HTML", "CSS", "JavaScript", "React", "Accessibility", "Testing", "Git"],
  "Backend Developer": ["Node.js", "Express", "SQL", "MongoDB", "REST APIs", "Authentication", "Testing"],
  "AI Engineer": ["Python", "Machine Learning", "Deep Learning", "APIs", "Vector Databases", "Prompt Engineering"],
  "Data Scientist": ["Python", "Statistics", "SQL", "Pandas", "Machine Learning", "Visualization"],
  "Cloud Engineer": ["Linux", "Networking", "AWS", "Azure", "Docker", "Terraform"],
  "DevOps Engineer": ["Linux", "Git", "Docker", "CI/CD", "Cloud", "Monitoring"],
  "QA Engineer": ["Testing", "Automation", "Selenium", "Postman", "SQL", "Bug Reporting"]
};

const companyInsights = {
  "TCS": {
    process: ["Aptitude Test", "Technical Coding Round", "Technical Interview", "HR Interview"],
    difficulty: "Medium",
    latestPattern: "Emphasis on aptitude, coding fundamentals and communication.",
    recommendedTopics: ["Data Structures", "Algorithms", "OOPS", "Problem Solving", "Communication"]
  },
  "Infosys": {
    process: ["Aptitude Test", "Coding Round", "Technical Discussion", "HR Discussion"],
    difficulty: "Medium",
    latestPattern: "Balanced focus on DSA, SQL, software concepts and soft skills.",
    recommendedTopics: ["Algorithms", "SQL", "Operating System", "Networking", "Aptitude"]
  },
  "Wipro": {
    process: ["Aptitude", "Coding", "Technical Interview", "HR Interview"],
    difficulty: "Medium",
    latestPattern: "Coding and communication are key with emphasis on programming fundamentals.",
    recommendedTopics: ["Problem Solving", "OOPS", "Algorithms", "Communication", "Aptitude"]
  },
  "Accenture": {
    process: ["Aptitude", "Logical Reasoning", "Technical Interview", "HR Interview"],
    difficulty: "Medium",
    latestPattern: "Enterprise-focused rounds that assess technical and behavioral readiness.",
    recommendedTopics: ["Java", "React", "SQL", "Communication", "Aptitude"]
  },
  "Cognizant": {
    process: ["Aptitude", "Coding", "Technical Interview", "HR"],
    difficulty: "Medium",
    latestPattern: "Practical coding and conceptual clarity are tested across rounds.",
    recommendedTopics: ["Algorithms", "DBMS", "Communication", "Problem Solving", "English"]
  },
  "default": {
    process: ["Aptitude", "Coding", "Technical Interview", "HR Interview"],
    difficulty: "Medium",
    latestPattern: "Balanced focus on coding, aptitude and communication.",
    recommendedTopics: ["Data Structures", "Algorithms", "Communication", "Aptitude", "Technical Interview"]
  }
};

const companyInterviewRequirements = {
  Programming: 95,
  "Data Structures": 95,
  Algorithms: 95,
  SQL: 85,
  DBMS: 85,
  "Operating System": 80,
  Networking: 80,
  OOPS: 90,
  Communication: 90,
  "Problem Solving": 90,
  English: 85,
  Aptitude: 85,
  Reasoning: 85
};

const skillCategories = [
  { key: "Programming", keywords: ["javascript", "python", "java", "c++", "typescript", "node", "react"] },
  { key: "Data Structures", keywords: ["stack", "queue", "tree", "graph", "linked list", "array", "hashmap", "map", "set"] },
  { key: "Algorithms", keywords: ["sorting", "binary search", "dynamic programming", "dp", "greedy", "recursion"] },
  { key: "SQL", keywords: ["sql", "database", "query", "join", "select", "group by"] },
  { key: "DBMS", keywords: ["dbms", "database", "normalization", "transactions", "schema"] },
  { key: "Operating System", keywords: ["os", "operating system", "process", "thread", "memory management", "scheduling"] },
  { key: "Networking", keywords: ["network", "tcp", "udp", "http", "dns", "ip"] },
  { key: "OOPS", keywords: ["oop", "object oriented", "polymorphism", "inheritance", "encapsulation", "abstraction"] },
  { key: "Communication", keywords: ["communication", "presentation", "soft skills", "clarity", "collaboration"] },
  { key: "Problem Solving", keywords: ["problem solving", "analysis", "design", "debug", "optimize"] },
  { key: "English", keywords: ["grammar", "writing", "vocabulary", "sentence", "fluency"] },
  { key: "Aptitude", keywords: ["aptitude", "quantitative", "logical", "reasoning", "puzzles"] },
  { key: "Reasoning", keywords: ["reasoning", "logical", "verbal", "analytics"] }
];

function id() {
  return crypto.randomUUID();
}

function ensureInitialData(db) {
  let changed = false;

  const initialUsers = [
    {
      fullName: 'Platform Admin',
      email: 'admin@example.com',
      role: 'admin',
      password: 'admin123'
    },
    {
      fullName: 'Demo Student',
      email: 'student@example.com',
      role: 'student',
      password: 'password123'
    }
  ];

  initialUsers.forEach(({ fullName, email, role, password }) => {
    if (!db.users.some(user => user.email === email)) {
      db.users.push({
        id: id(),
        fullName,
        email,
        role,
        passwordHash: hashPassword(password),
        createdAt: new Date().toISOString()
      });
      changed = true;
    }
  });

  const student = db.users.find(user => user.email === 'student@example.com');
  if (student) {
    if (!db.profiles.some(profile => profile.userId === student.id)) {
      db.profiles.push({
        id: id(),
        userId: student.id,
        name: 'Demo Student',
        college: 'Placement University',
        department: 'Computer Science',
        academicYear: '3rd Year',
        cgpa: 8.5,
        mobileNumber: '9876543210',
        skills: ['JavaScript', 'React', 'Node.js'],
        certifications: ['Placement Readiness'],
        preferredCompany: 'Google',
        preferredJobRole: 'Full Stack Developer',
        targetCompany: 'Google',
        targetRole: 'Full Stack Developer',
        github: 'https://github.com/demo',
        linkedin: 'https://linkedin.com/in/demo',
        settings: { theme: 'light', notifications: true },
        updatedAt: new Date().toISOString()
      });
      changed = true;
    }

    if (!db.progress.some(progress => progress.userId === student.id)) {
      db.progress.push({
        id: id(),
        userId: student.id,
        solvedQuestions: 8,
        mockInterviews: 1,
        aptitude: 3,
        interviewQuestions: 2,
        streak: 4,
        completion: 52,
        weekly: [18, 30, 44, 57, 68, 78, 85],
        monthly: [14, 26, 40, 54, 67, 80],
        updatedAt: new Date().toISOString()
      });
      changed = true;
    }
  }

  if (changed) writeDb(db);
}

function ensureDb() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) {
    writeDb({
      users: [],
      profiles: [],
      progress: [],
      codingQuestions: seedCodingQuestions(),
      aptitudeQuestions: seedAptitudeQuestions(),
      bookmarks: [],
      mockInterviews: [],
      resumeAnalyses: [],
      interviewPrep: [],
      studyPlans: [],
      passwordResets: [],
      aptitudeAttempts: [],
      codingSessions: []
    });
  }
}

function normalizeDb(db) {
  db.users = Array.isArray(db.users) ? db.users : [];
  db.profiles = Array.isArray(db.profiles) ? db.profiles : [];
  db.progress = Array.isArray(db.progress) ? db.progress : [];
  db.codingQuestions = Array.isArray(db.codingQuestions) ? db.codingQuestions : [];
  db.aptitudeQuestions = Array.isArray(db.aptitudeQuestions) ? db.aptitudeQuestions : [];
  db.bookmarks = Array.isArray(db.bookmarks) ? db.bookmarks : [];
  db.mockInterviews = Array.isArray(db.mockInterviews) ? db.mockInterviews : [];
  db.resumeAnalyses = Array.isArray(db.resumeAnalyses) ? db.resumeAnalyses : [];
  db.interviewPrep = Array.isArray(db.interviewPrep) ? db.interviewPrep : [];
  db.studyPlans = Array.isArray(db.studyPlans) ? db.studyPlans : [];
  db.passwordResets = Array.isArray(db.passwordResets) ? db.passwordResets : [];
  db.aptitudeAttempts = Array.isArray(db.aptitudeAttempts) ? db.aptitudeAttempts : [];
  db.codingSessions = Array.isArray(db.codingSessions) ? db.codingSessions : [];
  return db;
}

function readDb() {
  ensureDb();
  let db = JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
  db = normalizeDb(db);
  ensureInitialData(db);
  return db;
}

function writeDb(db) {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

function seedCodingQuestions() {
  return [
    { id: id(), title: "Two Sum", topic: "Arrays", difficulty: "Easy", company: "Amazon", statement: "Given an array of integers and a target, return indices of the two numbers that add up to the target.", example: "nums = [2,7,11,15], target = 9 => [0,1]", constraints: "1 <= nums.length <= 10^4", hint: "Use a hash map to store seen values.", expectedTimeComplexity: "O(n)", expectedSpaceComplexity: "O(n)", companiesAsked: ["Amazon", "Microsoft"], testCases: [{ input: [[2,7,11,15],9], expected: [0,1] }, { input: [[3,2,4],6], expected: [1,2] }] },
    { id: id(), title: "Valid Parentheses", topic: "Stack", difficulty: "Easy", company: "Microsoft", statement: "Check whether a string of parentheses is balanced.", example: "()[]{} => true", constraints: "1 <= s.length <= 10^5", hint: "Use a stack data structure.", expectedTimeComplexity: "O(n)", expectedSpaceComplexity: "O(n)", companiesAsked: ["Google", "Oracle"], testCases: [{ input: ["()[]{}"], expected: true }, { input: ["([)]"], expected: false }] },
    { id: id(), title: "Longest Substring Without Repeating Characters", topic: "Strings", difficulty: "Medium", company: "Google", statement: "Find the length of the longest substring without repeating characters.", example: "abcabcbb => 3", constraints: "0 <= s.length <= 5 * 10^4", hint: "Use a sliding window.", expectedTimeComplexity: "O(n)", expectedSpaceComplexity: "O(n)", companiesAsked: ["Google", "Amazon"], testCases: [{ input: ["abcabcbb"], expected: 3 }, { input: ["bbbbb"], expected: 1 }] },
    { id: id(), title: "Reverse String", topic: "Strings", difficulty: "Easy", company: "Apple", statement: "Given a string, return its reverse.", example: 'Input: "hello" -> Output: "olleh"', constraints: "n <= 1000", hint: "Use two-pointer swap.", expectedTimeComplexity: "O(n)", expectedSpaceComplexity: "O(1)", companiesAsked: ["Apple"], testCases: [{ input: ["hello"], expected: "olleh" }, { input: ["abc"], expected: "cba" }] },
    { id: id(), title: "Sum of Array", topic: "Arrays", difficulty: "Easy", company: "TCS", statement: "Return the sum of elements in an array.", example: 'Input: [1,2,3] -> Output: 6', constraints: "n <= 10^5", hint: "Iterate and sum.", expectedTimeComplexity: "O(n)", expectedSpaceComplexity: "O(1)", companiesAsked: ["TCS"], testCases: [{ input: [[1,2,3]], expected: 6 }, { input: [[-1,0,5]], expected: 4 }] },
    { id: id(), title: "Binary Search", topic: "Binary Search", difficulty: "Easy", company: "Oracle", statement: "Given sorted array and target, return index or -1.", example: 'Input: [1,3,5,7], target=5 -> Output: 2', constraints: "sorted array", hint: "Use binary search.", expectedTimeComplexity: "O(log n)", expectedSpaceComplexity: "O(1)", companiesAsked: ["Oracle"], testCases: [{ input: [[1,3,5,7],5], expected: 2 }, { input: [[2,4,6],7], expected: -1 }] },
    { id: id(), title: "Factorial (Recursion)", topic: "Recursion", difficulty: "Easy", company: "Infosys", statement: "Return n! using recursion.", example: 'Input: 5 -> Output: 120', constraints: "n <= 12", hint: "Base case n<=1.", expectedTimeComplexity: "O(n)", expectedSpaceComplexity: "O(n)", companiesAsked: ["Infosys"], testCases: [{ input: [5], expected: 120 }, { input: [3], expected: 6 }] },
    { id: id(), title: "Frequency Map", topic: "HashMap", difficulty: "Easy", company: "Cognizant", statement: "Return frequency map of array elements.", example: 'Input: [1,2,2] -> Output: {1:1,2:2}', constraints: "n <= 10^5", hint: "Use object map.", expectedTimeComplexity: "O(n)", expectedSpaceComplexity: "O(n)", companiesAsked: ["Cognizant"], testCases: [{ input: [[1,2,2]], expected: {1:1,2:2} }, { input: [[4,4,4]], expected: {4:3} }] }
  ];
}

function seedAptitudeQuestions() {
  return [
    { id: id(), category: "Quantitative", difficulty: "Easy", company: "Google", question: "A number is increased by 20% and then decreased by 20%. What is the net change?", options: ["4% decrease", "No change", "4% increase", "2% decrease"], answer: "4% decrease", explanation: "The percentage changes compound and result in a 4% decrease.", correctOption: "4% decrease", shortcutFormula: "Net change = $x(1.2)(0.8) - x$", performanceHint: "Use the multiplication factor approach for percentage changes." },
    { id: id(), category: "Logical Reasoning", difficulty: "Medium", company: "Amazon", question: "Find the next number: 2, 6, 12, 20, 30, ?", options: ["40", "42", "44", "46"], answer: "42", explanation: "The differences increase by 2 each time.", correctOption: "42", shortcutFormula: "Differences are 4, 6, 8, 10, so the next difference is 12.", performanceHint: "Look for the pattern in the differences rather than the numbers themselves." },
    { id: id(), category: "Verbal Ability", difficulty: "Easy", company: "Microsoft", question: "Choose the closest synonym of concise.", options: ["Brief", "Complex", "Casual", "Vague"], answer: "Brief", explanation: "Brief means short and clear.", correctOption: "Brief", shortcutFormula: "Synonym matching with context.", performanceHint: "Eliminate options that are antonyms or unrelated in tone." }
  ];
}

function createAptitudeQuestion(category, difficulty, company, index) {
  const baseQuestions = {
    Quantitative: [
      { question: 'A product costs ₹2000. After a 10% discount and 5% tax, what is the final price?', options: ['₹1990', '₹2100', '₹1995', '₹2200'], answer: '₹1990', explanation: 'Apply discount first and then tax on the discounted price.', shortcutFormula: 'Final price = 2000 × 0.9 × 1.05', performanceHint: 'Break the problem into discount and tax steps.' },
      { question: 'If 3 workers finish a task in 8 hours, how long would 6 workers take at the same rate?', options: ['4 hours', '6 hours', '8 hours', '12 hours'], answer: '4 hours', explanation: 'Work is inversely proportional to the number of workers.', shortcutFormula: 'Time ∝ 1 / workers', performanceHint: 'Think in terms of work rate.' }
    ],
    Logical: [
      { question: 'If ALL is coded as CNO, then BELL is coded as?', options: ['DNOO', 'CNOO', 'DNNP', 'CMPP'], answer: 'DNOO', explanation: 'Each letter shifts by +2, +1, +1, +? using the pattern from ALL to CNO.', shortcutFormula: 'Observe the pattern across positions.', performanceHint: 'Write the alphabet positions to spot the offset.' }
    ],
    Verbal: [
      { question: 'Choose the word that best completes the sentence: The report was ___ but clear.', options: ['verbose', 'brief', 'complex', 'vague'], answer: 'brief', explanation: 'Brief is the correct adjective that means short and concise.', shortcutFormula: 'Match the sentence context for tone.', performanceHint: 'Eliminate options that contradict the sentence.' }
    ],
    Puzzle: [
      { question: 'How many months have 28 days?', options: ['1', '2', '12', 'All'], answer: 'All', explanation: 'Every month has at least 28 days.', shortcutFormula: 'Remember the calendar rule.', performanceHint: 'Do not overcomplicate simple logic questions.' }
    ],
    'Data Interpretation': [
      { question: 'If sales rose from 120 to 150, what is the percentage increase?', options: ['20%', '25%', '30%', '35%'], answer: '25%', explanation: 'Increase = (150 - 120)/120 × 100 = 25%.', shortcutFormula: 'Percentage increase = change / original × 100', performanceHint: 'Use the base value in the denominator.' }
    ]
  };

  const template = (baseQuestions[category] || baseQuestions.Quantitative)[index % (baseQuestions[category] || baseQuestions.Quantitative).length];
  return {
    id: id(),
    category,
    difficulty,
    company,
    question: template.question,
    options: template.options,
    answer: template.answer,
    explanation: template.explanation,
    correctOption: template.answer,
    shortcutFormula: template.shortcutFormula,
    performanceHint: template.performanceHint,
    companyPattern: `${company} often tests ${difficulty.toLowerCase()} ${category.toLowerCase()} reasoning with speed and accuracy.`
  };
}

function getDefaultCodingTestCases(topic) {
  switch (topic) {
    case 'Strings':
      return [
        { input: ['hello'], expected: 'olleh' },
        { input: ['Placement'], expected: 'tnemcaPl' },
        { input: ['abc'], expected: 'cba' },
        { input: ['racecar'], expected: 'racecar' },
        { input: [''], expected: '' }
      ];
    case 'Binary Search':
      return [
        { input: [[1, 3, 5, 7, 9], 7], expected: 3 },
        { input: [[2, 4, 6, 8], 6], expected: 2 },
        { input: [[1, 2, 3], 4], expected: -1 },
        { input: [[5, 10, 15], 5], expected: 0 },
        { input: [[7, 8, 9], 9], expected: 2 }
      ];
    case 'DP':
      return [
        { input: [0], expected: 0 },
        { input: [1], expected: 1 },
        { input: [5], expected: 5 },
        { input: [10], expected: 55 },
        { input: [15], expected: 610 }
      ];
    case 'Recursion':
      return [
        { input: [0], expected: 1 },
        { input: [1], expected: 1 },
        { input: [3], expected: 6 },
        { input: [5], expected: 120 },
        { input: [7], expected: 5040 }
      ];
    case 'HashMap':
      return [
        { input: [[1, 2, 2, 3]], expected: { 1: 1, 2: 2, 3: 1 } },
        { input: [[4, 4, 4]], expected: { 4: 3 } },
        { input: [[1, 2, 3]], expected: { 1: 1, 2: 1, 3: 1 } },
        { input: [[5, 6, 5, 6, 5]], expected: { 5: 3, 6: 2 } },
        { input: [[0]], expected: { 0: 1 } }
      ];
    case 'Heap':
      return [
        { input: [[3, 1, 4, 2], 2], expected: 2 },
        { input: [[5, 2, 8, 3], 1], expected: 2 },
        { input: [[10, 9, 8], 3], expected: 10 },
        { input: [[7, 7, 7], 2], expected: 7 },
        { input: [[1, 5, 3], 2], expected: 3 }
      ];
    default:
      return [
        { input: [[1, 2, 3]], expected: 6 },
        { input: [[-1, 0, 5]], expected: 4 },
        { input: [[0]], expected: 0 },
        { input: [[7, -2, 5]], expected: 10 },
        { input: [[1, 1, 1, 1]], expected: 4 }
      ];
  }
}

function createCodingQuestion(topic, difficulty, index) {
  const base = topic || 'Arrays';
  const company = companies[index % companies.length];
  const title = `${base} Practice ${index + 1}`;
  let problemStatement = `Solve a ${difficulty.toLowerCase()} problem related to ${base}.`;
  let inputFormat = 'Input: An array or value based on the problem context.';
  let outputFormat = 'Return the result expected by the problem statement.';
  let sampleInput = 'Example input provided by PlacementPilot.';
  let sampleOutput = 'Example output provided by PlacementPilot.';
  let explanation = 'Use the most direct algorithm to satisfy the constraints.';
  let solutionTemplate = 'function solution(...args) {\n  // Implement your solution and return the result\n}';
  let hints = ['Break the problem into smaller steps.', 'Think about edge cases before coding.'];

  switch (base) {
    case 'Arrays':
      problemStatement = 'Given an array of integers, return the sum of its elements.';
      inputFormat = 'Input: An array of integers.';
      outputFormat = 'Output: An integer containing the sum.';
      sampleInput = '[1, 2, 3]';
      sampleOutput = '6';
      explanation = 'Iterate through the array once and accumulate the total.';
      solutionTemplate = 'function solution(nums) {\n  // Return the sum of array elements\n}';
      hints = ['Iterate once through the array.', 'Handle negative numbers carefully.'];
      break;
    case 'Strings':
      problemStatement = 'Given a string, return the reversed string.';
      inputFormat = 'Input: A string value.';
      outputFormat = 'Output: A reversed string.';
      sampleInput = 'hello';
      sampleOutput = 'olleh';
      explanation = 'Use two pointers or a string builder to reverse the characters.';
      solutionTemplate = 'function solution(str) {\n  // Return the reversed string\n}';
      hints = ['Consider reading the string from both ends.', 'Avoid using a simple built-in reverse if the platform expects a custom approach.'];
      break;
    case 'Binary Search':
      problemStatement = 'Given a sorted array and a target value, return the index of the target, or -1 if not found.';
      inputFormat = 'Input: A sorted array and a target integer.';
      outputFormat = 'Output: The index of the target or -1.';
      sampleInput = '[1, 3, 5, 7], 5';
      sampleOutput = '2';
      explanation = 'Use the binary search approach to eliminate half the search space each iteration.';
      solutionTemplate = 'function solution(nums, target) {\n  // Perform binary search\n}';
      hints = ['Keep track of low and high bounds.', 'Use mid = Math.floor((low + high) / 2).'];
      break;
    case 'Recursion':
      problemStatement = 'Given a number n, return n! using a recursive approach.';
      inputFormat = 'Input: A non-negative integer n.';
      outputFormat = 'Output: The factorial value.';
      sampleInput = '5';
      sampleOutput = '120';
      explanation = 'Use a base case for n = 0 or 1 and recursively multiply n by (n - 1)!';
      solutionTemplate = 'function solution(n) {\n  // Return factorial of n\n}';
      hints = ['Always define a base case first.', 'The recursive call should move toward the base case.'];
      break;
    case 'HashMap':
      problemStatement = 'Given an array of integers, return an object with the frequency of each number.';
      inputFormat = 'Input: An array of integers.';
      outputFormat = 'Output: An object mapping each value to its count.';
      sampleInput = '[1, 2, 2]';
      sampleOutput = '{"1":1,"2":2}';
      explanation = 'Use a hash map to track how often each number appears.';
      solutionTemplate = 'function solution(nums) {\n  // Return frequency map\n}';
      hints = ['Use a map or object to store counts.', 'Iterate through the array and update the count for each value.'];
      break;
    default:
      problemStatement = `Solve a ${difficulty.toLowerCase()} problem related to ${base}.`;
      inputFormat = 'Input: Problem-specific values.';
      outputFormat = 'Output: Problem-specific result.';
      sampleInput = 'Example input provided by PlacementPilot.';
      sampleOutput = 'Example output provided by PlacementPilot.';
      explanation = 'Break the problem into manageable steps and then implement the core logic.';
      solutionTemplate = 'function solution(...args) {\n  // Implement your solution and return the result\n}';
      hints = ['Think about corner cases.', 'Inspect the constraints before settling on an approach.'];
      break;
  }

  return {
    id: id(),
    title,
    topic: base,
    difficulty,
    company,
    companyTags: [company, 'PlacementPilot'],
    problemStatement,
    inputFormat,
    outputFormat,
    constraints: 'Time and space efficient solutions are preferred.',
    sampleInput,
    sampleOutput,
    explanation,
    testCases: getDefaultCodingTestCases(base),
    hiddenTestCases: getDefaultCodingTestCases(base).slice(0, 2),
    hints,
    expectedTimeComplexity: 'O(n)',
    expectedSpaceComplexity: 'O(n)',
    companiesAsked: [company],
    recommendedSimilarProblems: [`${base} Basics`, `${base} Variations`],
    difficultyRating: difficulty === 'Hard' ? 4.8 : difficulty === 'Medium' ? 3.7 : 2.4,
    solutionTemplate,
    note: `A ${difficulty.toLowerCase()} ${base} practice question tailored for ${company}.`
  };
}

function deepEqual(a, b) {
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
}

function runCodeAgainstTests(code, testCases) {
  const sandbox = {
    console: { log: () => {} },
    module: { exports: {} },
    exports: {}
  };
  vm.createContext(sandbox);
  const scriptText = `${code}\nresult = typeof solution === 'function' ? solution : module.exports.solution || exports.solution;`;
  let solutionFn;
  try {
    new vm.Script(scriptText).runInContext(sandbox, { timeout: 1000 });
    solutionFn = sandbox.result;
  } catch (error) {
    return { error: String(error), tests: [], passedAll: false };
  }

  if (typeof solutionFn !== 'function') {
    return { error: 'No function named solution found. Define function solution(...) to make your compiler run.', tests: [], passedAll: false };
  }

  const results = testCases.map((testCase) => {
    try {
      const actual = solutionFn(...(Array.isArray(testCase.input) ? testCase.input : [testCase.input]));
      const passed = deepEqual(actual, testCase.expected);
      return { input: testCase.input, expected: testCase.expected, actual, passed };
    } catch (error) {
      return { input: testCase.input, expected: testCase.expected, actual: null, passed: false, error: String(error) };
    }
  });

  return { tests: results, passedAll: results.every(item => item.passed), error: '' };
}

function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, expected] = stored.split(":");
  const actual = crypto.scryptSync(password, salt, 64).toString("hex");
  return crypto.timingSafeEqual(Buffer.from(actual, "hex"), Buffer.from(expected, "hex"));
}

function signToken(payload) {
  const header = base64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = base64url(JSON.stringify({ ...payload, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 }));
  const signature = crypto.createHmac("sha256", JWT_SECRET).update(`${header}.${body}`).digest("base64url");
  return `${header}.${body}.${signature}`;
}

function verifyToken(token) {
  if (!token) return null;
  const [header, body, signature] = token.split(".");
  if (!header || !body || !signature) return null;
  const expected = crypto.createHmac("sha256", JWT_SECRET).update(`${header}.${body}`).digest("base64url");
  if (expected !== signature) return null;
  const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  if (payload.exp < Date.now()) return null;
  return payload;
}

function base64url(value) {
  return Buffer.from(value).toString("base64url");
}

function publicUser(user) {
  const { passwordHash, ...safe } = user;
  return safe;
}

function getAuth(req) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  return verifyToken(token);
}

function requireAuth(req, res) {
  const auth = getAuth(req);
  if (!auth) {
    res.status(401).json({ error: "Authentication required" });
    return null;
  }
  return auth;
}

function normalizeSkills(profile = {}, analysis = {}) {
  const skills = profile.skills || [];
  const baseSkills = Array.isArray(skills)
    ? skills
    : [
        ...(skills.languages || []),
        ...(skills.frameworks || []),
        ...(skills.databases || []),
        ...(skills.tools || []),
        ...(skills.other || [])
      ];
  const analysisSkills = (((analysis.extractedData || {}).skills) || []);
  const values = [...baseSkills, ...analysisSkills];
  return [...new Set(values.filter(Boolean).map(item => String(item).trim().toLowerCase()))];
}

function getLatestResumeAnalysis(db, userId) {
  return db.resumeAnalyses.filter(item => item.userId === userId || item.studentId === userId).at(-1) || null;
}

function getCompanyInsights(company) {
  return companyInsights[company] || companyInsights.default;
}

function analyzeCompanySkillGap(profile, analysis = {}) {
  const currentSkills = normalizeSkills(profile, analysis);
  const categories = skillCategories.map((category) => {
    const score = Math.min(100, Math.round((category.keywords.filter(keyword => currentSkills.some(skill => skill.includes(keyword))).length / Math.max(1, category.keywords.length)) * 100));
    const required = companyInterviewRequirements[category.key] || 80;
    const gap = Math.max(0, required - score);
    return { category: category.key, currentScore: score, requiredScore: required, gap };
  });
  const weakAreas = categories.filter(item => item.gap >= 20).map(item => item.category);
  const strongAreas = categories.filter(item => item.currentScore >= 70).map(item => item.category);
  const suggestions = weakAreas.slice(0, 5).map(area => `Improve ${area} with targeted practice and review.`);
  return { categories, weakAreas, strongAreas, suggestions, currentSkills };
}

function skillGap(profile, analysis) {
  if (!profile) return null;
  const gap = analyzeCompanySkillGap(profile, analysis);
  return {
    currentSkills: gap.currentSkills,
    categories: gap.categories,
    weakAreas: gap.weakAreas,
    strongAreas: gap.strongAreas,
    suggestions: gap.suggestions,
    roadmap: gap.suggestions.map((suggestion, index) => ({ skill: gap.weakAreas[index] || `Skill ${index + 1}`, estimatedDays: 5 + index * 2, priority: index < 2 ? 'high' : index < 5 ? 'medium' : 'low', suggestion }))
  };
}

function profileCompletion(profile) {
  if (!profile) return 0;
  const fields = [
    profile.name,
    profile.college,
    profile.department,
    profile.year,
    profile.targetCompany,
    profile.targetRole,
    profile.github,
    profile.linkedin,
    ...(profile.skills || [])
  ];
  return Math.min(100, Math.round(fields.filter(Boolean).length / 8 * 100));
}

function average(values) {
  const nums = values.filter(Number.isFinite);
  return nums.length ? Math.round(nums.reduce((sum, value) => sum + value, 0) / nums.length) : 0;
}

function getProgress(db, userId) {
  let progress = db.progress.find(item => item.userId === userId);
  if (!progress) {
    progress = { id: id(), userId, solvedQuestions: 0, mockInterviews: 0, aptitude: 0, interviewQuestions: 0, streak: 0, completion: 0, weekly: [20, 32, 46, 58, 70, 78, 85], monthly: [15, 28, 41, 57, 69, 82], updatedAt: new Date().toISOString() };
    db.progress.push(progress);
    writeDb(db);
  }
  return progress;
}

function analyzeResumeText(text = "") {
  const lower = String(text || "").toLowerCase();
  const keywords = ["java", "python", "javascript", "react", "node", "sql", "git", "docker", "aws", "html", "css", "mongodb", "mysql", "machine learning"];
  const skills = keywords.filter(keyword => lower.includes(keyword));
  const hasProjects = /project|developed|built|implemented|github/i.test(lower);
  const hasExperience = /intern|experience|worked|role/i.test(lower);
  const atsScore = Math.max(50, Math.min(98, 60 + skills.length * 4 + (hasProjects ? 8 : 0) + (hasExperience ? 6 : 0)));
  return {
    extractedData: { skills },
    atsScore,
    suggestions: [
      "Add measurable impact and outcomes to each project bullet.",
      "Include role-specific keywords such as React, Node.js, SQL, and DSA.",
      "Keep the resume concise and ATS-friendly."
    ],
    missingKeywords: ["Data Structures", "System Design", "Testing"].filter(keyword => !skills.includes(keyword.toLowerCase()))
  };
}

function generateInterviewQuestions(category) {
  const templates = {
    HR: ["Tell me about yourself.", "Describe a challenge you faced and how you handled it.", "Why do you want to join this company?"],
    Java: ["Explain the difference between HashMap and Hashtable.", "What is garbage collection in Java?"],
    Python: ["Explain Python decorators.", "What is the difference between list and tuple?"],
    SQL: ["Write a query to find the second highest salary.", "Explain joins in SQL."],
    DBMS: ["What is normalization?", "Differentiate between primary and foreign keys."],
    "Operating System": ["What is a deadlock?", "Explain context switching."],
    "Computer Networks": ["What is TCP handshake?", "Explain DNS resolution."],
    OOPS: ["What are the pillars of OOPS?", "Explain polymorphism with an example."],
    "Web Development": ["How does the browser render a web page?", "Explain REST APIs."],
    React: ["What is the virtual DOM?", "Explain React hooks."],
    Node: ["What is event-driven architecture in Node.js?", "How do you handle async operations?"],
    JavaScript: ["Explain closures in JavaScript.", "What is hoisting?"],
    Default: ["Tell me about a project that showcases your strengths.", "How do you approach debugging under pressure?"]
  };
  return (templates[category] || templates.Default).map((question, index) => ({
    id: id(),
    category,
    question,
    sampleAnswer: `A strong answer should include a concise example, a clear action you took, and the outcome of your work.`,
    tips: "Use the STAR format and keep the answer structured.",
    followUpQuestions: [`Follow-up ${index + 1}`, `Deep dive ${index + 1}`]
  }));
}

async function generateWithOpenAI(prompt) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  const client = new OpenAI({ apiKey: key });
  const response = await client.responses.create({ model: "gpt-4o-mini", input: prompt });
  return response.output_text || "";
}

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
app.get("/api/meta", (_req, res) => {
  const db = readDb();
  res.json({ companies, jobRoles, codingQuestions: db.codingQuestions, aptitudeQuestions: db.aptitudeQuestions });
});

app.post("/api/auth/register", (req, res) => {
  const db = readDb();
  const { fullName, email, password, role = "student" } = req.body;
  if (!fullName || !email || !password) return res.status(400).json({ error: "Full name, email, and password are required" });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email))) return res.status(400).json({ error: "Please enter a valid email address" });
  if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(String(password))) return res.status(400).json({ error: "Use at least 8 characters with uppercase, lowercase, a number, and a symbol" });
  if (db.users.some(user => user.email.toLowerCase() === String(email).toLowerCase())) return res.status(409).json({ error: "Email already registered" });
  const user = { id: id(), fullName, email, role, passwordHash: hashPassword(password), createdAt: new Date().toISOString() };
  db.users.push(user);
  if (!db.profiles.some(profile => profile.userId === user.id)) {
    db.profiles.push({
      id: id(),
      userId: user.id,
      name: fullName,
      settings: { theme: 'light', notifications: true },
      updatedAt: new Date().toISOString()
    });
  }
  writeDb(db);
  const token = signToken({ userId: user.id, role: user.role });
  res.status(201).json({ token, user: publicUser(user) });
});

app.post("/api/auth/login", (req, res) => {
  const db = readDb();
  const { email, password } = req.body;
  const user = db.users.find(item => item.email.toLowerCase() === String(email || "").toLowerCase());
  if (!user || !verifyPassword(String(password || ""), user.passwordHash)) return res.status(401).json({ error: "Invalid email or password" });
  if (!db.profiles.some(profile => profile.userId === user.id)) {
    db.profiles.push({
      id: id(),
      userId: user.id,
      name: user.fullName,
      settings: { theme: 'light', notifications: true },
      updatedAt: new Date().toISOString()
    });
    writeDb(db);
  }
  const token = signToken({ userId: user.id, role: user.role });
  res.json({ token, user: publicUser(user) });
});

app.post("/api/auth/google", (req, res) => {
  const db = readDb();
  const { email, name, photoUrl } = req.body;
  if (!email) return res.status(400).json({ error: "Email is required" });
  let user = db.users.find(item => item.email.toLowerCase() === String(email).toLowerCase());
  if (!user) {
    user = { id: id(), fullName: name || email, email, role: "student", passwordHash: hashPassword(String(Date.now())), photoUrl, createdAt: new Date().toISOString() };
    db.users.push(user);
    writeDb(db);
  }
  const token = signToken({ userId: user.id, role: user.role });
  res.json({ token, user: publicUser(user) });
});

app.post("/api/auth/forgot-password", (req, res) => {
  const db = readDb();
  const { email } = req.body;
  const user = db.users.find(item => item.email.toLowerCase() === String(email || "").toLowerCase());
  if (!user) return res.status(404).json({ error: "No account matches that email" });
  const resetToken = crypto.randomUUID();
  db.passwordResets.push({ id: id(), userId: user.id, token: resetToken, createdAt: new Date().toISOString() });
  writeDb(db);
  res.json({ message: "Password reset token generated", resetToken });
});

app.post("/api/auth/reset-password", (req, res) => {
  const db = readDb();
  const { token, password } = req.body;
  if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(String(password))) return res.status(400).json({ error: "Use at least 8 characters with uppercase, lowercase, a number, and a symbol" });
  const resetRequest = db.passwordResets.find(item => item.token === token);
  if (!resetRequest) return res.status(400).json({ error: "Invalid reset token" });
  const user = db.users.find(item => item.id === resetRequest.userId);
  if (!user) return res.status(404).json({ error: "User not found" });
  user.passwordHash = hashPassword(password);
  db.passwordResets = db.passwordResets.filter(item => item.id !== resetRequest.id);
  writeDb(db);
  res.json({ message: "Password reset successfully" });
});

app.post("/api/auth/logout", (_req, res) => {
  res.json({ message: "Logged out successfully" });
});

app.use((req, res, next) => {
  const auth = getAuth(req);
  if (req.path.startsWith("/api/")) {
    if (["/api/auth/login", "/api/auth/register", "/api/auth/google", "/api/auth/forgot-password", "/api/auth/reset-password", "/api/health", "/api/meta"].includes(req.path)) return next();
    if (!auth) return res.status(401).json({ error: "Authentication required" });
    req.user = auth;
  }
  next();
});

app.get("/api/me", (req, res) => {
  const db = readDb();
  const user = db.users.find(item => item.id === req.user.userId);
  res.json({ user: user ? publicUser(user) : null });
});

app.get("/api/dashboard", (req, res) => {
  const db = readDb();
  const userId = req.user.userId;
  const profile = db.profiles.find(item => item.userId === userId) || null;
  const progress = getProgress(db, userId);
  const resumeAnalysis = getLatestResumeAnalysis(db, userId);
  const gap = profile ? skillGap(profile, resumeAnalysis || {}) : null;
  const company = profile?.targetCompany || profile?.preferredCompany || 'Your company';
  const insights = getCompanyInsights(company);
  const bookmarks = db.bookmarks.filter(item => item.userId === userId);
  const codingScore = Math.min(100, progress.solvedQuestions * 5 + 40);
  const aptitudeScore = Math.min(100, progress.aptitude * 6 + 35);
  const communicationScore = Math.min(100, progress.interviewQuestions * 6 + 30);
  const interviewScore = Math.min(100, progress.mockInterviews * 6 + 30);
  const resumeScore = resumeAnalysis?.atsScore || 55;
  const readiness = Math.round((codingScore + aptitudeScore + communicationScore + interviewScore + resumeScore) / 5);
  const daysRemaining = profile?.interviewDate ? Math.max(0, Math.ceil((new Date(profile.interviewDate).getTime() - Date.now()) / 86400000)) : null;
  const recentActivity = [
    { title: "Coding practice", detail: progress.solvedQuestions > 0 ? `${progress.solvedQuestions} solved questions logged` : "Start a coding session" },
    { title: "Mock interviews", detail: progress.mockInterviews > 0 ? `${progress.mockInterviews} mock interviews completed` : "Book your first mock interview" },
    { title: "Resume analyzer", detail: resumeAnalysis ? "Resume review generated" : "Upload your resume to get AI feedback" }
  ];
  res.json({
    profile,
    progress,
    resumeAnalysis,
    gap,
    bookmarks,
    companyInsights: insights,
    daysRemaining,
    recentActivity,
    stats: {
      solvedQuestions: progress.solvedQuestions,
      streak: progress.streak,
      completion: progress.completion,
      mockInterviews: progress.mockInterviews,
      resumeScore,
      atsScore: resumeAnalysis?.atsScore || 0,
      codingScore,
      aptitudeScore,
      communicationScore,
      interviewScore,
      readiness
    },
    goals: [
      `Prepare for ${company} with a company-specific roadmap`,
      "Practice at least one coding problem daily",
      "Review your weak skills and update your resume"
    ],
    quickActions: [
      "Update interview date",
      "Generate coding practice",
      "Start a mock interview"
    ]
  });
});
app.post("/api/profile", (req, res) => {
  const db = readDb();
  const userId = req.user.userId;
  const existing = db.profiles.find(item => item.userId === userId);
  const profile = { ...existing, ...req.body, userId, updatedAt: new Date().toISOString() };
  if (existing) Object.assign(existing, profile);
  else db.profiles.push({ id: id(), ...profile });
  writeDb(db);
  res.json({ profile });
});

app.get("/api/profile", (req, res) => {
  const db = readDb();
  const profile = db.profiles.find(item => item.userId === req.user.userId) || null;
  res.json({ profile });
});

app.get("/api/skill-gap", (req, res) => {
  const db = readDb();
  const profile = db.profiles.find(item => item.userId === req.user.userId) || {};
  const resume = db.resumeAnalyses.filter(item => item.userId === req.user.userId).at(-1) || {};
  const gap = skillGap(profile, resume);
  res.json({ gap, preferredCompany: profile.preferredCompany || 'Any', preferredRole: profile.preferredJobRole || 'Software Engineer' });
});

app.post("/api/study-plan", (req, res) => {
  const db = readDb();
  const { days = 15, codingLevel = 'Medium', aptitudeLevel = 'Medium', communicationLevel = 'Medium' } = req.body;
  const userId = req.user.userId;
  const profile = db.profiles.find(item => item.userId === userId) || {};
  const company = profile.targetCompany || profile.preferredCompany || 'Your company';
  const insights = getCompanyInsights(company);
  const skillTopics = profile.preferredJobRole ? skillMatrix[profile.preferredJobRole] || skillMatrix['Software Engineer'] : skillMatrix['Software Engineer'];
  const planTasks = [];
  const codingIntensity = { Easy: 1, Medium: 2, Hard: 3 }[codingLevel] || 2;
  const aptitudeIntensity = { Easy: 1, Medium: 2, Hard: 3 }[aptitudeLevel] || 2;
  const communicationIntensity = { Easy: 1, Medium: 2, Hard: 3 }[communicationLevel] || 2;

  for (let i = 1; i <= days; i++) {
    planTasks.push({ id: id(), date: new Date(Date.now() + (i - 1) * 86400000).toISOString().slice(0, 10), type: 'coding', title: `Solve ${codingIntensity} ${company}-specific coding problems`, status: 'pending', estimatedMinutes: 60 + codingIntensity * 15 });
    planTasks.push({ id: id(), date: new Date(Date.now() + (i - 1) * 86400000).toISOString().slice(0, 10), type: 'aptitude', title: `Practice aptitude questions tailored to ${company}`, status: 'pending', estimatedMinutes: 30 + aptitudeIntensity * 10 });
    planTasks.push({ id: id(), date: new Date(Date.now() + (i - 1) * 86400000).toISOString().slice(0, 10), type: 'communication', title: `Practice communication and mock interview responses`, status: 'pending', estimatedMinutes: 20 + communicationIntensity * 10 });
    if (i % 3 === 0) {
      planTasks.push({ id: id(), date: new Date(Date.now() + (i - 1) * 86400000).toISOString().slice(0, 10), type: 'company', title: `Review ${company} hiring pattern and interview process`, status: 'pending', estimatedMinutes: 35 });
    }
    planTasks.push({ id: id(), date: new Date(Date.now() + (i - 1) * 86400000).toISOString().slice(0, 10), type: 'revision', title: `Revise ${skillTopics[i % skillTopics.length]} and company-specific topics`, status: 'pending', estimatedMinutes: 25 });
  }

  const studyPlan = {
    id: id(),
    userId,
    targetCompany: company,
    totalDays: days,
    createdAt: new Date().toISOString(),
    codingLevel,
    aptitudeLevel,
    communicationLevel,
    companyPattern: insights.latestPattern,
    recommendedTopics: insights.recommendedTopics,
    tasks: planTasks
  };

  db.studyPlans = db.studyPlans.filter(plan => plan.userId !== userId);
  db.studyPlans.push(studyPlan);
  writeDb(db);
  res.json({ studyPlan });
});

app.get("/api/study-plan", (req, res) => {
  const db = readDb();
  const studyPlan = db.studyPlans.find(item => item.userId === req.user.userId) || null;
  res.json({ studyPlan });
});

app.post("/api/admin/add-question", (req, res) => {
  const db = readDb();
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });
  const { type, question } = req.body;
  if (!question || !type) return res.status(400).json({ error: 'Question type and payload required' });
  const item = { id: id(), ...question };
  if (type === 'coding') db.codingQuestions.push(item);
  else if (type === 'aptitude') db.aptitudeQuestions.push(item);
  else return res.status(400).json({ error: 'Invalid question type' });
  writeDb(db);
  res.json({ added: item });
});

app.get("/api/admin/users", (req, res) => {
  const db = readDb();
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });
  res.json({ users: db.users.map(publicUser), profiles: db.profiles, questions: { coding: db.codingQuestions.length, aptitude: db.aptitudeQuestions.length } });
});

app.post("/api/settings", (req, res) => {
  const db = readDb();
  const profile = db.profiles.find(item => item.userId === req.user.userId) || { id: id(), userId: req.user.userId };
  profile.settings = { ...profile.settings, ...req.body };
  if (!db.profiles.some(item => item.userId === req.user.userId)) db.profiles.push(profile);
  writeDb(db);
  res.json({ settings: profile.settings });
});

app.post("/api/coding/generate", async (req, res) => {
  const db = readDb();
  const { topic, difficulty } = req.body;
  const requested = Number(req.body.count) || 3;
  const count = Math.max(1, Math.min(20, requested));
  const prompt = `Create ${count} interview-ready coding questions for topic ${topic} at difficulty ${difficulty}. Return JSON array with fields: title, topic, difficulty, company, statement, example, constraints, hint, expectedTimeComplexity, expectedSpaceComplexity, companiesAsked.`;
  let aiPayload = null;
  try {
    aiPayload = await generateWithOpenAI(prompt);
  } catch {
    aiPayload = null;
  }
  let generated = [];
  if (aiPayload) {
    try {
      generated = JSON.parse(aiPayload).map((item, index) => ({
        id: id(),
        title: item.title || `${topic} Practice ${index + 1}`,
        topic: item.topic || topic,
        difficulty: item.difficulty || difficulty,
        company: item.company || companies[index % companies.length],
        statement: item.statement || `Solve a ${difficulty.toLowerCase()} problem related to ${topic}.`,
        example: item.example || "Example input/output provided by PlacementPilot.",
        constraints: item.constraints || "Use efficient time and space complexity.",
        hint: item.hint || "Consider breaking the problem into smaller steps.",
        expectedTimeComplexity: item.expectedTimeComplexity || "O(n)",
        expectedSpaceComplexity: item.expectedSpaceComplexity || "O(1)",
        companiesAsked: item.companiesAsked || [companies[index % companies.length]],
        testCases: item.testCases || getDefaultCodingTestCases(topic),
        solutionTemplate: item.solutionTemplate || `function solution() {\n  // Implement your solution and return the result\n}`
      }));
    } catch {
      generated = [];
    }
  }
  if (!generated.length) {
    generated = Array.from({ length: count }, (_, index) => createCodingQuestion(topic, difficulty, index));
  }
  db.codingQuestions = [...db.codingQuestions, ...generated];
  writeDb(db);
  res.json({ questions: generated });
});

app.get('/api/coding/questions', (req, res) => {
  const db = readDb();
  res.json({ questions: db.codingQuestions });
});

app.post("/api/coding/bookmark", (req, res) => {
  const db = readDb();
  const { questionId } = req.body;
  const existing = db.bookmarks.find(item => item.userId === req.user.userId && item.questionId === questionId);
  if (existing) {
    db.bookmarks = db.bookmarks.filter(item => item.id !== existing.id);
  } else {
    db.bookmarks.push({ id: id(), userId: req.user.userId, questionId, createdAt: new Date().toISOString() });
  }
  writeDb(db);
  res.json({ bookmarked: !existing });
});

app.post("/api/coding/solve", (req, res) => {
  const db = readDb();
  const progress = getProgress(db, req.user.userId);
  progress.solvedQuestions += 1;
  progress.completion = Math.min(100, progress.completion + 3);
  progress.streak = Math.max(progress.streak, 1);
  progress.updatedAt = new Date().toISOString();
  writeDb(db);
  res.json({ progress });
});

app.post("/api/aptitude/generate", async (req, res) => {
  const db = readDb();
  const { category = 'Quantitative', difficulty = 'Easy', count = 3, company = 'Google' } = req.body;
  const prompt = `Generate ${count} aptitude MCQs in category ${category} with difficulty ${difficulty} for the company ${company}. Return JSON array with fields: category, difficulty, company, question, options, answer, explanation, correctOption, shortcutFormula, performanceHint.`;
  let aiPayload = null;
  try {
    aiPayload = await generateWithOpenAI(prompt);
  } catch {
    aiPayload = null;
  }
  let generated = [];
  if (aiPayload) {
    try {
      generated = JSON.parse(aiPayload);
    } catch {
      generated = [];
    }
  }
  if (!generated.length) {
    generated = Array.from({ length: Number(count) || 3 }, (_, index) => createAptitudeQuestion(category, difficulty, company, index));
  }
  const normalized = generated.map((item, index) => ({
    id: item.id || id(),
    category: item.category || category,
    difficulty: item.difficulty || difficulty,
    company: item.company || company,
    question: item.question || `${category} question ${index + 1}`,
    options: Array.isArray(item.options) ? item.options : ["Option A", "Option B", "Option C", "Option D"],
    answer: item.answer || item.correctOption || 'Option A',
    explanation: item.explanation || `A helpful explanation for ${category}.`,
    correctOption: item.correctOption || item.answer || 'Option A',
    shortcutFormula: item.shortcutFormula || 'Review the fundamentals of the topic.',
    performanceHint: item.performanceHint || 'Use elimination and approximation where helpful.',
    companyPattern: `${company} often tests ${difficulty.toLowerCase()} ${category.toLowerCase()} reasoning with speed and accuracy.`
  }));
  db.aptitudeQuestions = [...db.aptitudeQuestions, ...normalized];
  writeDb(db);
  res.json({ questions: normalized, companyPattern: { company, focus: `${category} + speed + accuracy` } });
});

app.post("/api/aptitude/submit", (req, res) => {
  const db = readDb();
  const { answers = [], category = 'Quantitative', difficulty = 'Easy', company = 'Google' } = req.body;
  const progress = getProgress(db, req.user.userId);
  const results = answers.map((item) => ({ questionId: item.questionId, selected: item.selected, correct: item.selected === item.answer, explanation: item.explanation || '' }));
  const correctCount = results.filter((item) => item.correct).length;
  const score = Math.round((correctCount / Math.max(1, results.length)) * 100);
  progress.aptitude += 1;
  progress.completion = Math.min(100, progress.completion + 4);
  progress.updatedAt = new Date().toISOString();
  db.aptitudeAttempts.push({ id: id(), userId: req.user.userId, category, difficulty, company, score, submittedAt: new Date().toISOString(), results });
  writeDb(db);
  res.json({ progress, results, score, accuracy: `${score}%`, performance: score >= 80 ? 'Excellent' : score >= 60 ? 'Strong' : 'Needs more practice' });
});

app.get("/api/aptitude/leaderboard", (req, res) => {
  const db = readDb();
  const leaderboard = db.aptitudeAttempts
    .filter((attempt) => attempt.userId)
    .sort((a, b) => b.score - a.score)
    .slice(0, 10)
    .map((attempt) => {
      const user = db.users.find((item) => item.id === attempt.userId);
      return { name: user?.fullName || 'Student', score: attempt.score, company: attempt.company, category: attempt.category };
    });
  res.json({ leaderboard });
});

app.post("/api/communication/evaluate", (req, res) => {
  const { answer = '' } = req.body;
  const db = readDb();
  const progress = getProgress(db, req.user.userId);
  const lower = answer.toLowerCase();
  const grammarIssues = /ain't|gonna|wanna/.test(lower) ? ['Avoid slang words like ain\'t or gonna.'] : [];
  const toneScore = lower.includes('thank') || lower.includes('please') ? 85 : 70;
  const confidenceScore = answer.length > 120 ? 80 : 65;
  const clarityScore = answer.split('.').length > 2 ? 75 : 60;
  const overall = Math.round((toneScore + confidenceScore + clarityScore) / 3);
  progress.interviewQuestions += 1;
  progress.completion = Math.min(100, progress.completion + 4);
  progress.updatedAt = new Date().toISOString();
  writeDb(db);
  res.json({ feedback: { grammarIssues, toneScore, confidenceScore, clarityScore, overall }, rewrite: `Improved answer: ${answer.trim()}` });
});

app.post("/api/coding/submit", (req, res) => {
  const { code = '', language = 'JavaScript', questionId = '' } = req.body;
  const db = readDb();
  const progress = getProgress(db, req.user.userId);
  const question = db.codingQuestions.find((item) => item.id === questionId);
  const testCases = [...(question?.testCases || getDefaultCodingTestCases(question?.topic || 'Arrays')), ...(question?.hiddenTestCases || [])];
  const evaluation = runCodeAgainstTests(code, testCases);
  const result = {
    passedAll: false,
    tests: evaluation.tests,
    feedback: evaluation.error || 'Review the failed test cases and update your solution.',
    score: 40,
    executionTime: `${Math.max(1, Math.round(evaluation.tests.length * 1.5))} ms`,
    memoryUsage: `${Math.max(2, Math.round(evaluation.tests.length * 0.9))} MB`,
    aiFeedback: evaluation.error ? 'The code did not run. Check the syntax or function signature.' : 'The solution is close. Focus on edge cases and hidden tests.',
    difficultyRating: question?.difficultyRating || 3.2,
    recommendedProblems: question?.recommendedSimilarProblems || []
  };
  if (evaluation.error) {
    result.feedback = evaluation.error;
  } else if (evaluation.passedAll) {
    result.feedback = 'Great work! All visible and hidden tests passed. Review edge cases and optimize further if needed.';
    result.score = 95;
    result.aiFeedback = 'Excellent solution quality. The core logic is correct and the implementation is efficient.';
  } else {
    result.feedback = 'Some tests failed. Inspect the actual output and tweak your implementation.';
    result.score = 65;
    result.aiFeedback = 'The structure is right, but a few edge cases need attention.';
  }
  progress.solvedQuestions += evaluation.passedAll ? 1 : 0;
  progress.completion = Math.min(100, progress.completion + (evaluation.passedAll ? 4 : 2));
  progress.updatedAt = new Date().toISOString();
  db.codingSessions.push({ id: id(), userId: req.user.userId, questionId, language, passed: evaluation.passedAll, score: result.score, createdAt: new Date().toISOString() });
  writeDb(db);
  res.json({ result });
});

app.post("/api/coding/run", (req, res) => {
  const { code = '', language = 'JavaScript', questionId = '' } = req.body;
  const db = readDb();
  const question = db.codingQuestions.find((item) => item.id === questionId) || null;
  const testCase = (question && Array.isArray(question.testCases) && question.testCases[0]) || getDefaultCodingTestCases(question?.topic || 'Arrays')[0];
  const evaluation = runCodeAgainstTests(code, [testCase]);
  const single = evaluation.tests?.[0] || { actual: null, expected: testCase?.expected, passed: false, error: evaluation.error || '' };
  res.json({ result: { input: testCase?.input, expected: testCase?.expected, actual: single.actual, passed: single.passed, error: single.error || evaluation.error || '', executionTime: '12 ms', memoryUsage: '3 MB' } });
});

app.post("/api/interview/start", (req, res) => {
  const { role = 'Software Engineer', difficulty = 'Medium', duration = 10 } = req.body;
  return app._router.handle({ method: 'POST', url: '/api/mock-interview/start', body: { role, difficulty, duration }, headers: req.headers }, res);
});

app.post("/api/interview/respond", (req, res) => {
  const { sessionId, answer } = req.body;
  return app._router.handle({ method: 'POST', url: '/api/mock-interview/answer', body: { sessionId, answer }, headers: req.headers }, res);
});

app.post("/api/interview-prep/generate", (req, res) => {
  const { category = "HR" } = req.body;
  const questions = generateInterviewQuestions(category);
  const db = readDb();
  db.interviewPrep = [...db.interviewPrep, ...questions];
  writeDb(db);
  res.json({ questions });
});

app.post("/api/mock-interview/start", (req, res) => {
  const db = readDb();
  const { role = "Software Engineer", difficulty = "Medium", duration = 10 } = req.body;
  const question = `You are interviewing for ${role} at ${difficulty} difficulty. Describe a project that demonstrates your technical ownership.`;
  const session = { id: id(), userId: req.user.userId, role, difficulty, duration, questions: [{ question, answer: "" }], score: 0, currentIndex: 0, feedback: "", createdAt: new Date().toISOString() };
  db.mockInterviews.push(session);
  writeDb(db);
  res.json({ session });
});

app.post("/api/mock-interview/answer", (req, res) => {
  const db = readDb();
  const { sessionId, answer } = req.body;
  const session = db.mockInterviews.find(item => item.id === sessionId && item.userId === req.user.userId);
  if (!session) return res.status(404).json({ error: "Interview session not found" });
  const score = Math.min(100, 50 + Math.max(0, answer.length / 12));
  session.questions[session.currentIndex].answer = answer;
  session.score = Math.round((session.score + score) / 2);
  session.currentIndex += 1;
  session.feedback = score >= 70 ? "Strong structure and clarity." : "Add a concrete example and more confident framing.";
  const progress = getProgress(db, req.user.userId);
  progress.mockInterviews += 1;
  progress.completion = Math.min(100, progress.completion + 5);
  progress.updatedAt = new Date().toISOString();
  writeDb(db);
  res.json({ session, score });
});

app.post("/api/resume/analyze", upload.single("file"), async (req, res) => {
  const db = readDb();
  let text = req.body.resumeText || "";
  if (req.file) {
    const data = await pdfParse(req.file.buffer);
    text = data.text || text;
  }
  const analysis = analyzeResumeText(text);
  const record = { id: id(), userId: req.user.userId, text, analyzedAt: new Date().toISOString(), ...analysis };
  db.resumeAnalyses.push(record);
  writeDb(db);
  res.json({ analysis: record });
});

app.get("/api/progress", (req, res) => {
  const db = readDb();
  const progress = getProgress(db, req.user.userId);
  res.json({ progress, weekly: progress.weekly, monthly: progress.monthly });
});

app.post("/api/chat", (req, res) => {
  const db = readDb();
  const profile = db.profiles.find(item => item.userId === req.user.userId) || null;
  const resume = db.resumeAnalyses.filter(item => item.userId === req.user.userId).at(-1) || null;
  const message = String(req.body.message || "");
  if (message.toLowerCase().includes("resume")) {
    res.json({ reply: resume ? "Your latest resume review is ready and recommends stronger impact statements." : "Upload your resume first, and I’ll suggest ATS-friendly improvements." });
    return;
  }
  if (message.toLowerCase().includes("coding")) {
    res.json({ reply: `You can keep building momentum by solving one ${profile?.targetRole || "technical"} problem daily.` });
    return;
  }
  res.json({ reply: `PlacementPilot can help you prepare for ${profile?.targetRole || "your target role"} with structured coding, aptitude, and interview practice.` });
});

app.get("/api/admin/reports/overview", (req, res) => {
  const db = readDb();
  if (req.user.role !== "admin") return res.status(403).json({ error: "Admin access required" });
  res.json({ users: db.users.length, profiles: db.profiles.length, resumeAnalyses: db.resumeAnalyses.length, codingQuestions: db.codingQuestions.length, mockInterviews: db.mockInterviews.length });
});

app.use(express.static(path.join(__dirname, "dist")));
app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "dist", "index.html"));
});

ensureDb();
app.listen(PORT, () => console.log(`PlacementPilot API running on http://localhost:${PORT}`));


