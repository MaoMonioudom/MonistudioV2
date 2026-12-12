const mongoose = require('mongoose');

const cardSchema = mongoose.Schema(
  {
    title: { type: String, default: '' },
    text: { type: String, default: '' },
    image: { type: String, default: '' },
  },
  { _id: false }
);

const statSchema = mongoose.Schema(
  {
    value: { type: String, default: '' }, // Free text, e.g. "200%" or "40M riel"
    label: { type: String, default: '' },
  },
  { _id: false }
);

// A project's story is a list of blocks the admin can put in any order.
const blockSchema = mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['text', 'image', 'gallery', 'video', 'split', 'cards', 'stats'],
      required: true,
    },
    background: {
      type: String,
      enum: ['dark', 'light', 'accent'], // accent = the project's own color
      default: 'dark',
    },
    heading: { type: String, default: '' }, // text, split, cards, stats
    text: { type: String, default: '' }, // text, split
    images: [{ type: String }], // image and split (one URL), gallery (many)
    imageSide: { type: String, enum: ['left', 'right'], default: 'right' }, // split
    cards: [cardSchema],
    stats: [statSchema],
    videoUrl: { type: String, default: '' }, // video (YouTube link)
    caption: { type: String, default: '' }, // image, gallery, video
  },
  { _id: false }
);

const projectSchema = mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please add a title'],
      trim: true,
    },
    summary: {
      type: String,
      required: [true, 'Please add a short summary'],
      trim: true,
    },
    coverImage: {
      type: String,
      required: [true, 'Please add a cover image'],
    },
    coverVideoUrl: { type: String, default: '' }, // Optional YouTube link
    accentColor: { type: String, default: '' }, // Hex color, empty = Moni green
    logo: { type: String, default: '' }, // Client logo, shown on the cover
    client: { type: String, default: '', trim: true },
    location: { type: String, default: '', trim: true },
    date: { type: String, default: '', trim: true }, // Free text, e.g. "March 2026"
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      default: null,
    },
    blocks: [blockSchema],
    published: { type: Boolean, default: false }, // Drafts are only visible to the admin
    showOnHome: { type: Boolean, default: false },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Project', projectSchema);
