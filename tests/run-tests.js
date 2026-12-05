const assert = require("assert");
const core = require("../js/core.js");
const { VERBS, PRONOUNS } = require("../js/verbs.js");

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log("ok - " + name);
}

function lcg(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

test("50 verbes présents avec 6 personnes et une traduction française", function () {
  assert.strictEqual(VERBS.length, 50);
  assert.strictEqual(PRONOUNS.length, 6);
  VERBS.forEach(function (v) {
    assert.ok(/^[а-яё]+$/i.test(v.infinitive), "infinitif en cyrillique: " + v.infinitive);
    assert.ok(v.french.length > 0, "traduction FR vide pour " + v.infinitive);
    assert.ok(["A1", "A2"].indexOf(v.level) !== -1, "niveau invalide pour " + v.infinitive);
    assert.strictEqual(v.present.length, 6, "6 formes pour " + v.infinitive);
    v.present.forEach(function (f) {
      assert.ok(typeof f === "string" && f.length > 0, "forme vide pour " + v.infinitive);
    });
    assert.ok(core.uniqueFormsOf(v).length >= 3, "au moins 3 formes distinctes pour " + v.infinitive);
  });
});

test("infinitifs uniques", function () {
  const set = new Set(VERBS.map(function (v) { return v.infinitive; }));
  assert.strictEqual(set.size, VERBS.length);
});

test("traductions françaises uniques et non anglaises", function () {
  const set = new Set(VERBS.map(function (v) { return v.french; }));
  assert.strictEqual(set.size, VERBS.length, "traductions FR toutes distinctes");
  VERBS.forEach(function (v) {
    assert.ok(!/^(to|the|and)\b/i.test(v.french), "pas d'anglais: " + v.french);
  });
});

test("conjugaisons de référence exactes", function () {
  const expected = {
    "читать": ["читаю", "читаешь", "читает", "читаем", "читаете", "читают"],
    "говорить": ["говорю", "говоришь", "говорит", "говорим", "говорите", "говорят"],
    "любить": ["люблю", "любишь", "любит", "любим", "любите", "любят"],
    "хотеть": ["хочу", "хочешь", "хочет", "хотим", "хотите", "хотят"],
    "мочь": ["могу", "можешь", "может", "можем", "можете", "могут"],
    "есть": ["ем", "ешь", "ест", "едим", "едите", "едят"],
    "пить": ["пью", "пьёшь", "пьёт", "пьём", "пьёте", "пьют"],
    "идти": ["иду", "идёшь", "идёт", "идём", "идёте", "идут"],
    "жить": ["живу", "живёшь", "живёт", "живём", "живёте", "живут"],
    "знакомиться": ["знакомлюсь", "знакомишься", "знакомится", "знакомимся", "знакомитесь", "знакомятся"]
  };
  Object.keys(expected).forEach(function (inf) {
    const v = VERBS.find(function (x) { return x.infinitive === inf; });
    assert.ok(v, "verbe présent: " + inf);
    assert.deepStrictEqual(v.present, expected[inf], "conjugaison de " + inf);
  });
});

test("normalizeForCompare : casse, espaces, ё/е, accents", function () {
  assert.strictEqual(core.normalizeForCompare("  ЧитАЮ "), "читаю");
  assert.strictEqual(core.normalizeForCompare("живёшь"), core.normalizeForCompare("живешь"));
  assert.strictEqual(core.normalizeForCompare("даёшь"), core.normalizeForCompare("даешь"));
  assert.strictEqual(core.normalizeForCompare("пишешь"), "пишешь");
});

test("answersMatch : correspondances souples et rejets", function () {
  assert.ok(core.answersMatch("ЧИТАЮ", "читаю"));
  assert.ok(core.answersMatch("живешь", "живёшь"));
  assert.ok(core.answersMatch("  поёшь  ", "поёшь"));
  assert.ok(!core.answersMatch("", "читаю"));
  assert.ok(!core.answersMatch("   ", "читаю"));
  assert.ok(!core.answersMatch("читаешь", "читаю"));
  assert.ok(!core.answersMatch(null, "читаю"));
});

test("shuffle conserve les éléments", function () {
  const rng = lcg(42);
  const out = core.shuffle([1, 2, 3, 4, 5, 6], rng);
  assert.deepStrictEqual(out.slice().sort(), [1, 2, 3, 4, 5, 6]);
});

test("buildConjugationQuestion : 4 options uniques, bonne réponse incluse (500 itérations)", function () {
  for (let seed = 1; seed <= 500; seed++) {
    const rng = lcg(seed);
    const q = core.buildConjugationQuestion(VERBS, rng);
    assert.strictEqual(q.type, "conjugation");
    assert.strictEqual(q.options.length, 4);
    assert.strictEqual(new Set(q.options).size, 4, "options uniques");
    assert.ok(q.options.indexOf(q.correct) !== -1);
    assert.ok(q.personIndex >= 0 && q.personIndex < 6);
    assert.strictEqual(q.correct, q.verb.present[q.personIndex]);
  }
});

test("buildTranslationQuestion : 4 infinitifs uniques, bonne réponse incluse", function () {
  for (let seed = 1; seed <= 200; seed++) {
    const rng = lcg(seed + 10000);
    const q = core.buildTranslationQuestion(VERBS, rng);
    assert.strictEqual(q.type, "translation");
    assert.strictEqual(q.options.length, 4);
    assert.strictEqual(new Set(q.options).size, 4);
    assert.ok(q.options.indexOf(q.correct) !== -1);
    assert.strictEqual(q.correct, q.verb.infinitive);
  }
});

test("buildTranslationReverseQuestion : 4 traductions FR uniques, bonne réponse incluse", function () {
  for (let seed = 1; seed <= 200; seed++) {
    const rng = lcg(seed + 20000);
    const q = core.buildTranslationReverseQuestion(VERBS, rng);
    assert.strictEqual(q.type, "translation-reverse");
    assert.strictEqual(q.options.length, 4);
    assert.strictEqual(new Set(q.options).size, 4);
    assert.ok(q.options.indexOf(q.correct) !== -1);
    assert.strictEqual(q.correct, q.verb.french);
  }
});

test("filterByLevel filtre correctement", function () {
  assert.strictEqual(core.filterByLevel(VERBS, "all").length, 50);
  assert.strictEqual(core.filterByLevel(VERBS, null).length, 50);
  const a1 = core.filterByLevel(VERBS, "A1");
  assert.ok(a1.length > 0 && a1.length < 50);
  assert.ok(a1.every(function (v) { return v.level === "A1"; }));
});

test("buildSession : 10 questions, modes valides, erreurs sinon", function () {
  ["qcm", "input", "translation", "translation-fr"].forEach(function (mode) {
    const s = core.buildSession(VERBS, mode, "all", lcg(7));
    assert.strictEqual(s.questions.length, core.QUESTIONS_PER_SESSION);
    assert.strictEqual(s.index, 0);
    assert.strictEqual(s.score, 0);
  });
  assert.throws(function () { core.buildSession(VERBS, "xxx", "all", lcg(1)); });
  assert.throws(function () { core.buildSession([], "qcm", "all", lcg(1)); });
  const sA1 = core.buildSession(VERBS, "qcm", "A1", lcg(3));
  sA1.questions.forEach(function (q) { assert.strictEqual(q.verb.level, "A1"); });
});

test("answerQuestion : score, série, fin de session", function () {
  const s = core.buildSession(VERBS, "qcm", "all", lcg(99));
  let finished = false;
  for (let i = 0; i < s.questions.length; i++) {
    const q = s.questions[s.index];
    const good = i % 2 === 0;
    const r = core.answerQuestion(s, good ? q.correct : "zzz-faux-zzz");
    assert.strictEqual(r.correct, good);
    assert.strictEqual(r.expected, q.correct);
    finished = r.finished;
  }
  assert.ok(finished);
  assert.strictEqual(s.score, 5);
  assert.strictEqual(s.index, 10);
  assert.ok(s.bestStreak >= 1);
});

test("verdictMessage renvoie un message pour chaque tranche", function () {
  assert.ok(core.verdictMessage(10, 10).length > 0);
  assert.ok(core.verdictMessage(8, 10).length > 0);
  assert.ok(core.verdictMessage(5, 10).length > 0);
  assert.ok(core.verdictMessage(0, 10).length > 0);
});

console.log("\n" + passed + " tests réussis.");
