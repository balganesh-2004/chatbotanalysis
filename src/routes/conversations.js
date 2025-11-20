// src/routes/conversations.js
import express from 'express';
import Conversation from '../models/Conversation.js';
import { shingle, minhashSignature } from '../services/nlp.js';

const router = express.Router();

// Create a conversation log
router.post('/', async (req, res) => {
  try {
    const {
      userQuery,
      botResponse,
      intent,
      tags = [],
      latencyMs,
      rating,
      errorType,
      sessionId,
      userId,
      language,
      metadata = {}
    } = req.body || {};

    if (!userQuery || !botResponse) {
      return res.status(400).json({ error: 'userQuery and botResponse are required' });
    }

    const signature = minhashSignature(shingle(userQuery, 3));

    const doc = await Conversation.create({
      userQuery,
      botResponse,
      intent,
      tags,
      latencyMs,
      rating,
      errorType,
      sessionId,
      userId,
      language,
      metadata,
      similarityHash: signature,
      timestamp: new Date()
    });

    res.status(201).json(doc);
  } catch (e) {
    console.error('Error saving conversation:', e);
    res.status(500).json({ error: 'Server error' });
  }
});

// List/search conversations
router.get('/', async (req, res) => {
  try {
    const { q, limit = 50 } = req.query;
    const filter = q
      ? {
          $or: [
            { userQuery: { $regex: q, $options: 'i' } },
            { botResponse: { $regex: q, $options: 'i' } }
          ]
        }
      : {};
    const docs = await Conversation.find(filter)
      .sort({ timestamp: -1 })
      .limit(Number(limit))
      .lean();
    res.json({ results: docs });
  } catch (e) {
    console.error('Error fetching conversations:', e);
    res.status(500).json({ error: 'Server error' });
  }
});

// Find similar with threshold
router.get('/similar', async (req, res) => {
  try {
    const { text, threshold = 0.55 } = req.query;
    if (!text) return res.status(400).json({ error: 'text is required' });

    const targetSig = minhashSignature(shingle(text, 3));

    const docs = await Conversation.find(
      {},
      { userQuery: 1, similarityHash: 1, intent: 1, timestamp: 1 }
    ).lean();

    const results = docs
      .map(d => {
        const sig = Array.isArray(d.similarityHash) ? d.similarityHash : [];
        if (!sig.length || sig.length !== targetSig.length) return { ...d, score: 0 };
        let equal = 0;
        for (let i = 0; i < targetSig.length; i++) if (targetSig[i] === sig[i]) equal++;
        return { ...d, score: equal / targetSig.length };
      })
      .filter(d => d.score >= Number(threshold))
      .sort((a, b) => b.score - a.score)
      .slice(0, 20);

    res.json({ results });
  } catch (e) {
    console.error('Error in similar search:', e);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;