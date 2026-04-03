// controllers/predictController.js
const axios = require('axios');
const Anthropic = require('@anthropic-ai/sdk');

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const ML_URL = process.env.ML_SERVICE_URL || 'http://localhost:5001';

// POST /api/predict/text  (protected)
// Accepts: { text: "I feel hopeless and can't sleep..." }
// Returns: { disorder, confidence, explanation }
const predictFromText = async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || text.trim().length < 10) {
      return res.status(400).json({ success: false, message: 'Please provide more text to analyze.' });
    }

    let result;
    let source = 'local_model';

    try {
      // 1. Try local Flask ML service first
      const mlResponse = await axios.post(
        `${ML_URL}/predict`,
        { text },
        { timeout: 8000 } // 8s timeout — if model is slow, fall through to Claude
      );
      result = mlResponse.data;
    } catch (mlErr) {
      // 2. Claude API fallback if local model is down or times out
      source = 'claude_fallback';
      const prompt = `You are a clinical assistant. Based on the following text, identify the most likely mental health condition from this list: Anxiety, Depression, PTSD, OCD, Bipolar Disorder, Schizophrenia, ADHD, Eating Disorder, Borderline Personality Disorder, None/Normal.

Text: "${text}"

Respond ONLY in this exact JSON format (no markdown):
{
  "disorder": "<condition name>",
  "confidence": <number 0-1>,
  "explanation": "<1-2 sentence clinical reasoning>"
}`;

      const response = await client.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 200,
        messages: [{ role: 'user', content: prompt }],
      });

      result = JSON.parse(response.content[0].text);
    }

    res.status(200).json({
      success: true,
      source,
      ...result,
    });
  } catch (err) {
    console.error('Predict error:', err);
    res.status(500).json({ success: false, message: 'Prediction service error.' });
  }
};

// POST /api/predict/questionnaire  (protected)
// Accepts: { answers: { q1: "yes", q2: "sometimes", ... } }
const predictFromQuestionnaire = async (req, res) => {
  try {
    const { answers } = req.body;
    if (!answers || Object.keys(answers).length === 0) {
      return res.status(400).json({ success: false, message: 'No answers provided.' });
    }

    // Convert questionnaire answers to a text summary for prediction
    const summary = Object.entries(answers)
      .map(([q, a]) => `${q}: ${a}`)
      .join('. ');

    // Reuse the text prediction pipeline
    req.body.text = summary;
    return predictFromText(req, res);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { predictFromText, predictFromQuestionnaire };
