import { useEffect, useState } from "react"
import { Link, useParams } from "react-router-dom"
import axios from "axios"
import { FiX } from "react-icons/fi"
import Seo from "../components/Seo.jsx"
import Nav from "../components/Nav.jsx"
import ProjectBlock from "../components/ProjectBlock.jsx"
import YouTubeVideo from "../components/YouTubeVideo.jsx"
import InTouchMessage from "../components/InTouchMessage.jsx"
import Footer from "../components/Footer.jsx"
import { sizedImage } from "../utils/images"
import { DEFAULT_ACCENT } from "../utils/colors"

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Visitors only get published projects. A logged-in admin can also preview drafts.
async function loadProject(id) {
  try {
    return (await axios.get(`${API_URL}/projects/${id}`)).data
  } catch (error) {
    const token = localStorage.getItem("adminToken")
    if (error.response?.status !== 404 || !token) throw error
    const headers = { Authorization: `Bearer ${token}` }
    return (await axios.get(`${API_URL}/projects/admin/${id}`, { headers })).data
  }
}

function Message({ children }) {
  return (
    <>
      <Nav />
      <div className="min-h-screen bg-[#0a0a0a] flex flex-col items-center justify-center gap-4 px-6 text-center text-xl text-brand-white">
        {children}
      </div>
    </>
  )
}

function ProjectStory({ id }) {
  const [project, setProject] = useState(null)
  const [others, setOthers] = useState([])
  const [loading, setLoading] = useState(true)
  const [openImage, setOpenImage] = useState(null)

  useEffect(() => {
    let ignore = false

    loadProject(id)
      .then((data) => { if (!ignore) setProject(data) })
      .catch((error) => console.error("Error fetching project:", error))
      .finally(() => { if (!ignore) setLoading(false) })

    axios
      .get(`${API_URL}/projects`, { params: { excludeId: id, limit: 2 } })
      .then(({ data }) => { if (!ignore) setOthers(data.projects) })
      .catch((error) => console.error("Error fetching other projects:", error))

    return () => { ignore = true }
  }, [id])

  useEffect(() => {
    if (!openImage) return
    const onKeyDown = (e) => { if (e.key === "Escape") setOpenImage(null) }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [openImage])

  if (loading) return <Message>Loading project...</Message>

  if (!project) {
    return (
      <Message>
        <p>Project not found.</p>
        <Link to="/projects" className="text-brand-green hover:underline">Back to Projects</Link>
      </Message>
    )
  }

  const facts = [
    ["Client", project.client],
    ["Date", project.date],
    ["Location", project.location],
    ["Service", project.serviceId?.title],
  ].filter(([, value]) => value)

  return (
    <>
      <Seo
        title={`${project.title} | Moni Image Studio`}
        description={project.summary}
        path={`/projects/${project._id}`}
        image={sizedImage(project.coverImage, 1200)}
      />
      <Nav solid />

      <article className="bg-[#0a0a0a] pb-20">
        {/* Cover */}
        <header className="relative isolate overflow-hidden min-h-[75vh] flex items-end px-6 pt-32 pb-12 md:pb-16">
          <img
            src={sizedImage(project.coverImage, 1920)}
            alt={project.title}
            decoding="async"
            fetchPriority="high"
            draggable="false"
            className="absolute inset-0 -z-10 w-full h-full object-cover"
          />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#0a0a0a] via-[#0a0a0a]/50 to-black/20" />

          <div className="w-full max-w-[1200px] mx-auto">
            <Link to="/projects" className="text-brand-white hover:text-brand-green transition-colors duration-300">
              &larr; All Projects
            </Link>
            {!project.published && (
              <p className="mt-6 w-fit bg-amber-400 text-black text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full">
                Draft preview: only you can see this
              </p>
            )}
            {project.logo && (
              <img
                src={sizedImage(project.logo, 600)}
                alt={project.client ? `${project.client} logo` : "Client logo"}
                draggable="false"
                className="mt-8 max-h-20 md:max-h-24 max-w-[220px] object-contain object-left"
              />
            )}
            <h1 className="text-4xl md:text-6xl font-bold text-white leading-tight mt-6 max-w-4xl break-words">
              {project.title}
            </h1>
            <p className="text-brand-white/85 text-lg md:text-xl leading-relaxed mt-5 max-w-2xl">{project.summary}</p>
          </div>
        </header>

        <div className="max-w-[1248px] mx-auto px-6">
          {/* Quick facts */}
          {facts.length > 0 && (
            <dl className="grid grid-cols-2 md:flex md:flex-wrap gap-x-16 gap-y-6 border-y border-white/10 py-8">
              {facts.map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-white/50 text-xs uppercase tracking-[0.2em] mb-2">{label}</dt>
                  <dd className="text-white font-semibold break-words">{value}</dd>
                </div>
              ))}
            </dl>
          )}

          {project.coverVideoUrl && (
            <div className="mt-16 mb-8">
              <YouTubeVideo url={project.coverVideoUrl} title={project.title} />
            </div>
          )}
        </div>

        {/* Story: every block is a full-width section with its own background */}
        <div className="py-8">
          {project.blocks.map((block, index) => (
            <ProjectBlock
              key={index}
              block={block}
              accent={project.accentColor || DEFAULT_ACCENT}
              title={project.title}
              onOpenImage={setOpenImage}
            />
          ))}
        </div>

        <div className="max-w-[1248px] mx-auto px-6">
          {/* Other projects */}
          {others.length > 0 && (
            <div className="mt-12 pt-16 border-t border-white/10">
              <h2 className="text-2xl md:text-3xl font-bold text-white mb-8">More Projects</h2>
              <div className="grid sm:grid-cols-2 gap-8">
                {others.map((other) => (
                  <Link key={other._id} to={`/projects/${other._id}`} className="group block min-w-0">
                    <div className="relative overflow-hidden rounded-xl aspect-[16/10] bg-neutral-900">
                      <img
                        src={sizedImage(other.coverImage, 800)}
                        alt={other.title}
                        loading="lazy"
                        decoding="async"
                        draggable="false"
                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition duration-700"
                      />
                    </div>
                    <h3 className="text-white text-xl font-bold mt-4 break-words group-hover:text-brand-green transition-colors duration-300">
                      {other.title}
                    </h3>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </article>

      {/* Full-size photo */}
      {openImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Photo"
          className="fixed inset-0 bg-black/90 z-[60] flex items-center justify-center p-4"
          onClick={() => setOpenImage(null)}
        >
          <img
            src={sizedImage(openImage, 2400)}
            alt={project.title}
            className="max-w-full max-h-[90vh] object-contain rounded-lg"
            onClick={(e) => e.stopPropagation()}
          />
          <button
            type="button"
            autoFocus
            onClick={() => setOpenImage(null)}
            aria-label="Close"
            className="absolute top-4 right-4 bg-white text-black p-2 rounded-full hover:bg-gray-200 transition"
          >
            <FiX size={24} />
          </button>
        </div>
      )}

      <InTouchMessage />
      <Footer />
    </>
  )
}

// Start fresh (and from the top) whenever the visitor moves to another project.
export default function ProjectDetail() {
  const { id } = useParams()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [id])

  return <ProjectStory key={id} id={id} />
}
