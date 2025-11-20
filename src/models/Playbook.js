import mongoose from 'mongoose';

const PlaybookSchema = new mongoose.Schema({
  key: { type: String, unique: true, required: true },
  title: { type: String, required: true },
  triggers: {
    intents: { type: [String], default: [] },
    tags: { type: [String], default: [] },
    keywords: { type: [String], default: [] }
  },
  conditions: {
    minWeeklyVolume: { type: Number, default: 10 },
    minFailureRate: { type: Number, default: 0.1 }
  },
  steps: { type: [String], default: [] },
  replyTemplate: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model('Playbook', PlaybookSchema);
