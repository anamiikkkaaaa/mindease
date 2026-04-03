// controllers/chatController.js
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const Anthropic = require('@anthropic-ai/sdk');
const ChatHistory = require('../models/ChatHistory');

// Load bot intents directly from JSON file (no DB needed)
const botIntents = require(path.join(__dirname, '../../ml_service/data/botconvosdata.json'));

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// Build a flat lookup: pattern → response, for fast intent matching
const buildIntentMap = (intentsData) => {
  const map = [];
  const intents = intentsData.intents || intentsData; // handle both shapes
  for (const intent of intents) {
    for (const pattern of intent.patterns) {
      map.push({
        pattern: pattern.toLowerCase(),
        responses: intent.responses,
        tag: intent.tag,
      });
    }
  }
  return map;
};

const intentMap = buildIntentMap(botIntents);

// Simple keyword-based matcher (fallback before Claude API)
const matchIntent = (userText) => {
  const lower = userText.toLowerCase();
  let bestMatch = null;
  let bestScore = 0;

  for (const entry of intentMap) {
    const words = entry.pattern.split(' ');
    const matches = words.filter((w) => lower.includes(w)).length;
    const score = matches / words.length;
    if (score > bestScore && score > 0.5) {
      bestScore = score;
      bestMatch = entry;
    }
  }

  if (bestMatch) {
    const responses = bestMatch.responses;
    return responses[Math.floor(Math.random() * responses.length)];
  }
  return null;
};

// Build system prompt using intent context for Claude
const buildSystemPrompt = () => {
  const sampleIntents = botIntents.intents
    ? botIntents.intents.slice(0, 10)
    : [];
  const examples = sampleIntents
    .map((i) => `Tag: ${i.tag}\nExample: "${i.patterns[0]}"\nResponse: "${i.responses[0]}"`)
    .join('\n\n');

  return `You are MindEase, a compassionate mental health support chatbot. 
You speak gently, listen actively, and always remind users that professional help is available.
You never diagnose. You validate feelings and offer coping strategies.

Here are some example conversation patterns you follow:
${examples}

Always respond with warmth and empathy. Keep responses concise (2-4 sentences).
If a user expresses suicidal ideation, always direct them to a crisis helpline immediately.`;
};

// POST /api/chat/message  (protected)
const sendMessage = async (req, res) => {
  try {
    const { message, sessionId, history = [] } = req.body;
    const userId = req.user._id;

    if (!message || message.trim() === '') {
      return res.status(400).json({ success: false, message: 'Message cannot be empty.' });
    }

    const activeSessionId = sessionId || uuidv4();

    // 1. Try intent-based response first (fast, no API cost)
    let botReply = matchIntent(message);
    let source = 'intent';

    // 2. If no intent match, use Claude API with conversation history
    if (!botReply) {
      const messages = [
        ...history.slice(-10).map((m) => ({  // last 10 messages for context
          role: m.role === 'bot' ? 'assistant' : 'user',
          content: m.text,
        })),
        { role: 'user', content: message },
      ];

      const response = await client.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 300,
        system: buildSystemPrompt(),
        messages,
      });

      botReply = response.content[0].text;
      source = 'claude';
    }

    // 3. Save both messages to MongoDB chat history
    let chatSession = await ChatHistory.findOne({ userId, sessionId: activeSessionId });

    if (!chatSession) {
      chatSession = new ChatHistory({ userId, sessionId: activeSessionId, messages: [] });
    }

    chatSession.messages.push({ role: 'user', text: message });
    chatSession.messages.push({ role: 'bot', text: botReply });
    await chatSession.save();

    res.status(200).json({
      success: true,
      reply: botReply,
      sessionId: activeSessionId,
      source, // 'intent' or 'claude' — useful for debugging
    });
  } catch (err) {
    console.error('Chat error:', err);
    res.status(500).json({ success: false, message: 'Chat service error.' });
  }
};

// GET /api/chat/history  (protected) — all sessions for this user
const getChatHistory = async (req, res) => {
  try {
    const sessions = await ChatHistory.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(20)
      .select('sessionId createdAt messages');

    res.status(200).json({ success: true, sessions });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/chat/history/:sessionId  (protected)
const getSessionHistory = async (req, res) => {
  try {
    const session = await ChatHistory.findOne({
      userId: req.user._id,
      sessionId: req.params.sessionId,
    });

    if (!session) {
      return res.status(404).json({ success: false, message: 'Session not found.' });
    }

    res.status(200).json({ success: true, session });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { sendMessage, getChatHistory, getSessionHistory };
