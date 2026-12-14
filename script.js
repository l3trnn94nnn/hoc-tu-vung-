
const STORAGE_KEY = "lexilearn_words";
let words = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");

let cardIndex = 0;
let quizLevel = "easy";
let currentQuestion = null;
let answered = false;
let practiceTotal = 0;
let practiceCorrect = 0;

const $ = id => document.getElementById(id);

function saveWords() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(words));
  updateStats();
  renderWords();
  renderCard();
}

function updateStats() {
  $("wordCount").textContent = words.length;
  $("practiceCount").textContent = practiceTotal;
  $("accuracy").textContent = practiceTotal
    ? Math.round(practiceCorrect / practiceTotal * 100) + "%"
    : "0%";
}

function renderWords() {
  const query = $("filterInput").value.trim().toLowerCase();
  const filtered = words.filter(item =>
    item.word.toLowerCase().includes(query) ||
    item.meaning.toLowerCase().includes(query)
  );

  $("wordList").innerHTML = "";

  if (!filtered.length) {
    $("wordList").innerHTML =
      `<div class="panel">Chưa có từ nào. Hãy thêm từ mới vào sổ nhé!</div>`;
    return;
  }

  filtered.forEach(item => {
    const index = words.findIndex(w => w.id === item.id);
    const div = document.createElement("div");
    div.className = "word-item";

    const info = document.createElement("div");
    const title = document.createElement("h4");
    const meaning = document.createElement("p");
    const level = document.createElement("span");

    title.textContent = item.word;
    meaning.textContent = item.meaning +
      (item.example ? " · " + item.example : "");
    level.className = "level-label";
    level.textContent = item.level === "easy" ? "B1−" : "B1+";

    info.append(title, meaning, level);

    const actions = document.createElement("div");
    actions.className = "word-actions";

    const speak = document.createElement("button");
    speak.textContent = "🔊";
    speak.title = "Nghe phát âm";
    speak.addEventListener("click", () => pronounce(item.word));

    const remove = document.createElement("button");
    remove.textContent = "Xóa";
    remove.addEventListener("click", () => {
      if (confirm(`Bạn muốn xóa từ "${item.word}"?`)) {
        words.splice(index, 1);
        if (cardIndex >= words.length) cardIndex = 0;
        saveWords();
      }
    });

    actions.append(speak, remove);
    div.append(info, actions);
    $("wordList").append(div);
  });
}

$("wordForm").addEventListener("submit", event => {
  event.preventDefault();

  const word = $("wordInput").value.trim();
  const meaning = $("meaningInput").value.trim();
  const example = $("exampleInput").value.trim();

  if (!word || !meaning) return;

  const duplicate = words.some(
    item => item.word.toLowerCase() === word.toLowerCase()
  );

  if (duplicate) {
    alert("Từ này đã có trong sổ từ vựng rồi!");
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
  saveWords();
  alert("Đã lưu từ vựng thành công!");
});

$("filterInput").addEventListener("input", renderWords);

function pronounce(word) {
  if (!("speechSynthesis" in window)) {
    alert("Trình duyệt chưa hỗ trợ chức năng phát âm.");
    return;
  }

  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(word);
  utterance.lang = "en-US";
  utterance.rate = 0.85;
  speechSynthesis.speak(utterance);
}

// DICTIONARY LOOKUP
$("lookupButton").addEventListener("click", lookupWord);
$("lookupInput").addEventListener("keydown", event => {
  if (event.key === "Enter") lookupWord();
});

function alternativeSuggestions(word) {
  const suggestions = {
    good: ["excellent", "beneficial", "remarkable"],
    bad: ["harmful", "negative", "unfavorable"],
    important: ["essential", "significant", "crucial"],
    beautiful: ["attractive", "gorgeous", "elegant"],
    happy: ["delighted", "cheerful", "content"],
    big: ["enormous", "substantial", "considerable"],
    small: ["tiny", "minor", "compact"],
    difficult: ["challenging", "demanding", "complicated"],
    easy: ["simple", "effortless", "straightforward"],
    smart: ["intelligent", "clever", "brilliant"],
    help: ["assist", "support", "aid"],
    show: ["demonstrate", "illustrate", "reveal"],
    get: ["obtain", "acquire", "receive"],
    make: ["create", "produce", "generate"],
    use: ["utilize", "employ", "apply"]
  };

  return suggestions[word.toLowerCase()] ||
    ["significant", "valuable", "meaningful"];
}

async function lookupWord() {
  const word = $("lookupInput").value.trim();
  const result = $("dictionaryResult");

  if (!word) {
    result.textContent = "Vui lòng nhập một từ để tra cứu.";
    return;
  }

  result.textContent = "Đang tra cứu...";

  $("cambridgeLink").href =
    "https://dictionary.cambridge.org/dictionary/english/" +
    encodeURIComponent(word);

  try {
    const response = await fetch(
      "https://api.dictionaryapi.dev/api/v2/entries/en/" +
      encodeURIComponent(word)
    );

    if (!response.ok) throw new Error("Word not found");

    const data = await response.json();
    const entry = data[0];
    const meanings = entry.meanings || [];

    const phonetic = entry.phonetic ||
      entry.phonetics?.find(p => p.text)?.text || "Chưa có";

    const definitions = meanings.slice(0, 3).map(m => {
      const definition = m.definitions?.[0]?.definition || "";
      return `${m.partOfSpeech}: ${definition}`;
    });

    result.textContent =
      `${entry.word}\n` +
      `Phiên âm: ${phonetic}\n\n` +
      definitions.join("\n\n");

    const audio = entry.phonetics?.find(p => p.audio)?.audio;
    if (audio) {
      const audioButton = document.createElement("button");
      audioButton.className = "sound-button";
      audioButton.textContent = "🔊 Nghe phát âm";
      audioButton.addEventListener("click", () => {
        new Audio(audio).play().catch(() => {
          pronounce(entry.word);
        });
      });
      result.appendChild(document.createElement("br"));
      result.appendChild(audioButton);
    }

    const saveButton = document.createElement("button");
    saveButton.className = "sound-button";
    saveButton.textContent = "+ Lưu từ này";
    saveButton.addEventListener("click", () => {
      const existing = words.some(
        w => w.word.toLowerCase() === entry.word.toLowerCase()
      );

      if (existing) {
        alert("Từ đã có trong sổ.");
        return;
      }

      const firstDefinition =
        meanings[0]?.definitions?.[0]?.definition || "";

      words.push({
        id: Date.now(),
        word: entry.word,
        meaning: firstDefinition,
        example: "",
        level: "easy"
      });

      saveWords();
      alert("Đã lưu từ!");
    });

    result.appendChild(document.createElement("br"));
    result.appendChild(saveButton);

  } catch (error) {
    const suggestions = alternativeSuggestions(word);

    result.textContent =
      `Không tìm thấy "${word}" trong từ điển.\n\n` +
      `Bạn có thể tham khảo các từ gần nghĩa:\n` +
      suggestions.map((w, i) => `${i + 1}. ${w}`).join("\n") +
      `\n\nGợi ý được tạo từ danh sách từ liên quan có sẵn. ` +
      `Hãy kiểm tra nghĩa và ngữ cảnh trước khi sử dụng.`;
  }
}

// FLASHCARDS
function renderCard() {
  if (!words.length) {
    $("cardWord").textContent = "Add a word";
    $("cardMeaning").textContent = "Chưa có từ vựng";
    $("cardExample").textContent = "Hãy thêm từ vào sổ trước nhé!";
    $("cardCounter").textContent = "0 / 0";
    $("cardInner").classList.remove("flipped");
    return;
  }

  const item = words[cardIndex % words.length];

  $("cardWord").textContent = item.word;
  $("cardMeaning").textContent = item.meaning;
  $("cardExample").textContent = item.example || "Chưa có ví dụ.";
  $("cardCounter").textContent =
    `${cardIndex + 1} / ${words.length}`;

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

// QUIZ
function startQuiz() {
  answered = false;
  $("quizFeedback").textContent = "";
  $("nextQuestion").disabled = true;
  $("quizLevel").textContent =
    quizLevel === "easy" ? "EASY PRACTICE · B1−" : "HARD PRACTICE · B1+";

  const pool = words.filter(w => w.level === quizLevel);

  $("quizProgress").textContent = `${pool.length} từ có sẵn`;
  $("quizOptions").innerHTML = "";

  if (!pool.length) {
    $("quizQuestion").textContent =
      "Chưa có từ ở cấp độ này. Hãy thêm từ vào sổ từ vựng nhé!";
    return;
  }

  const correct = pool[Math.floor(Math.random() * pool.length)];
  currentQuestion = correct;

  $("quizQuestion").textContent =
    `Từ "${correct.word}" có nghĩa là gì?`;

  const distractors = words
    .filter(w => w.id !== correct.id && w.meaning !== correct.meaning)
    .sort(() => Math.random() - 0.5)
    .slice(0, 3);

  const options = [correct, ...distractors]
    .sort(() => Math.random() - 0.5);

  if (options.length === 1) {
    $("quizFeedback").textContent =
      "Bạn cần thêm ít nhất 4 từ ở cấp độ này để có bài trắc nghiệm đầy đủ.";
  }

  options.forEach(item => {
    const button = document.createElement("button");
    button.className = "quiz-option";
    button.textContent = item.meaning;

    button.addEventListener("click", () => {
      if (answered) return;
      answered = true;
      practiceTotal++;

      const isCorrect = item.id === correct.id;

      if (isCorrect) {
        practiceCorrect++;
        button.classList.add("correct");
        $("quizFeedback").textContent = "Chính xác! Bạn làm tốt lắm.";
      } else {
        button.classList.add("wrong");
        $("quizFeedback").textContent =
          `Đáp án đúng: ${correct.meaning}`;
      }

      [...$("quizOptions").children].forEach(option => {
        if (option.textContent === correct.meaning) {
          option.classList.add("correct");
        }
        option.disabled = true;
      });

      updateStats();
      $("nextQuestion").disabled = false;
    });

    $("quizOptions").appendChild(button);
  });
}

$("nextQuestion").addEventListener("click", startQuiz);

document.querySelectorAll(".level-button").forEach(button => {
  button.addEventListener("click", () => {
    quizLevel = button.dataset.level;

    document.querySelectorAll(".level-button").forEach(btn => {
      btn.classList.toggle("active", btn === button);
    });

    startQuiz();
  });
});

// SPOTIFY PLAYLIST
$("spotifyButton").addEventListener("click", () => {
  let url = $("spotifyInput").value.trim();

  if (!url) {
    alert("Hãy dán link Spotify playlist.");
    return;
  }

  try {
    const parsed = new URL(url);

    if (!["open.spotify.com", "spotify.link"].includes(parsed.hostname)) {
      throw new Error("Invalid Spotify URL");
    }

    if (parsed.hostname === "spotify.link") {
      window.open(parsed.href, "_blank", "noopener");
      return;
    }

    const embedUrl = parsed.origin + "/embed" + parsed.pathname;

    $("spotifyPlayer").innerHTML = "";
    const iframe = document.createElement("iframe");
    iframe.src = embedUrl;
    iframe.height = "152";
    iframe.allow = "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";
    iframe.loading = "lazy";
    iframe.title = "Spotify study playlist";
    $("spotifyPlayer").appendChild(iframe);

  } catch {
    alert("Link Spotify chưa hợp lệ. Hãy kiểm tra lại nhé!");
  }
});

// MUSIC BUTTON
let musicOn = false;

$("musicToggle").addEventListener("click", () => {
  musicOn = !musicOn;
  $("musicToggle").textContent =
    musicOn ? "♫ Nhạc: ON" : "♫ Nhạc: OFF";

  $("spotifyPlayer").style.display = musicOn ? "block" : "none";

  if (musicOn && !$("spotifyPlayer").children.length) {
    alert("Hãy thêm link Spotify playlist để nghe nhạc nhé!");
  }
});

// DAILY WORD
const dailyWords = [
  ["Resilient", "Có khả năng phục hồi, kiên cường."],
  ["Curiosity", "Sự tò mò, ham học hỏi."],
  ["Ambitious", "Có tham vọng, nhiều hoài bão."],
  ["Gratitude", "Lòng biết ơn."],
  ["Consistent", "Kiên định, nhất quán."],
  ["Perspective", "Góc nhìn, quan điểm."]
];

const todayIndex = Math.floor(Date.now() / 86400000) % dailyWords.length;
$("dailyWord").textContent = dailyWords[todayIndex][0];
$("dailyMeaning").textContent = dailyWords[todayIndex][1];

// INITIALIZE
updateStats();
renderWords();
renderCard();
startQuiz();
