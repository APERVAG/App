(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.VerbCore = api;
  }
})(typeof self !== "undefined" ? self : this, function () {
  const QUESTIONS_PER_SESSION = 10;

  function defaultRng() {
    return Math.random();
  }

  function pickRandom(arr, rng) {
    return arr[Math.floor(rng() * arr.length)];
  }

  function shuffle(arr, rng) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  function normalizeForCompare(value) {
    return String(value)
      .toLowerCase()
      .replace(/ё/g, "е")
      .replace(/[̀-ͯ]/g, "")
      .trim()
      .replace(/\s+/g, " ");
  }

  function answersMatch(userInput, correct) {
    if (typeof userInput !== "string" || userInput.trim() === "") return false;
    return normalizeForCompare(userInput) === normalizeForCompare(correct);
  }

  function filterByLevel(verbs, level) {
    if (!level || level === "all") return verbs.slice();
    return verbs.filter(function (v) { return v.level === level; });
  }

  function uniqueFormsOf(verb) {
    const seen = new Set();
    const out = [];
    verb.present.forEach(function (f) {
      if (!seen.has(f)) {
        seen.add(f);
        out.push(f);
      }
    });
    return out;
  }

  function buildConjugationQuestion(verbs, rng) {
    rng = rng || defaultRng;
    const pool = verbs.length ? verbs : [];
    const verb = pickRandom(pool, rng);
    const personIndex = Math.floor(rng() * verb.present.length);
    const correct = verb.present[personIndex];
    const distractors = [];
    const candidates = [];
    verb.present.forEach(function (f) {
      if (f !== correct) candidates.push(f);
    });
    pool.forEach(function (v) {
      if (v !== verb) candidates.push(v.present[personIndex]);
    });
    pool.forEach(function (v) {
      v.present.forEach(function (f) {
        if (f !== correct) candidates.push(f);
      });
    });
    const shuffledCandidates = shuffle(candidates, rng);
    for (let i = 0; i < shuffledCandidates.length && distractors.length < 3; i++) {
      if (distractors.indexOf(shuffledCandidates[i]) === -1) {
        distractors.push(shuffledCandidates[i]);
      }
    }
    const options = shuffle([correct].concat(distractors), rng);
    return {
      type: "conjugation",
      verb: verb,
      personIndex: personIndex,
      correct: correct,
      options: options
    };
  }

  function buildTranslationQuestion(verbs, rng) {
    rng = rng || defaultRng;
    const verb = pickRandom(verbs, rng);
    const others = shuffle(verbs.filter(function (v) { return v !== verb; }), rng);
    const distractors = [];
    for (let i = 0; i < others.length && distractors.length < 3; i++) {
      if (distractors.indexOf(others[i].infinitive) === -1) {
        distractors.push(others[i].infinitive);
      }
    }
    const options = shuffle([verb.infinitive].concat(distractors), rng);
    return {
      type: "translation",
      verb: verb,
      correct: verb.infinitive,
      options: options
    };
  }

  function buildTranslationReverseQuestion(verbs, rng) {
    rng = rng || defaultRng;
    const verb = pickRandom(verbs, rng);
    const others = shuffle(verbs.filter(function (v) { return v.french !== verb.french; }), rng);
    const distractors = [];
    for (let i = 0; i < others.length && distractors.length < 3; i++) {
      if (distractors.indexOf(others[i].french) === -1) {
        distractors.push(others[i].french);
      }
    }
    const options = shuffle([verb.french].concat(distractors), rng);
    return {
      type: "translation-reverse",
      verb: verb,
      correct: verb.french,
      options: options
    };
  }

  function buildSession(verbs, mode, level, rng) {
    rng = rng || defaultRng;
    const pool = filterByLevel(verbs, level);
    if (pool.length === 0) throw new Error("Aucun verbe pour ce niveau");
    const questions = [];
    for (let i = 0; i < QUESTIONS_PER_SESSION; i++) {
      if (mode === "qcm" || mode === "input") {
        questions.push(buildConjugationQuestion(pool, rng));
      } else if (mode === "translation") {
        questions.push(buildTranslationQuestion(pool, rng));
      } else if (mode === "translation-fr") {
        questions.push(buildTranslationReverseQuestion(pool, rng));
      } else {
        throw new Error("Mode inconnu : " + mode);
      }
    }
    return { mode: mode, questions: questions, index: 0, score: 0, streak: 0, bestStreak: 0 };
  }

  function answerQuestion(session, givenAnswer) {
    const q = session.questions[session.index];
    const correct = answersMatch(givenAnswer, q.correct);
    if (correct) {
      session.score += 1;
      session.streak += 1;
      if (session.streak > session.bestStreak) session.bestStreak = session.streak;
    } else {
      session.streak = 0;
    }
    session.index += 1;
    return { correct: correct, expected: q.correct, finished: session.index >= session.questions.length };
  }

  function verdictMessage(score, total) {
    const ratio = total > 0 ? score / total : 0;
    if (ratio === 1) return "Score parfait ! Ты настоящий чемпион! 🏆";
    if (ratio >= 0.8) return "Très bien ! Encore un peu d'entraînement et c'est parfait. 💪";
    if (ratio >= 0.5) return "Pas mal ! Continue à t'entraîner régulièrement. 🙂";
    return "C'est un début ! Révise les terminaisons et réessaie. 📚";
  }

  return {
    QUESTIONS_PER_SESSION: QUESTIONS_PER_SESSION,
    defaultRng: defaultRng,
    pickRandom: pickRandom,
    shuffle: shuffle,
    normalizeForCompare: normalizeForCompare,
    answersMatch: answersMatch,
    filterByLevel: filterByLevel,
    uniqueFormsOf: uniqueFormsOf,
    buildConjugationQuestion: buildConjugationQuestion,
    buildTranslationQuestion: buildTranslationQuestion,
    buildTranslationReverseQuestion: buildTranslationReverseQuestion,
    buildSession: buildSession,
    answerQuestion: answerQuestion,
    verdictMessage: verdictMessage
  };
});
