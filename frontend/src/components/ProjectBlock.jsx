import YouTubeVideo from "./YouTubeVideo"
import { sizedImage } from "../utils/images"
import { textColorOn } from "../utils/colors"

const COLUMNS = {
  1: "max-w-xl mx-auto",
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-2 lg:grid-cols-3",
  4: "sm:grid-cols-2 lg:grid-cols-4",
}

const Caption = ({ children }) =>
  children ? <figcaption className="opacity-60 text-sm text-center mt-4">{children}</figcaption> : null

const Heading = ({ children, className = "" }) =>
  children ? <h2 className={`text-2xl md:text-4xl font-bold break-words ${className}`}>{children}</h2> : null

const Paragraph = ({ children }) =>
  children ? <p className="opacity-85 text-lg leading-relaxed whitespace-pre-line break-words">{children}</p> : null

function Photo({ src, alt, label, width, onOpen, className = "", imgClassName = "" }) {
  return (
    <button type="button" onClick={() => onOpen(src)} aria-label={label} className={`group block overflow-hidden ${className}`}>
      <img
        src={sizedImage(src, width)}
        alt={alt}
        loading="lazy"
        decoding="async"
        draggable="false"
        className={`group-hover:scale-105 transition duration-500 ${imgClassName}`}
      />
    </button>
  )
}

function Cards({ block, accent }) {
  const onAccent = block.background === "accent"
  // With photos on only some cards, let the others stay short instead of stretching
  const photos = block.cards.filter((card) => card.image).length
  const mixed = photos > 0 && photos < block.cards.length
  const body = block.background === "dark" ? "bg-white/5 border border-white/10" : "bg-white text-neutral-900 shadow-lg"

  return (
    <>
      <Heading className="mb-8 md:mb-10">{block.heading}</Heading>
      <div className={`grid gap-6 ${mixed ? "items-start" : ""} ${COLUMNS[block.cards.length]}`}>
        {block.cards.map((card, index) => (
          <div key={index} className={`flex flex-col min-w-0 rounded-2xl overflow-hidden ${body}`}>
            {card.title && (
              <h3
                className={`px-5 py-4 text-lg md:text-xl font-bold text-center break-words ${onAccent ? "border-b border-black/10" : ""}`}
                style={onAccent ? undefined : { backgroundColor: accent, color: textColorOn(accent) }}
              >
                {card.title}
              </h3>
            )}
            {card.image && (
              <img
                src={sizedImage(card.image, 800)}
                alt={card.title}
                loading="lazy"
                decoding="async"
                draggable="false"
                className="w-full aspect-[4/5] object-cover"
              />
            )}
            {card.text && <p className="p-5 leading-relaxed whitespace-pre-line break-words">{card.text}</p>}
          </div>
        ))}
      </div>
    </>
  )
}

function Stats({ block, accent }) {
  const bar = block.background === "accent" ? "currentColor" : accent

  return (
    <>
      <Heading className="mb-8 md:mb-10">{block.heading}</Heading>
      <dl className={`grid gap-10 ${COLUMNS[block.stats.length]}`}>
        {block.stats.map((stat, index) => (
          <div key={index} className="flex flex-col-reverse justify-end min-w-0">
            <dt className="opacity-80 text-lg mt-3 break-words">{stat.label}</dt>
            <dd className="text-5xl md:text-6xl font-bold leading-tight break-words">
              <span className="block w-12 h-1 rounded-full mb-5" style={{ backgroundColor: bar }} />
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>
    </>
  )
}

function BlockContent({ block, accent, title, onOpenImage }) {
  const image = block.images?.[0]

  switch (block.type) {
    case "text":
      return (
        <div className="max-w-3xl mx-auto">
          <Heading className="mb-4">{block.heading}</Heading>
          <Paragraph>{block.text}</Paragraph>
        </div>
      )

    case "video":
      return (
        <figure className="max-w-5xl mx-auto">
          <YouTubeVideo url={block.videoUrl} title={block.caption || title} />
          <Caption>{block.caption}</Caption>
        </figure>
      )

    case "image":
      return (
        <figure>
          <Photo
            src={image}
            alt={block.caption || title}
            label="View photo full size"
            width={1600}
            onOpen={onOpenImage}
            className="mx-auto rounded-xl"
            imgClassName="max-w-full max-h-[90vh]"
          />
          <Caption>{block.caption}</Caption>
        </figure>
      )

    case "gallery":
      return (
        <figure>
          <div className={`columns-1 sm:columns-2 gap-4 md:gap-6 ${block.images.length > 2 ? "lg:columns-3" : ""}`}>
            {block.images.map((src, index) => (
              <Photo
                key={src}
                src={src}
                alt={`${block.caption || title} ${index + 1}`}
                label={`View photo ${index + 1} full size`}
                width={800}
                onOpen={onOpenImage}
                className="w-full mb-4 md:mb-6 break-inside-avoid rounded-lg"
                imgClassName="w-full h-auto"
              />
            ))}
          </div>
          <Caption>{block.caption}</Caption>
        </figure>
      )

    case "split":
      return (
        <div className="grid md:grid-cols-2 gap-8 md:gap-14 items-center">
          <Photo
            src={image}
            alt={block.heading || title}
            label="View photo full size"
            width={1200}
            onOpen={onOpenImage}
            className={`w-full rounded-xl ${block.imageSide === "left" ? "" : "md:order-2"}`}
            imgClassName="w-full h-auto"
          />
          <div className="min-w-0">
            <Heading className="mb-4">{block.heading}</Heading>
            <Paragraph>{block.text}</Paragraph>
          </div>
        </div>
      )

    case "cards":
      return <Cards block={block} accent={accent} />

    case "stats":
      return <Stats block={block} accent={accent} />

    default:
      return null
  }
}

export default function ProjectBlock({ block, accent, title, onOpenImage }) {
  const colors = {
    light: { backgroundColor: "#f8f8f8", color: "#0a0a0a" },
    accent: { backgroundColor: accent, color: textColorOn(accent) },
  }[block.background]

  return (
    <section className={colors ? "py-14 md:py-20" : "py-8 md:py-12 text-brand-white"} style={colors}>
      <div className="max-w-[1248px] mx-auto px-6">
        <BlockContent block={block} accent={accent} title={title} onOpenImage={onOpenImage} />
      </div>
    </section>
  )
}
