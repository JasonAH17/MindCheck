export type ValidationErrorCode =
  | "empty"
  | "too_short"
  | "gibberish"
  | "duplicate"
  | "too_long";

export type SingleAnswerValidation =
  | { valid: true }
  | { valid: false; code: ValidationErrorCode; message: string };

export type BatchValidationResult =
  | {
      valid: true;
      cleanAnswers: string[];
      detectedLanguage: "en" | "id" | "mixed" | "unknown";
      languageWarning: string | null;
    }
  | {
      valid: false;
      status: "invalid_request" | "insufficient_input" | "unsupported_language";
      error: string;
      invalidIndices?: number[];
    };

export const MIN_WORDS_PER_ANSWER = 3;
export const MIN_ALPHA_CHARS = 12;
export const MAX_ANSWER_LENGTH = 2000;

const KEYBOARD_MASH_SUBSTRINGS = [
  "qwerty",
  "qwert",
  "asdfg",
  "asdf",
  "zxcvb",
  "zxcv",
  "hjkl",
  "uiop",
  "fghj",
  "jkl;",
  "poiu",
  "lkjh",
  "mnbv",
];

const ID_WORDS = new Set([
  "saya", "aku", "tidak", "nggak", "gak", "ga", "yang", "dan", "atau", "dengan",
  "untuk", "karena", "merasa", "tidur", "makan", "lelah", "capek", "sedih", "hari",
  "sangat", "banget", "sering", "kadang", "selalu", "kurang", "lebih", "dalam",
  "biasa", "saja", "aja", "lagi", "sudah", "belum", "bisa", "sulit", "susah",
  "nafsu", "fokus", "kerja", "kuliah", "teman", "keluarga", "pikiran", "malam",
]);

const EN_WORDS = new Set([
  "the", "and", "have", "been", "feel", "feeling", "sleep", "tired", "with",
  "that", "this", "from", "about", "days", "every", "not", "very", "just",
  "more", "less", "work", "energy", "focus", "mood", "lately", "usually",
  "often", "sometimes", "never", "always", "hard", "good", "bad", "down",
  "happy", "sad", "normal", "eating", "appetite", "mind", "family", "friends",
  "hobbies", "activities", "well", "fine", "okay", "stressed", "anxious",
]);

export function countMeaningfulWords(text: string): number {
  const words = text
    .trim()
    .split(/\s+/)
    .map((w) => w.replace(/[^a-zA-Z]/g, ""))
    .filter((w) => w.length >= 2 || w.toLowerCase() === "i");
  return words.length;
}

export function detectLanguage(text: string): "en" | "id" | "mixed" | "unknown" {
  const tokens = text.toLowerCase().match(/[a-z]+/g) || [];
  if (tokens.length < 3) return "unknown";
  let idCount = 0;
  let enCount = 0;
  for (const t of tokens) {
    if (ID_WORDS.has(t)) idCount++;
    if (EN_WORDS.has(t)) enCount++;
  }
  if (idCount === 0 && enCount === 0) return "unknown";
  if (idCount > 0 && enCount > 0) {
    const ratio = Math.min(idCount, enCount) / Math.max(idCount, enCount);
    if (ratio >= 0.35) return "mixed";
  }
  return idCount > enCount ? "id" : "en";
}

function isGibberish(text: string): boolean {
  const normalized = text.toLowerCase().trim();
  const alphaOnly = normalized.replace(/[^a-z]/g, "");
  if (alphaOnly.length === 0) return true;

  // 1. Excessive repeated single characters (e.g. "aaaaaa", "zzzzzz")
  if (/(.)\1{4,}/.test(normalized)) return true;

  // 2. Repeated 2-char spam (e.g. "ababababab", "hahahahaha")
  if (/([a-z]{2})\1{4,}/.test(alphaOnly)) return true;

  // 3. Vowel ratio check (real EN/ID text typically has 25-50% vowels)
  const vowels = (alphaOnly.match(/[aeiouy]/g) || []).length;
  const vowelRatio = vowels / alphaOnly.length;
  if (vowelRatio < 0.15 || vowelRatio > 0.85) return true;

  // 4. Unique character diversity check (e.g. "a b a b a b")
  const uniqueChars = new Set(alphaOnly.split("")).size;
  if (uniqueChars < 5) return true;

  // 5. Keyboard mash detection
  const words = normalized.split(/\s+/).filter(Boolean);
  const mashWords = words.filter((w) =>
    KEYBOARD_MASH_SUBSTRINGS.some((sub) => w.includes(sub)),
  );
  if (mashWords.length > 0 && mashWords.length / words.length >= 0.34) {
    return true;
  }

  return false;
}

export function validateSingleAnswer(
  rawText: string,
  previousAnswers: string[] = [],
): SingleAnswerValidation {
  const text = rawText.trim();

  if (!text) {
    return {
      valid: false,
      code: "empty",
      message: "Please write your answer before continuing.",
    };
  }

  if (text.length > MAX_ANSWER_LENGTH) {
    return {
      valid: false,
      code: "too_long",
      message: `Please keep your response under ${MAX_ANSWER_LENGTH} characters.`,
    };
  }

  const wordCount = countMeaningfulWords(text);
  const alphaCount = (text.match(/[a-zA-Z]/g) || []).length;

  if (wordCount < MIN_WORDS_PER_ANSWER || alphaCount < MIN_ALPHA_CHARS) {
    return {
      valid: false,
      code: "too_short",
      message: `Please share a bit more detail (at least ${MIN_WORDS_PER_ANSWER} words) so the screening can be meaningful.`,
    };
  }

  if (isGibberish(text)) {
    return {
      valid: false,
      code: "gibberish",
      message: "Your response looks unclear or random. Please describe how you feel in normal words.",
    };
  }

  const normalized = text.toLowerCase().replace(/\s+/g, " ");
  const isDuplicate = previousAnswers.some(
    (prev) => prev.trim().toLowerCase().replace(/\s+/g, " ") === normalized,
  );
  if (isDuplicate) {
    return {
      valid: false,
      code: "duplicate",
      message: "This answer is identical to a previous one. Please respond specifically to the current question.",
    };
  }

  return { valid: true };
}

export function validateAllAnswers(answers: unknown): BatchValidationResult {
  if (!Array.isArray(answers) || answers.length !== 8) {
    return {
      valid: false,
      status: "invalid_request",
      error: "Exactly 8 text answers are required.",
    };
  }

  const cleanAnswers: string[] = [];
  const invalidIndices: number[] = [];

  for (let i = 0; i < answers.length; i++) {
    const raw = answers[i];
    if (typeof raw !== "string") {
      invalidIndices.push(i);
      continue;
    }
    const check = validateSingleAnswer(raw, cleanAnswers);
    if (!check.valid) {
      invalidIndices.push(i);
    } else {
      cleanAnswers.push(raw.trim().slice(0, MAX_ANSWER_LENGTH));
    }
  }

  if (invalidIndices.length > 0) {
    return {
      valid: false,
      status: "insufficient_input",
      error:
        "One or more responses are too short, repetitive, or unclear to evaluate reliably (abstention triggered).",
      invalidIndices,
    };
  }

  const combined = cleanAnswers.join(" ");
  const detectedLanguage = detectLanguage(combined);

  if (detectedLanguage === "unknown") {
    return {
      valid: false,
      status: "unsupported_language",
      error:
        "We could not recognize the language of your responses. Please answer in English (preferred) or Indonesian.",
    };
  }

  const languageWarning =
    detectedLanguage === "id" || detectedLanguage === "mixed"
      ? "Note: The current MPNet model was trained on English clinical interviews (DAIC-WOZ). Responses in Indonesian or mixed language may have lower accuracy and are flagged for domain-shift monitoring."
      : null;

  return {
    valid: true,
    cleanAnswers,
    detectedLanguage,
    languageWarning,
  };
}
