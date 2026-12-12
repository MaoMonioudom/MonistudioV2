import { Link } from "react-router-dom"
import useInView from "../hooks/useInView"
import { sizedImage } from "../utils/images"

// Wide, magazine-style project teaser. Alternates sides down the page.
export default function ProjectRow({ project, flip = false }) {
  const [ref, inView] = useInView({ threshold: 0, rootMargin: "0px 0px -10% 0px" })
  const facts = [project.client, project.location, project.date].filter(Boolean)

  return (
    <Link
      ref={ref}
      to={`/projects/${project._id}`}
      className={`group grid md:grid-cols-12 gap-6 md:gap-12 items-center card-reveal ${inView ? "in-view" : ""}`}
    >
      <div className={`md:col-span-7 relative overflow-hidden rounded-xl aspect-[16/10] bg-neutral-900 ${flip ? "md:order-2" : ""}`}>
        <img
          src={sizedImage(project.coverImage, 1200)}
          alt={project.title}
          loading="lazy"
          decoding="async"
          draggable="false"
          className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition duration-700"
        />
      </div>

      <div className="md:col-span-5 min-w-0">
        {project.serviceId && (
          <p className="text-brand-green text-xs font-bold uppercase tracking-[0.2em] mb-3">
            {project.serviceId.title}
          </p>
        )}
        <h3 className="text-white text-2xl md:text-4xl font-bold leading-tight break-words group-hover:text-brand-green transition-colors duration-300">
          {project.title}
        </h3>
        <p className="text-brand-white/80 mt-4 leading-relaxed line-clamp-3">{project.summary}</p>
        {facts.length > 0 && <p className="text-white/50 text-sm mt-4">{facts.join("  ·  ")}</p>}
        <span className="inline-flex items-center gap-2 text-white font-bold text-sm mt-6">
          View project
          <span aria-hidden="true" className="group-hover:translate-x-1.5 transition-transform duration-300">&rarr;</span>
        </span>
      </div>
    </Link>
  )
}
