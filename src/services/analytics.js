import Conversation from '../models/Conversation.js';

export async function kpis({ start, end }) {
  const match = {};
  if (start || end) match.timestamp = {};
  if (start) match.timestamp.$gte = new Date(start);
  if (end) match.timestamp.$lte = new Date(end);

  const agg = await Conversation.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        failures: { $sum: { $cond: [{ $ifNull: ['$errorType', false] }, 1, 0] } },
        avgLatency: { $avg: '$latencyMs' },
        avgRating: { $avg: '$rating' }
      }
    }
  ]);

  const res = agg[0] || { total: 0, failures: 0, avgLatency: null, avgRating: null };
  const failureRate = res.total ? res.failures / res.total : 0;
  return { total: res.total, failureRate, avgLatency: res.avgLatency, avgRating: res.avgRating };
}

export async function topIntents({ limit = 10, start, end }) {
  const match = {};
  if (start || end) match.timestamp = {};
  if (start) match.timestamp.$gte = new Date(start);
  if (end) match.timestamp.$lte = new Date(end);

  return Conversation.aggregate([
    { $match: match },
    { $group: { _id: '$intent', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: Number(limit) }
  ]);
}

export async function trendingTags({ limit = 10, start, end }) {
  const match = {};
  if (start || end) match.timestamp = {};
  if (start) match.timestamp.$gte = new Date(start);
  if (end) match.timestamp.$lte = new Date(end);

  return Conversation.aggregate([
    { $match: match },
    { $unwind: '$tags' },
    { $group: { _id: '$tags', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: Number(limit) }
  ]);
}

export async function latencyHistogram({ buckets = [0, 200, 500, 1000, 2000, 5000] }) {
  const docs = await Conversation.find({ latencyMs: { $ne: null } }, { latencyMs: 1 }).lean();
  const hist = {};
  for (let i = 0; i < buckets.length - 1; i++) {
    const key = `${buckets[i]}-${buckets[i + 1]}ms`;
    hist[key] = 0;
  }
  hist[`${buckets[buckets.length - 1]}ms+`] = 0;

  for (const d of docs) {
    let placed = false;
    for (let i = 0; i < buckets.length - 1; i++) {
      if (d.latencyMs >= buckets[i] && d.latencyMs < buckets[i + 1]) {
        hist[`${buckets[i]}-${buckets[i + 1]}ms`]++;
        placed = true;
        break;
      }
    }
    if (!placed) hist[`${buckets[buckets.length - 1]}ms+`]++;
  }
  return hist;
}

export async function intentDrift({ windowDays = 7 }) {
  const now = new Date();
  const w1Start = new Date(now.getTime() - windowDays * 24 * 60 * 60 * 1000);
  const w2Start = new Date(now.getTime() - 2 * windowDays * 24 * 60 * 60 * 1000);

  const [w1, w2] = await Promise.all([
    Conversation.aggregate([
      { $match: { timestamp: { $gte: w1Start } } },
      { $group: { _id: '$intent', count: { $sum: 1 } } }
    ]),
    Conversation.aggregate([
      { $match: { timestamp: { $gte: w2Start, $lt: w1Start } } },
      { $group: { _id: '$intent', count: { $sum: 1 } } }
    ])
  ]);

  const toMap = (arr) => Object.fromEntries(arr.map(x => [x._id || 'unknown', x.count]));
  const m1 = toMap(w1), m2 = toMap(w2);
  const intents = new Set([...Object.keys(m1), ...Object.keys(m2)]);
  const drift = [];
  for (const i of intents) {
    const a = m1[i] || 0, b = m2[i] || 0;
    const change = b ? (a - b) / b : (a > 0 ? 1 : 0);
    drift.push({ intent: i, prev: b, current: a, change });
  }
  drift.sort((x, y) => Math.abs(y.change) - Math.abs(x.change));
  return drift.slice(0, 10);
}
