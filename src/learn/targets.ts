import type { Challenge, GameMode, GateLabel, Lane } from "../core/types";
import { chance, pick, randInt, type Rng } from "../core/rng";
import {
  CONSONANTS,
  MATRA_FORMS,
  SANKHYA,
  VARNAMALA,
  VOWELS,
  similarGlyphs,
  type Akshara,
} from "./content";

const CUES: GateLabel["cue"][] = ["circle", "diamond", "square"];

function label(
  glyph: string,
  iast: string,
  hint: string,
  correct: boolean,
  lane: Lane,
  index: number,
  value?: number,
): GateLabel {
  return {
    glyph,
    iast,
    hint,
    correct,
    lane,
    cue: CUES[index % CUES.length] as GateLabel["cue"],
    value,
  };
}

function distractorAkshara(rng: Rng, target: Akshara, similar: boolean): Akshara {
  if (similar) {
    const near = similarGlyphs(target.glyph)
      .map((glyph) => VARNAMALA.find((item) => item.glyph === glyph))
      .filter((item): item is Akshara => Boolean(item));
    if (near.length > 0 && chance(rng, 0.7)) return pick(rng, near);
  }
  const pool = VARNAMALA.filter((item) => item.glyph !== target.glyph);
  return pick(rng, pool);
}

function aksaraExact(rng: Rng, streak: number, choice: boolean): Challenge {
  const target = pick(rng, streak < 4 ? [...VOWELS, ...CONSONANTS.slice(0, 10)] : VARNAMALA);
  if (!choice) {
    return {
      prompt: `Pass through ${target.glyph}`,
      promptHi: target.glyph,
      explain: `${target.glyph} is ${target.iast} (${target.kind}).`,
      kind: "exact",
      kindGate: "single",
      labels: [label(target.glyph, target.iast, target.iast, true, "single", 0)],
    };
  }
  const other = distractorAkshara(rng, target, streak >= 6);
  const targetUpper = chance(rng, 0.5);
  const upper = targetUpper ? target : other;
  const lower = targetUpper ? other : target;
  return {
    prompt: `Take the gate marked ${target.glyph}`,
    promptHi: target.glyph,
    explain: `${target.glyph} is ${target.iast}. ${other.glyph} is ${other.iast}.`,
    kind: "exact",
    kindGate: "choice",
    labels: [
      label(upper.glyph, upper.iast, upper.iast, upper.glyph === target.glyph, "upper", 0),
      label(lower.glyph, lower.iast, lower.iast, lower.glyph === target.glyph, "lower", 1),
    ],
  };
}

type DrillKind = "vowel" | "consonant" | "aspirated" | "voiced" | "matra";

function matchesDrill(item: Akshara, kind: DrillKind): boolean {
  if (kind === "vowel") return item.kind === "vowel";
  if (kind === "consonant") return item.kind === "consonant";
  if (kind === "aspirated") return item.kind === "consonant" && item.aspirated;
  if (kind === "voiced") return item.kind === "consonant" && item.voiced;
  return false;
}

function drillChallenge(rng: Rng, choice: boolean): Challenge {
  const kinds: DrillKind[] = ["vowel", "consonant", "aspirated", "voiced", "matra"];
  const kind = pick(rng, kinds);
  if (kind === "matra") {
    const form = pick(rng, MATRA_FORMS);
    if (!choice) {
      return {
        prompt: `Pass the ${form.name}`,
        promptHi: form.marked,
        explain: `${form.marked} is ${form.iast}, ${form.base} with a ${form.name}.`,
        kind: "category",
        kindGate: "single",
        labels: [label(form.marked, form.iast, form.name, true, "single", 0)],
      };
    }
    const markedUpper = chance(rng, 0.5);
    return {
      prompt: `Choose the ${form.name}`,
      promptHi: form.marked,
      explain: `${form.marked} (${form.iast}) carries the ${form.name}; ${form.base} does not.`,
      kind: "category",
      kindGate: "choice",
      labels: [
        label(
          markedUpper ? form.marked : form.base,
          markedUpper ? form.iast : form.base,
          markedUpper ? form.name : "plain",
          markedUpper,
          "upper",
          0,
        ),
        label(
          markedUpper ? form.base : form.marked,
          markedUpper ? form.base : form.iast,
          markedUpper ? "plain" : form.name,
          !markedUpper,
          "lower",
          1,
        ),
      ],
    };
  }

  const yes = VARNAMALA.filter((item) => matchesDrill(item, kind));
  const no = VARNAMALA.filter((item) => !matchesDrill(item, kind));
  const good = pick(rng, yes);
  const prompts: Record<Exclude<DrillKind, "matra">, { prompt: string; explain: string }> = {
    vowel: { prompt: "Pass through a vowel", explain: `${good.glyph} (${good.iast}) is a svara, a vowel.` },
    consonant: {
      prompt: "Pass through a consonant",
      explain: `${good.glyph} (${good.iast}) is a vyañjana, a consonant.`,
    },
    aspirated: {
      prompt: "Pass an aspirated consonant",
      explain: `${good.glyph} (${good.iast}) is mahāprāṇa, an aspirated consonant.`,
    },
    voiced: {
      prompt: "Pass a voiced consonant",
      explain: `${good.glyph} (${good.iast}) is ghoṣavat, a voiced consonant.`,
    },
  };
  const copy = prompts[kind];
  if (!choice) {
    return {
      prompt: copy.prompt,
      promptHi: good.glyph,
      explain: copy.explain,
      kind: "category",
      kindGate: "single",
      labels: [label(good.glyph, good.iast, good.iast, true, "single", 0)],
    };
  }
  const bad = pick(rng, no);
  const goodUpper = chance(rng, 0.5);
  const upper = goodUpper ? good : bad;
  const lower = goodUpper ? bad : good;
  return {
    prompt: copy.prompt,
    promptHi: good.glyph,
    explain: `${copy.explain} ${bad.glyph} (${bad.iast}) does not match.`,
    kind: "category",
    kindGate: "choice",
    labels: [
      label(upper.glyph, upper.iast, upper.iast, matchesDrill(upper, kind), "upper", 0),
      label(lower.glyph, lower.iast, lower.iast, matchesDrill(lower, kind), "lower", 1),
    ],
  };
}

function sankhyaChallenge(rng: Rng, streak: number, choice: boolean): Challenge {
  const useWords = chance(rng, 0.45);
  const pool = SANKHYA.filter((item) => item.value > 0);
  if (!choice) {
    const target = pick(rng, pool);
    const glyph = useWords ? target.word : target.digit;
    return {
      prompt: `Pass through ${target.word} (${target.value})`,
      promptHi: `${target.digit}  ${target.word}`,
      explain: `${target.digit} / ${target.word} is ${target.iast}, the number ${target.value}.`,
      kind: "exact",
      kindGate: "single",
      labels: [label(glyph, target.iast, String(target.value), true, "single", 0, target.value)],
    };
  }

  const compare = pick(rng, ["largest", "smallest", "even", "odd"] as const);
  let a = pick(rng, pool);
  let b = pick(rng, pool);
  let guard = 0;
  while ((a.value === b.value || (compare === "even" && a.value % 2 === b.value % 2) || (compare === "odd" && a.value % 2 === b.value % 2)) && guard < 20) {
    a = pick(rng, pool);
    b = pick(rng, pool);
    guard += 1;
  }
  if (compare === "even" && a.value % 2 === b.value % 2) {
    b = pool.find((item) => item.value % 2 !== a.value % 2) ?? b;
  }
  if (compare === "odd" && a.value % 2 === b.value % 2) {
    b = pool.find((item) => item.value % 2 !== a.value % 2) ?? b;
  }
  if (a.value === b.value) {
    b = pool.find((item) => item.value !== a.value) ?? b;
  }

  const glyphOf = (item: (typeof pool)[number]) => (useWords && streak < 10 ? item.word : item.digit);
  const isCorrect = (item: (typeof pool)[number]) => {
    if (compare === "largest") return item.value === Math.max(a.value, b.value);
    if (compare === "smallest") return item.value === Math.min(a.value, b.value);
    if (compare === "even") return item.value % 2 === 0;
    return item.value % 2 === 1;
  };
  const prompts = {
    largest: "Pass through the largest",
    smallest: "Pass through the smallest",
    even: "Pass the even number",
    odd: "Pass the odd number",
  };
  const upperFirst = chance(rng, 0.5);
  const upper = upperFirst ? a : b;
  const lower = upperFirst ? b : a;
  return {
    prompt: prompts[compare],
    promptHi: `${glyphOf(upper)}  ${glyphOf(lower)}`,
    explain: `${a.digit} is ${a.value} (${a.iast}); ${b.digit} is ${b.value} (${b.iast}).`,
    kind: "compare",
    kindGate: "choice",
    labels: [
      label(glyphOf(upper), upper.iast, String(upper.value), isCorrect(upper), "upper", 0, upper.value),
      label(glyphOf(lower), lower.iast, String(lower.value), isCorrect(lower), "lower", 1, lower.value),
    ],
  };
}

export function generateChallenge(
  mode: GameMode,
  rng: Rng,
  streak: number,
  preferChoice: boolean,
): Challenge {
  if (mode === "classic") {
    return {
      prompt: "Fly the gap",
      promptHi: "",
      explain: "Classic flight: survive the pipes.",
      kind: "survive",
      kindGate: "single",
      labels: [label("", "", "", true, "single", 0)],
    };
  }
  const choice = preferChoice;
  if (mode === "aksara") return aksaraExact(rng, streak, choice);
  if (mode === "sankhya") return sankhyaChallenge(rng, streak, choice || chance(rng, 0.55));
  if (mode === "drill") return drillChallenge(rng, choice);
  const roll = randInt(rng, 0, 2);
  if (roll === 0) return aksaraExact(rng, streak, choice);
  if (roll === 1) return sankhyaChallenge(rng, streak, true);
  return drillChallenge(rng, choice);
}

export function challengeIsValid(challenge: Challenge): boolean {
  if (challenge.labels.length === 0) return false;
  const correct = challenge.labels.filter((item) => item.correct);
  if (correct.length === 0) return false;
  if (challenge.kind === "exact" && correct.length !== 1) return false;
  if (challenge.kindGate === "single" && challenge.labels.length !== 1) return false;
  if (challenge.kindGate === "choice" && challenge.labels.length !== 2) return false;
  if (challenge.kind === "compare") {
    const values = challenge.labels.map((item) => item.value);
    if (values.some((value) => value === undefined)) return false;
    if (new Set(values).size !== values.length && challenge.prompt.includes("largest")) return false;
  }
  const lanes = new Set(challenge.labels.map((item) => item.lane));
  return lanes.size === challenge.labels.length;
}
