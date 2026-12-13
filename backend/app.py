"""
MindCheck Flask Backend — serves PHQ-8 predictions from the trained
MPNetMultiOutputRegressor model.

Endpoints:
    POST /predict   — accepts {"answers": ["...", ...]} (8 text answers)
    GET  /health    — health check
"""

import json
import os
import re
import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
from flask import Flask, request, jsonify
from flask_cors import CORS
from transformers import AutoTokenizer, AutoModel
from huggingface_hub import hf_hub_download

from preprocessing import text_for_lexical, text_for_model

# ═══════════════════════════════════════════════════════════════════════════════
# 1. CONFIG
# ═══════════════════════════════════════════════════════════════════════════════

# Weights live on the Hugging Face Hub (private repo → needs HF_TOKEN).
# A local file at MODEL_PATH, if present, is used instead (handy for dev).
MODEL_REPO = os.environ.get("MODEL_REPO", "JAH17/DAICWOZ-MPNet")
MODEL_FILE = os.environ.get("MODEL_FILE", "model.pt")
LOCAL_MODEL_PATH = os.environ.get(
    "MODEL_PATH",
    os.path.join(os.path.dirname(__file__), "..", "NOTEBOOK&MODEL", "model.pt"),
)


SCALER_FILE = os.environ.get("SCALER_FILE", "nv_scaler.json")
LOCAL_SCALER_PATH = os.environ.get(
    "SCALER_PATH",
    os.path.join(os.path.dirname(__file__), "..", "NOTEBOOK&MODEL", "nv_scaler.json"),
)


def resolve_hub_file(local_path: str, filename: str) -> str:
    if os.path.isfile(local_path):
        return local_path
    print(f"Downloading {filename} from {MODEL_REPO} ...")
    return hf_hub_download(
        repo_id=MODEL_REPO,
        filename=filename,
        token=os.environ.get("HF_TOKEN"),
    )


MODEL_PATH = resolve_hub_file(LOCAL_MODEL_PATH, MODEL_FILE)
MODEL_NAME = "sentence-transformers/all-mpnet-base-v2"
MAX_LEN = 512
HEAD_TOKENS = 256
TAIL_TOKENS = 256
NV_SIZE = 23
N_TARGETS = 8   # PHQ-8 items
N_OUTPUTS = 9   # 8 items + PHQ8_Score total
DEVICE = "cpu"  # keep on CPU for serving

PHQ_ITEM_NAMES = [
    "NoInterest",
    "Depressed",
    "Sleep",
    "Tired",
    "Appetite",
    "Failure",
    "Concentration",
    "Psychomotor",
]

# Feature order the model was trained on (ALL_EXTRA_COLS, MindCheck_v1.2.0.ipynb cell 43/96)
NV_COLUMNS = [
    "nv_laugh", "nv_sigh", "nv_cough", "nv_breath", "nv_sniff", "nv_groan",
    "nv_pause", "nv_um", "nv_uh", "nv_total", "filler_count",
    "word_count", "utterance_count", "avg_utt_len", "response_brevity",
    "neg_ratio", "pos_ratio", "sentiment_gap",
    "ttr", "fp_ratio", "hedge_ratio", "neg_affect_ratio", "negation_density",
]
NONVERBAL_TAGS = ["laugh", "sigh", "cough", "breath", "sniff", "groan", "pause", "um", "uh"]

# Word lists used to build the lexical features during training (cell 38)
TRAIN_NEGATIVE_WORDS = {"hopeless", "worthless", "empty", "tired", "sad", "lonely",
                        "fail", "useless", "burden", "numb", "anxious", "hate"}
TRAIN_POSITIVE_WORDS = {"happy", "good", "fine", "great", "better", "enjoy",
                        "love", "hope", "okay", "well", "improving"}
TRAIN_FILLER_PATTERN = re.compile(r"\b(um|uh|uhm|hmm|hm)\b")

# Word lists for the linguistic features (MindCheck_v1.2.0.ipynb cell 40)
FP_SINGULAR = {"i", "me", "my", "myself", "mine"}
FP_PLURAL = {"we", "us", "our", "ourselves", "ours"}
HEDGE_WORDS = {"maybe", "perhaps", "probably", "possibly", "might", "could",
               "sometimes", "often", "usually", "generally", "kind", "sort",
               "guess", "think", "suppose", "seem", "appear", "feel"}
NEG_AFFECT_PREFIXES = {
    "hopeless", "worthless", "empty", "tired", "sad", "lonely", "fail", "useless",
    "burden", "numb", "anxious", "hate", "depressed", "miserable", "awful", "terrible",
    "horrible", "dread", "fear", "scared", "worried", "stress", "stressed", "angry",
    "frustrat", "disappoint", "guilt", "shame", "regret", "pain", "hurt", "suffer",
    "struggle", "bad", "worse", "worst", "dark", "lost", "broken", "stuck",
    "alone", "isolat", "cry", "crying", "cried", "tear", "sob", "weep",
    "insomnia", "sleepless", "exhaust", "fatigue", "weak", "pointless", "meaningless",
}
NEGATION_WORDS = {"not", "no", "never", "nothing", "nobody", "nowhere",
                  "neither", "nor", "without", "hardly", "barely", "scarcely"}

# Wider lists, only used for the words shown back to the user in the UI
NEGATIVE_WORDS = {
    "hopeless", "worthless", "empty", "tired", "sad", "lonely",
    "fail", "useless", "burden", "numb", "anxious", "hate",
    "depressed", "miserable", "terrible", "awful", "horrible",
    "struggling", "suffering", "pain", "hurt", "crying",
    "helpless", "frustrated", "angry", "guilty", "ashamed",
    "exhausted", "overwhelmed", "stressed", "worried", "afraid",
}

POSITIVE_WORDS = {
    "happy", "good", "fine", "great", "better", "enjoy",
    "love", "hope", "okay", "well", "improving", "grateful",
    "excited", "motivated", "confident", "peaceful", "calm",
    "cheerful", "satisfied", "content", "wonderful", "amazing",
}

FILLER_PATTERN = re.compile(r"\b(um|uh|uhm|hmm|hm|erm|er|ah|like|you know)\b", re.I)


# ═══════════════════════════════════════════════════════════════════════════════
# 2. MODEL DEFINITION  (must match the notebook exactly)
# ═══════════════════════════════════════════════════════════════════════════════

class MPNetMultiOutputRegressor(nn.Module):
    """
    MPNet encoder + attention pooling + MLP head (matches
    `MultiOutputTransformer` in MindCheck_v1.2.0.ipynb cell 167, which
    produced model.pt v2.0.0).

    Architecture:
        Encoder   → last_hidden_state            (B, L, 768)
        Pooling   → softmax(token_attn(h)) · h   (B, 768)   attention pooling
        Concat    → [pooled, nv]                 (B, 768 + NV_SIZE)
        Head      → Linear 512 → LayerNorm → GELU → Dropout
                    → Linear 256 → LayerNorm → GELU → Dropout
                    → Linear N_OUTPUTS
    Outputs: PHQ8_1..PHQ8_8 (0-3 each) + PHQ8_Score (0-24).
    """

    def __init__(self, model_name=MODEL_NAME, nv_size=NV_SIZE,
                 n_outputs=N_OUTPUTS, dropout=0.1):
        super().__init__()
        self.encoder = AutoModel.from_pretrained(model_name)
        hidden = self.encoder.config.hidden_size  # 768
        self.dropout = nn.Dropout(dropout)
        self.token_attn = nn.Linear(hidden, 1)
        self.head = nn.Sequential(
            nn.Linear(hidden + nv_size, 512),
            nn.LayerNorm(512),
            nn.GELU(),
            nn.Dropout(dropout),
            nn.Linear(512, 256),
            nn.LayerNorm(256),
            nn.GELU(),
            nn.Dropout(dropout / 2),
            nn.Linear(256, n_outputs),
        )

    def forward(self, input_ids, attention_mask, nv_features):
        out = self.encoder(input_ids=input_ids, attention_mask=attention_mask)
        hidden = out.last_hidden_state                              # (B, L, H)
        scores = self.token_attn(hidden).squeeze(-1)                # (B, L)
        scores = scores.masked_fill(attention_mask == 0, -1e9)
        weights = torch.softmax(scores, dim=1).unsqueeze(-1)        # (B, L, 1)
        pooled = self.dropout((hidden * weights).sum(dim=1))        # (B, H)
        x = torch.cat([pooled, nv_features], dim=-1)
        return self.head(x)  # (B, N_OUTPUTS)


# ═══════════════════════════════════════════════════════════════════════════════
# 3. TOKENIZATION (Head-Tail truncation — matches notebook)
# ═══════════════════════════════════════════════════════════════════════════════

def tokenize_head_tail(text, tokenizer, max_len=MAX_LEN,
                       head=HEAD_TOKENS, tail=TAIL_TOKENS):
    """Tokenize with head-tail truncation strategy."""
    ids = tokenizer(
        text,
        add_special_tokens=False,
        return_attention_mask=False,
        return_token_type_ids=False,
    )["input_ids"]

    bos = tokenizer.cls_token_id or tokenizer.bos_token_id
    eos = tokenizer.sep_token_id or tokenizer.eos_token_id
    inner = max_len - 2

    if len(ids) > inner:
        h = min(head, inner // 2)
        t = inner - h
        ids = ids[:h] + ids[-t:]

    ids = [bos] + ids + [eos]
    pad = max_len - len(ids)
    mask = [1] * len(ids) + [0] * pad
    ids = ids + [tokenizer.pad_token_id] * pad

    return ids, mask


# ═══════════════════════════════════════════════════════════════════════════════
# 4. NV FEATURE EXTRACTION (adapted for chatbot text — no audio)
# ═══════════════════════════════════════════════════════════════════════════════

def extract_nv_features(answers: list[str]) -> np.ndarray:
    """
    Build the 23 raw extra features exactly as the notebook did, treating each
    answer as one participant utterance:

        nv_* / nv_total  count of <tag> markers (cell 24; typed text has none)
        filler_count     um|uh|uhm|hmm|hm in the raw text (cell 24)
        word_count       words in the joined transcript (cell 24)
        utterance_count  number of non-empty answers (cell 24)
        avg_utt_len      word_count / (utterance_count + 1)   (cell 37)
        response_brevity utterance_count < 50                 (cell 37)
        neg/pos_ratio,   on the cleaned + lemmatized text      (cells 33, 38)
        sentiment_gap
        ttr, fp_ratio,   on the raw lowercased text            (cell 40)
        hedge_ratio, neg_affect_ratio, negation_density
    """
    utterances = [str(a) for a in answers if str(a).strip()]
    raw = " ".join(utterances)

    nv = {f"nv_{t}": 0 for t in NONVERBAL_TAGS}
    nv_total = 0
    for utt in utterances:
        for tag in re.findall(r"<([^>]+)>", utt.lower()):
            tag_clean = (tag.strip().split() or [""])[0]
            for known in NONVERBAL_TAGS:
                if known in tag_clean:
                    nv[f"nv_{known}"] += 1
                    nv_total += 1
                    break

    word_count = len(raw.split())
    utterance_count = len(utterances)

    lex_words = set(text_for_lexical(raw).split())
    neg = len(lex_words & TRAIN_NEGATIVE_WORDS)
    pos = len(lex_words & TRAIN_POSITIVE_WORDS)
    total = len(lex_words) + 1

    tokens = raw.lower().split()
    n_tok = len(tokens)
    fp_sing = sum(1 for t in tokens if t in FP_SINGULAR)
    fp_plur = sum(1 for t in tokens if t in FP_PLURAL)

    feats = {
        **nv,
        "nv_total": nv_total,
        "filler_count": len(TRAIN_FILLER_PATTERN.findall(raw.lower())),
        "word_count": word_count,
        "utterance_count": utterance_count,
        "avg_utt_len": word_count / (utterance_count + 1),
        "response_brevity": int(utterance_count < 50),
        "neg_ratio": neg / total,
        "pos_ratio": pos / total,
        "sentiment_gap": (neg - pos) / total,
        "ttr": len(set(tokens)) / n_tok if n_tok else 0.0,
        "fp_ratio": fp_sing / (fp_sing + fp_plur + 1) if n_tok else 0.0,
        "hedge_ratio": sum(1 for t in tokens if t in HEDGE_WORDS) / n_tok if n_tok else 0.0,
        "neg_affect_ratio": (sum(1 for t in tokens
                                 if any(t.startswith(n) for n in NEG_AFFECT_PREFIXES)) / n_tok
                             if n_tok else 0.0),
        "negation_density": sum(1 for t in tokens if t in NEGATION_WORDS) / n_tok if n_tok else 0.0,
    }
    return np.array([feats[c] for c in NV_COLUMNS], dtype=np.float32)


def load_nv_scaler():
    """
    StandardScaler stats from training (extra_scaler in the notebook),
    exported to nv_scaler.json as {"columns": [...], "mean": [...], "scale": [...]}.
    Without it, every feature is set to 0, i.e. the training mean.
    """
    try:
        path = resolve_hub_file(LOCAL_SCALER_PATH, SCALER_FILE)
    except Exception as e:  # file not uploaded yet
        print(f"WARNING: {SCALER_FILE} not available ({type(e).__name__}); "
              "NV features fall back to the training mean.")
        return None
    with open(path, encoding="utf-8") as f:
        stats = json.load(f)
    if stats.get("columns") != NV_COLUMNS:
        raise ValueError(f"{SCALER_FILE} columns do not match NV_COLUMNS")
    mean = np.asarray(stats["mean"], dtype=np.float32)
    scale = np.asarray(stats["scale"], dtype=np.float32)
    scale[scale == 0] = 1.0  # StandardScaler does the same for constant columns
    print(f"Loaded NV scaler from {path}")
    return mean, scale


def scale_nv_features(raw: np.ndarray) -> np.ndarray:
    if NV_SCALER is None:
        return np.zeros_like(raw)
    mean, scale = NV_SCALER
    return (raw - mean) / scale


def severity_category(score: float) -> dict:
    """Return severity category info based on PHQ-8 total score."""
    score = round(score)
    if score <= 4:
        return {"label": "Minimal", "color": "green", "description": "Minimal symptoms. No specific treatment is typically needed."}
    elif score <= 9:
        return {"label": "Mild", "color": "amber", "description": "Mild symptoms. Watchful waiting and a follow-up screening are recommended."}
    elif score <= 14:
        return {"label": "Moderate", "color": "orange", "description": "Moderate symptoms. Consultation with a mental health professional is recommended."}
    elif score <= 19:
        return {"label": "Moderately Severe", "color": "red-orange", "description": "Moderately severe symptoms. Active treatment with therapy or medical care is recommended."}
    else:
        return {"label": "Severe", "color": "red", "description": "Severe symptoms. Immediate support and referral to a mental health specialist are strongly advised."}


# ═══════════════════════════════════════════════════════════════════════════════
# 5. LOAD MODEL & TOKENIZER
# ═══════════════════════════════════════════════════════════════════════════════

print(f"Loading tokenizer: {MODEL_NAME}")
tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)

print(f"Building model architecture...")
model = MPNetMultiOutputRegressor(
    model_name=MODEL_NAME,
    nv_size=NV_SIZE,
    n_outputs=N_OUTPUTS,
    dropout=0.0,  # no dropout at inference
)

print(f"Loading weights from: {MODEL_PATH}")
state_dict = torch.load(MODEL_PATH, map_location=DEVICE, weights_only=True)
model.load_state_dict(state_dict)
model.eval()
model.to(DEVICE)
print("✅ Model loaded successfully!")

NV_SCALER = load_nv_scaler()

# ═══════════════════════════════════════════════════════════════════════════════
# 5B. LAYER 3: LOCAL MPNET SEMANTIC RELEVANCE (OUT-OF-TOPIC DETECTION)
# ═══════════════════════════════════════════════════════════════════════════════

RELEVANCE_ANCHORS = [
    "interest pleasure hobbies daily activities enjoyment boredom motivation hobi aktivitas minat bosan",
    "mood feeling down depressed hopeless sad happy calm emotional mental health perasaan sedih senang murung stres",
    "sleep insomnia trouble falling asleep staying asleep waking up nightmares rest tidur begadang mimpi buruk istirahat",
    "energy level tired exhausted fatigue drained physical stamina active lelah capek energi lemas tenaga",
    "eating habits appetite hungry overeating skipping meals food weight makan nafsu makan lapar kenyang diet",
    "feeling about myself self-worth failure guilt proud confident family percaya diri gagal kecewa keluarga bersalah",
    "focus concentration attention mind wandering reading studying work fokus konsentrasi pikiran belajar kerja bingung",
    "moving speaking slowly restless fidgeting psychomotor calm behavior gelisah tenang lambat bicara gerak cemas",
    "personal feelings emotions stress anxiety wellbeing daily life mental state kondisi mental suasana hati keseharian",
]

OFF_TOPIC_ITEM_THRESHOLD = 0.22
OFF_TOPIC_AVG_THRESHOLD = 0.26
OFF_TOPIC_MAX_BAD_ITEMS = 3


def _mean_pool_embed(texts: list[str]) -> torch.Tensor:
    batch = tokenizer(
        texts,
        padding=True,
        truncation=True,
        max_length=128,
        return_tensors="pt",
    )
    batch = {k: v.to(DEVICE) for k, v in batch.items()}
    with torch.no_grad():
        out = model.encoder(**batch).last_hidden_state
        mask = batch["attention_mask"].unsqueeze(-1).float()
        pooled = (out * mask).sum(dim=1) / mask.sum(dim=1).clamp(min=1e-9)
        return F.normalize(pooled, p=2, dim=-1)


ANCHOR_EMBEDDINGS = _mean_pool_embed(RELEVANCE_ANCHORS)


def check_semantic_relevance(answers: list[str]) -> dict:
    """Compare each answer against PHQ-8 mental-health anchors using local MPNet."""
    ans_emb = _mean_pool_embed(answers)  # (N, 768)
    sim_matrix = ans_emb @ ANCHOR_EMBEDDINGS.T  # (N, 9)
    max_sims = sim_matrix.max(dim=1).values.cpu().tolist()
    scores = [round(float(s), 3) for s in max_sims]
    avg_rel = round(sum(scores) / max(len(scores), 1), 3)
    off_topic_indices = [i for i, s in enumerate(scores) if s < OFF_TOPIC_ITEM_THRESHOLD]
    is_off_topic = (avg_rel < OFF_TOPIC_AVG_THRESHOLD) or (len(off_topic_indices) >= OFF_TOPIC_MAX_BAD_ITEMS)
    return {
        "is_off_topic": is_off_topic,
        "avg_relevance": avg_rel,
        "relevance_scores": scores,
        "off_topic_indices": off_topic_indices,
    }


# ═══════════════════════════════════════════════════════════════════════════════
# 6. FLASK APP
# ═══════════════════════════════════════════════════════════════════════════════

app = Flask(__name__)
CORS(app)


@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ok",
        "model": MODEL_NAME,
        "targets": N_TARGETS,
        "nv_scaler": "loaded" if NV_SCALER is not None else "missing (training-mean fallback)",
    })


@app.route("/predict", methods=["POST"])
def predict():
    """
    Predict PHQ-8 scores from 8 interview answers.

    Request body:
        {"answers": ["answer1", "answer2", ..., "answer8"]}

    Response:
        {
            "scores": [0-3, ...],       # 8 per-item scores
            "total_score": 0-24,         # sum of items
            "severity": {...},           # category info
            "filler_count": int,
            "negative_words": [str, ...],
            "positive_words": [str, ...],
            "item_names": [str, ...]
        }
    """
    data = request.get_json(force=True)
    answers = data.get("answers", [])

    if not isinstance(answers, list) or len(answers) != 8:
        return jsonify({"status": "invalid_request", "error": "Exactly 8 answers required"}), 400

    clean_answers = []
    for a in answers:
        if not isinstance(a, str) or not a.strip():
            return jsonify({"status": "insufficient_input", "error": "All 8 answers must be non-empty text."}), 422
        text = a.strip()[:2000]
        alpha_only = re.sub(r"[^a-zA-Z]", "", text)
        words = [w for w in re.findall(r"[a-zA-Z]+", text) if len(w) >= 2 or w.lower() == "i"]
        if len(words) < 3 or len(alpha_only) < 12:
            return jsonify({
                "status": "insufficient_input",
                "error": "Each answer must contain at least 3 meaningful words (abstention triggered).",
            }), 422
        clean_answers.append(text)
    answers = clean_answers

    # Layer 3: Local MPNet semantic relevance check (out-of-topic abstention)
    relevance = check_semantic_relevance(answers)
    if relevance["is_off_topic"]:
        return jsonify({
            "status": "off_topic",
            "error": (
                "Your responses do not seem to relate to the mental health screening questions "
                "(semantic relevance check failed). Please answer based on your mood, sleep, energy, and daily life."
            ),
            "off_topic_indices": relevance["off_topic_indices"],
            "relevance_scores": relevance["relevance_scores"],
            "avg_relevance": relevance["avg_relevance"],
        }), 422

    # Combine all answers into one transcript (DAIC-WOZ style)
    transcript = " ".join(answers)

    # Tokenize the cleaned + lemmatized text, like `text_bert` in training
    ids, mask = tokenize_head_tail(text_for_model(transcript), tokenizer)
    input_ids = torch.tensor([ids], dtype=torch.long, device=DEVICE)
    attention_mask = torch.tensor([mask], dtype=torch.long, device=DEVICE)

    # Extract NV features
    nv = scale_nv_features(extract_nv_features(answers))
    nv_tensor = torch.from_numpy(nv).unsqueeze(0).to(DEVICE)

    # Inference
    with torch.no_grad():
        preds = model(input_ids, attention_mask, nv_tensor)  # (1, 9)

    # Post-process
    scores_raw = preds[0, :N_TARGETS].cpu().numpy()  # ignore 9th (total) head
    scores_clipped = np.clip(scores_raw, 0, 3).tolist()
    scores_rounded = [round(s, 2) for s in scores_clipped]
    total_score = round(sum(scores_rounded), 2)
    severity = severity_category(total_score)

    # Detect filler and sentiment words in the transcript
    words_lower = set(transcript.lower().split())
    detected_neg = sorted(words_lower & NEGATIVE_WORDS)
    detected_pos = sorted(words_lower & POSITIVE_WORDS)
    filler_count = len(FILLER_PATTERN.findall(transcript))

    return jsonify({
        "scores": scores_rounded,
        "total_score": total_score,
        "severity": severity,
        "filler_count": filler_count,
        "negative_words": detected_neg,
        "positive_words": detected_pos,
        "item_names": PHQ_ITEM_NAMES,
        "nv_scaler_loaded": NV_SCALER is not None,
        "semantic_relevance": {
            "avg_relevance": relevance["avg_relevance"],
            "scores": relevance["relevance_scores"],
        },
    })


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8000, debug=False)
