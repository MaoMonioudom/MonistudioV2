import { useCallback, useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"

const AUTOPLAY_MS = 4500
const SWIPE_PX = 40

// Shortest signed distance from the active card, so the ring loops both ways.
function loopOffset(index, active, count) {
  let offset = index - active
  const half = count / 2
  if (offset > half) offset -= count
  if (offset < -half) offset += count
  return offset
}

export default function FeatureCarousel({ projects }) {
  const navigate = useNavigate()
  const count = projects.length
  const [active, setActive] = useState(Math.floor((count - 1) / 2))
  const [paused, setPaused] = useState(false)
  const [dragX, setDragX] = useState(0)
  const drag = useRef({ startX: 0, pointerId: null, moved: false })

  const go = useCallback(
    (step) => setActive((a) => (a + step + count) % count),
    [count]
  )

  // Gentle autoplay; stops while hovered, focused, dragged, or if the visitor prefers less motion.
  useEffect(() => {
    if (paused || count < 2) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const id = setInterval(() => go(1), AUTOPLAY_MS)
    return () => clearInterval(id)
  }, [paused, go, count, active])

  // Sideways scroll (trackpad swipe, Shift + wheel) moves the carousel.
  // Vertical scroll is left alone so the page keeps scrolling normally.
  const regionRef = useRef(null)
  useEffect(() => {
    const node = regionRef.current
    if (!node || count < 2) return
    let acc = 0
    let lockedUntil = 0
    let idleTimer = null

    const onWheel = (e) => {
      const dx = e.shiftKey && e.deltaX === 0 ? e.deltaY : e.deltaX
      const dy = e.shiftKey ? 0 : e.deltaY
      if (Math.abs(dx) <= Math.abs(dy)) return

      e.preventDefault() // also stops the browser's swipe-to-go-back gesture
      clearTimeout(idleTimer)
      idleTimer = setTimeout(() => { acc = 0 }, 200)

      // Trackpads keep firing after the fingers lift; ignore that tail.
      if (performance.now() < lockedUntil) return
      acc += dx
      if (Math.abs(acc) >= 50) {
        go(acc > 0 ? 1 : -1)
        acc = 0
        lockedUntil = performance.now() + 450
      }
    }

    node.addEventListener("wheel", onWheel, { passive: false })
    return () => {
      node.removeEventListener("wheel", onWheel)
      clearTimeout(idleTimer)
    }
  }, [go, count])

  const onKeyDown = (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); go(1) }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(-1) }
  }

  const onPointerDown = (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return
    drag.current = { startX: e.clientX, pointerId: e.pointerId, moved: false }
    setPaused(true)
  }

  const onPointerMove = (e) => {
    if (drag.current.pointerId !== e.pointerId) return
    const dx = e.clientX - drag.current.startX
    if (!drag.current.moved && Math.abs(dx) > 6) {
      drag.current.moved = true
      // Keep tracking even if the pointer leaves the stage mid-drag.
      e.currentTarget.setPointerCapture(e.pointerId)
    }
    setDragX(dx)
  }

  const endDrag = (e) => {
    if (drag.current.pointerId !== e.pointerId) return
    const dx = e.clientX - drag.current.startX
    if (dx <= -SWIPE_PX) go(1)
    else if (dx >= SWIPE_PX) go(-1)
    drag.current.pointerId = null
    setDragX(0)
    if (e.pointerType !== "mouse") setPaused(false)
  }

  const onCardClick = (e, index, project) => {
    e.preventDefault()
    if (drag.current.moved) { drag.current.moved = false; return }
    if (index === active) navigate(`/feature/${project._id}`)
    else setActive(index)
  }

  // dragX is reset to 0 when a drag ends, so non-zero means a drag is in progress.
  const dragging = dragX !== 0

  return (
    <div
      ref={regionRef}
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured works"
      tabIndex={0}
      onKeyDown={onKeyDown}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="relative outline-none focus-visible:ring-2 focus-visible:ring-brand-green/60 rounded-2xl"
    >
      {/* Stage */}
      <div
        className="relative select-none touch-pan-y [perspective:1400px] cursor-grab active:cursor-grabbing"
        style={{
          "--card-w": "clamp(220px, 26vw, 340px)",
          "--step": "clamp(150px, 21vw, 300px)",
          height: "calc(var(--card-w) * 4 / 3 + 48px)",
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        {projects.map((project, index) => {
          const offset = loopOffset(index, active, count)
          const abs = Math.abs(offset)
          const hidden = abs > 2
          const isActive = offset === 0

          return (
            <a
              key={project._id}
              href={`/feature/${project._id}`}
              draggable="false"
              onClick={(e) => onCardClick(e, index, project)}
              aria-label={isActive ? `Open ${project.title}` : `Show ${project.title}`}
              aria-hidden={hidden}
              tabIndex={isActive ? 0 : -1}
              className="group absolute left-1/2 top-1/2 block aspect-[3/4] w-[var(--card-w)] rounded-2xl overflow-hidden bg-neutral-900 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.9)]"
              style={{
                transform: `translate(-50%, -50%) translateX(calc(${offset} * var(--step) + ${dragX * 0.6}px)) translateZ(${-abs * 90}px) rotateY(${offset * -32}deg) scale(${1 - abs * 0.1})`,
                // Near cards stay solid (no see-through overlap); only the outer pair fades.
                opacity: hidden ? 0 : abs === 2 ? 0.55 : 1,
                zIndex: 10 - abs,
                pointerEvents: hidden ? "none" : "auto",
                transition: dragging
                  ? "none"
                  : "transform 0.7s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.7s cubic-bezier(0.16, 1, 0.3, 1)",
              }}
            >
              <img
                src={project.imageUrl}
                alt={project.title}
                decoding="async"
                draggable="false"
                className={`absolute inset-0 w-full h-full object-cover transition duration-700 ${isActive ? "group-hover:scale-105" : "brightness-[0.65]"}`}
              />

              {/* Readability gradient + title on the image */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />

              {project.serviceId && (
                <span className="absolute top-3 left-3 bg-black/50 text-white text-[11px] uppercase tracking-wider px-2.5 py-1 rounded-full backdrop-blur-sm">
                  {project.serviceId.title}
                </span>
              )}

              <div className="absolute inset-x-0 bottom-0 p-5 text-center">
                <h3 className={`text-white font-bold leading-tight transition-colors duration-300 ${isActive ? "text-xl md:text-2xl group-hover:text-brand-green" : "text-lg"}`}>
                  {project.title}
                </h3>
                <p
                  className={`text-brand-white/80 text-sm mt-2 line-clamp-2 transition-all duration-500 ${isActive ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"}`}
                >
                  {project.description}
                </p>
              </div>
            </a>
          )
        })}
      </div>

      {/* Controls */}
      {count > 1 && (
        <div className="mt-8 flex items-center justify-center gap-6">
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="Previous work"
            className="w-11 h-11 rounded-full border border-white/20 text-white hover:border-brand-green hover:text-brand-green transition-colors duration-300 flex items-center justify-center"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
          </button>

          <div className="flex items-center gap-2">
            {projects.map((project, index) => (
              <button
                key={project._id}
                type="button"
                onClick={() => setActive(index)}
                aria-label={`Show ${project.title}`}
                aria-current={index === active}
                className={`h-1.5 rounded-full transition-all duration-500 ${index === active ? "w-8 bg-brand-green" : "w-1.5 bg-white/30 hover:bg-white/60"}`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => go(1)}
            aria-label="Next work"
            className="w-11 h-11 rounded-full border border-white/20 text-white hover:border-brand-green hover:text-brand-green transition-colors duration-300 flex items-center justify-center"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18l6-6-6-6" /></svg>
          </button>
        </div>
      )}
    </div>
  )
}
