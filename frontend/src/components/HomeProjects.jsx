import { useEffect, useState } from "react"
import axios from "axios"
import { Link } from "react-router-dom"
import ProjectRow from "./ProjectRow"

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export default function HomeProjects() {
  const [projects, setProjects] = useState([])

  useEffect(() => {
    axios
      .get(`${API_URL}/projects`, { params: { showOnHome: true, limit: 3 } })
      .then((response) => setProjects(response.data.projects))
      .catch((error) => console.error("Error fetching projects:", error))
  }, [])

  // Nothing picked in admin yet: leave the home page as it was
  if (projects.length === 0) return null

  return (
    <section className="relative isolate overflow-hidden py-16 bg-[#0a0a0a] px-6">
      <div className="max-w-[1360px] mx-auto">
        <div className="text-center mb-14">
          <div className="w-12 h-1 bg-brand-green rounded-full mx-auto mb-4"></div>
          <h2 className="text-3xl md:text-4xl font-bold text-white">Projects</h2>
          <p className="text-brand-white mt-4 max-w-xl mx-auto">The stories behind the work.</p>
        </div>

        <div className="space-y-16 md:space-y-24">
          {projects.map((project, index) => (
            <ProjectRow key={project._id} project={project} flip={index % 2 === 1} />
          ))}
        </div>

        <div className="mt-14 text-center">
          <Link
            to="/projects"
            className="inline-block bg-white text-black px-8 py-3 rounded-lg font-bold hover:bg-brand-green hover:text-white transition-colors duration-300"
          >
            View All Projects
          </Link>
        </div>
      </div>
    </section>
  )
}
