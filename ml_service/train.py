"""
train.py — MindEase Disorder Prediction Model Training Pipeline

WHAT THIS DOES:
  1. Loads labelledisordersdata.csv (columns: text, label)
  2. Cleans and preprocesses text
  3. Trains TWO models:
     a. TF-IDF + Logistic Regression (fast, CPU-only, ~seconds)
     b. Fine-tuned BERT (accurate, GPU recommended, ~minutes)
  4. Evaluates both on a held-out test set
  5. Saves the best model to ml_service/models/

RUN:
  python train.py                    # trains sklearn model (default, fast)
  python train.py --model bert       # trains BERT (needs GPU for reasonable speed)
  python train.py --model both       # trains and compares both

YOUR DATA FORMAT EXPECTED:
  labelledisordersdata.csv:
    text,label
    "I feel hopeless and can't sleep...",Depression
    "I keep washing my hands...",OCD
    ...
"""

import os
import sys
import argparse
import pickle
import json
import re
import warnings
warnings.filterwarnings('ignore')

import numpy as np

# Guard against numpy 2.x binary incompatibility with older pandas
if int(np.__version__.split('.')[0]) >= 2:
    print("⚠️  numpy 2.x detected. If you see pandas errors, run:")
    print("   pip3 install 'numpy<2.0' --force-reinstall")
    print()

import pandas as pd
from pathlib import Path

from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.metrics import classification_report, accuracy_score, confusion_matrix

# ── Paths ────────────────────────────────────────────────────────────────────
BASE_DIR   = Path(__file__).parent
DATA_DIR   = BASE_DIR / 'data'
MODELS_DIR = BASE_DIR / 'models'
MODELS_DIR.mkdir(exist_ok=True)

CSV_PATH  = DATA_DIR / 'labelledisordersdata.csv'
JSON_PATH = DATA_DIR / 'botconvosdata.json'

# ── 1. TEXT PREPROCESSING ────────────────────────────────────────────────────
def clean_text(text: str) -> str:
    """Basic NLP preprocessing for mental health text."""
    if not isinstance(text, str):
        return ''
    text = text.lower()
    text = re.sub(r'http\S+|www\S+', '', text)       # remove URLs
    text = re.sub(r'[^a-z\s\']', ' ', text)           # keep letters + apostrophes
    text = re.sub(r'\s+', ' ', text).strip()           # collapse whitespace
    return text

def load_and_clean_data(csv_path: Path):
    """Load CSV, auto-detect columns, clean text, drop empties."""
    print(f"\n📂 Loading data from: {csv_path}")

    # Peek at column names first (no full load)
    df_peek = pd.read_csv(csv_path, nrows=5, low_memory=False)
    print(f"   Columns: {list(df_peek.columns)}")

    # Auto-detect text and label columns
    # Handles: statement/status (your data), text/label, sentence/disorder, etc.
    text_col  = None
    label_col = None
    for col in df_peek.columns:
        cl = col.lower().strip()
        if cl in ('text', 'sentence', 'post', 'content', 'message', 'statement'):
            text_col = col
        if cl in ('label', 'disorder', 'class', 'category', 'diagnosis',
                  'condition', 'status', 'target', 'y', 'tag'):
            label_col = col

    # Fallback: skip Unnamed index columns, pick next two
    non_index = [c for c in df_peek.columns if 'unnamed' not in c.lower()]
    if text_col is None:
        text_col = non_index[0] if non_index else df_peek.columns[0]
    if label_col is None:
        label_col = non_index[1] if len(non_index) > 1 else df_peek.columns[1]

    print(f"   ✅ text='{text_col}'  label='{label_col}'")

    # Load only the two columns we need (saves ~60% RAM on 53k rows)
    df = pd.read_csv(csv_path, usecols=[text_col, label_col], low_memory=False)
    print(f"   Raw shape: {df.shape}")
    df.columns = ['text', 'label']

    # Clean up
    df.dropna(inplace=True)
    df['text']  = df['text'].astype(str)
    df['label'] = df['label'].astype(str)
    df = df[df['text'].str.strip() != '']
    df = df[df['label'].str.strip() != '']

    print("   Cleaning text...")
    df['text'] = df['text'].apply(clean_text)
    df = df[df['text'].str.len() > 10]

    print(f"   Clean shape: {df.shape}")
    print(f"\n📊 Label distribution:")
    counts = df['label'].value_counts()
    for label, count in counts.items():
        print(f"   {label:<35} {count:>6}")

    return df


# ── 2. SKLEARN MODEL (TF-IDF + Logistic Regression) ─────────────────────────
def train_sklearn_model(df: pd.DataFrame):
    """
    Fast, interpretable baseline.
    TF-IDF vectorizer + Logistic Regression pipeline.
    Trains in seconds even on 53k rows.
    """
    print("\n\n🤖 Training TF-IDF + Logistic Regression model...")

    X = df['text'].values
    y = df['label'].values

    # Encode labels to integers
    le = LabelEncoder()
    y_enc = le.fit_transform(y)

    X_train, X_test, y_train, y_test = train_test_split(
        X, y_enc, test_size=0.2, random_state=42, stratify=y_enc
    )
    print(f"   Train: {len(X_train)} | Test: {len(X_test)}")
    print(f"   Classes: {list(le.classes_)}")

    # Pipeline: vectorize → classify
    pipeline = Pipeline([
        ('tfidf', TfidfVectorizer(
            max_features=30000,
            ngram_range=(1, 2),    # unigrams + bigrams
            sublinear_tf=True,     # log-scale TF
            min_df=2,              # ignore very rare terms
            strip_accents='unicode',
        )),
        ('clf', LogisticRegression(
            max_iter=1000,
            C=1.0,
            class_weight='balanced',  # handle class imbalance
            solver='lbfgs',
            multi_class='multinomial',
        )),
    ])

    pipeline.fit(X_train, y_train)

    # Evaluate
    y_pred = pipeline.predict(X_test)
    acc = accuracy_score(y_test, y_pred)
    print(f"\n✅ Test Accuracy: {acc:.4f} ({acc*100:.1f}%)")
    print("\n📋 Classification Report:")
    print(classification_report(y_test, y_pred, target_names=le.classes_))

    # Save model + label encoder
    model_path = MODELS_DIR / 'sklearn_model.pkl'
    encoder_path = MODELS_DIR / 'label_encoder.pkl'
    with open(model_path, 'wb') as f:
        pickle.dump(pipeline, f)
    with open(encoder_path, 'wb') as f:
        pickle.dump(le, f)

    # Save class list as JSON for Flask API
    classes_path = MODELS_DIR / 'classes.json'
    with open(classes_path, 'w') as f:
        json.dump(list(le.classes_), f)

    print(f"\n💾 Model saved to: {model_path}")
    print(f"   Label encoder: {encoder_path}")
    print(f"   Classes: {classes_path}")

    return pipeline, le, acc

# ── 3. BERT MODEL (HuggingFace Transformers) ─────────────────────────────────
def train_bert_model(df: pd.DataFrame):
    """
    Fine-tune a lightweight BERT (distilbert-base-uncased) for classification.
    Requires: pip install transformers torch
    GPU strongly recommended (CUDA or MPS).
    ~15-30 min on GPU for 53k rows, 3 epochs.
    """
    try:
        import torch
        from transformers import (
            DistilBertTokenizerFast,
            DistilBertForSequenceClassification,
            Trainer,
            TrainingArguments,
        )
        from torch.utils.data import Dataset
    except ImportError:
        print("❌ BERT training requires: pip install transformers torch")
        print("   Install and re-run with --model bert")
        return None, None, 0.0

    print("\n\n🤖 Fine-tuning DistilBERT...")

    device = 'cuda' if torch.cuda.is_available() else ('mps' if torch.backends.mps.is_available() else 'cpu')
    print(f"   Device: {device}")

    le = LabelEncoder()
    labels = le.fit_transform(df['label'].values)
    num_labels = len(le.classes_)
    print(f"   Classes ({num_labels}): {list(le.classes_)}")

    X_train, X_test, y_train, y_test = train_test_split(
        df['text'].values, labels, test_size=0.2, random_state=42, stratify=labels
    )

    MODEL_NAME = 'distilbert-base-uncased'
    tokenizer = DistilBertTokenizerFast.from_pretrained(MODEL_NAME)

    class MentalHealthDataset(Dataset):
        def __init__(self, texts, labels):
            self.encodings = tokenizer(
                list(texts),
                truncation=True,
                padding=True,
                max_length=256,
                return_tensors='pt'
            )
            self.labels = torch.tensor(labels, dtype=torch.long)

        def __len__(self):
            return len(self.labels)

        def __getitem__(self, idx):
            item = {k: v[idx] for k, v in self.encodings.items()}
            item['labels'] = self.labels[idx]
            return item

    train_dataset = MentalHealthDataset(X_train, y_train)
    test_dataset  = MentalHealthDataset(X_test, y_test)

    model = DistilBertForSequenceClassification.from_pretrained(
        MODEL_NAME, num_labels=num_labels
    ).to(device)

    bert_model_dir = MODELS_DIR / 'bert_model'
    training_args = TrainingArguments(
        output_dir=str(bert_model_dir),
        num_train_epochs=3,
        per_device_train_batch_size=16,
        per_device_eval_batch_size=32,
        warmup_steps=200,
        weight_decay=0.01,
        logging_dir=str(MODELS_DIR / 'logs'),
        logging_steps=100,
        evaluation_strategy='epoch',
        save_strategy='epoch',
        load_best_model_at_end=True,
        metric_for_best_model='accuracy',
        fp16=(device == 'cuda'),   # mixed precision on GPU
    )

    def compute_metrics(eval_pred):
        logits, labels = eval_pred
        preds = np.argmax(logits, axis=-1)
        return {'accuracy': accuracy_score(labels, preds)}

    trainer = Trainer(
        model=model,
        args=training_args,
        train_dataset=train_dataset,
        eval_dataset=test_dataset,
        compute_metrics=compute_metrics,
    )

    trainer.train()

    # Evaluate
    results = trainer.evaluate()
    acc = results.get('eval_accuracy', 0)
    print(f"\n✅ BERT Test Accuracy: {acc:.4f} ({acc*100:.1f}%)")

    # Save model + tokenizer + label encoder
    trainer.save_model(str(bert_model_dir))
    tokenizer.save_pretrained(str(bert_model_dir))
    with open(MODELS_DIR / 'bert_label_encoder.pkl', 'wb') as f:
        pickle.dump(le, f)
    with open(MODELS_DIR / 'classes.json', 'w') as f:
        json.dump(list(le.classes_), f)

    print(f"\n💾 BERT model saved to: {bert_model_dir}")

    return model, le, acc

# ── 4. MAIN ──────────────────────────────────────────────────────────────────
def main():
    parser = argparse.ArgumentParser(description='MindEase Model Trainer')
    parser.add_argument(
        '--model',
        choices=['sklearn', 'bert', 'both'],
        default='sklearn',
        help='Which model to train (default: sklearn — fast CPU training)'
    )
    args = parser.parse_args()

    print("=" * 60)
    print("  MindEase — Mental Health Disorder Classifier Training")
    print("=" * 60)

    # Load data
    df = load_and_clean_data(CSV_PATH)

    results = {}

    if args.model in ('sklearn', 'both'):
        _, _, acc = train_sklearn_model(df)
        results['sklearn'] = acc

    if args.model in ('bert', 'both'):
        _, _, acc = train_bert_model(df)
        results['bert'] = acc

    if args.model == 'both' and results:
        print("\n\n📊 Model Comparison:")
        for name, acc in results.items():
            print(f"   {name:10s}: {acc*100:.1f}%")
        winner = max(results, key=results.get)
        print(f"\n🏆 Best model: {winner} ({results[winner]*100:.1f}%)")
        # Write which model Flask should load
        with open(MODELS_DIR / 'best_model.txt', 'w') as f:
            f.write(winner)

    print("\n✅ Training complete! Run `python app.py` to start the Flask server.")

if __name__ == '__main__':
    main()
