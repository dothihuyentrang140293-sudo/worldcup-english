import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini Client with standard headers
let ai: GoogleGenAI | null = null;
const api_key = process.env.GEMINI_API_KEY;

if (api_key && api_key !== "MY_GEMINI_API_KEY") {
  try {
    ai = new GoogleGenAI({
      apiKey: api_key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  } catch (e) {
    console.error("Failed to initialize Gemini API client:", e);
  }
}

// Global variables or cached lists
const SOCCER_STARS = [
  {
    id: "mbappe",
    name: "Kylian Mbappé",
    nationality: "France",
    ovr: 108,
    position: "ST / LW",
    club: "Real Madrid",
    avatar: "⚡",
    stats: { PAC: 112, DRI: 104, SHO: 108, DEF: 45, PAS: 95, PHY: 90 },
    slogan: "Speed meets excellence. Run forward or stay behind!",
    intro: "2026年法国队领袖，速度惊人，突破凌厉，门前终结能力世界顶尖。最擅长用极速穿透对手防线。",
    photoUrl: "/src/assets/images/mbappe_avatar_1781240204593.jpg"
  },
  {
    id: "bellingham",
    name: "Jude Bellingham",
    nationality: "England",
    ovr: 106,
    position: "CAM / CM",
    club: "Real Madrid",
    avatar: "👑",
    stats: { PAC: 92, DRI: 102, SHO: 98, DEF: 82, PAS: 105, PHY: 100 },
    slogan: "Control the midfield, conquer the night.",
    intro: "大英帝国中场核心，兼具优雅的控球与强悍的前插防守，是现代全能中场的终极模板。",
    photoUrl: "/src/assets/images/bellingham_avatar_1781240237725.jpg"
  },
  {
    id: "haaland",
    name: "Erling Haaland",
    nationality: "Norway",
    ovr: 107,
    position: "ST",
    club: "Manchester City",
    avatar: "🤖",
    stats: { PAC: 105, DRI: 88, SHO: 114, DEF: 40, PAS: 80, PHY: 108 },
    slogan: "Goals are the only language I speak.",
    intro: "挪威进球机器，身体素质逆天，爆发力狂暴，门前嗅觉臻于化境，2026年依然是所有后卫的噩梦。",
    photoUrl: "/src/assets/images/haaland_avatar_1781240253015.jpg"
  },
  {
    id: "vinicius",
    name: "Vinícius Júnior",
    nationality: "Brazil",
    ovr: 105,
    position: "LW",
    club: "Real Madrid",
    avatar: "🕺",
    stats: { PAC: 110, DRI: 109, SHO: 95, DEF: 42, PAS: 92, PHY: 82 },
    slogan: "Dribble, dance, deliver.",
    intro: "巴西桑巴舞者，边路魔术师，盘带极具创造力，总能用令人目眩的假动作在左边路撕扯开防线。",
    photoUrl: "/src/assets/images/vinicius_avatar_1781240268950.jpg"
  },
  {
    id: "messi",
    name: "Lionel Messi",
    nationality: "Argentina",
    ovr: 103,
    position: "RW / CF",
    club: "Inter Miami",
    avatar: "🐐",
    stats: { PAC: 80, DRI: 108, SHO: 102, DEF: 38, PAS: 112, PHY: 75 },
    slogan: "Class is permanent. Play with love.",
    intro: "传奇球王，绿茵场上的永恒魔法师。虽然步入职业生涯后期，但他的视野、传球和任意球依然神级。",
    photoUrl: "/src/assets/images/messi_avatar_1781240188560.jpg"
  },
  {
    id: "ronaldo",
    name: "Cristiano Ronaldo",
    nationality: "Portugal",
    ovr: 102,
    position: "ST",
    club: "Al-Nassr",
    avatar: "🇵🇹",
    stats: { PAC: 85, DRI: 88, SHO: 108, DEF: 35, PAS: 85, PHY: 98 },
    slogan: "SIUUU! Dedication makes everything possible.",
    intro: "足坛常青树，极致自律与勤奋的代言人。拥有无与伦比的头球与射门欲望，永远渴望胜利的领袖。",
    photoUrl: "/src/assets/images/ronaldo_avatar_1781240222171.jpg"
  },
  {
    id: "yamal",
    name: "Lamine Yamal",
    nationality: "Spain",
    ovr: 104,
    position: "RW",
    club: "Barcelona",
    avatar: "🌟",
    stats: { PAC: 102, DRI: 106, SHO: 92, DEF: 50, PAS: 98, PHY: 78 },
    slogan: "Age is just a number; talent rules of the game.",
    intro: "2026年西班牙超级天才球星，拉玛西亚新神，拥有无解的内切兜射与超越年龄的战术智慧。",
    photoUrl: "/src/assets/images/yamal_avatar_1781240284598.jpg"
  }
];

const FALLBACK_WORDS = [
  { word: "Kick-off", ipa: "/ˈkɪk.ɒf/", translation: "开球", sentence: "The grand kick-off of the 2026 World Cup takes place in Los Angeles.", sentenceCn: "2026年世界杯在洛杉矶举行了盛大的开球仪式。" },
  { word: "Hat-trick", ipa: "/ˈhæt.trɪk/", translation: "帽子戏法 (单场进三球)", sentence: "The striker scored a sensational hat-trick to win the match.", sentenceCn: "前锋攻入了精彩绝伦的帽子戏法，赢得了这场比赛。" },
  { word: "Yellow card", ipa: "/ˈjel.əʊ kɑːd/", translation: "黄牌", sentence: "The referee showed a yellow card for a late tactical tackle.", sentenceCn: "裁判对一次迟到的战术犯规出示了黄牌警告。" },
  { word: "Counter-attack", ipa: "/ˈkaʊn.tər.əˌtæk/", translation: "防守反击", sentence: "They defended deeply and scored on a lightning counter-attack.", sentenceCn: "他们深重防守，并通过一次闪电般的防守反击取得了进球。" },
  { word: "VAR (Video Assistant Referee)", ipa: "/viː eɪ ɑːr/", translation: "视频助理裁判", sentence: "The penalty decision was confirmed by VAR review.", sentenceCn: "点球的判罚在经过VAR（视频助理裁判）审查后获得确认。" },
  { word: "Free kick", ipa: "/friː kɪk/", translation: "任意球", sentence: "Messi curled a precise free kick into the top corner.", sentenceCn: "梅西踢出了一记刁钻精准的任意球，皮球直挂球门死角。" },
  { word: "Dribble", ipa: "/ˈdrɪb.əl/", translation: "盘带，带球", sentence: "He showed masterclass dribble training inside the tight penalty box.", sentenceCn: "他在狭小的禁区内展现了大师级的带球盘带教学。" },
  { word: "Corner kick", ipa: "/ˈkɔː.nə kɪk/", translation: "角球", sentence: "The defender converted the corner kick with a powerful header.", sentenceCn: "后卫用一记有力的头球将角球罚球转化为进球。" },
  { word: "Clean sheet", ipa: "/kliːn ʃiːt/", translation: "零封 (未被进球)", sentence: "Our goalkeeper made spectacular saves to secure a vital clean sheet.", sentenceCn: "我们的守门员做出了多次精彩的扑救，锁定了一次宝贵的零封比赛。" },
  { word: "Offside", ipa: "/ˌɒfˈsaɪd/", translation: "越位", sentence: "The winger's brilliant goal was ruled out because he was slightly offside.", sentenceCn: "这位边锋的精彩进球被判定无效，因为他稍微有些越位了。" }
];

const FALLBACK_NEWS = {
  title: "Vibrant Kick-off: 2026 FIFA World Cup Starts with Majestic Ceremony in Host Cities!",
  date: "June 11, 2026",
  content: [
    "The highly anticipated 2026 FIFA World Cup, co-hosted by the United States, Canada, and Mexico, officially kicked off today with spectacular, colorful opening ceremonies in Mexico City, Toronto, and Los Angeles. Fans from all around the globe converged to celebrate unified soccer passion.",
    "During the opening match in front of a sold-out crowd, spectacular teamwork and intense tactical action showed the incredible level of football in 2026. Experts predict this expansion to 48 teams will create unmatched drama and spark deep grassroots soccer development worldwide."
  ],
  translation: [
    "由美国、加拿大和墨西哥共同举办、万众瞩目的2026年FIFA世界杯于今日正式拉开帷幕，在墨西哥城、多伦多和洛杉矶举行了极其壮观、色彩斑斓的开幕式。来自全球各地的球迷齐聚一堂，共同庆祝统一的足球激情。",
    "在座无虚席的首场揭幕战中，精湛的团队协作和激烈的战术交锋展现了2026年极高的足球水平。专家们预测，本届赛事扩军至48支球队将创造无与伦比的戏剧张力，并在全球范围内引发深远的草根足球运动发展。"
  ],
  vocabulary: [
    { word: "Anticipated", translation: "万众瞩目的，备受期待的", example: "The highly anticipated football clash has finally begun." },
    { word: "Co-hosted", translation: "共同主办的", example: "The mega tournament is co-hosted across three North American nations." },
    { word: "Converged", translation: "汇聚，聚集人员", example: "Millions of fans converged upon the modern stadium." },
    { word: "Grassroots", translation: "草根的，基层的", example: "World Cup inspires millions of grassroots kids to play football." }
  ],
  quiz: {
    question: "Which of the following countries is NOT a co-host of the 2026 FIFA World Cup?",
    options: ["United States", "Mexico", "Canada", "Brazil"],
    answerIndex: 3,
    explanation: "According to the news report, the 2026 FIFA World Cup is co-hosted by the United States, Canada, and Mexico. Brazil is a former host but not a co-host for 2026."
  }
};

// API endpoints

// Get FIFA stars list
app.get("/api/players", (req, res) => {
  res.json({ success: true, data: SOCCER_STARS });
});

// WAKEUP CALL API (Uses Gemini)
app.post("/api/gemini/wakeup", async (req, res) => {
  const { player, userName = "Champion" } = req.body;
  const playerData = SOCCER_STARS.find(p => p.id === player) || SOCCER_STARS[0];

  if (!ai) {
    // If no AI, generate offline personalized response
    const mockAudioPhrases = [
      `Hey ${userName}! It's your coach ${playerData.name} here. The morning sun is rising, and on our 2026 campaign, we don't skip training! Wake up and master your English dribble now!`,
      `Hi ${userName}, ${playerData.name} reporting! Today is a clean sheets day. Get out of bed, warm up, and let's drill those 10 soccer words together. Let's go!`,
      `Wake up ${userName}, ${playerData.name} calling! Success isn't given, it's earned on the pitch of learning. Your morning vocal exercises are waiting. SIUUU!`
    ];
    const phrase = mockAudioPhrases[Math.floor(Math.random() * mockAudioPhrases.length)];
    const translations = [
      `嘿 ${userName}！我是你的教练${playerData.name}。晨光已经洒向大地，在我们的2026赛季征程中，绝不能缺席训练！马上起床，开始你的英语盘带练习！`,
      `嗨 ${userName}，${playerData.name}前来报道！今天我们要追求零封对手。快起床，热热身，然后一起训练这10个足球英语单词吧。出发！`,
      `快起床 ${userName}，我是你的导师${playerData.name}！成功不是赐予的，而是在英语学习的赛场上拼搏出来的。你的晨练发音课已经就绪。加油！`
    ];
    const index = mockAudioPhrases.indexOf(phrase);

    return res.json({
      success: true,
      usingFallback: true,
      data: {
        englishMessage: phrase,
        chineseMessage: translations[index >= 0 ? index : 0],
        playerTip: `💡 ${playerData.name}'s Pro Tip: Practice waking up the throat with open vowels. Like striking a long pass, keep your breath sustained!`
      }
    });
  }

  try {
    const prompt = `You are playing the role of the 2026 FIFA football superstar ${playerData.name} (from nation ${playerData.nationality}, currently playing for ${playerData.club}, known for: ${playerData.intro}). 
    Your job is to act as a supportive, incredibly energetic English coach who is calling the user named "${userName}" to wake up and practice English in the morning.
    
    Structure your roleplay response so that you speak both in exciting, soccer-analogy laced English, and then translate your message faithfully into encouraging Chinese. Add a customized vocabulary or learning tip!
    
    You MUST output valid, parseable JSON with EXACTLY this schema structure:
    {
      "englishMessage": "Write a 3-4 sentence waking up morning message in English. Use Football analogies that match ${playerData.name}'s style. Be very motivating and say their name ${userName}.",
      "chineseMessage": "Translate the above message accurately and powerfully into natural Chinese.",
      "playerTip": "Write a football-themed English training tip (e.g. comparing pronunciation to shooting, or dynamic pace etc.). Keep it short (less than 30 words) in Chinese."
    }`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["englishMessage", "chineseMessage", "playerTip"],
          properties: {
            englishMessage: { type: Type.STRING },
            chineseMessage: { type: Type.STRING },
            playerTip: { type: Type.STRING }
          }
        }
      }
    });

    const parsedData = JSON.parse(response.text || "{}");
    res.json({
      success: true,
      usingFallback: false,
      data: parsedData
    });
  } catch (error) {
    console.error("Gemini Wakup Error, switching to mock:", error);
    res.json({
      success: true,
      usingFallback: true,
      data: {
        englishMessage: `Hey ${userName}! It's your coach ${playerData.name} here. The morning sun is rising, and on our 2026 campaign, we don't skip training! Wake up and master your English dribble now!`,
        chineseMessage: `嘿 ${userName}！我是你的教练${playerData.name}。晨光已经洒向大地，在我们的2026赛季征程中，绝不能缺席训练！马上起床，开始你的英语盘带练习！`,
        playerTip: `💡 ${playerData.name}'s Pro Tip: Practice waking up the throat with open vowels. Like striking a long pass, keep your breath sustained!`
      }
    });
  }
});

// DAILY NEWS API (Uses Gemini)
app.get("/api/gemini/news", async (req, res) => {
  if (!ai) {
    return res.json({
      success: true,
      usingFallback: true,
      data: FALLBACK_NEWS
    });
  }

  try {
    const prompt = `Report a realistic daily English News article about the 2026 FIFA World Cup, which is happening right now in North America (since today's date is June 11, 2026).
    The article must cover actual or highly plausible match event updates, exciting fan activities, or legendary plays (featuring players like Mbappé, Haaland, or Bellingham playing in the tournament).
    Keep the article professional, exciting and optimized for English learners (intermediate level, around 100-150 words total).
    
    You MUST output valid, parseable JSON with EXACTLY this schema:
    {
      "title": "A catchy, engaging news headline about 2026 World Cup",
      "date": "June 11, 2026",
      "content": [
        "First cohesive paragraph in English (about 60-80 words)",
        "Second cohesive paragraph in English (about 60-80 words)"
      ],
      "translation": [
        "First paragraph translated to high-quality Chinese",
        "Second paragraph translated to high-quality Chinese"
      ],
      "vocabulary": [
        {
          "word": "Select an advanced or soccer-themed word from content",
          "translation": "Chinese meaning",
          "example": "A short sentence showing how to use the word in football context."
        },
        {
          "word": "Select a second word",
          "translation": "Chinese meaning",
          "example": "An example sentence"
        },
        {
          "word": "Select a third word",
          "translation": "Chinese meaning",
          "example": "An example sentence"
        },
        {
          "word": "Select a fourth word",
          "translation": "Chinese meaning",
          "example": "An example sentence"
        }
      ],
      "quiz": {
        "question": "A reading comprehension multiple-choice question about the article in English",
        "options": ["Option A", "Option B", "Option C", "Option D (exactly four options)"],
        "answerIndex": 0, // Integer 0 to 3 representing the index of correct option
        "explanation": "Brief explanation in Chinese why this option is correct."
      }
    }`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["title", "date", "content", "translation", "vocabulary", "quiz"],
          properties: {
            title: { type: Type.STRING },
            date: { type: Type.STRING },
            content: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING } 
            },
            translation: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING } 
            },
            vocabulary: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["word", "translation", "example"],
                properties: {
                  word: { type: Type.STRING },
                  translation: { type: Type.STRING },
                  example: { type: Type.STRING }
                }
              }
            },
            quiz: {
              type: Type.OBJECT,
              required: ["question", "options", "answerIndex", "explanation"],
              properties: {
                question: { type: Type.STRING },
                options: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING }
                },
                answerIndex: { type: Type.INTEGER },
                explanation: { type: Type.STRING }
              }
            }
          }
        }
      }
    });

    const parsedData = JSON.parse(response.text || "{}");
    res.json({
      success: true,
      usingFallback: false,
      data: parsedData
    });
  } catch (error) {
    console.error("Gemini News Error, switching to mock:", error);
    res.json({
      success: true,
      usingFallback: true,
      data: FALLBACK_NEWS
    });
  }
});

// VOCABULARY DRILL API (Uses Gemini)
app.get("/api/gemini/words", async (req, res) => {
  if (!ai) {
    return res.json({
      success: true,
      usingFallback: true,
      data: FALLBACK_WORDS
    });
  }

  try {
    const prompt = `Generate exactly 10 essential or medium-to-advanced soccer/World Cup vocabulary words.
    For each word, supply the standard IPA phonetic, clean Chinese translation, and a fun example sentence related to World Cup 2026/football (with Chinese translation).
    Make sure to output a diverse list of terms (e.g. including actions, equipment, tactics, referee terminology, and states of play).
    
    You MUST output valid, parseable JSON with EXACTLY this schema:
    [
      {
        "word": "The English word (e.g. Penalty Shootout)",
        "ipa": "Phonetic spelling in standard IPA (e.g. /ˈpen.əl.ti ˈʃuːt.aʊt/)",
        "translation": "Chinese Translation",
        "sentence": "English example sentence about soccer/World Cup",
        "sentenceCn": "Chinese translation of the example sentence"
      },
      ... and so on until exactly 10 words.
    ]`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            required: ["word", "ipa", "translation", "sentence", "sentenceCn"],
            properties: {
              word: { type: Type.STRING },
              ipa: { type: Type.STRING },
              translation: { type: Type.STRING },
              sentence: { type: Type.STRING },
              sentenceCn: { type: Type.STRING }
            }
          }
        }
      }
    });

    const parsedData = JSON.parse(response.text || "[]");
    if (Array.isArray(parsedData) && parsedData.length > 0) {
      res.json({
        success: true,
        usingFallback: false,
        data: parsedData
      });
    } else {
      throw new Error("Invalid format from Gemini");
    }
  } catch (error) {
    console.error("Gemini Words Error, switching to mock:", error);
    res.json({
      success: true,
      usingFallback: true,
      data: FALLBACK_WORDS
    });
  }
});

// Setup development server middleware or production serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
