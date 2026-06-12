export interface PlayerStats {
  PAC: number; // Pace / 跟读速度 (Pronunciation speed / dynamic control)
  DRI: number; // Dribbling / 词汇流畅度 (Vocabulary fluency)
  SHO: number; // Shooting / 准确率 (Accurate pronunciation rating)
  DEF: number; // Defense / 每日坚持天数 (Streak durability/discipline)
  PAS: number; // Passing / 新闻阅读量 (Reading comprehension & quizzes)
  PHY: number; // Physical / 晨起学习能量 (Daily wakeup energy stamina)
}

export interface Player {
  id: string;
  name: string;
  nationality: string;
  ovr: number;
  position: string;
  club: string;
  avatar: string;
  stats: PlayerStats;
  slogan: string;
  intro: string;
  unlocked?: boolean;
  photoUrl?: string;
}

export interface NewsVocabulary {
  word: string;
  translation: string;
  example: string;
}

export interface NewsQuiz {
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

export interface WorldCupNews {
  title: string;
  date: string;
  content: string[];
  translation: string[];
  vocabulary: NewsVocabulary[];
  quiz: NewsQuiz;
}

export interface VocabularyWord {
  word: string;
  ipa: string;
  translation: string;
  sentence: string;
  sentenceCn: string;
  userScore?: number; // 跟读评测得分
  userStatus?: "unlocked" | "locked" | "passed" | "failed";
}

export interface UserProgress {
  name: string;
  ovr: number;
  stats: PlayerStats;
  coins: number;
  xp: number;
  streak: number;
  lastWakeUpDate: string | null;
  unlockedPlayers: string[]; // List of player IDs owned by the user
  selectedCoachId: string; // The current coach
  cardPackCount: number; // How many free packs to open
  completedDailyTasks: {
    wakeup: boolean;
    newsRead: boolean;
    quizCompleted: boolean;
    vocabDrill: boolean;
  };
}

export type AppTab = "dashboard" | "wakeup" | "news" | "vocab" | "packs" | "squad";
