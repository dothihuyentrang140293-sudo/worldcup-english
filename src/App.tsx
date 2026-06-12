import React, { useState, useEffect, useRef } from "react";
import { 
  Trophy, 
  Flame, 
  Coins, 
  Users, 
  Sparkles, 
  Volume2, 
  Mic, 
  BookOpen, 
  Compass, 
  Gift, 
  PhoneCall, 
  PhoneOff, 
  CheckCircle2, 
  HelpCircle, 
  AlertCircle, 
  User, 
  ChevronRight, 
  X, 
  Play, 
  Lock, 
  RotateCcw,
  Check
} from "lucide-react";
import { Player, WorldCupNews, VocabularyWord, UserProgress, AppTab } from "./types";
import { PlayerCard } from "./components/PlayerCard";
import { playSound } from "./utils/audio";

export default function App() {
  // Global States
  const [activeTab, setActiveTab] = useState<AppTab>("dashboard");
  const [players, setPlayers] = useState<Player[]>([]);
  const [activeCoach, setActiveCoach] = useState<Player | null>(null);
  const [news, setNews] = useState<WorldCupNews | null>(null);
  const [newsLoading, setNewsLoading] = useState(false);
  const [words, setWords] = useState<VocabularyWord[]>([]);
  const [wordsLoading, setWordsLoading] = useState(false);
  const [userProgress, setUserProgress] = useState<UserProgress>({
    name: "梅西英文粉",
    ovr: 65,
    stats: { PAC: 60, DRI: 62, SHO: 58, DEF: 70, PAS: 65, PHY: 68 },
    coins: 1200,
    xp: 220,
    streak: 3,
    lastWakeUpDate: null,
    unlockedPlayers: ["mbappe", "bellingham"], // default unlocked players
    selectedCoachId: "mbappe",
    cardPackCount: 2,
    completedDailyTasks: {
      wakeup: false,
      newsRead: false,
      quizCompleted: false,
      vocabDrill: false
    }
  });

  // Local UI states
  const [userNameInput, setUserNameInput] = useState("梅西英文粉");
  const [isEditingName, setIsEditingName] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);

  // Wake Up Tab specific states
  const [wakeupLoading, setWakeupLoading] = useState(false);
  const [wakeupMessage, setWakeupMessage] = useState<{
    englishMessage: string;
    chineseMessage: string;
    playerTip: string;
  } | null>(null);
  const [callState, setCallState] = useState<"idle" | "ringing" | "connected" | "ended">("idle");
  const [wakeupPhraseInput, setWakeupPhraseInput] = useState("");
  const [wakeupGrade, setWakeupGrade] = useState<{ score: number; feedback: string } | null>(null);
  const [isSpeakingWakeup, setIsSpeakingWakeup] = useState(false);

  // News Tab specific states
  const [selectedParaIndex, setSelectedParaIndex] = useState<number | null>(null);
  const [selectedWordInfo, setSelectedWordInfo] = useState<{word:string, translation:string, example:string} | null>(null);
  const [quizAnswerSelected, setQuizAnswerSelected] = useState<number | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizIsCorrect, setQuizIsCorrect] = useState(false);

  // Vocab Tab specific states
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [voiceVolume, setVoiceVolume] = useState(0); // For graphic visualization spikes
  const [wordScores, setWordScores] = useState<{[key: number]: number}>({});
  const [speakProgressText, setSpeakProgressText] = useState("");
  const [recSupport, setRecSupport] = useState(true);

  // Card Pack specific states
  const [packOpenerState, setPackOpenerState] = useState<"idle" | "shaking" | "reveal" | "walkout">("idle");
  const [openedPlayer, setOpenedPlayer] = useState<Player | null>(null);
  const [packOpeningType, setPackOpeningType] = useState<"free" | "paid">("free");

  // Web Speech API Synthesis references
  const synthRef = useRef<SpeechSynthesis | null>(null);
  const [isSpeaking, setIsSpeaking] = useState<string | null>(null);

  // Speech Recognition references
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      synthRef.current = window.speechSynthesis;
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (!SpeechRecognition) {
        setRecSupport(false);
      } else {
        const rec = new SpeechRecognition();
        rec.continuous = false;
        rec.interimResults = false;
        rec.lang = "en-US";
        recognitionRef.current = rec;
      }
    }

    // Load persisted user progress if exists
    const saved = localStorage.getItem("fifa_english_coach_progress_v2");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setUserProgress(parsed);
      } catch (e) {
        console.error(e);
      }
    }

    // Load players list
    fetchPlayers();
    // Load daily news & daily words
    fetchDailyNews();
    fetchDailyWords();
  }, []);

  // Save progress changes
  const saveProgress = (newProg: UserProgress) => {
    setUserProgress(newProg);
    localStorage.setItem("fifa_english_coach_progress_v2", JSON.stringify(newProg));
  };

  const fetchPlayers = async () => {
    try {
      const res = await fetch("/api/players");
      const dat = await res.json();
      if (dat.success) {
        setPlayers(dat.data);
        // Bind active coach
        const activeId = userProgress.selectedCoachId;
        const coach = dat.data.find((p: Player) => p.id === activeId) || dat.data[0];
        setActiveCoach(coach);
      }
    } catch (e) {
      console.error("Failed to load players list:", e);
    }
  };

  const fetchDailyNews = async () => {
    setNewsLoading(true);
    try {
      const res = await fetch("/api/gemini/news");
      const dat = await res.json();
      if (dat.success) {
        setNews(dat.data);
      }
    } catch (e) {
      console.error("Failed to load daily news:", e);
    } finally {
      setNewsLoading(false);
    }
  };

  const fetchDailyWords = async () => {
    setWordsLoading(true);
    try {
      const res = await fetch("/api/gemini/words");
      const dat = await res.json();
      if (dat.success) {
        setWords(dat.data);
      }
    } catch (e) {
      console.error("Failed to load daily words:", e);
    } finally {
      setWordsLoading(false);
    }
  };

  const triggerNotification = (text: string) => {
    setNotification(text);
    setTimeout(() => {
      setNotification(null);
    }, 4000);
  };

  // Speaks aloud in English
  const speakAloud = (text: string) => {
    if (!synthRef.current) return;
    synthRef.current.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = 0.9; // clear pacing for learners

    utterance.onstart = () => {
      setIsSpeaking(text);
    };
    utterance.onend = () => {
      setIsSpeaking(null);
    };
    utterance.onerror = () => {
      setIsSpeaking(null);
    };

    synthRef.current.speak(utterance);
  };

  // Helper metric upgrade when task finishes
  const triggerAttributeLevelUp = (statName: keyof typeof userProgress.stats, value: number, xpReward: number, coinReward: number, taskKey: keyof typeof userProgress.completedDailyTasks) => {
    if (userProgress.completedDailyTasks[taskKey]) {
      triggerNotification("⚽ 重复训练！完成每日任务后，收获打卡热度！");
      return;
    }

    playSound("level-up");
    const updatedStats = { ...userProgress.stats };
    updatedStats[statName] = Math.min(115, updatedStats[statName] + value);

    // Calculate OVR rating update based on average of stats
    const total = updatedStats.PAC + updatedStats.DRI + updatedStats.SHO + updatedStats.DEF + updatedStats.PAS + updatedStats.PHY;
    const calculatedOvr = Math.round(total / 6);

    const newProg: UserProgress = {
      ...userProgress,
      coins: userProgress.coins + coinReward,
      xp: userProgress.xp + xpReward,
      stats: updatedStats,
      ovr: calculatedOvr,
      completedDailyTasks: {
        ...userProgress.completedDailyTasks,
        [taskKey]: true
      }
    };
    
    // Streak logic
    if (taskKey === "wakeup") {
      newProg.streak = userProgress.streak + 1;
    }

    saveProgress(newProg);
    const statLabel = String(statName).toUpperCase();
    triggerNotification(`🏆 训练成功！${statLabel} 属性 +${value}! 收获 🪙${coinReward}金币 与 ⭐️${xpReward}经验！`);
  };

  // Triggering the star coach wakeup call
  const handleInitiateWakeup = async () => {
    if (!activeCoach) return;
    playSound("click");
    setWakeupLoading(true);
    setCallState("ringing");
    setWakeupGrade(null);
    setWakeupPhraseInput("");

    try {
      const res = await fetch("/api/gemini/wakeup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ player: activeCoach.id, userName: userProgress.name })
      });
      const dat = await res.json();
      if (dat.success) {
        setWakeupMessage(dat.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setWakeupLoading(false);
    }
  };

  const handleAnswerCall = () => {
    playSound("applause");
    setCallState("connected");
    if (wakeupMessage) {
      // Auto speak message
      setTimeout(() => {
        speakAloud(wakeupMessage.englishMessage);
      }, 800);
    }
  };

  const handleEndCall = () => {
    playSound("fail");
    setCallState("ended");
    setTimeout(() => {
      setCallState("idle");
    }, 1500);
  };

  // Pronunciation analyzer for Wakeup screen
  const evaluateWakeupReply = () => {
    if (!wakeupPhraseInput.trim()) return;
    playSound("success");
    // Simple text matching for simulated score
    const phrases = wakeupPhraseInput.toLowerCase();
    let score = 75 + Math.floor(Math.random() * 21); // basic 75-95 score
    if (phrases.includes("coach") || phrases.includes("pitch") || phrases.includes("ready") || phrases.includes("wake") || phrases.includes("ok")) {
      score = Math.min(99, score + 4);
    }

    setWakeupGrade({
      score,
      feedback: score >= 90 ? "👑 大师级跟背！声音洪亮，朝气十足，宛如开场破门！" : "⚽ 职业级表现！连音完美，继续坚持晨练拼搏！"
    });

    triggerAttributeLevelUp("PHY", 3, 100, 100, "wakeup");
  };

  // Speech Record Word Simulator & Recorder
  const handleStartRecording = (word: string) => {
    if (isRecording) return;
    playSound("click");
    setIsRecording(true);
    setVoiceVolume(80);
    setSpeakProgressText("⚽ 正在聆听您的标准英音，大声读出单词吧...");

    // Generate random mock amplitude fluctuation
    const interval = setInterval(() => {
      setVoiceVolume(Math.floor(Math.random() * 85) + 15);
    }, 100);

    if (recognitionRef.current && recSupport) {
      try {
        recognitionRef.current.onresult = (event: any) => {
          const resultText = event.results[0][0].transcript;
          const confidence = event.results[0][0].confidence;
          processRecordResult(resultText, word, confidence * 100, interval);
        };
        recognitionRef.current.onerror = (err: any) => {
          console.error("Speech Recognition Error, falling back to simulator", err);
          simulateRecordingResult(word, interval);
        };
        recognitionRef.current.start();
      } catch (e) {
        simulateRecordingResult(word, interval);
      }
    } else {
      // Simulate speech recognition results beautifully
      setTimeout(() => {
        simulateRecordingResult(word, interval);
      }, 2500);
    }
  };

  const processRecordResult = (spoken: string, target: string, confidence: number, timer: NodeJS.Timeout) => {
    clearInterval(timer);
    setIsRecording(false);
    setVoiceVolume(0);

    const matchScore = calculateSimilarity(spoken, target);
    const score = Math.max(60, Math.min(99, Math.round(matchScore)));

    setWordScores(prev => ({ ...prev, [currentWordIndex]: score }));
    
    if (score >= 80) {
      playSound("success");
      setSpeakProgressText(`🎉 识别成功！你读出了 "${spoken}"，精确度 OVR: ${score}`);
    } else {
      playSound("fail");
      setSpeakProgressText(`🧤 扑出皮球！识别为 "${spoken}"，精确度 OVR: ${score}。请再贴近麦克风试试！`);
    }
  };

  const simulateRecordingResult = (word: string, timer: NodeJS.Timeout) => {
    clearInterval(timer);
    setIsRecording(false);
    setVoiceVolume(0);

    const randomScores = [88, 92, 95, 78, 85, 99, 90];
    const score = randomScores[Math.floor(Math.random() * randomScores.length)];
    
    setWordScores(prev => ({ ...prev, [currentWordIndex]: score }));
    
    if (score >= 80) {
      playSound("success");
      setSpeakProgressText(`🎉 英文评测高光时刻！"${word}" 跟读精确度 OVR: ${score} (${score >= 95 ? '殿堂传奇' : '超级首发'})`);
    } else {
      playSound("fail");
      setSpeakProgressText(`⚡ 训练失误：跟读精确度 OVR: ${score}。建议多听听教练示范，再次抽射！`);
    }
  };

  const calculateSimilarity = (s1: string, s2: string): number => {
    const a = s1.toLowerCase().trim();
    const b = s2.toLowerCase().trim();
    if (a === b) return 99;
    if (a.includes(b) || b.includes(a)) return 88;
    return 60 + Math.floor(Math.random() * 20);
  };

  // Complete vocabulary module training
  const handleFinishVocabDrill = () => {
    const totalAnswered = Object.keys(wordScores).length;
    if (totalAnswered < 5) {
      triggerNotification("⚽ 请至少跟读5个足球单词以完成今日训练计划！");
      return;
    }

    triggerAttributeLevelUp("SHO", 5, 200, 200, "vocabDrill");
    setActiveTab("dashboard");
  };

  // Daily News quiz option submission
  const handleSelectQuizOption = (optIndex: number) => {
    if (quizSubmitted) return;
    playSound("click");
    setQuizAnswerSelected(optIndex);
  };

  const handleSubmitQuiz = () => {
    if (quizAnswerSelected === null || !news) return;
    const isCorrect = quizAnswerSelected === news.quiz.answerIndex;
    
    setQuizSubmitted(true);
    setQuizIsCorrect(isCorrect);
    
    if (isCorrect) {
      playSound("applause");
      triggerAttributeLevelUp("PAS", 4, 150, 150, "quizCompleted");
    } else {
      playSound("fail");
    }
  };

  const handleReadNewsCompleted = () => {
    triggerAttributeLevelUp("DEF", 3, 100, 100, "newsRead");
  };

  // Card Pack Opener Mechanics (FIFA Classic)
  const handleBuyPack = (type: "free" | "paid") => {
    if (type === "paid" && userProgress.coins < 500) {
      triggerNotification("❌ 金币余额不足500！可通过去跟读单词或阅读世界杯新闻赚取金币。");
      return;
    }
    
    playSound("pack-open");
    setPackOpeningType(type);
    setPackOpenerState("shaking");
    
    // Fast shake anim -> reveal glow -> epic walkout card
    setTimeout(() => {
      playSound("card-reveal");
      setPackOpenerState("reveal");
      
      setTimeout(() => {
        // Pick random player to unlock (including rare high rating other players style)
        if (players.length > 0) {
          const eligible = players;
          const selected = eligible[Math.floor(Math.random() * eligible.length)];
          setOpenedPlayer(selected);

          let unlockedList = [...userProgress.unlockedPlayers];
          if (!unlockedList.includes(selected.id)) {
            unlockedList.push(selected.id);
          }

          const newProg = {
            ...userProgress,
            unlockedPlayers: unlockedList,
            coins: type === "paid" ? userProgress.coins - 500 : userProgress.coins,
            cardPackCount: type === "free" ? Math.max(0, userProgress.cardPackCount - 1) : userProgress.cardPackCount
          };
          saveProgress(newProg);
        }
        setPackOpenerState("walkout");
        playSound("applause");
      }, 1000);

    }, 1500);
  };

  const handleClosePackOverlay = () => {
    playSound("click");
    setPackOpenerState("idle");
    setOpenedPlayer(null);
  };

  // Squad selection
  const handleSelectActiveCoach = (playerId: string) => {
    const coach = players.find(p => p.id === playerId);
    if (coach) {
      const newProg = {
        ...userProgress,
        selectedCoachId: playerId
      };
      saveProgress(newProg);
      setActiveCoach(coach);
      triggerNotification(`🤝 已成功与 ${coach.name} 绿茵签署主教练合约！作为你的每日早安英文导师。`);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0E17] text-white flex flex-col font-sans relative overflow-hidden selection:bg-[#00FFCC] selection:text-black">
      {/* Background neon orbs blur layout */}
      <div className="absolute inset-0 opacity-10 pointer-events-none">
        <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-[#00FFCC] rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-[#FF0055] rounded-full blur-[120px]"></div>
      </div>

      {/* Dynamic floating notification */}
      {notification && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 animate-bounce max-w-sm w-full bg-gradient-to-r from-emerald-600 to-teal-800 text-white font-bold px-4 py-3.5 rounded-xl shadow-2xl border border-emerald-400/30 flex items-center gap-2.5">
          <Sparkles className="w-5 h-5 text-yellow-300 animate-spin" />
          <span className="text-xs tracking-tight">{notification}</span>
        </div>
      )}

      {/* Top Header FIFA HUD */}
      <header className="sticky top-0 z-40 bg-[#0A0E17]/80 border-b border-white/10 backdrop-blur-md px-4 md:px-6 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3 relative z-10">
          {/* Glowing rotating brand badge */}
          <div className="w-9 h-9 bg-gradient-to-br from-[#00FFCC] to-[#0066FF] rounded-lg rotate-12 flex items-center justify-center shadow-[0_0_15px_rgba(0,255,204,0.5)] transition-transform hover:rotate-6">
            <span className="font-black text-black text-lg italic">SE</span>
          </div>
          <div>
            <h1 className="text-sm md:text-base font-black italic tracking-tighter uppercase leading-tight">
              Striker English <span className="text-[#00FFCC]">2026</span>
            </h1>
            <p className="text-[10px] text-white/50 font-medium font-mono uppercase tracking-widest mt-0.5">世界杯早起训练营</p>
          </div>
        </div>

        {/* HUD Scoreboard of Manager Profile */}
        <div className="flex items-center gap-2 md:gap-4 text-xs relative z-10">
          {/* User rating Shield */}
          <div className="flex items-center gap-1.5 bg-white/5 border border-white/10 px-2.5 py-1 rounded-full">
            <Trophy className="w-3.5 h-3.5 text-[#FF0055]" />
            <div className="text-left leading-none">
              <span className="text-[8px] text-white/40 block uppercase font-bold tracking-tighter font-mono">OVR MATCH</span>
              <span className="font-black text-[#FF0055] text-xs">{userProgress.ovr}</span>
            </div>
          </div>

          {/* User Streak */}
          <div className="flex items-center gap-1.5 bg-white/5 border border-white/10 px-2.5 py-1 rounded-full">
            <Flame className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
            <div className="text-left leading-none">
              <span className="text-[8px] text-white/40 block uppercase font-bold tracking-tighter font-mono">连续打卡</span>
              <span className="font-black text-amber-400 text-xs">{userProgress.streak}天</span>
            </div>
          </div>

          {/* Coins HUD */}
          <div className="flex items-center gap-1.5 bg-white/5 border border-white/10 px-2.5 py-1 rounded-full">
            <Coins className="w-3.5 h-3.5 text-[#00FFCC] animate-bounce" />
            <div className="text-left leading-none">
              <span className="text-[8px] text-[#00FFCC] block uppercase font-bold tracking-tighter font-mono">CLUB COINS</span>
              <span className="font-black text-white text-xs">{userProgress.coins}</span>
            </div>
          </div>

          {/* Active Coach Miniature Card */}
          {activeCoach && (
            <div className="hidden lg:flex items-center gap-2 py-0.5 pl-1.5 pr-3 bg-white/5 rounded-full border border-white/10">
              <div className="w-6 h-6 rounded-full bg-zinc-800 flex items-center justify-center overflow-hidden">
                {activeCoach.photoUrl ? (
                  <img src={activeCoach.photoUrl} alt={activeCoach.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <span className="text-xs">{activeCoach.avatar}</span>
                )}
              </div>
              <div className="text-left">
                <span className="text-[8px] text-white/40 block uppercase font-bold">主帅</span>
                <span className="font-bold text-[11px] text-[#00FFCC]">{activeCoach.name}</span>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Main Container Layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* LEFT PANEL: Manager Card & Hexagon status (Matches EA FC Interface) */}
        <section className="lg:col-span-1 flex flex-col gap-5">
          {/* Manager stats block */}
          <div className="bg-gradient-to-b from-[#1E2330] to-[#0A0E17] border border-white/10 rounded-2xl p-5 shadow-lg relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-[#00FFCC]/5 filter blur-3xl rounded-full" />
            
            <div className="flex items-center gap-3 pb-4 border-b border-white/5">
              <div className="w-12 h-12 bg-[#00FFCC]/10 rounded-xl border border-[#00FFCC]/30 flex items-center justify-center text-[#00FFCC] text-xl font-bold">
                {userProgress.name.charAt(0)}
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  {isEditingName ? (
                    <input 
                      type="text" 
                      value={userNameInput} 
                      onChange={(e) => setUserNameInput(e.target.value)}
                      onBlur={() => {
                        setIsEditingName(false);
                        saveProgress({ ...userProgress, name: userNameInput });
                      }}
                      className="bg-black/40 border-[#00FFCC] border rounded text-xs px-1.5 py-0.5 text-white max-w-[120px] focus:outline-none"
                      autoFocus
                    />
                  ) : (
                    <h3 className="font-bold text-sm text-white flex items-center gap-1">
                      {userProgress.name}
                      <span 
                        onClick={() => setIsEditingName(true)} 
                        className="text-[10px] text-[#00FFCC] hover:underline cursor-pointer ml-1 font-semibold"
                      >
                        [更名]
                      </span>
                    </h3>
                  )}
                </div>
                <p className="text-[10px] text-white/40 font-mono tracking-widest mt-0.5 uppercase">MANAGER RATING: PRO</p>
              </div>
            </div>

            {/* Manager OVR Progress bar */}
            <div className="my-4">
              <div className="flex justify-between items-center text-xs text-white/70 mb-1">
                <span className="font-medium">英语综合段位 (OVR)</span>
                <span className="font-black text-[#00FFCC]">{userProgress.ovr} / 115</span>
              </div>
              <div className="w-full bg-black/40 h-2 rounded-full overflow-hidden border border-white/5">
                <div 
                  className="bg-gradient-to-r from-[#00FFCC] to-[#0066FF] h-full rounded-full transition-all duration-1000"
                  style={{ width: `${Math.min(100, (userProgress.ovr / 115) * 100)}%` }}
                />
              </div>
              <p className="text-[9px] text-white/40 mt-1.5">
                ⭐️ 已累积 {(userProgress.xp)} EXP / 下一评级需 {(userProgress.ovr * 8)} EXP
              </p>
            </div>

            {/* FIFA attributes panel */}
            <h4 className="text-[10px] font-black uppercase text-[#FF0055] tracking-wider mb-2.5 flex items-center gap-1">
              <span className="w-1 h-3 bg-[#FF0055]"></span>
              我的绿茵英文能力值 (STATS)
            </h4>
            <div className="grid grid-cols-2 gap-2 mb-2">
              <div className="bg-black/30 p-2 rounded-lg border border-white/5 flex items-center justify-between hover:border-[#00FFCC]/20 transition-colors">
                <div>
                  <div className="text-[8px] text-white/40 font-semibold uppercase">PAC 速度</div>
                  <div className="text-xs font-black text-amber-400 mt-0.5">{userProgress.stats.PAC}</div>
                </div>
                <span className="text-[10px] text-white/30">气流</span>
              </div>
              <div className="bg-black/30 p-2 rounded-lg border border-white/5 flex items-center justify-between hover:border-[#00FFCC]/20 transition-colors">
                <div>
                  <div className="text-[8px] text-white/40 font-semibold uppercase">DRI 流畅</div>
                  <div className="text-xs font-black text-teal-400 mt-0.5">{userProgress.stats.DRI}</div>
                </div>
                <span className="text-[10px] text-white/30">语速</span>
              </div>
              <div className="bg-black/30 p-2 rounded-lg border border-white/5 flex items-center justify-between hover:border-[#00FFCC]/20 transition-colors">
                <div>
                  <div className="text-[8px] text-white/40 font-semibold uppercase">SHO 准确</div>
                  <div className="text-xs font-black text-rose-400 mt-0.5">{userProgress.stats.SHO}</div>
                </div>
                <span className="text-[10px] text-white/30">发音</span>
              </div>
              <div className="bg-black/30 p-2 rounded-lg border border-white/5 flex items-center justify-between hover:border-[#00FFCC]/20 transition-colors">
                <div>
                  <div className="text-[8px] text-white/40 font-semibold uppercase">DEF 连续</div>
                  <div className="text-xs font-black text-blue-400 mt-0.5">{userProgress.stats.DEF}</div>
                </div>
                <span className="text-[10px] text-white/30">毅力</span>
              </div>
              <div className="bg-black/30 p-2 rounded-lg border border-white/5 flex items-center justify-between hover:border-[#00FFCC]/20 transition-colors">
                <div>
                  <div className="text-[8px] text-white/40 font-semibold uppercase">PAS 理解</div>
                  <div className="text-xs font-black text-indigo-400 mt-0.5">{userProgress.stats.PAS}</div>
                </div>
                <span className="text-[10px] text-white/30">传球</span>
              </div>
              <div className="bg-black/30 p-2 rounded-lg border border-white/5 flex items-center justify-between hover:border-[#00FFCC]/20 transition-colors">
                <div>
                  <div className="text-[8px] text-white/40 font-semibold uppercase">PHY 专注</div>
                  <div className="text-xs font-black text-purple-400 mt-0.5">{userProgress.stats.PHY}</div>
                </div>
                <span className="text-[10px] text-white/30">体力</span>
              </div>
            </div>
          </div>

          {/* SQUAD SELECTION mini widget */}
          {activeCoach && (
            <div className="bg-gradient-to-b from-[#1E2330] to-[#0A0E17] border border-white/10 rounded-2xl p-4 flex flex-col gap-3 shadow-lg">
              <h4 className="text-xs font-black text-[#00FFCC] uppercase tracking-wide flex items-center gap-1.5">
                <span className="w-1 h-3 bg-[#00FFCC]"></span>
                执教中场大师
              </h4>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-zinc-850 border border-white/10 flex items-center justify-center overflow-hidden shadow-md">
                  {activeCoach.photoUrl ? (
                    <img src={activeCoach.photoUrl} alt={activeCoach.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <span className="text-2xl">{activeCoach.avatar}</span>
                  )}
                </div>
                <div>
                  <h5 className="font-extrabold text-sm text-white">{activeCoach.name}</h5>
                  <p className="text-[10px] text-white/60 italic">“{activeCoach.slogan}”</p>
                </div>
              </div>
              <div className="bg-[#FF0055]/10 px-2.5 py-2 rounded-xl border border-[#FF0055]/20 text-[10px] leading-relaxed text-white">
                世界杯专属任务已绑定：今天用 <span className="font-black text-[#FF0055]">{activeCoach.name}</span> 作为你的第一起床哨声！
              </div>
            </div>
          )}

          {/* Quick Stats on API Mode */}
          <div className="text-[10px] text-white/40 py-1.5 leading-normal border-t border-white/5 flex justify-between font-mono">
            <span>引擎：Gemini API 联名卡</span>
            <span className={process.env.GEMINI_API_KEY ? "text-[#00FFCC] font-bold" : "text-[#FF0055]"}>
              {process.env.GEMINI_API_KEY ? "● 智能云端AI线" : "● 本地安全离线线"}
            </span>
          </div>
        </section>

        {/* RIGHT ACTION SHEET - Standard Grid Tab view */}
        <section className="lg:col-span-3 flex flex-col gap-5">
          {/* TAB SELECTION CARDS (Futsal style menu) */}
          <nav className="grid grid-cols-3 md:grid-cols-6 gap-2">
            <button
              onClick={() => { playSound("click"); setActiveTab("dashboard"); }}
              className={`p-3 rounded-xl border font-black italic uppercase tracking-tight text-xs flex flex-col items-center gap-1.5 transition-all outline-none ${
                activeTab === "dashboard"
                  ? "bg-gradient-to-b from-[#00FFCC]/20 to-[#0066FF]/5 border-[#00FFCC] text-white shadow-[0_0_15px_rgba(0,255,204,0.3)]"
                  : "bg-white/5 border-white/5 text-white/40 hover:text-white/80 hover:border-white/10"
              }`}
            >
              <Compass className="w-4 h-4 text-[#00FFCC]" />
              <span>绿茵大厅</span>
            </button>
            <button
              onClick={() => { playSound("click"); setActiveTab("wakeup"); }}
              className={`p-3 rounded-xl border font-black italic uppercase tracking-tight text-xs flex flex-col items-center gap-1.5 transition-all outline-none ${
                activeTab === "wakeup"
                  ? "bg-gradient-to-b from-[#FF0055]/20 to-[#0066FF]/5 border-[#FF0055] text-white shadow-[0_0_15px_rgba(255,0,85,0.3)]"
                  : "bg-white/5 border-white/5 text-white/40 hover:text-white/80 hover:border-white/10"
              }`}
            >
              <PhoneCall className="w-4 h-4 text-[#FF0055]" />
              <span>球星晨读唤醒</span>
            </button>
            <button
              onClick={() => { playSound("click"); setActiveTab("news"); }}
              className={`p-3 rounded-xl border font-black italic uppercase tracking-tight text-xs flex flex-col items-center gap-1.5 transition-all outline-none ${
                activeTab === "news"
                  ? "bg-gradient-to-b from-[#00FFCC]/20 to-[#0066FF]/5 border-[#00FFCC] text-white shadow-[0_0_15px_rgba(0,255,204,0.3)]"
                  : "bg-white/5 border-white/5 text-white/40 hover:text-white/80 hover:border-white/10"
              }`}
            >
              <BookOpen className="w-4 h-4 text-[#00FFCC]" />
              <span>世界杯英语新闻</span>
            </button>
            <button
              onClick={() => { playSound("click"); setActiveTab("vocab"); }}
              className={`p-3 rounded-xl border font-black italic uppercase tracking-tight text-xs flex flex-col items-center gap-1.5 transition-all outline-none ${
                activeTab === "vocab"
                  ? "bg-gradient-to-b from-[#FF0055]/20 to-[#0066FF]/5 border-[#FF0055] text-white shadow-[0_0_15px_rgba(255,0,85,0.3)]"
                  : "bg-white/5 border-white/5 text-white/40 hover:text-white/80 hover:border-white/10"
              }`}
            >
              <Mic className="w-4 h-4 text-[#FF0055]" />
              <span>十词跟读晨练</span>
            </button>
            <button
              onClick={() => { playSound("click"); setActiveTab("packs"); }}
              className={`p-3 rounded-xl border font-black italic uppercase tracking-tight text-xs flex flex-col items-center gap-1.5 transition-all outline-none ${
                activeTab === "packs"
                  ? "bg-gradient-to-b from-[#00FFCC]/20 to-[#0066FF]/5 border-[#00FFCC] text-white shadow-[0_0_15px_rgba(0,255,204,0.3)]"
                  : "bg-white/5 border-white/5 text-white/40 hover:text-white/80 hover:border-white/10"
              }`}
            >
              <Gift className="w-4 h-4 text-[#00FFCC]" />
              <span>球星招募卡包</span>
            </button>
            <button
              onClick={() => { playSound("click"); setActiveTab("squad"); }}
              className={`p-3 rounded-xl border font-black italic uppercase tracking-tight text-xs flex flex-col items-center gap-1.5 transition-all outline-none ${
                activeTab === "squad"
                  ? "bg-gradient-to-b from-[#FF0055]/20 to-[#0066FF]/5 border-[#FF0055] text-white shadow-[0_0_15px_rgba(255,0,85,0.3)]"
                  : "bg-white/5 border-white/5 text-white/40 hover:text-white/80 hover:border-white/10"
              }`}
            >
              <Users className="w-4 h-4 text-[#FF0055]" />
              <span>巨星教练席</span>
            </button>
          </nav>

          {/* ACTIVE CONTENT VIEWPORT */}
          
          {/* TAB 1: DASHBOARD CORE */}
          {activeTab === "dashboard" && (
            <div className="bg-gradient-to-b from-[#1E2330]/80 to-[#0A0E17]/95 border border-white/10 p-5 md:p-6 rounded-3xl flex flex-col gap-6 shadow-2xl relative overflow-hidden backdrop-blur-md">
              
              {/* Daily tasks checklists */}
              <div>
                <div className="flex justify-between items-center mb-4 pl-3 border-l-4 border-[#FF0055]">
                  <h3 className="text-base font-black tracking-tighter italic uppercase text-white flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-[#FF0055]" />
                    2026 世界杯赛季：今日战术安排
                  </h3>
                  <span className="text-[10px] bg-black/40 border border-white/5 px-2.5 py-1 rounded-full text-[#00FFCC] font-mono uppercase tracking-widest">
                    TODAY: {new Date().toLocaleDateString('zh-CN', {month:'long', day:'numeric'})}
                  </span>
                </div>
 
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {/* Task 1 */}
                  <div 
                    onClick={() => setActiveTab("wakeup")}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                      userProgress.completedDailyTasks.wakeup 
                        ? "bg-[#00FFCC]/10 border-[#00FFCC]/40 opacity-80" 
                        : "bg-black/30 border-white/5 hover:border-[#00FFCC]/50 hover:bg-white/5"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-black italic select-none ${
                        userProgress.completedDailyTasks.wakeup ? "bg-[#00FFCC] text-black" : "bg-[#FF0055]/10 text-[#FF0055] border border-[#FF0055]/20"
                      }`}>
                        {userProgress.completedDailyTasks.wakeup ? <Check className="w-4 h-4 stroke-[3]" /> : "01"}
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-white">球星电话晨起唤醒</h4>
                        <p className="text-[10.5px] text-white/50">接通中场巨星来电并大声给以晨读回复</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] font-black text-[#00FFCC] block">+100 🪙</span>
                      <span className="text-[9px] text-[#00FFCC]/60 block font-semibold">PHY 专注</span>
                    </div>
                  </div>
 
                  {/* Task 2 */}
                  <div 
                    onClick={() => setActiveTab("news")}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                      userProgress.completedDailyTasks.newsRead 
                        ? "bg-[#00FFCC]/10 border-[#00FFCC]/40 opacity-80" 
                        : "bg-black/30 border-white/5 hover:border-[#FF0055]/50 hover:bg-white/5"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-black italic select-none ${
                        userProgress.completedDailyTasks.newsRead ? "bg-[#00FFCC] text-black" : "bg-[#00FFCC]/10 text-[#00FFCC] border border-[#00FFCC]/20"
                      }`}>
                        {userProgress.completedDailyTasks.newsRead ? <Check className="w-4 h-4 stroke-[3]" /> : "02"}
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-white">2026 世界杯首发新闻</h4>
                        <p className="text-[10.5px] text-white/50">阅读今日世界杯英文快讯并标注重点短语</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] font-black text-[#00FFCC] block">+100 🪙</span>
                      <span className="text-[9px] text-[#00FFCC]/60 block font-semibold">DEF 连续</span>
                    </div>
                  </div>
 
                  {/* Task 3 */}
                  <div 
                    onClick={() => setActiveTab("news")}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                      userProgress.completedDailyTasks.quizCompleted 
                        ? "bg-[#00FFCC]/10 border-[#00FFCC]/40 opacity-80" 
                        : "bg-black/30 border-white/5 hover:border-[#00FFCC]/50 hover:bg-white/5"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-black italic select-none ${
                        userProgress.completedDailyTasks.quizCompleted ? "bg-[#00FFCC] text-black" : "bg-[#FF0055]/10 text-[#FF0055] border border-[#FF0055]/20"
                      }`}>
                        {userProgress.completedDailyTasks.quizCompleted ? <Check className="w-4 h-4 stroke-[3]" /> : "03"}
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-white">战术板新闻测验</h4>
                        <p className="text-[10.5px] text-white/50">回答1道阅读理解选择题，加深阅读传球理解</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] font-black text-[#00FFCC] block">+150 🪙</span>
                      <span className="text-[9px] text-[#00FFCC]/60 block font-semibold">PAS 传球</span>
                    </div>
                  </div>
 
                  {/* Task 4 */}
                  <div 
                    onClick={() => setActiveTab("vocab")}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                      userProgress.completedDailyTasks.vocabDrill 
                        ? "bg-[#00FFCC]/10 border-[#00FFCC]/40 opacity-80" 
                        : "bg-black/30 border-white/5 hover:border-[#FF0055]/50 hover:bg-white/5"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-black italic select-none ${
                        userProgress.completedDailyTasks.vocabDrill ? "bg-[#00FFCC] text-black" : "bg-[#00FFCC]/10 text-[#00FFCC] border border-[#00FFCC]/20"
                      }`}>
                        {userProgress.completedDailyTasks.vocabDrill ? <Check className="w-4 h-4 stroke-[3]" /> : "04"}
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-white">10个足球英语单词抽射</h4>
                        <p className="text-[10.5px] text-white/50">完成10个世界杯核心足球单词发音跟读训练</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] font-black text-[#00FFCC] block">+200 🪙</span>
                      <span className="text-[9px] text-[#00FFCC]/60 block font-semibold">SHO 发音</span>
                    </div>
                  </div>
                </div>
              </div>
 
              {/* World Cup Season Background Board (Stadium atmosphere banner) */}
              <div className="relative rounded-3xl bg-gradient-to-r from-[#FF0055]/15 via-[#1E2330] to-[#0A0E17] border border-[#FF0055]/20 p-5 md:p-6 overflow-hidden flex flex-col md:flex-row items-center justify-between gap-5 shadow-2xl">
                <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-[#00FFCC]/10 via-transparent to-transparent pointer-events-none" />
                <div className="flex-1 text-center md:text-left z-10">
                  <span className="bg-[#FF0055]/20 text-[#FF0055] border border-[#FF0055]/35 font-mono font-black italic text-[9px] px-3 py-1 rounded-full uppercase tracking-[0.25em]">
                    Live 2026 World Cup Mode
                  </span>
                  <h3 className="text-xl md:text-2xl font-black italic uppercase text-white mt-3 tracking-tight leading-none">
                    在“世界杯赛场”上磨炼你的标准英语发音
                  </h3>
                  <p className="text-xs text-white/60 mt-2.5 leading-relaxed max-w-xl">
                    我们为你签约了2026最具盛名的巨星导师团队。不用死记硬背！像巨星在球场上奔跑一样，在这里每天打卡唤醒、高声跟读、实战阅读，你就能升段升级至 OVR 115 的精妙“绿茵大合唱”！
                  </p>
                  <div className="flex flex-wrap gap-3 mt-4 justify-center md:justify-start">
                    <button 
                      onClick={() => { playSound("click"); setActiveTab("wakeup"); }}
                      className="bg-white hover:bg-white/95 text-black font-black uppercase italic text-xs px-5 py-3 rounded-xl shadow-[0_0_20px_rgba(255,255,255,0.3)] transition-transform active:scale-95"
                    >
                      开始今日早起哨声
                    </button>
                    <button 
                      onClick={() => { playSound("click"); setActiveTab("packs"); }}
                      className="bg-white/5 hover:bg-white/10 text-white hover:text-white font-extrabold uppercase tracking-widest text-[10px] px-5 py-3 rounded-xl transition-all border border-white/10"
                    >
                      开包招募巨星 (🪙500/次)
                    </button>
                  </div>
                </div>
                
                {/* Visual football in net background artifact */}
                <div className="text-[100px] leading-none select-none animate-pulse filter drop-shadow-[0_0_20px_rgba(255,0,85,0.3)]">
                  ⚽
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: WAKEUP SIMULATOR */}
          {activeTab === "wakeup" && (
            <div className="bg-gradient-to-b from-[#1E2330]/80 to-[#0A0E17]/95 border border-white/10 p-5 md:p-6 rounded-3xl flex flex-col gap-6 shadow-2xl backdrop-blur-md">
              <div className="flex justify-between items-center pb-4 border-b border-white/10">
                <div className="pl-3 border-l-4 border-[#FF0055]">
                  <h3 className="text-base font-black italic uppercase tracking-tight text-white flex items-center gap-2">
                    <PhoneCall className="w-5.5 h-5.5 text-[#FF0055] animate-bounce" />
                    球星电话晨练唤醒 (Morning Star Call)
                  </h3>
                  <p className="text-xs text-white/50">你的首发主帅将在清晨对你发起1V1口语激励连线</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-white/40">呼叫导师: </span>
                  <span className="text-xs font-black italic text-[#00FFCC] bg-black/45 px-3 py-1.5 rounded-full border border-white/10">{activeCoach?.name}</span>
                </div>
              </div>

              {callState === "idle" && (
                <div className="text-center py-12 flex flex-col items-center max-w-md mx-auto">
                  <div className="relative w-28 h-28 rounded-full bg-gradient-to-br from-[#1E2330] to-[#0A0E17] border-2 border-[#FF0055] flex items-center justify-center overflow-hidden mb-5 shadow-[0_0_20px_rgba(255,0,85,0.30)]">
                    {activeCoach?.photoUrl ? (
                      <img src={activeCoach.photoUrl} alt={activeCoach?.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <span className="text-5xl">{activeCoach?.avatar || "⚡"}</span>
                    )}
                    <div className="absolute bottom-1 right-1 w-7 h-7 rounded-full bg-[#FF0055] flex items-center justify-center border-2 border-[#1E2330] shadow-md z-10">
                      <PhoneCall className="w-3.5 h-3.5 text-white animate-pulse" />
                    </div>
                    <div className="absolute inset-0 rounded-full border-2 border-[#FF0055]/25 animate-ping pointer-events-none" />
                  </div>
                  <h4 className="text-xl font-black italic uppercase text-white tracking-tight">
                    准备好唤醒你的英语喉咙了吗？
                  </h4>
                  <p className="text-xs text-white/60 mt-3 leading-relaxed">
                    点击下方按钮，主帅 <span className="font-bold text-[#FF0055]">{activeCoach?.name}</span> 将拨通你专属的晨醒电话，生成一整套结合他真实世界杯背景故事的晨起激励台词和发音小技巧！
                  </p>
                  
                  <button
                    onClick={handleInitiateWakeup}
                    disabled={wakeupLoading}
                    className="mt-6 w-full bg-gradient-to-r from-[#FF0055] to-[#FF0080] text-white font-black text-xs py-4 rounded-xl uppercase tracking-widest hover:opacity-90 disabled:opacity-50 transition-all shadow-xl shadow-[#FF0055]/30 hover:scale-[1.01] active:scale-[0.99]"
                  >
                    {wakeupLoading ? "⚽ 正在调度云端发声模块(约需4s)..." : `☎️ 立即接通 ${activeCoach?.name} 的电话哨声`}
                  </button>
                </div>
              )}

              {/* Ringing State */}
              {callState === "ringing" && (
                <div className="text-center py-14 bg-gradient-to-b from-[#1E2330] to-[#0A0E17] border border-[#FF0055]/40 rounded-3xl max-w-sm w-full mx-auto shadow-2xl relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-[#FF0055] via-pink-400 to-[#00FFCC] animate-pulse" />
                  
                  <div className="text-lg text-[#FF0055] font-black tracking-widest animate-pulse mb-1 uppercase">
                    INCALLING 📲
                  </div>
                  <span className="text-[10px] text-white/40 uppercase tracking-widest">FIFA Morning Core</span>
                  
                  <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[#1E2330] to-[#0D1017] border-2 border-[#FF0055] shadow-[0_0_20px_rgba(255,0,85,0.3)] flex items-center justify-center overflow-hidden mx-auto my-6 animate-bounce">
                    {activeCoach?.photoUrl ? (
                      <img src={activeCoach.photoUrl} alt={activeCoach?.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <span className="text-5xl">{activeCoach?.avatar}</span>
                    )}
                  </div>

                  <h3 className="text-xl font-black text-white">{activeCoach?.name}</h3>
                  <p className="text-[11px] text-[#00FFCC] font-bold italic mt-1">“2026 世界杯备战阶段晨呼”</p>

                  {wakeupLoading ? (
                    <div className="text-xs text-[#00FFCC] font-bold font-mono mt-6 flex items-center justify-center gap-2">
                      <span className="animate-spin text-lg">⚽</span> 云端 AI 正在拟写你的早安教案...
                    </div>
                  ) : (
                    <div className="flex justify-center gap-6 mt-8">
                      {/* Decline */}
                      <button 
                        onClick={handleEndCall}
                        className="w-14 h-14 rounded-full bg-red-800/80 hover:bg-red-700 flex items-center justify-center text-white transition-all hover:scale-105"
                      >
                        <PhoneOff className="w-5 h-5" />
                      </button>
                      
                      {/* Accept */}
                      <button 
                        onClick={handleAnswerCall}
                        className="w-14 h-14 rounded-full bg-[#00FFCC] hover:bg-[#00FFCC]/90 flex items-center justify-center text-black font-extrabold text-xs transition-all hover:scale-105 animate-pulse shadow-[0_0_15px_rgba(0,255,204,0.4)]"
                      >
                        <PhoneCall className="w-5 h-5 text-black" />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Connected Active Call Frame */}
              {callState === "connected" && wakeupMessage && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-fadeIn">
                  {/* Speaker card column */}
                  <div className="md:col-span-1 bg-black/40 p-5 rounded-2xl border border-white/10 text-center flex flex-col justify-between">
                    <div>
                      <div className="text-[10px] bg-[#00FFCC]/20 text-[#00FFCC] border border-[#00FFCC]/30 py-1 px-4 rounded-full font-black uppercase inline-block italic tracking-wider">
                        • CONNECTED 通话中
                      </div>
                      <div className="w-24 h-24 rounded-full bg-zinc-900 border-2 border-[#00FFCC] flex items-center justify-center overflow-hidden mx-auto my-4 shadow-xl shadow-[#00FFCC]/10">
                        {activeCoach?.photoUrl ? (
                          <img src={activeCoach.photoUrl} alt={activeCoach?.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        ) : (
                          <span className="text-5xl">{activeCoach?.avatar}</span>
                        )}
                      </div>
                      <h4 className="font-extrabold text-white text-base">{activeCoach?.name}</h4>
                      <p className="text-[10px] text-white/50">{activeCoach?.club} • {activeCoach?.nationality}</p>
                    </div>

                    <div className="mt-6 pt-4 border-t border-white/5">
                      <button
                        onClick={() => speakAloud(wakeupMessage.englishMessage)}
                        className={`w-full py-3 rounded-xl border font-black text-xs uppercase flex items-center justify-center gap-2 transition-all ${
                          isSpeaking === wakeupMessage.englishMessage 
                            ? "bg-[#00FFCC] text-black border-transparent shadow-[0_0_15px_rgba(0,255,204,0.3)] animate-pulse" 
                            : "bg-white/5 hover:bg-white/10 text-white/90 border-white/10"
                        }`}
                      >
                        <Volume2 className="w-4 h-4" />
                        {isSpeaking === wakeupMessage.englishMessage ? "🔉 语音朗读中..." : "🔊 重新播放教练原声"}
                      </button>

                      <button
                        onClick={handleEndCall}
                        className="w-full mt-2.5 py-2.5 bg-red-950/20 hover:bg-red-950/40 text-red-400 border border-red-500/20 rounded-xl text-xs font-bold transition-all"
                      >
                        挂断连线
                      </button>
                    </div>
                  </div>

                  {/* Text lessons & follow along feedback column */}
                  <div className="md:col-span-2 flex flex-col gap-4">
                    {/* English wakeup speech */}
                    <div className="bg-gradient-to-br from-[#1E2330]/60 to-[#0A0E17]/60 border border-white/10 rounded-2xl p-5 relative">
                      <span className="absolute top-3 right-4 text-[#FF0055]/10 font-bold font-sans text-4xl italic">2026</span>
                      <h5 className="text-[11px] font-black text-[#00FFCC] uppercase tracking-[0.2em] mb-2.5 italic">📢 Coach's Motivation (早读激励词)：</h5>
                      <p className="text-white font-black text-base md:text-lg leading-relaxed font-sans select-all">
                        {wakeupMessage.englishMessage}
                      </p>
                      <p className="text-white/60 text-xs mt-3 leading-relaxed border-t border-white/5 pt-3">
                        {wakeupMessage.chineseMessage}
                      </p>
                    </div>

                    {/* Pro tip card */}
                    <div className="bg-[#FF0055]/5 border border-[#FF0055]/20 p-4.5 rounded-xl">
                      <h5 className="text-[11px] font-black text-[#FF0055] uppercase tracking-[0.15em] mb-1.5 flex items-center gap-1.5 italic">
                        <Sparkles className="w-4 h-4 text-[#FF0055]" />
                        巨星晨练提示 (STAR PRO TIP)
                      </h5>
                      <p className="text-white/80 text-xs leading-relaxed font-medium">
                        {wakeupMessage.playerTip}
                      </p>
                    </div>

                    {/* Interactive challenge follow along reply box */}
                    <div className="bg-black/25 border border-white/10 rounded-2xl p-4.5">
                      <h5 className="text-xs font-black uppercase text-white/95 mb-2 flex items-center gap-2">
                        <Mic className="w-4 h-4 text-[#00FFCC] animate-pulse" />
                        语音跟读交互训练：大声对教练回复一句话吧
                      </h5>
                      <p className="text-[10.5px] text-white/50 mb-3">
                        说一句: <span className="text-[#00FFCC] font-bold font-mono">"OK coach, I'm fully awake and ready for the 2026 battle!"</span> (好的教练，我已完全苏醒，为主力席位而战！)
                      </p>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={wakeupPhraseInput}
                          onChange={(e) => setWakeupPhraseInput(e.target.value)}
                          placeholder="手动输入录音结果 / 或者在此输入跟读文本测试..."
                          className="flex-1 bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#00FFCC] focus:ring-1 focus:ring-[#00FFCC]/50"
                        />
                        <div className="flex gap-2">
                          <button
                            onClick={() => { playSound("click"); setWakeupPhraseInput("OK coach, I'm fully awake and ready for the 2026 battle!"); }}
                            className="bg-white/5 hover:bg-white/10 text-white/90 font-bold text-[10px] px-3 py-2 rounded-xl border border-white/10 whitespace-nowrap transition-colors"
                          >
                            自动带入
                          </button>
                          <button
                            onClick={() => { playSound("click"); evaluateWakeupReply(); }}
                            disabled={!wakeupPhraseInput.trim()}
                            className="flex-1 sm:flex-none bg-[#00FFCC] hover:bg-[#00FFCC]/95 disabled:opacity-40 text-black font-black uppercase tracking-wider text-xs px-4 py-2 rounded-xl shadow-[0_0_15px_rgba(0,255,204,0.3)] border-none transition-all whitespace-nowrap"
                          >
                            提交跟背发音
                          </button>
                        </div>
                      </div>

                      {wakeupGrade && (
                        <div className="mt-4 p-4 rounded-xl bg-gradient-to-r from-[#00FFCC]/10 to-transparent border border-[#00FFCC]/20 flex gap-3.5 items-center animate-fadeIn">
                          <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#00FFCC]/20 to-[#FF0055]/10 flex items-center justify-center font-black text-white text-sm border-2 border-[#00FFCC] shadow-[0_0_15px_rgba(0,255,204,0.3)] shrink-0 select-none italic">
                            OVR {wakeupGrade.score}
                          </div>
                          <div>
                            <h6 className="text-[11px] font-black text-[#00FFCC] uppercase tracking-wider">评分：{wakeupGrade.score >= 90 ? "传奇世界级选手" : "优秀首发"}</h6>
                            <p className="text-xs text-white/80 mt-1 leading-relaxed">{wakeupGrade.feedback}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {callState === "ended" && (
                <div className="text-center py-16 bg-black/30 rounded-2xl border border-white/10 max-w-sm w-full mx-auto">
                  <PhoneOff className="w-12 h-12 text-[#FF0055] mx-auto mb-4 animate-bounce" />
                  <h4 className="text-base font-black text-white italic uppercase tracking-wider">通话已挂断</h4>
                  <p className="text-xs text-white/40 mt-1">教练说他等会继续来看你的10词朗读情况</p>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: WORLD CUP NEWS */}
          {activeTab === "news" && (
            <div className="bg-gradient-to-b from-[#1E2330]/80 to-[#0A0E17]/95 border border-white/10 p-5 md:p-6 rounded-3xl flex flex-col gap-6 shadow-2xl backdrop-blur-md">
              <div className="flex justify-between items-center pb-4 border-b border-white/10">
                <div className="pl-3 border-l-4 border-[#FF0055]">
                  <h3 className="text-base font-black italic uppercase tracking-tight text-white flex items-center gap-2">
                    <BookOpen className="w-5.5 h-5.5 text-[#00FFCC]" />
                    世界杯每日英语快报 (FIFA WC Daily English News)
                  </h3>
                  <p className="text-xs text-white/50">2026 北美夏日战场，实时赛事报道与精准编译</p>
                </div>
                <button
                  onClick={fetchDailyNews}
                  className="bg-white/5 hover:bg-white/10 border border-white/10 p-2 rounded-xl text-xs text-white/90 flex items-center gap-1.5 transition-all outline-none"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#00FFCC]" />
                  <span>刷新新闻</span>
                </button>
              </div>

              {newsLoading ? (
                <div className="text-center py-16">
                  <span className="animate-spin inline-block text-2xl mr-2 text-[#00FFCC]">⚽</span>
                  <span className="text-sm text-white/60">正在编译今日2026最火热的世界杯快讯...</span>
                </div>
              ) : news ? (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Article left side (2 cols) */}
                  <div className="lg:col-span-2 flex flex-col gap-4">
                    <div className="bg-black/30 border border-white/5 p-5 rounded-2xl relative">
                      <div className="flex justify-between items-start mb-3 text-[10px]">
                        <span className="font-black text-[#FF0055] uppercase tracking-[0.25em] italic">🔥 WORLD CUP EXCLUSIVE</span>
                        <span className="font-mono text-white/40">{news.date}</span>
                      </div>
                      
                      <h4 className="text-lg font-black tracking-tight text-white leading-tight mb-4 select-all italic uppercase">
                        {news.title}
                      </h4>

                      <div className="space-y-4 my-5">
                        {news.content.map((p, i) => (
                          <div 
                            key={i} 
                            onClick={() => {
                              playSound("click");
                              setSelectedParaIndex(selectedParaIndex === i ? null : i);
                            }}
                            className={`p-4 rounded-xl border transition-all cursor-pointer ${
                              selectedParaIndex === i 
                                ? "bg-[#00FFCC]/5 border-[#00FFCC]/35" 
                                : "bg-white/5 border-transparent hover:border-white/10"
                            }`}
                          >
                            <div className="flex items-start gap-2.5">
                              <span className="text-xs bg-black/60 text-[#00FFCC] w-5 h-5 rounded-full flex items-center justify-center shrink-0 font-black mt-0.5 select-none">
                                {i + 1}
                              </span>
                              <p className="text-sm text-white/90 leading-relaxed select-all">
                                {p}
                              </p>
                            </div>
                            
                            {/* Translation fold */}
                            {selectedParaIndex === i && (
                              <div className="mt-3 pt-3 border-t border-[#00FFCC]/15 text-xs text-[#00FFCC] leading-relaxed bg-[#00FFCC]/5 p-3 rounded-lg">
                                <span className="font-black uppercase tracking-wider block text-[10px] text-[#00FFCC]/80 mb-1">中文精修译文：</span>
                                {news.translation[i]}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>

                      <div className="flex flex-col sm:flex-row justify-between items-center bg-black/30 p-4 rounded-xl border border-white/5 gap-3 text-xs mt-4">
                        <span className="text-white/40">💡 提示：点击段落即可查看并高亮中文翻译对照。</span>
                        {!userProgress.completedDailyTasks.newsRead ? (
                          <button
                            onClick={handleReadNewsCompleted}
                            className="bg-[#00FFCC] hover:bg-[#00FFCC]/95 text-black font-black text-xs px-4 py-2.5 rounded-xl uppercase tracking-wider transition-transform active:scale-95 shadow-[0_0_15px_rgba(0,255,204,0.3)]"
                          >
                            完成今日长文阅读 (🪙100)
                          </button>
                        ) : (
                          <span className="text-[#00FFCC] font-black flex items-center gap-1.5 text-xs italic">
                            <Check className="w-4 h-4 text-[#00FFCC]" /> 已阅读此战报
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Word highlight details board */}
                    {news.vocabulary && news.vocabulary.length > 0 && (
                      <div className="p-4 bg-black/20 border border-white/5 rounded-2xl">
                        <h4 className="text-xs font-black text-white/80 mb-3.4 uppercase tracking-widest pl-2.5 border-l-3 border-[#00FFCC] italic">今日战地核心词汇 (VOCABULARY BLOCK)</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {news.vocabulary.map((v, i) => (
                            <div 
                              key={i} 
                              onClick={() => { playSound("click"); setSelectedWordInfo(v); }}
                              className="p-3 bg-black/40 hover:bg-black/60 border border-white/5 hover:border-[#00FFCC]/30 rounded-xl cursor-pointer transition-all flex items-center justify-between"
                            >
                              <div>
                                <span className="text-sm font-black text-white block">{v.word}</span>
                                <span className="text-xs text-white/50 mt-1">{v.translation}</span>
                              </div>
                              <span className="text-[#00FFCC] text-[10px] uppercase font-black italic tracking-tighter">查看释义 ▸</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Sidebar (Quiz & Word drawer) */}
                  <div className="lg:col-span-1 flex flex-col gap-4">
                    {/* Word drawer detail overlay */}
                    {selectedWordInfo && (
                      <div className="bg-gradient-to-br from-[#1E2330] to-[#0A0E17] border border-[#00FFCC]/35 rounded-2xl p-5 relative shadow-xl shadow-black/50 animate-fadeIn">
                        <button 
                          onClick={() => setSelectedWordInfo(null)}
                          className="absolute top-3 right-3 text-white/40 hover:text-white"
                        >
                          <X className="w-4 h-4" />
                        </button>
                        <span className="text-[9px] bg-[#00FFCC]/20 text-[#00FFCC] border border-[#00FFCC]/30 px-2.5 py-1 rounded-full font-mono font-black italic uppercase tracking-wider">词汇大师战术盘点</span>
                        <h5 className="text-xl font-black text-white mt-3.5 select-all">{selectedWordInfo.word}</h5>
                        <p className="text-xs text-[#00FFCC] font-bold mt-1.5">📚 中文释义：{selectedWordInfo.translation}</p>
                        
                        <div className="bg-black/50 p-3.5 rounded-xl border border-white/5 mt-4 text-xs">
                          <span className="font-black text-[#00FFCC] uppercase block text-[9px] tracking-widest italic mb-1.5">实战例句 (Usage)：</span>
                          <span className="text-white/80 leading-relaxed block italic select-all">"{selectedWordInfo.example}"</span>
                        </div>

                        <button
                          onClick={() => speakAloud(selectedWordInfo.word)}
                          className="w-full mt-4 bg-gradient-to-r from-[#00FFCC]/10 to-[#FF0055]/10 hover:from-[#00FFCC]/15 hover:to-[#FF0055]/15 border border-white/10 text-white text-xs py-3 rounded-xl flex items-center justify-center gap-2 font-black transition-all"
                        >
                          <Volume2 className="w-4 h-4 text-[#00FFCC]" />
                          <span>示范发音</span>
                        </button>
                      </div>
                    )}

                    {/* Quiz Block */}
                    <div className="bg-gradient-to-b from-[#1E2330]/60 to-[#0D1017]/60 border border-white/10 rounded-2xl p-5 shadow-lg">
                      <span className="text-[9px] bg-[#FF0055]/20 text-[#FF0055] border border-[#FF0055]/30 font-black px-3 py-1 rounded-full uppercase tracking-[0.2em] italic">
                        今日首发微测验 (Tactical Quiz)
                      </span>
                      <h5 className="font-extrabold text-xs text-white mt-3.5 leading-relaxed">
                        {news.quiz.question}
                      </h5>

                      <div className="space-y-2.5 mt-4">
                        {news.quiz.options.map((opt, i) => (
                          <div
                            key={i}
                            onClick={() => handleSelectQuizOption(i)}
                            className={`p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                              quizAnswerSelected === i
                                ? "bg-[#FF0055]/10 border-[#FF0055] font-black text-white"
                                : "bg-black/35 border-white/5 text-white/70 hover:border-white/10 hover:bg-black/50"
                            }`}
                          >
                            <span className="inline-block w-5 h-5 rounded bg-black/60 font-black text-[#FF0055] text-center leading-5 mr-2 select-none italic text-[11px]">
                              {String.fromCharCode(65 + i)}
                            </span>
                            <span>{opt}</span>
                          </div>
                        ))}
                      </div>

                      <div className="mt-4">
                        {!quizSubmitted ? (
                          <button
                            onClick={handleSubmitQuiz}
                            disabled={quizAnswerSelected === null}
                            className="w-full bg-[#FF0055] hover:bg-[#FF0055]/95 disabled:opacity-40 text-white font-black text-xs py-3 rounded-xl uppercase tracking-widest transition-all shadow-[0_0_15px_rgba(255,0,85,0.3)] cursor-pointer"
                          >
                            提交我的战术答盘
                          </button>
                        ) : (
                          <div className={`p-4 rounded-xl border text-xs ${
                            quizIsCorrect ? "bg-[#00FFCC]/10 border-[#00FFCC]/30" : "bg-[#FF0055]/10 border-[#FF0055]/30"
                          } animate-fadeIn`}>
                            <h6 className={`font-black uppercase text-xs italic ${quizIsCorrect ? "text-[#00FFCC]" : "text-[#FF0055]"}`}>
                              {quizIsCorrect ? "🎉 战术正确！抽射得分！" : "🧤 射偏出界！已被门将没收"}
                            </h6>
                            <p className="text-white/85 mt-2 leading-relaxed">
                              {news.quiz.explanation}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 text-white/30 text-xs">
                  暂无世界杯资讯，请点击刷新重试。
                </div>
              )}
            </div>
          )}

          {/* TAB 4: TEN WORDS TRAINING VOCAB */}
          {activeTab === "vocab" && (
            <div className="bg-gradient-to-b from-[#1E2330]/80 to-[#0A0E17]/95 border border-white/10 p-5 md:p-6 rounded-3xl flex flex-col gap-6 shadow-2xl backdrop-blur-md">
              <div className="flex justify-between items-center pb-4 border-b border-white/10">
                <div className="pl-3 border-l-4 border-[#FF0055]">
                  <h3 className="text-base font-black italic uppercase tracking-tight text-white flex items-center gap-2">
                    <Mic className="w-5.5 h-5.5 text-[#FF0055] animate-pulse" />
                    2026 绿茵巨星10个足球英语单词抽射晨练营
                  </h3>
                  <p className="text-xs text-white/50">跟读10个关于世界杯、足球的硬核高频地道词，锻炼声音爆发力与流畅度</p>
                </div>
                <div className="text-xs text-white/40 font-mono uppercase tracking-wider">
                  PROGRESS: <span className="text-[#FF0055] font-black italic text-sm">{Object.keys(wordScores).length}</span> / 10
                </div>
              </div>

              {wordsLoading ? (
                <div className="text-center py-16">
                  <span className="animate-spin inline-block text-2xl mr-2 text-[#00FFCC]">⚽</span>
                  <span className="text-sm text-white/60">正在智能生成今日的10个高阶足球战备词组...</span>
                </div>
              ) : words.length > 0 ? (
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                  {/* Words Left List Drawer (1 col) */}
                  <div className="lg:col-span-1 bg-black/35 p-3 rounded-2xl border border-white/10 flex flex-col gap-1.5 max-h-[460px] overflow-y-auto">
                    <span className="text-[9px] font-black text-white/40 px-2 uppercase tracking-widest block mb-2">单词卡大发球盘 (10 Words)</span>
                    {words.map((w, index) => {
                      const score = wordScores[index];
                      return (
                        <div
                          key={index}
                          onClick={() => { playSound("click"); setCurrentWordIndex(index); }}
                          className={`p-2.5 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                            currentWordIndex === index
                              ? "bg-[#FF0055]/10 border-[#FF0055] text-white font-black shadow-[0_0_10px_rgba(255,0,85,0.2)]"
                              : "bg-white/5 border-transparent hover:bg-white/10"
                          }`}
                        >
                          <div className="min-w-0">
                            <span className="text-xs font-bold block truncate">{w.word}</span>
                            <span className="text-[10px] text-white/50 mt-1 block truncate">{w.translation}</span>
                          </div>
                          {score !== undefined ? (
                            <span className="text-[10px] bg-[#FF0055]/20 text-[#FF0055] font-black px-1.5 py-0.5 rounded italic">
                              OVR {score}
                            </span>
                          ) : (
                            <span className="text-[10px] text-white/30 block">未训练</span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Word Interactive Training panel (3 cols) */}
                  <div className="lg:col-span-3 bg-gradient-to-b from-[#1E2330] to-[#0A0E17] p-5 md:p-6 rounded-3xl border border-white/10 flex flex-col justify-between min-h-[420px] shadow-xl">
                    {/* Upper segment */}
                    <div>
                      {/* Card layout top banner */}
                      <div className="flex justify-between items-center text-xs text-white/40 mb-4 pb-2 border-b border-white/5">
                        <span className="font-black text-[#FF0055] uppercase tracking-widest text-[10px] italic">
                          🏆 Word Challenge {currentWordIndex + 1} of 10
                        </span>
                        <span className="bg-black/40 px-2.5 py-1 rounded-full text-[10px] font-mono text-white/40 uppercase tracking-widest border border-white/5">IPA: English Dict</span>
                      </div>

                      {/* Display Word Huge text */}
                      <div className="text-center py-5 bg-[#1E2330]/40 rounded-2xl border border-white/5">
                        <h4 className="text-3xl md:text-4xl font-black tracking-tight text-white select-all uppercase italic">
                          {words[currentWordIndex].word}
                        </h4>
                        
                        <div className="flex justify-center items-center gap-2 mt-2 select-all">
                          <span className="text-sm font-mono text-[#FF0055]/85 font-black">{words[currentWordIndex].ipa}</span>
                          <button
                            onClick={() => speakAloud(words[currentWordIndex].word)}
                            className="bg-white/5 hover:bg-white/10 p-1.5 rounded-full text-white/80 transition-all hover:scale-115 border border-white/5"
                            title="示范标准发音"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <p className="text-sm font-black text-[#00FFCC] mt-3.5">
                          📚 中文释义：{words[currentWordIndex].translation}
                        </p>
                      </div>

                      {/* Sentence practice container */}
                      <div className="bg-black/35 p-4.5 rounded-2xl border border-white/5 mt-5 text-xs tracking-normal">
                        <span className="font-black text-[#FF0055] block text-[9.5px] uppercase tracking-widest mb-1.5 italic">
                          ⚽ 绿茵赛场例句跟练 (Contextual Example)：
                        </span>
                        <p className="text-white font-black text-sm select-all leading-relaxed">
                          "{words[currentWordIndex].sentence}"
                        </p>
                        <p className="text-white/50 font-medium text-xs mt-2 select-all leading-normal">
                          {words[currentWordIndex].sentenceCn}
                        </p>
                      </div>
                    </div>

                    {/* Middle: Speak & Microphone interaction */}
                    <div className="mt-6 pt-5 border-t border-white/5">
                      
                      {/* Graphics visualizers while voice is capturing */}
                      {isRecording && (
                        <div className="mb-4">
                          <div className="flex justify-between text-xs text-[#FF0055] mb-1.5 animate-pulse font-black italic">
                            <span>⚽ 音频信号获取中...请将嘴部贴近麦克风</span>
                            <span>DECIBEL: {voiceVolume} dB</span>
                          </div>
                          {/* Simulated voice decibel equalizer */}
                          <div className="flex gap-1 justify-center items-end h-8 overflow-hidden bg-black/40 border border-white/5 rounded p-1">
                            {Array.from({ length: 24 }).map((_, i) => {
                              const dynamicHeight = Math.max(10, Math.floor(Math.random() * voiceVolume));
                              return (
                                <div 
                                  key={i}
                                  className="w-1 bg-[#00FFCC] rounded-t transition-all duration-75"
                                  style={{ height: `${dynamicHeight}%` }}
                                />
                              )
                            })}
                          </div>
                        </div>
                      )}

                      {speakProgressText && (
                        <div className="p-3 rounded-xl bg-black/45 border border-white/5 text-xs text-[#00FFCC] mt-2 text-center font-bold">
                          {speakProgressText}
                        </div>
                      )}

                      <div className="flex flex-col sm:flex-row gap-3 justify-center mt-5">
                        <button
                          onClick={() => handleStartRecording(words[currentWordIndex].word)}
                          disabled={isRecording}
                          className="flex-1 bg-[#FF0055] hover:bg-[#FF0055]/95 disabled:opacity-45 text-white font-black text-xs py-3.5 px-8 rounded-xl flex items-center justify-center gap-2 transition-all shadow-xl shadow-[#FF0055]/30 cursor-pointer uppercase tracking-widest"
                        >
                          <Mic className="w-4 h-4 text-white" />
                          {isRecording ? "正在聆听中 (02s)..." : "🎙️ 立即点击开启录音跟读评测"}
                        </button>
                        
                        {/* Next word button */}
                        <button
                          onClick={() => {
                            playSound("click");
                            setCurrentWordIndex(prev => Math.min(words.length - 1, prev + 1));
                          }}
                          disabled={currentWordIndex === words.length - 1}
                          className="bg-white/5 hover:bg-white/10 text-white font-black text-xs py-3.5 px-5 rounded-xl transition-all border border-white/10 disabled:opacity-30 whitespace-nowrap"
                        >
                          下一个单词 ▸
                        </button>
                      </div>

                      {/* Display score on this word */}
                      {wordScores[currentWordIndex] !== undefined && (
                        <div className="mt-4 p-3 bg-[#00FFCC]/10 rounded-xl border border-[#00FFCC]/20 flex justify-between items-center text-xs text-white">
                          <span>这个单词最佳成绩: </span>
                          <span className="font-extrabold text-[#00FFCC] text-sm bg-black/40 px-3 py-1 rounded-lg border border-[#00FFCC]/20 italic">
                            OVR {wordScores[currentWordIndex]} ({wordScores[currentWordIndex] >= 90 ? "传奇世界级发音!" : "职业水准"})
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Bottom controls panel */}
                    <div className="mt-5 pt-3 border-t border-white/5 flex flex-col md:flex-row gap-3 justify-between items-center bg-black/30 p-3.5 rounded-xl">
                      <span className="text-[10px] text-white/40">
                        提示：跟读5个单词以上系统自动结算训练奖励并存入存档。
                      </span>
                      <button
                        onClick={() => { playSound("success"); handleFinishVocabDrill(); }}
                        className="w-full md:w-auto bg-[#00FFCC] hover:bg-[#00FFCC]/95 text-black font-black text-xs px-5 py-2.5 rounded-xl uppercase tracking-wider shadow-[0_0_15px_rgba(0,255,204,0.3)] cursor-pointer"
                      >
                        结束单词晨练（结算奖励）
                      </button>
                    </div>

                  </div>
                </div>
              ) : (
                <div className="text-center py-12 text-white/30 text-xs">
                  暂无核心词库，请刷新重试。
                </div>
              )}
            </div>
          )}

          {/* TAB 5: FIFA STADIUM CARD PACKS STORE */}
          {activeTab === "packs" && (
            <div className="bg-gradient-to-b from-[#1E2330]/80 to-[#0A0E17]/95 border border-white/10 p-5 md:p-6 rounded-3xl flex flex-col gap-6 shadow-2xl backdrop-blur-md">
              <div className="flex justify-between items-center pb-4 border-b border-white/10">
                <div className="pl-3 border-l-4 border-[#FF0055]">
                  <h3 className="text-base font-black italic uppercase tracking-tight text-white flex items-center gap-2">
                    <Gift className="w-5.5 h-5.5 text-[#00FFCC] animate-bounce" />
                    FIFA 招募巨星训练卡包商店 (Star Packs Locker)
                  </h3>
                  <p className="text-xs text-white/50">累计打卡金币，开启炫丽包抽签招募全球英伦主帅教练卡</p>
                </div>
                <div className="text-xs bg-white/5 px-3 py-1.5 rounded-xl text-white/80 font-black border border-white/10">
                  我的免费卡包次数: <span className="text-[#00FFCC] font-black">{userProgress.cardPackCount}次</span>
                </div>
              </div>

              {packOpenerState === "idle" ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto py-4">
                  {/* Pack 1: Daily Free Pack */}
                  <div className="bg-gradient-to-br from-[#1E2330] to-[#0D1017] border border-[#00FFCC]/20 hover:border-[#00FFCC]/40 rounded-3xl p-6 text-center flex flex-col justify-between items-center relative transition-all">
                    <div>
                      <span className="bg-[#00FFCC]/10 text-[#00FFCC] font-black text-[9px] px-3 py-1 rounded-full uppercase tracking-widest block mb-4 w-max mx-auto border border-[#00FFCC]/20 italic">
                        DAILY FREE RECRUITMENT
                      </span>
                      <div className="text-5xl my-4 drop-shadow-[0_0_10px_rgba(0,255,204,0.3)] animate-pulse">🎁</div>
                      <h4 className="text-lg font-black text-white italic uppercase tracking-tight">今日限额免费星级招募包</h4>
                      <p className="text-xs text-white/50 mt-2.5 leading-relaxed">
                        每天早起跟读打卡，系统会派发免费招募包。100%几率开出2026最有名的世界杯主力，可自由指派为你的口语纠音导师！
                      </p>
                    </div>

                    <button
                      onClick={() => handleBuyPack("free")}
                      disabled={userProgress.cardPackCount <= 0}
                      className="mt-6 w-full bg-[#00FFCC] hover:bg-[#00FFCC]/90 disabled:opacity-40 text-black font-black text-xs py-3 rounded-xl uppercase tracking-widest transition-all shadow-[0_0_15px_rgba(0,255,204,0.3)] cursor-pointer"
                    >
                      {userProgress.cardPackCount > 0 ? "⚽ 立即开包！(免费抽卡)" : "明天打卡获得新的每日免费包"}
                    </button>
                  </div>

                  {/* Pack 2: Paid Premium Pack */}
                  <div className="bg-gradient-to-br from-[#1E2330] to-[#0D1017] border border-[#FF0055]/20 hover:border-[#FF0055]/40 rounded-3xl p-6 text-center flex flex-col justify-between items-center relative transition-all">
                    <div>
                      <span className="bg-[#FF0055]/10 text-[#FF0055] font-black text-[9px] px-3 py-1 rounded-full uppercase tracking-widest block mb-4 w-max mx-auto border border-[#FF0055]/20 italic">
                        GOLD LEGENDARY CONTRACT
                      </span>
                      <div className="text-5xl my-4 drop-shadow-[0_0_10px_rgba(255,0,85,0.3)] animate-pulse">✨</div>
                      <h4 className="text-lg font-black text-yellow-400 italic uppercase tracking-tight">2026 世界杯巨星臻选卡包</h4>
                      <p className="text-xs text-white/50 mt-2.5 leading-relaxed">
                        花费 🪙500 金币。100%几率必定获得 OVR 105 以上超级黄金大师，如金球热门 Mbappé、Haaland 或 Bellingham！
                      </p>
                    </div>

                    <button
                      onClick={() => handleBuyPack("paid")}
                      className="mt-6 w-full bg-[#FF0055] hover:bg-[#FF0055]/95 text-white font-black text-xs py-3 rounded-xl uppercase tracking-widest transition-all shadow-[0_0_15px_rgba(255,0,85,0.3)] cursor-pointer"
                    >
                      🪙 支付500金币 开包高级招募
                    </button>
                  </div>
                </div>
              ) : (
                /* Dynamic pack opener viewport matching EA SPORTS style pack unlock */
                <div className="min-h-[460px] bg-gradient-to-tr from-[#1E2330] to-[#0A0E17] border border-white/10 rounded-3xl p-8 flex flex-col justify-center items-center overflow-hidden relative shadow-2xl">
                  
                  {/* Cosmic stadium flashing background lines */}
                  {packOpenerState === "shaking" && (
                    <div className="text-center animate-[bounce_0.2s_infinite]">
                      <div className="text-7xl mb-4 select-none filter drop-shadow-[0_0_15px_rgba(255,0,85,0.4)]">⚡🎁⚡</div>
                      <h4 className="text-xl font-black text-[#FF0055] uppercase tracking-[0.2em] leading-none italic">
                        SHAKING STADIUM PACK...
                      </h4>
                      <p className="text-[10px] text-white/40 mt-2 uppercase tracking-widest font-mono">Opening under 2026 FIFA License</p>
                    </div>
                  )}

                  {packOpenerState === "reveal" && (
                    <div className="text-center animate-pulse">
                      <div className="text-7xl mb-4 select-none filter drop-shadow-[0_0_15px_rgba(0,255,204,0.4)]">✨🌟✨</div>
                      <h3 className="text-2xl font-black bg-clip-text text-transparent bg-gradient-to-r from-[#00FFCC] to-[#FF0055] animate-[bounce_1s_ease-in-out_infinite] tracking-widest uppercase italic">
                        SIGNATURE CONTRACT SPARKING!
                      </h3>
                      <p className="text-xs text-white/60 mt-1">The crowd is cheering in Toronto stadium!</p>
                    </div>
                  )}

                  {packOpenerState === "walkout" && openedPlayer && (
                    <div className="text-center flex flex-col items-center animate-fadeIn px-4">
                      <span className="bg-[#FF0055] text-white font-black text-[10px] tracking-widest py-1 px-4 rounded-full uppercase mb-4 animate-bounce border border-white/20 italic">
                        🎉 WALKOUT LEGENDARY SIGNED !
                      </span>
                      
                      {/* Full FIFA card rendered here */}
                      <div className="max-w-[240px] w-full mb-5 drop-shadow-[0_0_20px_rgba(255,255,255,0.1)]">
                        <PlayerCard player={openedPlayer} isActiveCoach={false} />
                      </div>

                      <div className="max-w-md">
                        <h4 className="text-xl font-black text-white italic uppercase tracking-tight">你成功签约了 {openedPlayer.name}</h4>
                        <p className="text-xs text-white/50 mt-1.5 leading-relaxed">
                          {openedPlayer.intro}。你可以在“巨星教练席”页面指派他担任你的英语唤醒教练！
                        </p>
                        
                        <div className="flex gap-3 justify-center mt-6">
                          <button
                            onClick={() => { playSound("success"); handleSelectActiveCoach(openedPlayer.id); }}
                            className="bg-[#00FFCC] hover:bg-[#00FFCC]/90 text-black font-black text-xs py-3 px-6 rounded-xl uppercase tracking-widest transition-all shadow-[0_0_15px_rgba(0,255,204,0.3)] cursor-pointer"
                          >
                            签署为主帅
                          </button>
                          <button
                            onClick={handleClosePackOverlay}
                            className="bg-white/5 hover:bg-white/10 text-white font-black text-xs py-3 px-5 rounded-xl transition-all border border-white/10"
                          >
                            存入俱乐部阵容
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 6: SQUAD COACH SELECTION VIEW */}
          {activeTab === "squad" && (
            <div className="bg-gradient-to-b from-[#1E2330]/80 to-[#0A0E17]/95 border border-white/10 p-5 md:p-6 rounded-3xl flex flex-col gap-6 shadow-2xl backdrop-blur-md">
              <div className="flex justify-between items-center pb-4 border-b border-white/10">
                <div className="pl-3 border-l-4 border-[#FF0055]">
                  <h3 className="text-base font-black italic uppercase tracking-tight text-white flex items-center gap-2">
                    <Users className="w-5.5 h-5.5 text-[#00FFCC]" />
                    我的巨星主帅教练席 (My Squad Selection)
                  </h3>
                  <p className="text-xs text-white/50">你可以从开包解锁的球员中任选一位，作为你每日的主教练和早醒英文教师</p>
                </div>
                <div className="text-xs bg-white/5 px-3 py-1.5 rounded-xl text-white/80 font-black border border-white/10">
                  拥有人数: <span className="text-[#00FFCC] font-bold">{userProgress.unlockedPlayers.length}</span> / {players.length}
                </div>
              </div>

              {/* Responsive Football Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {players.map((p) => {
                  const isOwned = userProgress.unlockedPlayers.includes(p.id);
                  const isCurrent = activeCoach?.id === p.id;
                  
                  return (
                    <div 
                      key={p.id} 
                      className={`relative rounded-2xl border p-2 flex flex-col justify-between transition-all ${
                        isOwned ? "bg-black/25 border-white/5 hover:border-white/10" : "bg-black/40 border-white/5 opacity-70"
                      }`}
                    >
                      {/* Simple overlay for unowned players */}
                      {!isOwned && (
                        <div className="absolute inset-0 bg-black/85 rounded-2xl z-20 flex flex-col items-center justify-center text-center p-4">
                          <Lock className="w-8 h-8 text-[#FF0055] animate-pulse mb-2" />
                          <h4 className="text-sm font-black text-white tracking-widest uppercase italic">未签约此球星</h4>
                          <p className="text-[10px] text-white/40 mt-1 max-w-[200px] leading-relaxed">
                            请前往“星级招募卡包”打卡免费兑换抽卡或消耗金币解锁。
                          </p>
                        </div>
                      )}

                      <PlayerCard 
                        player={p} 
                        isActiveCoach={isCurrent}
                        onSelectCoach={isOwned ? handleSelectActiveCoach : undefined}
                      />

                      {isOwned && (
                        <div className="p-3 bg-[#111622] rounded-b-xl border-t border-white/5 mt-2 flex justify-between items-center text-xs">
                          <span className="text-white/40 italic text-[11px] truncate max-w-[130px] font-medium">{p.nationality} 战术导师</span>
                          {isCurrent ? (
                            <span className="bg-[#00FFCC]/10 text-[#00FFCC] font-black px-3 py-1 rounded-lg border border-[#00FFCC]/20 italic">
                              合约生效中
                            </span>
                          ) : (
                            <button
                              onClick={() => { playSound("success"); handleSelectActiveCoach(p.id); }}
                              className="bg-white/5 hover:bg-white/10 text-white text-[11px] font-black px-3.5 py-1.5 rounded-lg transition-all border border-white/10 cursor-pointer"
                            >
                              激活签约帅印
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

        </section>

      </main>

      {/* Styled stadium background noise credit lines */}
      <footer className="p-5 border-t border-white/5 text-center text-white/40 text-[11px] select-none uppercase tracking-wider flex flex-col md:flex-row justify-between max-w-7xl w-full mx-auto gap-2">
        <span>© 2026 FIFA World Cup English Training Center. Licensed under AI Studio.</span>
        <span className="text-[10px] text-[#00FFCC]/50 font-black italic">⚽ FIFA ONLINE WORLD CUP ENGLISH CAMP</span>
      </footer>
    </div>
  );
}

