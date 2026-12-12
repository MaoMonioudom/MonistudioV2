const YOUTUBE_URL =
  /^(?:https?:\/\/)?(?:(?:www|m|music)\.)?(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|(shorts)\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})(?![\w-])/i

// Accepts any normal YouTube link (watch, youtu.be, Shorts, live, embed).
// Returns null when it isn't one.
export function parseYouTube(url) {
  const match = YOUTUBE_URL.exec((url || "").trim())
  return match ? { id: match[2], vertical: Boolean(match[1]) } : null
}
