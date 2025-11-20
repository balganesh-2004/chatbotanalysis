import express from 'express';
import Intent from '../models/Intent.js';

const router = express.Router();

router.post('/', async (req, res) => {
  try {
    const doc = await Intent.create(req.body);
    res.status(201).json(doc);
  } catch (e) { res.status(400).json({ error: e.message }); }
});

router.get('/', async (req, res) => {
  const items = await Intent.find().lean();
  res.json(items);
});

router.put('/:name', async (req, res) => {
  const { name } = req.params;
  const doc = await Intent.findOneAndUpdate({ name }, req.body, { new: true });
  res.json(doc);
});

router.delete('/:name', async (req, res) => {
  const { name } = req.params;
  await Intent.findOneAndDelete({ name });
  res.json({ deleted: true });
});

export default router;
