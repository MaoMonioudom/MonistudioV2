import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { FiArrowLeft, FiArrowUp, FiArrowDown, FiTrash2, FiX, FiType, FiImage, FiGrid, FiYoutube, FiColumns, FiCreditCard, FiBarChart2, FiPlus } from 'react-icons/fi';
import { parseYouTube } from '../utils/youtube';
import { prepareForUpload } from '../utils/images';
import { DEFAULT_ACCENT } from '../utils/colors';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const inputClass =
  'w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 transition';
const fileClass =
  'w-full text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-gray-700 file:text-white hover:file:bg-gray-600 file:cursor-pointer cursor-pointer';

const BLOCK_TYPES = {
  text: { label: 'Text', icon: <FiType size={16} /> },
  image: { label: 'Photo', icon: <FiImage size={16} /> },
  gallery: { label: 'Photo group', icon: <FiGrid size={16} /> },
  video: { label: 'YouTube video', icon: <FiYoutube size={16} /> },
  split: { label: 'Text beside photo', icon: <FiColumns size={16} /> },
  cards: { label: 'Cards', icon: <FiCreditCard size={16} /> },
  stats: { label: 'Results', icon: <FiBarChart2 size={16} /> },
};

const MAX_COLUMNS = 4; // Cards or numbers in one block

let nextKey = 0;
const newKey = () => `item-${nextKey++}`;

// A photo is either already online (url) or waiting to be uploaded on save (file).
const savedPhoto = (url) => ({ key: newKey(), url, preview: url });
const pickedPhoto = (file) => ({ key: newKey(), file, preview: URL.createObjectURL(file) });

const newCard = (card) => ({
  key: newKey(),
  title: card?.title || '',
  text: card?.text || '',
  photo: card?.image ? savedPhoto(card.image) : null,
});
const newStat = (stat) => ({ key: newKey(), value: stat?.value || '', label: stat?.label || '' });

const toBlock = (block) => ({
  key: newKey(),
  type: block.type,
  background: block.background || 'dark',
  heading: block.heading || '',
  text: block.text || '',
  videoUrl: block.videoUrl || '',
  caption: block.caption || '',
  imageSide: block.imageSide || 'right',
  photos: (block.images || []).map(savedPhoto),
  cards: (block.cards || []).map(newCard),
  stats: (block.stats || []).map(newStat),
});

// Every photo in the form, wherever it sits
const allPhotos = (form) =>
  [
    form.cover,
    form.logo,
    ...form.blocks.flatMap((block) => [...block.photos, ...block.cards.map((card) => card.photo)]),
  ].filter(Boolean);

const toForm = (project) => ({
  title: project?.title || '',
  summary: project?.summary || '',
  serviceId: project?.serviceId?._id || '',
  coverVideoUrl: project?.coverVideoUrl || '',
  published: project?.published || false,
  showOnHome: project?.showOnHome || false,
  cover: project?.coverImage ? savedPhoto(project.coverImage) : null,
  logo: project?.logo ? savedPhoto(project.logo) : null,
  accentColor: project?.accentColor || '',
  blocks: (project?.blocks || []).map(toBlock),
});

const authConfig = () => ({ headers: { Authorization: `Bearer ${localStorage.getItem('adminToken')}` } });

// Removes photos that were uploaded but didn't end up in a saved project.
// The server keeps any that a project is using.
const discardUploads = (session, keep = []) => {
  const urls = [...session.uploaded].filter((url) => !keep.includes(url));
  session.uploaded.clear();
  if (urls.length === 0) return;
  axios
    .post(`${API_URL}/projects/upload/discard`, { urls }, authConfig())
    .catch((err) => console.error('Could not remove unused photos:', err));
};

const Field = ({ label, children }) => (
  <label className="block">
    <span className="block text-gray-300 text-sm font-medium mb-2">{label}</span>
    {children}
  </label>
);

const YouTubeField = ({ label, value, onChange }) => {
  const video = parseYouTube(value);
  return (
    <div>
      <Field label={label}>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={inputClass}
          placeholder="https://www.youtube.com/watch?v=..."
        />
      </Field>
      {value.trim() && !video && (
        <p className="text-red-400 text-sm mt-2">This doesn&apos;t look like a YouTube video link.</p>
      )}
      {video && (
        <img
          src={`https://i.ytimg.com/vi/${video.id}/mqdefault.jpg`}
          alt="Video thumbnail"
          className="mt-3 w-48 rounded-lg"
        />
      )}
    </div>
  );
};

const PhotoField = ({ label, photo, onChange, onRemove, previewClass }) => (
  <div>
    {photo && (
      <div className="relative w-fit mb-3">
        <img src={photo.preview} alt={`${label} preview`} className={previewClass} />
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${label}`}
          className="absolute top-1 right-1 bg-red-600 hover:bg-red-500 text-white p-1 rounded-full transition"
        >
          <FiX size={14} />
        </button>
      </div>
    )}
    <Field label={label}>
      <input
        type="file"
        accept="image/*"
        onChange={(e) => {
          const file = e.target.files[0];
          if (file) onChange(pickedPhoto(file));
          e.target.value = '';
        }}
        className={fileClass}
      />
    </Field>
  </div>
);

// Edits the list of cards or numbers inside one block
const ColumnsField = ({ name, items, onChange, createItem, children }) => {
  const change = (key, changes) =>
    onChange((current) => current.map((item) => (item.key === key ? { ...item, ...changes } : item)));

  return (
    <div className="space-y-4">
      <div className="grid md:grid-cols-2 gap-4">
        {items.map((item, index) => (
          <div key={item.key} className="border border-gray-600 rounded-lg p-4 space-y-3 min-w-0">
            <div className="flex items-center justify-between text-gray-300 text-sm font-medium">
              {name} {index + 1}
              <button
                type="button"
                onClick={() => onChange((current) => current.filter((other) => other.key !== item.key))}
                aria-label={`Remove ${name.toLowerCase()} ${index + 1}`}
                className="text-red-500 hover:text-red-400 transition"
              >
                <FiX size={18} />
              </button>
            </div>
            {children(item, (changes) => change(item.key, changes))}
          </div>
        ))}
      </div>
      {items.length < MAX_COLUMNS && (
        <button
          type="button"
          onClick={() => onChange((current) => [...current, createItem()])}
          className="flex items-center gap-2 text-blue-400 hover:text-blue-300 text-sm transition"
        >
          <FiPlus size={16} />
          Add {name.toLowerCase()}
        </button>
      )}
    </div>
  );
};

const ProjectEditor = ({ project, services, onCancel, onSaved }) => {
  const [form, setForm] = useState(() => toForm(project));
  const [dirty, setDirty] = useState(false);
  const [progress, setProgress] = useState(''); // Non-empty while saving
  const [error, setError] = useState('');
  const sessionRef = useRef({ uploaded: new Set(), saving: false, closed: false });

  // Runs however the editor is closed: Cancel, or another admin page.
  // If a save is still going, it cleans up after itself instead.
  useEffect(() => {
    const session = sessionRef.current;
    session.closed = false;
    return () => {
      session.closed = true;
      if (!session.saving) discardUploads(session);
    };
  }, []);

  const update = (changes) => {
    setDirty(true);
    setForm((current) => ({ ...current, ...(typeof changes === 'function' ? changes(current) : changes) }));
  };

  const updateBlock = (key, changes) =>
    update((current) => ({
      blocks: current.blocks.map((block) =>
        block.key === key
          ? { ...block, ...(typeof changes === 'function' ? changes(block) : changes) }
          : block
      ),
    }));

  const addBlock = (type) =>
    update((current) => ({
      blocks: [
        ...current.blocks,
        toBlock({
          type,
          cards: type === 'cards' ? [{}, {}] : [],
          stats: type === 'stats' ? [{}, {}] : [],
        }),
      ],
    }));

  const moveBlock = (index, step) =>
    update((current) => {
      const blocks = [...current.blocks];
      [blocks[index], blocks[index + step]] = [blocks[index + step], blocks[index]];
      return { blocks };
    });

  const removeBlock = (key) =>
    update((current) => ({ blocks: current.blocks.filter((block) => block.key !== key) }));

  const addPhotos = (block, files) => {
    const photos = Array.from(files).map(pickedPhoto);
    if (photos.length === 0) return;
    updateBlock(block.key, (current) => ({
      photos: block.type !== 'gallery' ? photos.slice(0, 1) : [...current.photos, ...photos],
    }));
  };

  const handleCancel = () => {
    if (dirty && !window.confirm('Leave without saving your changes?')) return;
    onCancel();
  };

  const findProblem = () => {
    if (!form.cover) return 'Please add a cover photo.';
    if (form.coverVideoUrl.trim() && !parseYouTube(form.coverVideoUrl)) {
      return 'The main video link is not a YouTube link.';
    }
    for (const [index, block] of form.blocks.entries()) {
      const name = `Block ${index + 1} (${BLOCK_TYPES[block.type].label})`;
      if (block.type === 'text' && !block.heading.trim() && !block.text.trim()) return `${name} is empty.`;
      if (block.type === 'video' && !parseYouTube(block.videoUrl)) return `${name} needs a YouTube link.`;
      if (['image', 'gallery', 'split'].includes(block.type) && block.photos.length === 0) {
        return `${name} has no photo yet.`;
      }
      if (block.type === 'split' && !block.heading.trim() && !block.text.trim()) return `${name} has no text yet.`;
      if (block.type === 'cards') {
        if (block.cards.length === 0) return `${name} has no cards yet.`;
        const empty = block.cards.findIndex((card) => !card.title.trim() && !card.text.trim() && !card.photo);
        if (empty >= 0) return `${name}: card ${empty + 1} is empty.`;
      }
      if (block.type === 'stats') {
        if (block.stats.length === 0) return `${name} has no numbers yet.`;
        const empty = block.stats.findIndex((stat) => !stat.value.trim());
        if (empty >= 0) return `${name}: number ${empty + 1} is empty.`;
      }
    }
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const problem = findProblem();
    setError(problem);
    if (problem) return;

    const config = authConfig();
    const session = sessionRef.current;
    session.saving = true;
    const photos = allPhotos(form);
    const urlOf = (photo) => (photo ? urls.get(photo.key) : '');
    const waiting = photos.filter((photo) => !photo.url);
    const urls = new Map(photos.filter((photo) => photo.url).map((photo) => [photo.key, photo.url]));

    try {
      for (const [index, photo] of waiting.entries()) {
        setProgress(`Uploading photo ${index + 1} of ${waiting.length}...`);
        const data = new FormData();
        data.append('image', await prepareForUpload(photo.file, { isLogo: photo.key === form.logo?.key }));
        const response = await axios.post(`${API_URL}/projects/upload`, data, config);
        urls.set(photo.key, response.data.url);
        session.uploaded.add(response.data.url);
      }

      setProgress('Saving...');
      const body = {
        title: form.title,
        summary: form.summary,
        serviceId: form.serviceId,
        coverVideoUrl: form.coverVideoUrl,
        published: form.published,
        showOnHome: form.showOnHome,
        coverImage: urlOf(form.cover),
        logo: urlOf(form.logo),
        accentColor: form.accentColor,
        blocks: form.blocks.map((block) => ({
          type: block.type,
          background: block.background,
          heading: block.heading,
          text: block.text,
          videoUrl: block.videoUrl,
          caption: block.caption,
          imageSide: block.imageSide,
          images: block.photos.map(urlOf),
          cards: block.cards.map((card) => ({ title: card.title, text: card.text, image: urlOf(card.photo) })),
          stats: block.stats.map(({ value, label }) => ({ value, label })),
        })),
      };

      if (project) await axios.put(`${API_URL}/projects/${project._id}`, body, config);
      else await axios.post(`${API_URL}/projects`, body, config);

      session.saving = false;
      discardUploads(session, photos.map(urlOf));
      await onSaved();
    } catch (err) {
      session.saving = false;
      if (session.closed) discardUploads(session);
      setError(err.response?.data?.message || err.message || 'Something went wrong');
      // Remember what did upload, so trying again doesn't send it twice.
      const keepUrl = (photo) => photo && { ...photo, url: urls.get(photo.key) };
      setForm((current) => ({
        ...current,
        cover: keepUrl(current.cover),
        logo: keepUrl(current.logo),
        blocks: current.blocks.map((block) => ({
          ...block,
          photos: block.photos.map(keepUrl),
          cards: block.cards.map((card) => ({ ...card, photo: keepUrl(card.photo) })),
        })),
      }));
      setProgress('');
    }
  };

  const saving = progress !== '';

  return (
    <form onSubmit={handleSubmit} className="max-w-4xl">
      <button
        type="button"
        onClick={handleCancel}
        disabled={saving}
        className="inline-flex items-center gap-2 text-gray-400 hover:text-white transition mb-4"
      >
        <FiArrowLeft size={18} />
        All projects
      </button>
      <h2 className="text-2xl font-bold text-white mb-6">{project ? 'Edit Project' : 'New Project'}</h2>

      <fieldset disabled={saving} className="space-y-6 min-w-0">
        {/* Basics */}
        <section className="bg-gray-800 border border-gray-700 rounded-xl p-5 space-y-4">
          <Field label="Title *">
            <input type="text" required value={form.title} onChange={(e) => update({ title: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Short summary *">
            <textarea
              required
              rows={2}
              value={form.summary}
              onChange={(e) => update({ summary: e.target.value })}
              className={inputClass}
              placeholder="One or two sentences shown on the projects page"
            />
          </Field>

          <Field label="Service (optional, shown as a small label on the projects page)">
            <select value={form.serviceId} onChange={(e) => update({ serviceId: e.target.value })} className={inputClass}>
              <option value="">None</option>
              {services.map((service) => (
                <option key={service._id} value={service._id}>{service.title}</option>
              ))}
            </select>
          </Field>

          <div>
            {form.cover && (
              <img src={form.cover.preview} alt="Cover preview" className="w-full h-56 object-cover rounded-lg mb-3" />
            )}
            <Field label="Cover photo *">
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files[0];
                  if (file) update({ cover: pickedPhoto(file) });
                }}
                className={fileClass}
              />
            </Field>
          </div>

          <PhotoField
            label="Client logo (optional, a white or light one looks best)"
            photo={form.logo}
            onChange={(logo) => update({ logo })}
            onRemove={() => update({ logo: null })}
            previewClass="h-24 max-w-xs object-contain bg-gray-900 rounded-lg p-3"
          />

          <div>
            <Field label="Project color">
              <input
                type="color"
                value={form.accentColor || DEFAULT_ACCENT}
                onChange={(e) => update({ accentColor: e.target.value })}
                className="w-20 h-11 bg-gray-700 border border-gray-600 rounded-lg p-1 cursor-pointer"
              />
            </Field>
            <p className="text-gray-400 text-sm mt-2">
              {form.accentColor ? (
                <button type="button" onClick={() => update({ accentColor: '' })} className="text-blue-400 hover:text-blue-300">
                  Back to Moni green
                </button>
              ) : (
                "Using Moni green. Pick the client's brand color to give this project its own look."
              )}
            </p>
          </div>

          <YouTubeField
            label="Main video (optional YouTube link, shown first)"
            value={form.coverVideoUrl}
            onChange={(coverVideoUrl) => update({ coverVideoUrl })}
          />
        </section>

        {/* Story */}
        <section>
          <h3 className="text-lg font-semibold text-white">Story</h3>
          <p className="text-gray-400 text-sm mb-4">Add blocks in any order. Use the arrows to move them.</p>

          <div className="space-y-4">
            {form.blocks.map((block, index) => (
              <div key={block.key} className="bg-gray-800 border border-gray-700 rounded-xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <span className="flex items-center gap-2 text-white font-medium">
                    {BLOCK_TYPES[block.type].icon}
                    {index + 1}. {BLOCK_TYPES[block.type].label}
                  </span>
                  <div className="flex gap-1">
                    <button type="button" onClick={() => moveBlock(index, -1)} disabled={index === 0} aria-label={`Move block ${index + 1} up`} className="p-2 text-gray-400 hover:text-white disabled:opacity-30 transition">
                      <FiArrowUp size={18} />
                    </button>
                    <button type="button" onClick={() => moveBlock(index, 1)} disabled={index === form.blocks.length - 1} aria-label={`Move block ${index + 1} down`} className="p-2 text-gray-400 hover:text-white disabled:opacity-30 transition">
                      <FiArrowDown size={18} />
                    </button>
                    <button type="button" onClick={() => removeBlock(block.key)} aria-label={`Remove block ${index + 1}`} className="p-2 text-red-500 hover:text-red-400 transition">
                      <FiTrash2 size={18} />
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  <Field label="Background">
                    <select value={block.background} onChange={(e) => updateBlock(block.key, { background: e.target.value })} className={inputClass}>
                      <option value="dark">Dark</option>
                      <option value="light">Light</option>
                      <option value="accent">Project color</option>
                    </select>
                  </Field>

                  {['text', 'split', 'cards', 'stats'].includes(block.type) && (
                    <Field label="Heading (optional)">
                      <input type="text" value={block.heading} onChange={(e) => updateBlock(block.key, { heading: e.target.value })} className={inputClass} />
                    </Field>
                  )}

                  {(block.type === 'text' || block.type === 'split') && (
                    <Field label="Text">
                      <textarea rows={6} value={block.text} onChange={(e) => updateBlock(block.key, { text: e.target.value })} className={inputClass} />
                    </Field>
                  )}

                  {block.type === 'split' && (
                    <Field label="Photo side">
                      <select value={block.imageSide} onChange={(e) => updateBlock(block.key, { imageSide: e.target.value })} className={inputClass}>
                        <option value="right">Right</option>
                        <option value="left">Left</option>
                      </select>
                    </Field>
                  )}

                  {block.type === 'cards' && (
                    <ColumnsField
                      name="Card"
                      items={block.cards}
                      createItem={newCard}
                      onChange={(change) => updateBlock(block.key, (current) => ({ cards: change(current.cards) }))}
                    >
                      {(card, changeCard) => (
                        <>
                          <Field label="Title">
                            <input type="text" value={card.title} onChange={(e) => changeCard({ title: e.target.value })} className={inputClass} />
                          </Field>
                          <Field label="Text">
                            <textarea rows={3} value={card.text} onChange={(e) => changeCard({ text: e.target.value })} className={inputClass} />
                          </Field>
                          <PhotoField
                            label="Photo (optional)"
                            photo={card.photo}
                            onChange={(photo) => changeCard({ photo })}
                            onRemove={() => changeCard({ photo: null })}
                            previewClass="h-28 rounded-lg"
                          />
                        </>
                      )}
                    </ColumnsField>
                  )}

                  {block.type === 'stats' && (
                    <ColumnsField
                      name="Number"
                      items={block.stats}
                      createItem={newStat}
                      onChange={(change) => updateBlock(block.key, (current) => ({ stats: change(current.stats) }))}
                    >
                      {(stat, changeStat) => (
                        <>
                          <Field label="Number">
                            <input type="text" value={stat.value} onChange={(e) => changeStat({ value: e.target.value })} className={inputClass} placeholder="200%" />
                          </Field>
                          <Field label="What it means">
                            <input type="text" value={stat.label} onChange={(e) => changeStat({ label: e.target.value })} className={inputClass} placeholder="more Instagram followers" />
                          </Field>
                        </>
                      )}
                    </ColumnsField>
                  )}

                  {block.type === 'video' && (
                    <YouTubeField label="YouTube link" value={block.videoUrl} onChange={(videoUrl) => updateBlock(block.key, { videoUrl })} />
                  )}

                  {['image', 'gallery', 'split'].includes(block.type) && (
                    <>
                      {block.photos.length > 0 && (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          {block.photos.map((photo, photoIndex) => (
                            <div key={photo.key} className="relative">
                              <img src={photo.preview} alt={`Photo ${photoIndex + 1}`} className="w-full h-28 object-cover rounded-lg" />
                              <button
                                type="button"
                                onClick={() =>
                                  updateBlock(block.key, (current) => ({
                                    photos: current.photos.filter((item) => item.key !== photo.key),
                                  }))
                                }
                                aria-label={`Remove photo ${photoIndex + 1}`}
                                className="absolute top-1 right-1 bg-red-600 hover:bg-red-500 text-white p-1 rounded-full transition"
                              >
                                <FiX size={14} />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                      <Field label={block.type !== 'gallery' ? 'Choose a photo' : 'Add photos (you can pick several)'}>
                        <input
                          type="file"
                          accept="image/*"
                          multiple={block.type === 'gallery'}
                          onChange={(e) => {
                            addPhotos(block, e.target.files);
                            e.target.value = '';
                          }}
                          className={fileClass}
                        />
                      </Field>
                    </>
                  )}

                  {['image', 'gallery', 'video'].includes(block.type) && (
                    <Field label="Caption (optional)">
                      <input type="text" value={block.caption} onChange={(e) => updateBlock(block.key, { caption: e.target.value })} className={inputClass} />
                    </Field>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-2 mt-4">
            {Object.entries(BLOCK_TYPES).map(([type, { label, icon }]) => (
              <button
                key={type}
                type="button"
                onClick={() => addBlock(type)}
                className="flex items-center gap-2 border border-dashed border-gray-600 hover:border-blue-500 text-gray-300 hover:text-white px-4 py-3 rounded-lg transition text-sm"
              >
                {icon}
                Add {label}
              </button>
            ))}
          </div>
        </section>

        {/* Visibility */}
        <section className="bg-gray-800 border border-gray-700 rounded-xl p-5 space-y-3">
          <label className="flex items-center gap-3 text-gray-300 cursor-pointer">
            <input type="checkbox" checked={form.published} onChange={(e) => update({ published: e.target.checked })} className="w-5 h-5" />
            Published (leave off to keep it as a draft)
          </label>
          <label className="flex items-center gap-3 text-gray-300 cursor-pointer">
            <input type="checkbox" checked={form.showOnHome} onChange={(e) => update({ showOnHome: e.target.checked })} className="w-5 h-5" />
            Show on the home page once published (up to 3 projects)
          </label>
        </section>
      </fieldset>

      {error && (
        <div role="alert" className="bg-red-500/10 border border-red-500 text-red-400 px-4 py-3 rounded-lg mt-6">{error}</div>
      )}

      <div className="flex gap-3 mt-6">
        <button type="button" onClick={handleCancel} disabled={saving} className="flex-1 bg-gray-700 hover:bg-gray-600 text-white py-3 rounded-lg transition disabled:opacity-50">
          Cancel
        </button>
        <button type="submit" disabled={saving} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg transition disabled:opacity-50">
          {progress || (project ? 'Save Changes' : 'Create Project')}
        </button>
      </div>
    </form>
  );
};

export default ProjectEditor;
