import { useState } from "react"
import { parseYouTube } from "../utils/youtube"

// Shows only a thumbnail until clicked, so YouTube's player never slows the page down.
export default function YouTubeVideo({ url, title, poster }) {
  const video = parseYouTube(url)
  const [playing, setPlaying] = useState(false)
  const [quality, setQuality] = useState("maxresdefault")

  if (!video) return null

  const frame = `relative overflow-hidden rounded-xl bg-black ${
    video.vertical ? "aspect-[9/16] w-full max-w-[400px] mx-auto" : "aspect-video w-full"
  }`

  if (playing) {
    return (
      <div className={frame}>
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&rel=0&playsinline=1`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          className="absolute inset-0 w-full h-full border-0"
        />
      </div>
    )
  }

  // Not every video has the largest thumbnail; YouTube then sends a tiny grey one.
  const showSmallerThumbnail = () => setQuality("hqdefault")

  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      aria-label={`Play video: ${title}`}
      className={`${frame} group block`}
    >
      <img
        src={poster || `https://i.ytimg.com/vi/${video.id}/${quality}.jpg`}
        alt=""
        loading="lazy"
        decoding="async"
        draggable="false"
        onError={poster || quality === "hqdefault" ? undefined : showSmallerThumbnail}
        onLoad={(e) => {
          if (!poster && quality !== "hqdefault" && e.currentTarget.naturalWidth <= 120) showSmallerThumbnail()
        }}
        className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition duration-700"
      />
      <span className="absolute inset-0 bg-black/25 group-hover:bg-black/10 transition-colors duration-300" />
      <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 md:w-20 md:h-20 rounded-full bg-brand-green text-white flex items-center justify-center shadow-2xl group-hover:scale-110 transition-transform duration-300">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="translate-x-0.5">
          <path d="M7 4.5v15l12-7.5z" />
        </svg>
      </span>
    </button>
  )
}
