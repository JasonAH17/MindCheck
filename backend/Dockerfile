# Backend-only image for a Hugging Face Docker Space.
# model.pt is downloaded at startup from the Hub repo in MODEL_REPO
# (set HF_TOKEN as a Space secret, since the model repo is private).
FROM python:3.10-slim

RUN useradd -m -u 1000 user
USER user
ENV HOME=/home/user \
    PATH=/home/user/.local/bin:$PATH \
    HF_HUB_DISABLE_SYMLINKS_WARNING=1
WORKDIR $HOME/app

COPY --chown=user requirements.txt .
# CPU-only torch (much smaller); PyPI stays available for its dependencies
RUN pip install --no-cache-dir torch \
      --index-url https://download.pytorch.org/whl/cpu \
      --extra-index-url https://pypi.org/simple \
 && pip install --no-cache-dir -r requirements.txt

# Bake the public MPNet base model and NLTK data into the image so startup is faster
RUN python -c "from transformers import AutoTokenizer, AutoModel; m='sentence-transformers/all-mpnet-base-v2'; AutoTokenizer.from_pretrained(m); AutoModel.from_pretrained(m)" \
 && python -m nltk.downloader -q wordnet omw-1.4 stopwords

COPY --chown=user preprocessing.py app.py ./

EXPOSE 7860
CMD ["gunicorn", "-w", "1", "-b", "0.0.0.0:7860", "--timeout", "300", "app:app"]
