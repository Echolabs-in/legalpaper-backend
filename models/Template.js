const mongoose = require('mongoose');

const fieldSchema = new mongoose.Schema({
  name: { type: String, required: true },
  label: { type: String, required: true },
  type: {
    type: String,
    enum: ['text', 'textarea', 'date', 'number', 'email', 'select', 'checkbox'],
    default: 'text',
  },
  placeholder: String,
  required: { type: Boolean, default: true },
  options: [String],
  defaultValue: String,
  helpText: String,
  section: String,
});

const templateSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    description: {
      type: String,
      required: true,
    },
    category: {
      type: String,
      enum: ['personal', 'business', 'financial', 'legal'],
      required: true,
    },
    subcategory: {
      type: String,
      required: true,
    },
    htmlTemplate: {
      type: String,
      required: true,
    },
    fields: [fieldSchema],
    price: {
      type: Number,
      default: 99,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    icon: {
      type: String,
      default: '📄',
    },
    estimatedTime: {
      type: String,
      default: '5 minutes',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Template', templateSchema);
