"""
app.py — MindEase Flask ML Service
Serves the trained disorder prediction model on port 5001.
Node.js backend calls this internally.
"""

import os
import json
import pickle
import re
from pathlib import Path

from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)  # only needed if calling directly from browser during dev

BASE_DIR   = Path(__file__).parent
MODELS_DIR = BASE_DIR / 'models'

# ── Load model at startup ────────────────────────────────────────────────────
sklearn_pipeline = None
label_encoder    = None
bert_model       = None
bert_tokenizer   = None
classes          = []

def load_models():
    global sklearn_pipeline, label_encoder, bert_model, bert_tokenizer, classes

    # Load classes list
    classes_path = MODELS_DIR / 'classes.json'
    if classes_path.exists():
        with open(classes_path) as f:
            classes = json.load(f)

    # Determine which model to use
    best_model_path = MODELS_DIR / 'best_model.txt'
    model_type = 'sklearn'
    if best_model_path.exists():
        model_type = best_model_path.read_text().strip()

    # Try loading sklearn model
    sklearn_path = MODELS_DIR / 'sklearn_model.pkl'
    encoder_path = MODELS_DIR / 'label_encoder.pkl'
    if sklearn_path.exists() and encoder_path.exists():
        with open(sklearn_path, 'rb') as f:
            sklearn_pipeline = pickle.load(f)
        with open(encoder_path, 'rb') as f:
            label_encoder = pickle.load(f)
        print(f"✅ Loaded sklearn model ({len(classes)} classes)")

    # Try loading BERT model if it was trained
    bert_dir = MODELS_DIR / 'bert_model'
    if model_type == 'bert' and bert_dir.exists():
        try:
            import torch
            from transformers import DistilBertTokenizerFast, DistilBertForSequenceClassification
            bert_tokenizer = DistilBertTokenizerFast.from_pretrained(str(bert_dir))
            bert_model = DistilBertForSequenceClassification.from_pretrained(str(bert_dir))
            bert_model.eval()
            with open(MODELS_DIR / 'bert_label_encoder.pkl', 'rb') as f:
                label_encoder = pickle.load(f)
            print("✅ Loaded BERT model")
        except Exception as e:
            print(f"⚠️  Could not load BERT, falling back to sklearn: {e}")

    if sklearn_pipeline is None and bert_model is None:
        print("⚠️  No trained model found. Run: python train.py")

load_models()

# ── Text cleaning (same as train.py) ─────────────────────────────────────────
def clean_text(text: str) -> str:
    if not isinstance(text, str):
        return ''
    text = text.lower()
    text = re.sub(r'http\S+|www\S+', '', text)
    text = re.sub(r'[^a-z\s\']', ' ', text)
    text = re.sub(r'\s+', ' ', text).strip()
    return text

# ── Inference ─────────────────────────────────────────────────────────────────
def predict_sklearn(text: str):
    cleaned = clean_text(text)
    proba = sklearn_pipeline.predict_proba([cleaned])[0]
    top_idx = proba.argmax()
    disorder = label_encoder.classes_[top_idx]
    confidence = float(proba[top_idx])
    # Top 3 predictions
    top3_idx = proba.argsort()[-3:][::-1]
    top3 = [
        {'disorder': label_encoder.classes_[i], 'confidence': float(proba[i])}
        for i in top3_idx
    ]
    return disorder, confidence, top3

def predict_bert(text: str):
    import torch
    cleaned = clean_text(text)
    inputs = bert_tokenizer(cleaned, return_tensors='pt', truncation=True, max_length=256, padding=True)
    with torch.no_grad():
        outputs = bert_model(**inputs)
    proba = torch.softmax(outputs.logits, dim=1)[0].numpy()
    top_idx = int(proba.argmax())
    disorder = label_encoder.classes_[top_idx]
    confidence = float(proba[top_idx])
    top3_idx = proba.argsort()[-3:][::-1]
    top3 = [
        {'disorder': label_encoder.classes_[i], 'confidence': float(proba[i])}
        for i in top3_idx
    ]
    return disorder, confidence, top3

# ── Routes ───────────────────────────────────────────────────────────────────
@app.route('/health', methods=['GET'])
def health():
    return jsonify({
        'status': 'ok',
        'sklearn_loaded': sklearn_pipeline is not None,
        'bert_loaded': bert_model is not None,
        'classes': classes,
    })

@app.route('/predict', methods=['POST'])
def predict():
    data = request.get_json()
    text = data.get('text', '')

    if not text or len(text.strip()) < 5:
        return jsonify({'error': 'Text too short'}), 400

    try:
        if bert_model is not None:
            disorder, confidence, top3 = predict_bert(text)
            model_used = 'bert'
        elif sklearn_pipeline is not None:
            disorder, confidence, top3 = predict_sklearn(text)
            model_used = 'sklearn'
        else:
            return jsonify({'error': 'No model loaded. Run python train.py first.'}), 503

        return jsonify({
            'disorder': disorder,
            'confidence': round(confidence, 4),
            'top3': top3,
            'model': model_used,
            'explanation': f"Based on language patterns, this text shows characteristics associated with {disorder}.",
        })

    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/classes', methods=['GET'])
def get_classes():
    return jsonify({'classes': classes})

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5001))
    print(f"🚀 ML Service running on port {port}")
    app.run(host='0.0.0.0', port=port, debug=False)
