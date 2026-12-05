(function () {
  const core = window.VerbCore;
  const PRONOUNS = window.PRONOUNS;
  const VERBS = window.VERBS;

  const MODE_LABELS = {
    qcm: "Conjugaison — QCM",
    input: "Conjugaison — saisie",
    translation: "Traduction FR → RU",
    "translation-fr": "Traduction RU → FR"
  };

  const state = {
    mode: "qcm",
    level: "all",
    session: null
  };

  const $ = function (id) { return document.getElementById(id); };

  function showScreen(name) {
    document.querySelectorAll(".screen").forEach(function (s) { s.classList.remove("active"); });
    $("screen-" + name).classList.add("active");
    window.scrollTo(0, 0);
  }

  function bestKey() {
    return "rvt_best_" + state.mode + "_" + state.level;
  }

  function getBest() {
    const raw = localStorage.getItem(bestKey());
    return raw ? parseInt(raw, 10) : null;
  }

  function saveBest(score) {
    const current = getBest();
    if (current === null || score > current) {
      localStorage.setItem(bestKey(), String(score));
      return true;
    }
    return false;
  }

  function renderBestList() {
    const list = $("best-list");
    list.innerHTML = "";
    let any = false;
    ["all", "A1", "A2"].forEach(function (lvl) {
      Object.keys(MODE_LABELS).forEach(function (mode) {
        const raw = localStorage.getItem("rvt_best_" + mode + "_" + lvl);
        if (raw !== null) {
          any = true;
          const li = document.createElement("li");
          const label = document.createElement("span");
          label.textContent = MODE_LABELS[mode] + " · " + (lvl === "all" ? "Tous niveaux" : lvl);
          const val = document.createElement("span");
          val.textContent = raw + " / " + core.QUESTIONS_PER_SESSION;
          li.appendChild(label);
          li.appendChild(val);
          list.appendChild(li);
        }
      });
    });
    if (!any) {
      const li = document.createElement("li");
      const span = document.createElement("span");
      span.className = "none";
      span.textContent = "Aucun score enregistré pour le moment.";
      li.appendChild(span);
      list.appendChild(li);
    }
  }

  function renderVerbList() {
    const list = $("verb-list");
    list.innerHTML = "";
    VERBS.forEach(function (v) {
      const li = document.createElement("li");
      const inf = document.createElement("span");
      inf.className = "inf";
      inf.textContent = v.infinitive;
      const lvl = document.createElement("span");
      lvl.className = "lvl";
      lvl.textContent = v.level;
      inf.appendChild(lvl);
      const fr = document.createElement("span");
      fr.className = "fr";
      fr.textContent = v.french;
      li.appendChild(inf);
      li.appendChild(fr);
      list.appendChild(li);
    });
  }

  function startSession() {
    state.session = core.buildSession(VERBS, state.mode, state.level);
    showScreen("quiz");
    renderQuestion();
  }

  function renderQuestion() {
    const s = state.session;
    const q = s.questions[s.index];
    const total = s.questions.length;

    $("progress-text").textContent = "Question " + (s.index + 1) + " / " + total;
    $("progress-fill").style.width = (s.index / total * 100) + "%";
    $("stat-score").textContent = "⭐ " + s.score;
    $("stat-streak").textContent = "🔥 " + s.streak;

    $("feedback").classList.add("hidden");
    $("options").classList.remove("hidden");
    $("options").innerHTML = "";
    $("input-block").classList.add("hidden");

    if (q.type === "conjugation") {
      const p = PRONOUNS[q.personIndex];
      $("question-label").textContent = "Conjugue le verbe au présent :";
      $("question-text").textContent = q.verb.infinitive + " — " + p.ru + " (" + p.fr + ")";
      $("question-hint").textContent = "« " + q.verb.infinitive + " » signifie « " + q.verb.french + " »";
      if (state.mode === "input") {
        $("options").classList.add("hidden");
        $("input-block").classList.remove("hidden");
        const input = $("answer-input");
        input.value = "";
        input.focus();
      } else {
        q.options.forEach(function (opt) {
          const btn = document.createElement("button");
          btn.className = "option";
          btn.textContent = opt;
          btn.addEventListener("click", function () { submitAnswer(opt, btn); });
          $("options").appendChild(btn);
        });
      }
    } else {
      if (q.type === "translation-reverse") {
        $("question-label").textContent = "Traduis ce verbe en français :";
        $("question-text").textContent = q.verb.infinitive;
        $("question-hint").textContent = "Choisis la bonne traduction en français.";
      } else {
        $("question-label").textContent = "Quel est l'infinitif russe de :";
        $("question-text").textContent = "« " + q.verb.french + " »";
        $("question-hint").textContent = "Choisis la bonne traduction en russe.";
      }
      q.options.forEach(function (opt) {
        const btn = document.createElement("button");
        btn.className = "option";
        btn.textContent = opt;
        btn.addEventListener("click", function () { submitAnswer(opt, btn); });
        $("options").appendChild(btn);
      });
    }
  }

  function lockOptions() {
    document.querySelectorAll(".option").forEach(function (b) { b.disabled = true; });
  }

  function submitAnswer(answer, clickedBtn) {
    const s = state.session;
    if (!s || s.index >= s.questions.length) return;
    const result = core.answerQuestion(s, answer);

    lockOptions();
    if (clickedBtn) {
      clickedBtn.classList.add(result.correct ? "correct" : "wrong");
    }
    document.querySelectorAll(".option").forEach(function (b) {
      if (b.textContent === s.questions[s.index - 1].correct) b.classList.add("correct");
    });

    $("input-block").classList.add("hidden");
    $("stat-score").textContent = "⭐ " + s.score;
    $("stat-streak").textContent = "🔥 " + s.streak;

    const fb = $("feedback");
    const fbText = $("feedback-text");
    fb.classList.remove("hidden");
    if (result.correct) {
      fbText.className = "good";
      fbText.textContent = "✔ Correct ! " + s.questions[s.index - 1].correct;
    } else {
      fbText.className = "bad";
      fbText.textContent = "✘ Raté. La bonne réponse était : « " + result.expected + " »";
    }
    $("btn-next").textContent = result.finished ? "Voir les résultats" : "Continuer";
    $("progress-fill").style.width = (s.index / s.questions.length * 100) + "%";
    $("progress-text").textContent = "Question " + Math.min(s.index + 1, s.questions.length) + " / " + s.questions.length;
  }

  function showResults() {
    const s = state.session;
    const total = s.questions.length;
    const isNewBest = saveBest(s.score);
    $("results-score").textContent = s.score + " / " + total;
    $("results-streak").textContent = "Meilleure série : 🔥 " + s.bestStreak;
    $("results-message").textContent = core.verdictMessage(s.score, total);
    const best = getBest();
    $("results-best").textContent = "Record pour ce mode : " + best + " / " + total + (isNewBest ? " — nouveau record ! 🎉" : "");
    renderBestList();
    showScreen("results");
  }

  function init() {
    document.querySelectorAll("[data-mode]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.mode = btn.getAttribute("data-mode");
        startSession();
      });
    });

    document.querySelectorAll(".btn.level").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll(".btn.level").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        state.level = btn.getAttribute("data-level");
      });
    });

    $("btn-quit").addEventListener("click", function () { state.session = null; renderBestList(); showScreen("home"); });
    $("btn-next").addEventListener("click", function () {
      const s = state.session;
      if (s && s.index >= s.questions.length) showResults();
      else renderQuestion();
    });
    $("btn-validate").addEventListener("click", function () {
      const input = $("answer-input");
      if (input.value.trim() !== "") submitAnswer(input.value, null);
    });
    $("answer-input").addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        e.preventDefault();
        if ($("answer-input").value.trim() !== "") submitAnswer($("answer-input").value, null);
      }
    });
    $("btn-replay").addEventListener("click", startSession);
    $("btn-home").addEventListener("click", function () { renderBestList(); showScreen("home"); });

    renderVerbList();
    renderBestList();

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("sw.js");
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
