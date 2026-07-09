import mongoose from 'mongoose';

const ChatGroupSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, default: '' },
  type: { type: String, enum: ['team', 'org', 'dm'], default: 'team' },
  teamId: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null },
  members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  isArchived: { type: Boolean, default: false },
}, { timestamps: true });

export default mongoose.models.ChatGroup || mongoose.model('ChatGroup', ChatGroupSchema);
