const mongoose = require('mongoose');
const Project = require('../models/projectModel');
const { deleteImage } = require('../config/cloudinary');

const MAX_ON_HOME = 3;
const MAX_COLUMNS = 4; // Cards or numbers in one block

const YOUTUBE_URL =
  /^(?:https?:\/\/)?(?:(?:www|m|music)\.)?(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)[\w-]{11}(?![\w-])/i;

const badRequest = (message) => Object.assign(new Error(message), { status: 400 });

const sendError = (res, error) => {
  if (error.name === 'ValidationError') {
    const message = Object.values(error.errors).map((e) => e.message).join('. ');
    return res.status(400).json({ message });
  }
  res.status(error.status || 500).json({ message: error.message });
};

const text = (value) => (typeof value === 'string' ? value.trim() : '');

const youtubeUrl = (value) => {
  const url = text(value);
  if (url && !YOUTUBE_URL.test(url)) {
    throw badRequest(`This doesn't look like a YouTube video link: ${url}`);
  }
  return url;
};

const hexColor = (value) => {
  const color = text(value);
  if (color && !/^#[0-9a-f]{6}$/i.test(color)) throw badRequest('Please pick a valid color');
  return color.toLowerCase();
};

const columns = (items) => {
  const list = Array.isArray(items) ? items : [];
  if (list.length > MAX_COLUMNS) throw badRequest(`A block can have at most ${MAX_COLUMNS} columns`);
  return list;
};

const cleanBlocks = (blocks) => {
  if (!Array.isArray(blocks)) throw badRequest('Blocks must be a list');

  return blocks.map((block) => {
    const images = (Array.isArray(block?.images) ? block.images : []).filter(
      (url) => typeof url === 'string' && url
    );

    const base = {
      type: block?.type,
      background: ['light', 'accent'].includes(block?.background) ? block.background : 'dark',
    };

    switch (block?.type) {
      case 'text':
        return { ...base, heading: text(block.heading), text: text(block.text) };
      case 'image':
        return { ...base, images: images.slice(0, 1), caption: text(block.caption) };
      case 'gallery':
        return { ...base, images, caption: text(block.caption) };
      case 'video':
        return { ...base, videoUrl: youtubeUrl(block.videoUrl), caption: text(block.caption) };
      case 'split':
        return {
          ...base,
          heading: text(block.heading),
          text: text(block.text),
          images: images.slice(0, 1),
          imageSide: block.imageSide === 'left' ? 'left' : 'right',
        };
      case 'cards':
        return {
          ...base,
          heading: text(block.heading),
          cards: columns(block.cards).map((card) => ({
            title: text(card?.title),
            text: text(card?.text),
            image: text(card?.image),
          })),
        };
      case 'stats':
        return {
          ...base,
          heading: text(block.heading),
          stats: columns(block.stats).map((stat) => ({
            value: text(stat?.value),
            label: text(stat?.label),
          })),
        };
      default:
        throw badRequest('Unknown block type');
    }
  });
};

// Picks only the known fields that were actually sent, so a small update
// (like the publish switch) never touches the rest of the project.
const readProject = (body) => {
  const data = {};

  ['title', 'summary', 'coverImage', 'logo'].forEach((field) => {
    if (body[field] !== undefined) data[field] = text(body[field]);
  });
  ['published', 'showOnHome'].forEach((field) => {
    if (body[field] !== undefined) data[field] = body[field] === true;
  });
  if (body.coverVideoUrl !== undefined) data.coverVideoUrl = youtubeUrl(body.coverVideoUrl);
  if (body.accentColor !== undefined) data.accentColor = hexColor(body.accentColor);
  if (body.blocks !== undefined) data.blocks = cleanBlocks(body.blocks);
  if (body.serviceId !== undefined) {
    if (body.serviceId && !mongoose.isValidObjectId(body.serviceId)) {
      throw badRequest('Unknown service');
    }
    data.serviceId = body.serviceId || null;
  }

  return data;
};

const projectImages = (project) => [
  project.coverImage,
  project.logo,
  ...project.blocks.flatMap((block) => [...block.images, ...block.cards.map((card) => card.image)]),
].filter(Boolean);

const checkHomeLimit = async (excludeId) => {
  const filter = { showOnHome: true };
  if (excludeId) filter._id = { $ne: excludeId };
  if ((await Project.countDocuments(filter)) >= MAX_ON_HOME) {
    throw badRequest(`Only ${MAX_ON_HOME} projects can be on the home page. Please remove one first.`);
  }
};

const findProject = async (id, filter = {}) => {
  const project = mongoose.isValidObjectId(id)
    ? await Project.findOne({ _id: id, ...filter }).populate('serviceId', 'title')
    : null;
  if (!project) throw Object.assign(new Error('Project not found'), { status: 404 });
  return project;
};

// @desc    Get published projects (without their story blocks)
// @route   GET /api/projects
// @access  Public
const getProjects = async (req, res) => {
  try {
    const { showOnHome, excludeId } = req.query;
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 8, 1), 50);

    const filter = { published: true };
    if (showOnHome === 'true') filter.showOnHome = true;
    if (mongoose.isValidObjectId(excludeId)) filter._id = { $ne: excludeId };

    const [projects, total] = await Promise.all([
      Project.find(filter)
        .select('-blocks')
        .populate('serviceId', 'title')
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Project.countDocuments(filter),
    ]);

    res.status(200).json({ projects, total, page, totalPages: Math.ceil(total / limit) });
  } catch (error) {
    sendError(res, error);
  }
};

// @desc    Get one published project
// @route   GET /api/projects/:id
// @access  Public
const getProject = async (req, res) => {
  try {
    res.status(200).json(await findProject(req.params.id, { published: true }));
  } catch (error) {
    sendError(res, error);
  }
};

// @desc    Get every project, drafts included
// @route   GET /api/projects/admin
// @access  Private (Admin only)
const getAdminProjects = async (req, res) => {
  try {
    const projects = await Project.find()
      .populate('serviceId', 'title')
      .sort({ createdAt: -1, _id: -1 });
    res.status(200).json(projects);
  } catch (error) {
    sendError(res, error);
  }
};

// @desc    Get one project, even if it is a draft (used for previews)
// @route   GET /api/projects/admin/:id
// @access  Private (Admin only)
const getAdminProject = async (req, res) => {
  try {
    res.status(200).json(await findProject(req.params.id));
  } catch (error) {
    sendError(res, error);
  }
};

// @desc    Upload a single image. One per request keeps each upload under
//          Vercel's 4.5MB body limit, however many photos a project has.
// @route   POST /api/projects/upload
// @access  Private (Admin only)
const uploadProjectImage = (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Please choose an image' });
  res.status(201).json({ url: req.file.path });
};

// @desc    Delete uploaded images that never made it into a saved project
// @route   POST /api/projects/upload/discard
// @access  Private (Admin only)
const discardProjectImages = async (req, res) => {
  try {
    const urls = (Array.isArray(req.body.urls) ? req.body.urls : []).filter(
      (url) => typeof url === 'string' && url
    );

    // A save can succeed even if its reply got lost, so never trust the
    // browser alone: skip anything a project is using.
    for (const url of urls) {
      const inUse = await Project.exists({
        $or: [
          { coverImage: url },
          { logo: url },
          { 'blocks.images': url },
          { 'blocks.cards.image': url },
        ],
      });
      if (!inUse) await deleteImage(url);
    }

    res.status(200).json({ message: 'Unused images removed' });
  } catch (error) {
    sendError(res, error);
  }
};

// @desc    Create a project
// @route   POST /api/projects
// @access  Private (Admin only)
const createProject = async (req, res) => {
  try {
    const data = readProject(req.body);
    if (data.showOnHome) await checkHomeLimit();
    res.status(201).json(await Project.create(data));
  } catch (error) {
    sendError(res, error);
  }
};

// @desc    Update a project
// @route   PUT /api/projects/:id
// @access  Private (Admin only)
const updateProject = async (req, res) => {
  try {
    const project = await findProject(req.params.id);
    const data = readProject(req.body);
    if (data.showOnHome && !project.showOnHome) await checkHomeLimit(project._id);

    const before = projectImages(project);
    project.set(data);
    await project.save();

    // Only clean up Cloudinary once the new version is safely stored.
    const kept = new Set(projectImages(project));
    await Promise.all(before.filter((url) => !kept.has(url)).map(deleteImage));

    res.status(200).json(project);
  } catch (error) {
    sendError(res, error);
  }
};

// @desc    Delete a project and its images
// @route   DELETE /api/projects/:id
// @access  Private (Admin only)
const deleteProject = async (req, res) => {
  try {
    const project = await findProject(req.params.id);
    await project.deleteOne();
    await Promise.all(projectImages(project).map(deleteImage));
    res.status(200).json({ id: req.params.id });
  } catch (error) {
    sendError(res, error);
  }
};

module.exports = {
  getProjects,
  getProject,
  getAdminProjects,
  getAdminProject,
  uploadProjectImage,
  discardProjectImages,
  createProject,
  updateProject,
  deleteProject,
};
