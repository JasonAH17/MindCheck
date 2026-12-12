---
title: MindCheck API
emoji: 🧠
colorFrom: indigo
colorTo: purple
sdk: docker
app_port: 7860
pinned: false
---

# MindCheck API

Flask backend for MindCheck. Loads `model.pt` from the Hub repo set in
`MODEL_REPO` (default `JAH17/DAICWOZ-MPNet`).

- `GET /health`
- `POST /predict` with `{"answers": ["...", ... 8 answers]}`

Space settings → Variables and secrets: `HF_TOKEN` (secret, read access to the model repo).
