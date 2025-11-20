import express from 'express';
import Playbook from '../models/Playbook.js';
import Conversation from '../models/Conversation.js';

const router = express.Router();

// Create or upsert a playbook
router.post('/', async (req, res) => {
  try {
    const pb = await Playbook.findOneAndUpdate(
      { key: req.body.key },
      req.body,
      { new: true, upsert: true }
    );
    res.status(201).json(pb);
  } catch (e) {
    console.error('Playbook upsert error:', e);
    res.status(500).json({ error: 'Server error' });
  }
});

// List playbooks, optionally filtered by intent/tag/keyword
router.get('/', async (req, res) => {
  try {
    const { intent, tag, q } = req.query;
    const or = [];
    if (intent) or.push({ 'triggers.intents': intent });
    if (tag) or.push({ 'triggers.tags': tag });
    if (q) or.push({ 'triggers.keywords': { $in: [new RegExp(q, 'i')] } });
    const filter = or.length ? { $or: or } : {};
    const list = await Playbook.find(filter).lean();
    res.json({ results: list });
  } catch (e) {
    console.error('Playbooks get error:', e);
    res.status(500).json({ error: 'Server error' });
  }
});

// Hotspots: intents/tags from last 7d that meet a playbook's conditions
router.get('/hotspots', async (req, res) => {
  try {
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const agg = await Conversation.aggregate([
      { $match: { timestamp: { $gte: since } } },
      { $addFields: { failed: { $cond: [{ $ifNull: ['$errorType', false] }, 1, 0] } } },
      { $unwind: { path: '$tags', preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: { intent: '$intent', tag: '$tags' },
          volume: { $sum: 1 },
          failures: { $sum: '$failed' }
        }
      },
      { $addFields: { failureRate: { $cond: [{ $gt: ['$volume', 0] }, { $divide: ['$failures', '$volume'] }, 0] } } }
    ]);

    const playbooks = await Playbook.find({}).lean();

    const matches = [];
    for (const row of agg) {
      const intent = row._id.intent || '';
      const tag = row._id.tag || '';
      for (const pb of playbooks) {
        const intentOk = !pb.triggers.intents.length || pb.triggers.intents.includes(intent);
        const tagOk = !pb.triggers.tags.length || pb.triggers.tags.includes(tag);
        const condOk =
          row.volume >= pb.conditions.minWeeklyVolume &&
          row.failureRate >= pb.conditions.minFailureRate;
        if (intentOk && tagOk && condOk) {
          matches.push({
            playbookKey: pb.key,
            title: pb.title,
            intent,
            tag,
            volume: row.volume,
            failureRate: row.failureRate
          });
        }
      }
    }

    res.json({ results: matches });
  } catch (e) {
    console.error('Hotspots error:', e);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
