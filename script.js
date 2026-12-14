
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

// 1. THAY BẰNG FIREBASE CONFIG CỦA BẠN
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  appId: "YOUR_APP_ID"
};

const firebaseApp = initializeApp(firebaseConfig);
const auth = getAuth(firebaseApp);
const provider = new GoogleAuthProvider();

let currentUser = null;
let words = [];
let cardIndex = 0;
let quizLevel = "easy";
let answered = false;
let practiceTotal = 0;
let practiceCorrect = 0;
let currentQuestion = null;

const $ = id => document.getElementById(id);

// 2. BỘ TỪ VỰNG ANH - VIỆT CÓ SẴN
const starterWords = [
  {
    word: "Achieve",
    meaning: "Đạt được, hoàn thành một mục tiêu.",
    example: "She worked hard to achieve her dream. — Cô ấy đã nỗ lực để đạt được ước mơ.",
    level: "easy"
  },
  {
    word: "Environment",
    meaning: "Môi trường; những điều kiện và không gian xung quanh con người.",
    example: "We should protect the environment. — Chúng ta nên bảo vệ môi trường.",
    level: "easy"
  },
  {
    word: "Confident",
    meaning: "Tự tin, tin tưởng vào khả năng của bản thân.",
    example: "She feels confident about the exam. — Cô ấy cảm thấy tự tin về kỳ thi.",
    level: "easy"
  },
  {
    word: "Improve",
    meaning: "Cải thiện, làm cho điều gì đó trở nên tốt hơn.",
    example: "Reading can improve your vocabulary. — Đọc sách có thể cải thiện vốn từ vựng.",
    level: "easy"
  },
  {
    word: "Opportunity",
    meaning: "Cơ hội, dịp thuận lợi để làm điều gì đó.",
    example: "This is a great opportunity to learn. — Đây là một cơ hội tuyệt vời để học hỏi.",
    level: "easy"
  },
  {
    word: "Resilient",
    meaning: "Kiên cường, có khả năng phục hồi sau khó khăn.",
    example: "Children can be very resilient. — Trẻ em có thể rất kiên cường.",
    level: "hard"
  },
  {
    word: "Significant",
    meaning: "Quan trọng, đáng kể hoặc có ý nghĩa lớn.",
    example: "There has been a significant change. — Đã có một sự thay đổi đáng kể.",
    level: "hard"
  },
  {
    word: "Contribute",
    meaning: "Đóng góp, góp phần tạo nên một kết quả.",
    example: "Everyone can contribute to the project. — Mọi người đều có thể đóng góp cho dự án.",
    level: "hard"
  },
  {
    word: "Sustainable",
    meaning: "Bền vững; có thể duy trì lâu dài mà không gây cạn kiệt tài nguyên.",
    example: "We need sustainable solutions. — Chúng ta cần những giải pháp bền vững.",
    level: "hard"
  },
  {
    word: "Compelling",
    meaning: "Thuyết phục, hấp dẫn đến mức khiến người khác chú ý hoặc tin tưởng.",
    example: "She gave a compelling argument. — Cô ấy đưa ra một lập luận đầy sức thuyết phục.",
    level: "hard"
  },
  {
    word: "Inevitable",
    meaning: "Không thể tránh khỏi, chắc chắn sẽ xảy ra.",
    example: "Change is inevitable. — Sự thay đổi là điều không thể tránh khỏi.",
    level: "hard"
  },
  {
    word: "Perseverance",
    meaning: "Sự kiên trì, bền bỉ theo đuổi mục tiêu dù gặp khó khăn.",
    example: "Success requires perseverance. — Thành công đòi hỏi sự kiên trì.",
    level: "hard"
  }
];

// 3. ĐĂNG NHẬP GOOGLE
$("googleLogin").addEventListener("click", async () => {
  $("loginError").textContent = "";

  try {
    await signInWithPopup(auth, provider);
  } catch (error) {
    $("loginError").textContent =
      "Không thể đăng nhập. Hãy kiểm tra cấu hình Firebase và thử lại.";
    console.error(error);
  }
});

onAuthStateChanged(auth, user => {
  if (user) {
    currentUser = user;
    loadUserData();
    showApp();
  } else {
    currentUser = null;
    words = [];
    $("app").classList.add("hidden");
    $("loginScreen").classList.remove("hidden");
  }
});

// 4. DỮ LIỆU RIÊNG CHO TỪNG TÀI KHOẢN
// Dữ liệu chỉ nằm trên trình duyệt hiện tại.
// Không dùng Firestore nên không tự đồng bộ qua thiết bị khác.

function storageKey() {
  return "lexilearn_user_" + currentUser.uid;
}

function loadUserData() {
  const saved = localStorage.getItem(storageKey());

  if (saved) {
    try {
      const data = JSON.parse(saved);
      words = data.words || [];
      practiceTotal = data.practiceTotal || 0;
      practiceCorrect = data.practiceCorrect || 0;
    } catch {
      words = [];
    }
  } else {
    words = starterWords.map((item, index) => ({
      ...item,
      id: Date.now() + index
    }));
    practiceTotal = 0;
    practiceCorrect = 0;
    saveData();
  }

  cardIndex = 0;
}

function saveData() {
  if (!currentUser) return;

  localStorage.setItem(storageKey(), JSON.stringify({
    words,
    practiceTotal,
    practiceCorrect
  }));
}

function showApp() {
  $("loginScreen").classList.add("hidden");
  $("app").classList.remove("hidden");

  const name = currentUser.displayName || "Người học";
  const email = currentUser.email || "";
  const initial = name.charAt(0).toUpperCase();

  $("userName").textContent = name;
  $("userEmail").textContent = email;
  $("userAvatar").textContent = initial;
  $("topAvatar").textContent = initial;

  $("todayDate").textContent = new Intl.DateTimeFormat("vi-VN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(new Date());

  updateStats();
  renderWords();
  renderCard();
  startQuiz();
  showDailyWord();
}

$("logoutButton").addEventListener("click", async () => {
  saveData();
  await signOut(auth);
});

// 5. CHUYỂN GIỮA CÁC TRANG RIÊNG BIỆT
const pageNames = {
  home: "Trang chủ",
  notebook: "Sổ từ vựng",
  dictionary: "Tra từ điển",
  flashcards: "Flashcards",
  practice: "Luyện tập",
  music: "Góc âm nhạc"
};

function openPage(page) {
  document.querySelectorAll(".page").forEach(section => {
    section.classList.toggle("active", section.id === "page-" + page);
  });

  document.querySelectorAll(".nav-button").forEach(button => {
    button.classList.toggle("active", button.dataset.page === page);
  });

  $("pageTitle").textContent = pageNames[page] || "LexiLearn";
}

document.querySelectorAll(".nav-button").forEach(button => {
  button.addEventListener("click", () => openPage(button.dataset.page));
});

document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => openPage(button.dataset.go));
});

// 6. CỠ CHỮ
let fontScale = 1;

$("fontIncrease").addEventListener("click", () => {
  fontScale = Math.min(1.35, fontScale + 0.05);
  document.documentElement.style.setProperty("--font-scale", fontScale);
});

$("fontDecrease").addEventListener("click", () => {
  fontScale = Math.max(0.85, fontScale - 0.05);
  document.documentElement.style.setProperty("--font-scale", fontScale);
});

// 7. THỐNG KÊ
function updateStats() {
  $("homeWordCount").textContent = words.length;
  $("homePracticeCount").textContent = practiceTotal;

  const accuracy = practiceTotal
    ? Math.round(practiceCorrect / practiceTotal * 100)
    : 0;

  $("homeAccuracy").textContent = accuracy + "%";
}

// 8. SỔ TỪ VỰNG
$("wordForm").addEventListener("submit", event => {
  event.preventDefault();

  const word = $("wordInput").value.trim();
  const meaning = $("meaningInput").value.trim();
  const example = $("exampleInput").value.trim();

  if (!word || !meaning) return;

  if (words.some(w => w.word.toLowerCase() === word.toLowerCase())) {
    alert("Từ này đã có trong sổ của bạn!");
    return;
  }

  words.push({
    id: Date.now(),
    word,
    meaning,
    example,
    level: $("levelInput").value
  });

  $("wordForm").reset();
  saveData();
  updateStats();
  renderWords();
  renderCard();

  alert("Đã lưu từ vựng thành công!");
});

function renderWords() {
  const query = $("filterInput").value.trim().toLowerCase();
  const filtered = words.filter(item =>
    item.word.toLowerCase().includes(query) ||
    item.meaning.toLowerCase().includes(query)
  );

  $("wordList").innerHTML = "";

  if (!filtered.length) {
    $("wordList").textContent = "Chưa có từ nào phù hợp.";
    return;
  }

  filtered.forEach(item => {
    const card = document.createElement("div");
    card.className = "word-item";

    const info = document.createElement("div");
    const title = document.createElement("h4");
    const meaning = document.createElement("p");
    const example = document.createElement("p");
    const level = document.createElement("small");

    title.textContent = item.word;
    meaning.textContent = item.meaning;
    example.textContent = item.example || "Chưa có ví dụ.";
    level.textContent = item.level === "easy" ? "B1− · Dễ" : "B1+ · Khó";

    info.append(title, meaning, example, level);

    const actions = document.createElement("div");
    actions.className = "word-actions";

    const sound = document.createElement("button");
    sound.textContent = "🔊 Phát âm";
    sound.addEventListener("click", () => pronounce(item.word));

    const remove = document.createElement("button");
    remove.textContent = "Xóa";
    remove.addEventListener("click", () => {
      if (confirm("Bạn có chắc muốn xóa từ này?")) {
        words = words.filter(w => w.id !== item.id);
        cardIndex = 0;
        saveData();
        updateStats();
        renderWords();
        renderCard();
      }
    });

    actions.append(sound, remove);
    card.append(info, actions);
    $("wordList").append(card);
  });
}

$("filterInput").addEventListener("input", renderWords);

// 9. PHÁT ÂM
function pronounce(word) {
  if (!("speechSynthesis" in window)) {
    alert("Trình duyệt không hỗ trợ phát âm.");
    return;
  }

  speechSynthesis.cancel();

  const speech = new SpeechSynthesisUtterance(word);
  speech.lang = "en-US";
  speech.rate = 0.85;

  speechSynthesis.speak(speech);
}

// 10. TỪ ĐIỂN VÀ DỊCH TIẾNG VIỆT
$("lookupButton").addEventListener("click", lookupWord);

$("lookupInput").addEventListener("keydown", event => {
  if (event.key === "Enter") lookupWord();
});

async function translateToVietnamese(text) {
  const url = "https://api.mymemory.translated.net/get?q=" +
    encodeURIComponent(text) + "&langpair=en|vi";

  const response = await fetch(url);
  if (!response.ok) throw new Error("Translation unavailable");

  const data = await response.json();
  return data.responseData?.translatedText || "";
}

async function lookupWord() {
  const word = $("lookupInput").value.trim();
  const result = $("dictionaryResult");

  if (!word) {
    result.textContent = "Bạn hãy nhập một từ tiếng Anh nhé.";
    return;
  }

  result.textContent = "Đang tra cứu và dịch nghĩa...";

  $("cambridgeLink").href =
    "https://dictionary.cambridge.org/dictionary/english/" +
    encodeURIComponent(word);

  try {
    const response = await fetch(
      "https://api.dictionaryapi.dev/api/v2/entries/en/" +
      encodeURIComponent(word)
    );

    if (!response.ok) throw new Error("Not found");

    const data = await response.json();
    const entry = data[0];
    const meaningEnglish =
      entry.meanings?.[0]?.definitions?.[0]?.definition ||
      "Chưa có giải thích.";

    const phonetic = entry.phonetic ||
      entry.phonetics?.find(p => p.text)?.text ||
      "Chưa có phiên âm";

    let meaningVietnamese;

    try {
      meaningVietnamese = await translateToVietnamese(meaningEnglish);
    } catch {
      meaningVietnamese = "Chưa lấy được bản dịch tự động. Bạn có thể xem Cambridge Dictionary.";
    }

    const examples = entry.meanings
      ?.flatMap(m => m.definitions || [])
      .find(d => d.example)?.example || "";

    const audio = entry.phonetics?.find(p => p.audio)?.audio;

    result.innerHTML = "";

    const heading = document.createElement("h2");
    heading.textContent = entry.word;

    const phoneticLine = document.createElement("p");
    phoneticLine.textContent = "Phiên âm: " + phonetic;

    const vietnamese = document.createElement("p");
    vietnamese.className = "meaning-vn";
    vietnamese.textContent = "Nghĩa tiếng Việt: " + meaningVietnamese;

    const english = document.createElement("p");
    english.className = "definition";
    english.textContent = "Giải thích tiếng Anh: " + meaningEnglish;

    const exampleLine = document.createElement("p");
    exampleLine.textContent = examples
      ? "Ví dụ: " + examples
      : "Từ điển chưa cung cấp ví dụ.";

    result.append(heading, phoneticLine, vietnamese, english, exampleLine);

    if (audio) {
      const sound = document.createElement("button");
      sound.className = "soft-button";
      sound.textContent = "🔊 Nghe phát âm";
      sound.addEventListener("click", () => new Audio(audio).play());
      result.append(sound);
    } else {
      const sound = document.createElement("button");
      sound.className = "soft-button";
      sound.textContent = "🔊 Nghe phát âm";
      sound.addEventListener("click", () => pronounce(entry.word));
      result.append(sound);
    }

    const save = document.createElement("button");
    save.className = "soft-button";
    save.textContent = "＋ Lưu vào sổ";
    save.addEventListener("click", () => {
      if (words.some(w => w.word.toLowerCase() === entry.word.toLowerCase())) {
        alert("Từ này đã có trong sổ.");
        return;
      }

      words.push({
        id: Date.now(),
        word: entry.word,
        meaning: meaningVietnamese,
        example: examples,
        level: "easy"
      });

      saveData();
      updateStats();
      renderWords();
      renderCard();
      alert("Đã lưu từ!");
    });

    result.append(save);

  } catch (error) {
    result.innerHTML = "";

    const heading = document.createElement("h2");
    heading.textContent = word;

    const message = document.createElement("p");
    message.textContent =
      "Chưa tìm thấy từ này trong từ điển tự động. Bạn có thể kiểm tra trên Cambridge Dictionary.";

    result.append(heading, message);
  }
}

// 11. FLASHCARDS
function renderCard() {
  if (!words.length) {
    $("cardWord").textContent = "Chưa có từ";
    $("cardMeaning").textContent = "Hãy thêm từ vào sổ";
    $("cardExample").textContent = "";
    $("cardCounter").textContent = "0 / 0";
    return;
  }

  cardIndex = cardIndex % words.length;
  const item = words[cardIndex];

  $("cardWord").textContent = item.word;
  $("cardMeaning").textContent = item.meaning;
  $("cardExample").textContent = item.example || "Chưa có ví dụ.";
  $("cardCounter").textContent = `${cardIndex + 1} / ${words.length}`;

  $("cardInner").classList.remove("flipped");
}

$("flashcard").addEventListener("click", () => {
  $("cardInner").classList.toggle("flipped");
});

$("prevCard").addEventListener("click", () => {
  if (!words.length) return;
  cardIndex = (cardIndex - 1 + words.length) % words.length;
  renderCard();
});

$("nextCard").addEventListener("click", () => {
  if (!words.length) return;
  cardIndex = (cardIndex + 1) % words.length;
  renderCard();
});

$("speakCard").addEventListener("click", event => {
  event.stopPropagation();
  if (words.length) pronounce(words[cardIndex].word);
});

// 12. LUYỆN TẬP
function startQuiz() {
  answered = false;
  $("quizFeedback").textContent = "";
  $("nextQuestion").disabled = true;

  const pool = words.filter(w => w.level === quizLevel);

  $("quizLevel").textContent =
    quizLevel === "easy" ? "EASY · B1−" : "CHALLENGE · B1+";

  $("quizProgress").textContent = pool.length + " từ";

  $("quizOptions").innerHTML = "";

  if (pool.length < 4) {
    $("quizQuestion").textContent =
      "Cần ít nhất 4 từ ở cấp độ này để tạo câu hỏi trắc nghiệm. Hãy thêm từ nhé!";
    return;
  }

  currentQuestion = pool[Math.floor(Math.random() * pool.length)];

  $("quizQuestion").textContent =
    `Từ "${currentQuestion.word}" có nghĩa là gì?`;

  const options = [
    currentQuestion,
    ...words
      .filter(w => w.id !== currentQuestion.id)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
  ].sort(() => Math.random() - 0.5);

  options.forEach(item => {
    const button = document.createElement("button");
    button.className = "quiz-option";
    button.textContent = item.meaning;

    button.addEventListener("click", () => {
      if (answered) return;
      answered = true;

      practiceTotal++;

      if (item.id === currentQuestion.id) {
        practiceCorrect++;
        button.classList.add("correct");
        $("quizFeedback").textContent = "🎉 Chính xác! Tuyệt vời!";
      } else {
        $("quizFeedback").textContent =
          "Đáp án đúng là: " + currentQuestion.meaning;
      }

      [...$("quizOptions").children].forEach(option => {
        option.disabled = true;

        if (option.textContent === currentQuestion.meaning) {
          option.classList.add("correct");
        }
      });

      updateStats();
      saveData();
      $("nextQuestion").disabled = false;
    });

    $("quizOptions").append(button);
  });
}

$("nextQuestion").addEventListener("click", startQuiz);

document.querySelectorAll(".level-button").forEach(button => {
  button.addEventListener("click", () => {
    quizLevel = button.dataset.level;

    document.querySelectorAll(".level-button").forEach(b => {
      b.classList.toggle("active", b === button);
    });

    startQuiz();
  });
});

// 13. TỪ VỰNG MỖI NGÀY
function showDailyWord() {
  const daily = [
    ["Resilient", "Kiên cường, có khả năng phục hồi.", "She is resilient in difficult situations."],
    ["Curiosity", "Sự tò mò, ham muốn tìm hiểu và khám phá.", "Curiosity helps us learn new things."],
    ["Gratitude", "Lòng biết ơn, sự trân trọng.", "Gratitude can make us happier."],
    ["Ambitious", "Có hoài bão, quyết tâm đạt mục tiêu lớn.", "He is ambitious about his future."],
    ["Consistent", "Kiên định, đều đặn, nhất quán.", "Consistent practice leads to progress."]
  ];

  const index = Math.floor(Date.now() / 86400000) % daily.length;

  $("dailyWord").textContent = daily[index][0];
  $("dailyMeaning").textContent = daily[index][1];
  $("dailyExample").textContent = daily[index][2];

  $("dailySpeak").onclick = () => pronounce(daily[index][0]);
}

// 14. SPOTIFY
$("spotifyButton").addEventListener("click", () => {
  const value = $("spotifyInput").value.trim();

  try {
    const url = new URL(value);

    if (!["open.spotify.com", "spotify.link"].includes(url.hostname)) {
      throw new Error("Invalid URL");
    }

    if (url.hostname === "spotify.link") {
      window.open(url.href, "_blank", "noopener");
      return;
    }

    const iframe = document.createElement("iframe");
    iframe.src = url.origin + "/embed" + url.pathname;
    iframe.width = "100%";
    iframe.height = "152";
    iframe.allow = "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";
    iframe.loading = "lazy";
    iframe.title = "Spotify playlist";

    $("spotifyPlayer").innerHTML = "";
    $("spotifyPlayer").append(iframe);

  } catch {
    alert("Link Spotify không hợp lệ. Hãy kiểm tra lại.");
  }
});

let musicVisible = false;

$("musicToggle").addEventListener("click", () => {
  musicVisible = !musicVisible;
  $("musicToggle").textContent = musicVisible ? "ON" : "OFF";

  const player = $("spotifyPlayer");
  player.style.display = musicVisible ? "block" : "none";

  if (musicVisible) {
    openPage("music");
  }
});
