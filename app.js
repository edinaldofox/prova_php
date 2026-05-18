const EXAM_CONFIG = {
  totalQuestions: 75,
  durationMinutes: 90,
  passingPercentage: 70,
  topicQuotas: {
    "PHP Basics": 5,
    Functions: 4,
    "Data Types": 4,
    "Web Features": 6,
    OOP: 7,
    "PHP 8.x Features": 5,
    "Namespaces and Autoload": 4,
    Security: 7,
    "I/O": 4,
    "Strings and Patterns": 6,
    "Databases and SQL": 6,
    Arrays: 5,
    "Error Handling": 5,
    "Sessions and Cookies": 4,
    "Date Time": 2,
    "Code Reading": 3,
  },
};

const state = {
  bank: [],
  examQuestions: [],
  answers: {},
  currentIndex: 0,
  timerId: null,
  remainingSeconds: EXAM_CONFIG.durationMinutes * 60,
  startedAt: null,
};

const elements = {
  introPanel: document.getElementById("intro-panel"),
  examPanel: document.getElementById("exam-panel"),
  sidebar: document.getElementById("sidebar"),
  resultPanel: document.getElementById("result-panel"),
  startExam: document.getElementById("start-exam"),
  restartExam: document.getElementById("restart-exam"),
  prevQuestion: document.getElementById("prev-question"),
  nextQuestion: document.getElementById("next-question"),
  finishExam: document.getElementById("finish-exam"),
  examStatusTitle: document.getElementById("exam-status-title"),
  timer: document.getElementById("timer"),
  progressFill: document.getElementById("progress-fill"),
  progressLabel: document.getElementById("progress-label"),
  questionTopic: document.getElementById("question-topic"),
  questionDifficulty: document.getElementById("question-difficulty"),
  questionType: document.getElementById("question-type"),
  questionTitle: document.getElementById("question-title"),
  questionCode: document.getElementById("question-code"),
  questionOptions: document.getElementById("question-options"),
  questionGrid: document.getElementById("question-grid"),
  resultTitle: document.getElementById("result-title"),
  resultScore: document.getElementById("result-score"),
  resultSummary: document.getElementById("result-summary"),
  resultCorrect: document.getElementById("result-correct"),
  resultWrong: document.getElementById("result-wrong"),
  resultThreshold: document.getElementById("result-threshold"),
  reviewBox: document.getElementById("review-box"),
};

async function loadQuestionBank() {
  if (state.bank.length) {
    return state.bank;
  }

  const response = await fetch("questions.json", { cache: "no-store" });
  if (!response.ok) {
    throw new Error("Could not load questions.json");
  }

  state.bank = await response.json();
  return state.bank;
}

function shuffle(array) {
  const clone = [...array];

  for (let index = clone.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [clone[index], clone[randomIndex]] = [clone[randomIndex], clone[index]];
  }

  return clone;
}

function prepareQuestion(question) {
  const options = question.options.map((label, index) => ({
    label,
    isCorrect: Array.isArray(question.answer)
      ? question.answer.includes(index)
      : index === question.answer,
  }));
  const shuffledOptions = shuffle(options);
  const answer = shuffledOptions
    .map((option, index) => (option.isCorrect ? index : null))
    .filter((index) => index !== null);

  return {
    ...question,
    options: shuffledOptions,
    answer: question.mode === "multiple" ? answer : answer[0],
    mode: question.mode || "single",
  };
}

function buildExam(bank) {
  if (bank.length < EXAM_CONFIG.totalQuestions) {
    throw new Error(
      `The question bank must contain at least ${EXAM_CONFIG.totalQuestions} questions.`
    );
  }

  const byTopic = new Map();

  bank.forEach((question) => {
    if (!byTopic.has(question.topic)) {
      byTopic.set(question.topic, []);
    }
    byTopic.get(question.topic).push(question);
  });

  const selected = [];

  Object.entries(EXAM_CONFIG.topicQuotas).forEach(([topic, quota]) => {
    const pool = shuffle(byTopic.get(topic) || []);

    if (pool.length < quota) {
      throw new Error(
        `Topic ${topic} must contain at least ${quota} questions in the bank.`
      );
    }

    selected.push(...pool.slice(0, quota));
  });

  return shuffle(selected).map(prepareQuestion);
}

function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function updateTimer() {
  elements.timer.textContent = formatTime(state.remainingSeconds);

  if (state.remainingSeconds <= 300) {
    elements.timer.parentElement.style.background = "#fde7e4";
  } else {
    elements.timer.parentElement.style.background = "#fff6e9";
  }
}

function updateProgress() {
  const answered = state.examQuestions.filter((question) =>
    isQuestionAnswered(question)
  ).length;
  const percentage = (answered / EXAM_CONFIG.totalQuestions) * 100;

  elements.progressFill.style.width = `${percentage}%`;
  elements.progressLabel.textContent = `${answered} answered`;
}

function isQuestionAnswered(question) {
  const answer = state.answers[question.id];

  if (question.mode === "multiple") {
    return Array.isArray(answer) && answer.length > 0;
  }

  return answer !== undefined;
}

function isQuestionCorrect(question) {
  const answer = state.answers[question.id];

  if (question.mode === "multiple") {
    if (!Array.isArray(answer) || answer.length !== question.answer.length) {
      return false;
    }

    const selected = [...answer].sort((a, b) => a - b);
    const correct = [...question.answer].sort((a, b) => a - b);
    return selected.every((value, index) => value === correct[index]);
  }

  return answer === question.answer;
}

function renderQuestionGrid() {
  elements.questionGrid.innerHTML = "";

  state.examQuestions.forEach((question, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "question-jump";
    button.textContent = String(index + 1);

    if (index === state.currentIndex) {
      button.classList.add("current");
    } else if (isQuestionAnswered(question)) {
      button.classList.add("answered");
    }

    button.addEventListener("click", () => {
      state.currentIndex = index;
      renderCurrentQuestion();
    });

    elements.questionGrid.appendChild(button);
  });
}

function renderOptions(question) {
  elements.questionOptions.innerHTML = "";
  const selectedAnswer =
    state.answers[question.id] ?? (question.mode === "multiple" ? [] : undefined);

  question.options.forEach((option, index) => {
    const label = document.createElement("label");
    label.className = "option-card";

    const isSelected =
      question.mode === "multiple"
        ? selectedAnswer.includes(index)
        : selectedAnswer === index;

    if (isSelected) {
      label.classList.add("selected");
    }

    const input = document.createElement("input");
    input.type = question.mode === "multiple" ? "checkbox" : "radio";
    input.name = `question-${question.id}`;
    input.checked = isSelected;
    input.addEventListener("change", () => {
      if (question.mode === "multiple") {
        const current = new Set(state.answers[question.id] || []);
        if (input.checked) {
          current.add(index);
        } else {
          current.delete(index);
        }
        state.answers[question.id] = [...current].sort((a, b) => a - b);
      } else {
        state.answers[question.id] = index;
      }
      renderCurrentQuestion();
    });

    const content = document.createElement("div");
    content.innerHTML = `<strong>${String.fromCharCode(65 + index)}.</strong> ${option.label}`;

    label.appendChild(input);
    label.appendChild(content);
    elements.questionOptions.appendChild(label);
  });
}

function renderCurrentQuestion() {
  const question = state.examQuestions[state.currentIndex];
  elements.examStatusTitle.textContent = `Question ${state.currentIndex + 1} of ${EXAM_CONFIG.totalQuestions}`;
  elements.questionTopic.textContent = question.topic;
  elements.questionDifficulty.textContent = question.difficulty;
  elements.questionType.textContent =
    question.mode === "multiple"
      ? "Choose all correct answers"
      : "Choose one answer";
  elements.questionTitle.textContent = question.prompt;

  if (question.code) {
    elements.questionCode.textContent = question.code;
    elements.questionCode.classList.remove("hidden");
  } else {
    elements.questionCode.classList.add("hidden");
    elements.questionCode.textContent = "";
  }

  renderOptions(question);
  renderQuestionGrid();
  updateProgress();
}

function stopTimer() {
  if (state.timerId) {
    clearInterval(state.timerId);
    state.timerId = null;
  }
}

function startTimer() {
  stopTimer();
  updateTimer();

  state.timerId = setInterval(() => {
    state.remainingSeconds -= 1;
    updateTimer();

    if (state.remainingSeconds <= 0) {
      finishExam(true);
    }
  }, 1000);
}

function resetState() {
  stopTimer();
  state.examQuestions = [];
  state.answers = {};
  state.currentIndex = 0;
  state.remainingSeconds = EXAM_CONFIG.durationMinutes * 60;
  state.startedAt = null;
}

function showExam() {
  elements.introPanel.classList.add("hidden");
  elements.resultPanel.classList.add("hidden");
  elements.examPanel.classList.remove("hidden");
  elements.sidebar.classList.remove("hidden");
}

function showIntro() {
  elements.introPanel.classList.remove("hidden");
  elements.resultPanel.classList.add("hidden");
  elements.examPanel.classList.add("hidden");
  elements.sidebar.classList.add("hidden");
}

function showResult() {
  elements.resultPanel.classList.remove("hidden");
  elements.examPanel.classList.add("hidden");
  elements.sidebar.classList.add("hidden");
}

function calculateResult() {
  let correct = 0;

  state.examQuestions.forEach((question) => {
    if (isQuestionCorrect(question)) {
      correct += 1;
    }
  });

  const wrong = EXAM_CONFIG.totalQuestions - correct;
  const score = Math.round((correct / EXAM_CONFIG.totalQuestions) * 100);
  const passed = score >= EXAM_CONFIG.passingPercentage;

  return { correct, wrong, score, passed };
}

function buildReview() {
  const incorrect = state.examQuestions.filter(
    (question) => !isQuestionCorrect(question)
  );

  const limited = incorrect.slice(0, 10);
  elements.reviewBox.innerHTML = "";

  if (!limited.length) {
    elements.reviewBox.innerHTML =
      '<div class="review-item"><h4>Review</h4><p>All questions in this attempt were answered correctly.</p></div>';
    return;
  }

  limited.forEach((question) => {
    const selectedAnswer = state.answers[question.id];
    const selectedLabel = Array.isArray(selectedAnswer)
      ? selectedAnswer.length
        ? selectedAnswer.map((index) => question.options[index].label).join(", ")
        : "Not answered"
      : selectedAnswer !== undefined
        ? question.options[selectedAnswer].label
        : "Not answered";
    const correctLabel = Array.isArray(question.answer)
      ? question.answer.map((index) => question.options[index].label).join(", ")
      : question.options[question.answer].label;

    const item = document.createElement("div");
    item.className = "review-item";
    item.innerHTML = `
      <h4>${question.topic}</h4>
      <p>${question.prompt}</p>
      <p><strong>Your answer:</strong> ${selectedLabel}</p>
      <p><strong>Correct answer:</strong> ${correctLabel}</p>
      <p><strong>Explanation:</strong> ${question.explanation}</p>
    `;
    elements.reviewBox.appendChild(item);
  });
}

function finishExam(byTimeout = false) {
  stopTimer();

  const result = calculateResult();
  elements.resultTitle.textContent = result.passed ? "Passed" : "Failed";
  elements.resultTitle.className = result.passed ? "pass" : "fail";
  elements.resultScore.textContent = `${result.score}%`;
  elements.resultSummary.textContent = `${result.correct} of ${EXAM_CONFIG.totalQuestions} correct${byTimeout ? " (time expired)" : ""}`;
  elements.resultCorrect.textContent = String(result.correct);
  elements.resultWrong.textContent = String(result.wrong);
  elements.resultThreshold.textContent = `${EXAM_CONFIG.passingPercentage}%`;
  buildReview();
  showResult();
}

async function startExam() {
  resetState();
  const bank = await loadQuestionBank();
  state.examQuestions = buildExam(bank);
  state.startedAt = new Date();
  showExam();
  renderCurrentQuestion();
  startTimer();
}

elements.startExam.addEventListener("click", async () => {
  elements.startExam.disabled = true;
  elements.startExam.textContent = "Loading...";

  try {
    await startExam();
  } catch (error) {
    alert(error.message);
    showIntro();
  } finally {
    elements.startExam.disabled = false;
    elements.startExam.textContent = "Start exam";
  }
});

elements.restartExam.addEventListener("click", async () => {
  await startExam();
});

elements.prevQuestion.addEventListener("click", () => {
  if (state.currentIndex > 0) {
    state.currentIndex -= 1;
    renderCurrentQuestion();
  }
});

elements.nextQuestion.addEventListener("click", () => {
  if (state.currentIndex < state.examQuestions.length - 1) {
    state.currentIndex += 1;
    renderCurrentQuestion();
  }
});

elements.finishExam.addEventListener("click", () => {
  const confirmed = window.confirm(
    "Do you want to finish the exam now? Your current answers will be graded."
  );

  if (confirmed) {
    finishExam(false);
  }
});

document.getElementById("meta-total-questions").textContent = String(
  EXAM_CONFIG.totalQuestions
);
document.getElementById("meta-duration").textContent = `${EXAM_CONFIG.durationMinutes} min`;
document.getElementById("meta-passing-score").textContent = `${EXAM_CONFIG.passingPercentage}%`;
showIntro();
