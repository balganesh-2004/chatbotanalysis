import express from 'express';
import { kpis, topIntents, trendingTags, latencyHistogram, intentDrift } from '../services/analytics.js';

const router = express.Router();

router.get('/kpis', async (req, res) => {
  try {
    const data = await kpis({ start: req.query.start, end: req.query.end });
    res.json(data);
  } catch (e) { res.status(500).json({ error: 'Server error' }); }
});

router.get('/top-intents', async (req, res) => {
  try {
    const data = await topIntents({ limit: req.query.limit, start: req.query.start, end: req.query.end });
    res.json(data);
  } catch (e) { res.status(500).json({ error: 'Server error' }); }
});

router.get('/trending-tags', async (req, res) => {
  try {
    const data = await trendingTags({ limit: req.query.limit, start: req.query.start, end: req.query.end });
    res.json(data);
  } catch (e) { res.status(500).json({ error: 'Server error' }); }
});

router.get('/latency-histogram', async (req, res) => {
  try {
    const data = await latencyHistogram({});
    res.json(data);
  } catch (e) { res.status(500).json({ error: 'Server error' }); }
});

router.get('/intent-drift', async (req, res) => {
  try {
    const data = await intentDrift({ windowDays: Number(req.query.windowDays) || 7 });
    res.json(data);
  } catch (e) { res.status(500).json({ error: 'Server error' }); }
});

export default router;
