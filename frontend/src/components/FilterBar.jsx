import { useEffect, useRef, useState } from "react"
import { FiChevronLeft, FiChevronRight } from "react-icons/fi"

// One scrolling row of filter buttons. The arrows appear only when there is more
// to see on that side, because a plain mouse can't scroll sideways.
export default function FilterBar({ options, active, onChange }) {
  const rowRef = useRef(null)
  const [more, setMore] = useState({ left: false, right: false })

  useEffect(() => {
    const row = rowRef.current
    if (!row) return

    const measure = () => {
      const left = row.scrollLeft > 4
      const right = row.scrollLeft + row.clientWidth < row.scrollWidth - 4
      setMore((current) => (current.left === left && current.right === right ? current : { left, right }))
    }

    const observer = new ResizeObserver(measure) // also fires once straight away
    observer.observe(row)
    row.addEventListener("scroll", measure, { passive: true })
    return () => {
      observer.disconnect()
      row.removeEventListener("scroll", measure)
    }
  }, [options.length])

  const scroll = (direction) => {
    const row = rowRef.current
    row.scrollBy({ left: direction * row.clientWidth * 0.7, behavior: "smooth" })
  }

  const arrow =
    "absolute inset-y-0 z-10 w-16 flex items-center text-white hover:text-brand-green transition-colors duration-300 from-[#0a0a0a] via-[#0a0a0a]/90 to-transparent"

  return (
    <div className="relative max-w-[1360px] mx-auto mb-16">
      {more.left && (
        <button type="button" onClick={() => scroll(-1)} aria-label="Show previous filters" className={`${arrow} left-0 justify-start bg-gradient-to-r`}>
          <FiChevronLeft size={26} />
        </button>
      )}

      <div ref={rowRef} className="flex gap-3 overflow-x-auto no-scrollbar">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={active === option}
            onClick={(e) => {
              onChange(option)
              e.currentTarget.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" })
            }}
            className={`flex-shrink-0 uppercase text-xs md:text-sm font-bold tracking-wider px-4 py-2 rounded-full border transition-colors duration-300
              ${
                active === option
                  ? "bg-brand-green text-white border-brand-green"
                  : "text-gray-400 border-white/15 hover:text-white hover:border-white/40"
              }`}
          >
            {option}
          </button>
        ))}
      </div>

      {more.right && (
        <button type="button" onClick={() => scroll(1)} aria-label="Show more filters" className={`${arrow} right-0 justify-end bg-gradient-to-l`}>
          <FiChevronRight size={26} />
        </button>
      )}
    </div>
  )
}
