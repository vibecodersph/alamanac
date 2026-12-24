"use strict";
const $ = id => document.getElementById(id);
const SCORE_KEY = "alamanac.scores.v1";
const memoryScores = new Map();
function readScores() {
  try {
    const raw = sessionStorage.getItem(SCORE_KEY);
    if (!raw) return new Map(memoryScores);
    const data = JSON.parse(raw);
    const map = new Map();
    if (data && typeof data === "object") {
      for (const [id, entry] of Object.entries(data)) {
        if (entry && Number.isFinite(entry.score) && Number.isFinite(entry.total) && typeof entry.text === "string") {
          map.set(id, entry);
        }
      }
    }
    return map;
  } catch {
    return new Map(memoryScores);
  }
}
function saveScore(id, score, total) {
  const map = readScores();
  const prev = map.get(id);
  if (!prev || score > prev.score || prev.total !== total) {
    const entry = { score, total, text: `${score} / ${total}` };
    map.set(id, entry);
    memoryScores.set(id, entry);
    try {
      sessionStorage.setItem(SCORE_KEY, JSON.stringify(Object.fromEntries(map)));
    } catch {}
  }
  return map;
}
// A dialog closes with its button or a click outside it. Its padding and the gaps between its
// paragraphs also report the dialog as the target, so the position decides.
function wireDialogs() {
  for (const button of document.querySelectorAll(".close")) button.onclick = () => button.closest("dialog").close();
  for (const dialog of document.querySelectorAll("dialog")) dialog.onclick = e => {
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    if (e.target === dialog && (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom)) dialog.close();
  };
}
function practice(questions, finish = () => {}) {
  let index = 0, score = 0, checked = false;
  $("quiz").setAttribute("novalidate", "");
  function showQuestion() {
    const current = questions[index];
    checked = false;
    $("progress").textContent = `Question ${index + 1} of ${questions.length}`;
    $("score").textContent = `${score} correct`;
    $("question").textContent = current.prompt;
    $("answers").innerHTML = current.options.map((text,i) =>
      `<label><input type="radio" name="choice" value="${i}">${text}</label>`).join("");
    $("feedback").textContent = "";
    $("feedback").classList.remove("correct");
    $("check").textContent = "Check answer";
  }

  $("quiz").onsubmit = event => {
    event.preventDefault();
    if (checked) {
      index++;
      if (index === questions.length) index = score = 0;
      showQuestion();
      $("question").focus();
      return;
    }
    const chosen = $("quiz").querySelector('input[name="choice"]:checked');
    if (!chosen) {
      $("feedback").classList.remove("correct");
      $("feedback").innerHTML = "<b>Choose an answer first.</b>";
      return;
    }
    checked = true;
    const current = questions[index];
    const picked = Number(chosen.value);
    const correct = picked === current.answer;
    if (correct) score++;
    const labels = $("answers").querySelectorAll("label");
    labels[current.answer]?.classList.add("is-correct");
    if (!correct) labels[picked]?.classList.add("is-wrong");
    for (const input of $("answers").querySelectorAll("input")) input.disabled = true;
    $("feedback").classList.toggle("correct", correct);
    $("feedback").innerHTML = `<b>${correct ? "Correct!" : "Not quite — the answer is " + current.options[current.answer] + "."}</b>${current.why}`;
    const last = index === questions.length - 1;
    $("score").textContent = last ? `Final score · ${score} / ${questions.length}` : `${score} correct`;
    if (last) finish(score);
    $("check").textContent = last ? "Try again" : "Next question";
  };
  showQuestion();
}
