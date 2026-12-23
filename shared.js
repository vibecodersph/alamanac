"use strict";
const $ = id => document.getElementById(id);
function practice(questions, finish = () => {}) {
  let index = 0, score = 0, checked = false;
  function showQuestion() {
    const current = questions[index];
    checked = false;
    $("progress").textContent = `Question ${index + 1} of ${questions.length}`;
    $("score").textContent = `${score} correct`;
    $("question").textContent = current.prompt;
    $("answers").innerHTML = current.options.map((text,i) =>
      `<label><input type="radio" name="choice" required value="${i}">${text}</label>`).join("");
    $("feedback").textContent = "";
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
    checked = true;
    const current = questions[index];
    const correct = Number($("quiz").elements.choice.value) === current.answer;
    if (correct) score++;
    for (const input of $("answers").querySelectorAll("input")) input.disabled = true;
    $("feedback").classList.toggle("correct", correct);
    $("feedback").innerHTML = `<b>${correct ? "Correct!" : "The answer is " + current.options[current.answer] + "."}</b>${current.why}`;
    const last = index === questions.length - 1;
    $("score").textContent = last ? `Final score · ${score} / ${questions.length}` : `${score} correct`;
    if (last) finish(score);
    $("check").textContent = last ? "Try again" : "Next question";
  };
  showQuestion();
}
