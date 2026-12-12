import { useEffect, useState } from "react"
import axios from "axios"
import Seo from "../components/Seo.jsx"
import Nav from "../components/Nav.jsx"
import SmokeWisp from "../components/SmokeWisp.jsx"
import ProjectRow from "../components/ProjectRow.jsx"
import InTouchMessage from "../components/InTouchMessage.jsx"
import Footer from "../components/Footer.jsx"

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export default function Projects() {
  const [projects, setProjects] = useState([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let ignore = false

    const fetchProjects = async () => {
      setLoading(true)
      setFailed(false)
      try {
        const { data } = await axios.get(`${API_URL}/projects`, { params: { page, limit: 8 } })
        if (ignore) return
        setProjects((current) => (page === 1 ? data.projects : [...current, ...data.projects]))
        setTotalPages(data.totalPages)
      } catch (error) {
        console.error("Error fetching projects:", error)
        if (!ignore) setFailed(true)
      } finally {
        if (!ignore) setLoading(false)
      }
    }

    fetchProjects()
    return () => { ignore = true }
  }, [page])

  return (
    <>
      <Seo
        title="Projects | Moni Image Studio"
        description="The stories behind Moni Image Studio's work: selected photography and video projects, from brief to final frame."
        path="/projects"
      />
      <Nav />

      <section className="relative isolate overflow-hidden min-h-screen bg-[#0a0a0a] pt-32 pb-20 px-6">
        <div className="absolute -z-10 -top-24 -right-24 w-[45%] h-[400px] bg-brand-green/15 blur-[150px] rounded-full pointer-events-none"></div>
        <SmokeWisp flip rotate={-12} className="absolute -z-10 top-[6%] left-[10%] w-[100px] h-[92%] pointer-events-none" />

        <div className="max-w-[1360px] mx-auto">
          <div className="text-center mb-16">
            <h1 className="text-4xl md:text-5xl font-bold text-white">Projects</h1>
            <p className="text-brand-white mt-4">The stories behind the work</p>
          </div>

          <div className="space-y-16 md:space-y-28">
            {projects.map((project, index) => (
              <ProjectRow key={project._id} project={project} flip={index % 2 === 1} />
            ))}
          </div>

          {loading && <p className="text-white text-center text-xl mt-12">Loading projects...</p>}
          {failed && (
            <p className="text-brand-white text-center text-xl mt-12">
              We couldn&apos;t load the projects. Please refresh the page.
            </p>
          )}
          {!loading && !failed && projects.length === 0 && (
            <p className="text-brand-white text-center text-xl">Our first projects are on the way.</p>
          )}

          {!loading && !failed && page < totalPages && (
            <div className="mt-16 text-center">
              <button
                type="button"
                onClick={() => setPage(page + 1)}
                className="bg-white text-black px-8 py-3 rounded-lg font-bold hover:bg-brand-green hover:text-white transition-colors duration-300"
              >
                Load More
              </button>
            </div>
          )}
        </div>
      </section>

      <InTouchMessage />
      <Footer />
    </>
  )
}
