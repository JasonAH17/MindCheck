"""
Text preprocessing copied from DAIC_WOZ_REG.ipynb so inference sees the same
inputs the model was trained on.

- text_for_model():   cell 96 clean_text_transformer + cell 98 lemmatize_text
                      (this is `text_bert`, the MPNet input)
- text_for_lexical(): cell 33 clean_text (this is `text_clean`, used for the
                      neg/pos lexical features)
"""

import re

import nltk
from nltk.corpus import stopwords
from nltk.stem import WordNetLemmatizer


def _ensure_nltk_data():
    for path, pkg in (("corpora/wordnet", "wordnet"),
                      ("corpora/omw-1.4", "omw-1.4"),
                      ("corpora/stopwords", "stopwords")):
        try:
            nltk.data.find(path)
        except LookupError:
            nltk.download(pkg, quiet=True)


_ensure_nltk_data()

# cell 28 (generated from the notebook, do not edit by hand)
SLANG_DICT = {   'gonna': 'going to',
    'wanna': 'want to',
    'gotta': 'got to',
    'kinda': 'kind of',
    'sorta': 'sort of',
    'lotta': 'a lot of',
    'hafta': 'have to',
    'dunno': 'do not know',
    "ain't": 'is not',
    'cannot': 'can not',
    "wouldn't": 'would not',
    "couldn't": 'could not',
    "shouldn't": 'should not',
    "didn't": 'did not',
    "doesn't": 'does not',
    "don't": 'do not',
    "wasn't": 'was not',
    "weren't": 'were not',
    "haven't": 'have not',
    "hasn't": 'has not',
    "hadn't": 'had not',
    "won't": 'will not',
    "i'm": 'i am',
    "i've": 'i have',
    "i'll": 'i will',
    "i'd": 'i would',
    "it's": 'it is',
    "that's": 'that is',
    "there's": 'there is',
    "they're": 'they are',
    "they've": 'they have',
    "we're": 'we are',
    "we've": 'we have',
    "you're": 'you are',
    "you've": 'you have',
    "he's": 'he is',
    "she's": 'she is',
    "it'd": 'it would',
    "it'll": 'it will',
    "that'd": 'that would',
    "that'll": 'that will',
    "who's": 'who is',
    "who'd": 'who would',
    "who'll": 'who will',
    "what's": 'what is',
    "what'd": 'what did',
    "what'll": 'what will',
    "where's": 'where is',
    "when's": 'when is',
    "how's": 'how is',
    "how'd": 'how did',
    "why's": 'why is',
    "you'd": 'you would',
    "you'll": 'you will',
    "we'd": 'we would',
    "we'll": 'we will',
    "he'd": 'he would',
    "he'll": 'he will',
    "she'd": 'she would',
    "she'll": 'she will',
    "they'd": 'they would',
    "they'll": 'they will',
    "let's": 'let us',
    "there'd": 'there would',
    "there'll": 'there will',
    "here's": 'here is',
    "could've": 'could have',
    "would've": 'would have',
    "should've": 'should have',
    "might've": 'might have',
    "must've": 'must have',
    "i'm not": 'i am not',
    "aren't": 'are not',
    "needn't": 'need not',
    "mightn't": 'might not',
    "mustn't": 'must not',
    "daren't": 'dare not',
    'tryna': 'trying to',
    'finna': 'fixing to',
    'lemme': 'let me',
    'gimme': 'give me',
    'gotcha': 'got you',
    'getcha': 'get you',
    'betcha': 'bet you',
    'whatcha': 'what are you',
    'watcha': 'what are you',
    'ya': 'you',
    'yep': 'yes',
    'yup': 'yes',
    'nope': 'no',
    'nah': 'no',
    'yeah': 'yes',
    'yea': 'yes',
    'cause': 'because',
    "'cause": 'because',
    'cuz': 'because',
    'cos': 'because',
    "'bout": 'about',
    'bout': 'about',
    "'til": 'until',
    'til': 'until',
    'em': 'them',
    "'em": 'them',
    "an'": 'and',
    "n'": 'and',
    "o'": 'of',
    'ma': 'my',
    'oughta': 'ought to',
    'useta': 'used to',
    'supposta': 'supposed to',
    'sposta': 'supposed to',
    'woulda': 'would have',
    'coulda': 'could have',
    'shoulda': 'should have',
    'mighta': 'might have',
    'musta': 'must have',
    "y'know": 'you know',
    'ya know': 'you know',
    "y'all": 'you all',
    "c'mon": 'come on',
    "c'mere": 'come here',
    "somethin'": 'something',
    "nothin'": 'nothing',
    "everythin'": 'everything',
    "anythin'": 'anything',
    'somethin': 'something',
    'nothin': 'nothing',
    'everythin': 'everything',
    'anythin': 'anything',
    "doin'": 'doing',
    "goin'": 'going',
    "feelin'": 'feeling',
    "thinkin'": 'thinking',
    "talkin'": 'talking',
    "havin'": 'having',
    "bein'": 'being',
    "gettin'": 'getting',
    "puttin'": 'putting',
    "tryin'": 'trying',
    "comin'": 'coming',
    "workin'": 'working',
    "sleepin'": 'sleeping',
    "eatin'": 'eating',
    "drinkin'": 'drinking',
    "livin'": 'living',
    "lookin'": 'looking',
    "runnin'": 'running',
    "walkin'": 'walking',
    'prolly': 'probably',
    'prob': 'probably',
    'probs': 'probably',
    'def': 'definitely',
    'defo': 'definitely',
    'rly': 'really',
    'rlly': 'really',
    'tbh': 'to be honest',
    'idk': 'i do not know',
    'idc': 'i do not care',
    'imo': 'in my opinion',
    'imho': 'in my honest opinion',
    'lol': 'laughing',
    'haha': 'laughing',
    'hm': 'hmm',
    'uh-huh': 'yes',
    'mm-hmm': 'yes',
    'uh': '',
    'um': '',
    'uh huh': 'yes'}

_SLANG_PATTERN = re.compile(
    r"\b(" + "|".join(map(re.escape, SLANG_DICT.keys())) + r")\b",
    re.IGNORECASE,
)

lemmatizer = WordNetLemmatizer()
NLTK_STOPWORDS = set(stopwords.words("english"))

# cell 31
FILLER_WORDS = {"uh", "um", "uhm", "hmm", "hm", "like", "okay", "ok", "yeah", "yep"}
STOP_WORDS = NLTK_STOPWORDS | FILLER_WORDS

# cell 98
KEEP_WORDS = {
    "not", "no", "never", "nothing", "nobody", "nowhere",
    "nor", "neither", "cannot", "without", "hardly", "barely",
    "feeling", "felt", "feel", "sad", "tired", "empty", "hopeless",
    "worthless", "alone", "crying", "sleeping", "eating",
}


def normalize_slang(text: str) -> str:  # cell 32
    return _SLANG_PATTERN.sub(lambda m: SLANG_DICT.get(m.group().lower(), m.group()), text)


def _basic_clean(text: str) -> str:
    text = str(text).lower()
    text = re.sub(r"<[^>]+>", " ", text)
    text = re.sub(r"\[.*?\]", " ", text)
    text = re.sub(r"\(.*?\)", " ", text)
    text = re.sub(r"scrubbed_entry", " ", text)
    text = normalize_slang(text)
    text = re.sub(r"[^a-z0-9\s']", " ", text)
    text = re.sub(r"(?<![a-z])'|'(?![a-z])", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def text_for_model(text: str) -> str:
    """cell 96 clean_text_transformer + cell 98 lemmatize_text."""
    out = []
    for token in _basic_clean(text).split():
        if token in KEEP_WORDS:
            out.append(token)
        elif token not in NLTK_STOPWORDS:
            out.append(lemmatizer.lemmatize(token))
    return " ".join(out)


def text_for_lexical(text: str) -> str:
    """cell 33 clean_text (stopwords removed, lemmatized)."""
    tokens = [t for t in _basic_clean(text).split() if t not in STOP_WORDS and len(t) > 1]
    return " ".join(lemmatizer.lemmatize(t) for t in tokens)
