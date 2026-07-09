import mongoose from 'mongoose';

const NotificationSchema = new mongoose.Schema({
  // Who receives the notification
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  // The message text displayed to the user
  text: {
    type: String,
    required: true,
  },
  // Type helps us conditionally show different icons (e.g., 'assignment', 'comment', 'deadline')
  type: {
    type: String,
    enum: ['assignment', 'comment', 'deadline', 'general'],
    default: 'general',
  },
  // Tracking read/unread status
  isUnread: {
    type: Boolean,
    default: true,
  },
  // Optional link to redirect the user when they click it (e.g., '/tasks/123')
  link: {
    type: String,
    default: '',
  }
}, { timestamps: true });

export default mongoose.models.Notification || mongoose.model('Notification', NotificationSchema);