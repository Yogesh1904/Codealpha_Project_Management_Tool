import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';

const Dashboard = () => {
  const [projects, setProjects] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      const res = await api.get('/projects');
      setProjects(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/projects', { name: newProjectName, description: newProjectDesc });
      setProjects([...projects, res.data]);
      setShowModal(false);
      setNewProjectName('');
      setNewProjectDesc('');
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="container animate-fade-in">
      <div className="flex justify-between items-center" style={{ marginTop: '40px', marginBottom: '20px' }}>
        <h2>My Projects</h2>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={18} /> New Project
        </button>
      </div>

      <div className="project-grid">
        {projects.map(project => (
          <div key={project._id} className="project-card glass-panel" onClick={() => navigate(`/project/${project._id}`)}>
            <h3 style={{ marginBottom: '8px' }}>{project.name}</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '16px', flex: 1 }}>
              {project.description || 'No description provided.'}
            </p>
            <div className="flex items-center gap-2">
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Members:</span>
              {project.members.slice(0, 3).map((m, i) => (
                 <div key={i} className="avatar" style={{ width: '24px', height: '24px', fontSize: '10px' }}>
                   {m.username?.charAt(0).toUpperCase()}
                 </div>
              ))}
              {project.members.length > 3 && <span style={{ fontSize: '0.8rem' }}>+{project.members.length - 3}</span>}
            </div>
          </div>
        ))}
        {projects.length === 0 && (
          <p style={{ color: 'var(--text-secondary)' }}>You don't have any projects yet. Create one!</p>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="glass-panel modal-content animate-fade-in">
            <h3 style={{ marginBottom: '24px' }}>Create New Project</h3>
            <form onSubmit={handleCreateProject}>
              <div className="form-group">
                <label className="form-label">Project Name</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={newProjectName} 
                  onChange={(e) => setNewProjectName(e.target.value)} 
                  required 
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea 
                  className="form-input" 
                  rows="3"
                  value={newProjectDesc} 
                  onChange={(e) => setNewProjectDesc(e.target.value)} 
                ></textarea>
              </div>
              <div className="flex gap-4" style={{ marginTop: '24px' }}>
                <button type="submit" className="btn btn-primary">Create Project</button>
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
