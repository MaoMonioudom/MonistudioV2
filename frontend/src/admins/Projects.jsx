import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { FiPlus, FiEdit2, FiTrash2, FiBookOpen, FiEye, FiEyeOff, FiHome, FiExternalLink } from 'react-icons/fi';
import ProjectEditor from './ProjectEditor';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const authConfig = () => ({ headers: { Authorization: `Bearer ${localStorage.getItem('adminToken')}` } });

const Projects = () => {
  const [projects, setProjects] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null); // null = list, {} = new project

  const fetchProjects = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API_URL}/projects/admin`, authConfig());
      setProjects(data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load projects');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProjects();
    axios
      .get(`${API_URL}/services`)
      .then(({ data }) => setServices(data))
      .catch((err) => console.error('Error fetching services:', err));
  }, [fetchProjects]);

  const handleToggle = async (project, field) => {
    try {
      await axios.put(`${API_URL}/projects/${project._id}`, { [field]: !project[field] }, authConfig());
      await fetchProjects();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update the project');
    }
  };

  const handleDelete = async (project) => {
    if (!window.confirm(`Delete "${project.title}" and all its photos? This can't be undone.`)) return;
    try {
      await axios.delete(`${API_URL}/projects/${project._id}`, authConfig());
      await fetchProjects();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete the project');
    }
  };

  if (editing) {
    return (
      <ProjectEditor
        key={editing._id || 'new'}
        project={editing._id ? editing : null}
        services={services}
        onCancel={() => setEditing(null)}
        onSaved={async () => {
          await fetchProjects();
          setEditing(null);
        }}
      />
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-white">Projects</h2>
          <p className="text-gray-400 mt-1">Tell the story of a job with text, photos and video</p>
        </div>
        <button
          onClick={() => setEditing({})}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition"
        >
          <FiPlus size={20} />
          Add Project
        </button>
      </div>

      {error && (
        <div role="alert" className="bg-red-500/10 border border-red-500 text-red-400 px-4 py-3 rounded-lg mb-6">{error}</div>
      )}

      {projects.length === 0 && !error ? (
        <div className="bg-gray-800 rounded-xl p-12 text-center border border-gray-700">
          <FiBookOpen className="mx-auto text-gray-600 mb-4" size={48} />
          <h3 className="text-xl font-semibold text-white mb-2">No projects yet</h3>
          <p className="text-gray-400">Add your first one. It stays a draft until you publish it.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {projects.map((project) => (
            <div key={project._id} className="bg-gray-800 rounded-xl overflow-hidden border border-gray-700">
              <img src={project.coverImage} alt="" className="w-full h-48 object-cover" />
              <div className="p-4">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <h3 className="text-lg font-semibold text-white break-words min-w-0">{project.title}</h3>
                  <span
                    className={`text-xs px-2 py-1 rounded flex-shrink-0 ${
                      project.published ? 'bg-green-600/20 text-green-400' : 'bg-amber-500/20 text-amber-400'
                    }`}
                  >
                    {project.published ? 'Published' : 'Draft'}
                  </span>
                </div>
                <p className="text-gray-400 text-sm line-clamp-2 mb-4">{project.summary}</p>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => handleToggle(project, 'published')}
                    className="flex items-center justify-center gap-2 bg-gray-700 hover:bg-gray-600 text-white px-3 py-2 rounded-lg transition text-sm"
                  >
                    {project.published ? <FiEyeOff size={16} /> : <FiEye size={16} />}
                    {project.published ? 'Unpublish' : 'Publish'}
                  </button>
                  <button
                    onClick={() => handleToggle(project, 'showOnHome')}
                    className={`flex items-center justify-center gap-2 px-3 py-2 rounded-lg transition text-sm ${
                      project.showOnHome
                        ? 'bg-green-600/20 hover:bg-green-600/30 text-green-400'
                        : 'bg-gray-700 hover:bg-gray-600 text-white'
                    }`}
                  >
                    <FiHome size={16} />
                    {project.showOnHome ? 'On Home' : 'Show on Home'}
                  </button>
                  <button
                    onClick={() => setEditing(project)}
                    className="flex items-center justify-center gap-2 bg-gray-700 hover:bg-gray-600 text-white px-3 py-2 rounded-lg transition text-sm"
                  >
                    <FiEdit2 size={16} />
                    Edit
                  </button>
                  <div className="flex gap-2">
                    <a
                      href={`/projects/${project._id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex-1 flex items-center justify-center gap-2 bg-gray-700 hover:bg-gray-600 text-white px-3 py-2 rounded-lg transition text-sm"
                    >
                      <FiExternalLink size={16} />
                      View
                    </a>
                    <button
                      onClick={() => handleDelete(project)}
                      aria-label={`Delete ${project.title}`}
                      className="bg-red-600/20 hover:bg-red-600/40 text-red-500 px-3 py-2 rounded-lg transition"
                    >
                      <FiTrash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Projects;
