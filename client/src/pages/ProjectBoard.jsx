import React, { useState, useEffect, useContext } from 'react';
import { useParams } from 'react-router-dom';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import api from '../services/api';
import { SocketContext } from '../context/SocketContext';
import { Plus, Users } from 'lucide-react';
import TaskModal from '../components/TaskModal';

const COLUMNS = ['To Do', 'In Progress', 'Done'];

const ProjectBoard = () => {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState({ 'To Do': [], 'In Progress': [], 'Done': [] });
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [activeTask, setActiveTask] = useState(null);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  
  const socket = useContext(SocketContext);

  useEffect(() => {
    fetchProject();
    fetchTasks();

    if (socket) {
      socket.emit('join_project', id);

      const handleTaskCreated = (newTask) => {
        setTasks(prev => {
          const newTasks = { ...prev };
          newTasks[newTask.status] = [...newTasks[newTask.status], newTask];
          return newTasks;
        });
      };

      const handleTaskUpdated = (updatedTask) => {
        setTasks(prev => {
          const newTasks = { 'To Do': [], 'In Progress': [], 'Done': [] };
          // Re-distribute all tasks except the updated one, then add the updated one to correct column
          Object.values(prev).flat().forEach(t => {
            if (t._id !== updatedTask._id) {
              newTasks[t.status].push(t);
            }
          });
          newTasks[updatedTask.status].push(updatedTask);
          return newTasks;
        });
        
        setActiveTask(curr => curr?._id === updatedTask._id ? updatedTask : curr);
      };

      const handleMemberAdded = (newMember) => {
        setProject(prev => ({ ...prev, members: [...prev.members, newMember] }));
      };

      socket.on('task_created', handleTaskCreated);
      socket.on('task_updated', handleTaskUpdated);
      socket.on('member_added', handleMemberAdded);

      return () => {
        socket.off('task_created', handleTaskCreated);
        socket.off('task_updated', handleTaskUpdated);
        socket.off('member_added', handleMemberAdded);
      };
    }
  }, [id, socket]);

  const fetchProject = async () => {
    try {
      const res = await api.get(`/projects/${id}`);
      setProject(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchTasks = async () => {
    try {
      const res = await api.get(`/tasks/project/${id}`);
      const organizedTasks = { 'To Do': [], 'In Progress': [], 'Done': [] };
      res.data.forEach(task => {
        if (organizedTasks[task.status]) {
          organizedTasks[task.status].push(task);
        }
      });
      setTasks(organizedTasks);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDragEnd = async (result) => {
    if (!result.destination) return;

    const { source, destination, draggableId } = result;
    if (source.droppableId === destination.droppableId) return; // Same column

    const sourceCol = source.droppableId;
    const destCol = destination.droppableId;

    // Optimistic UI update
    const taskObj = tasks[sourceCol].find(t => t._id === draggableId);
    if (!taskObj) return;
    
    const newSourceTasks = tasks[sourceCol].filter(t => t._id !== draggableId);
    const updatedTask = { ...taskObj, status: destCol };
    const newDestTasks = [...tasks[destCol], updatedTask];

    setTasks(prev => ({
      ...prev,
      [sourceCol]: newSourceTasks,
      [destCol]: newDestTasks
    }));

    // API update
    try {
      await api.patch(`/tasks/${draggableId}/status`, { status: destCol });
    } catch (err) {
      console.error(err);
      fetchTasks(); // Revert on error
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    try {
      await api.post('/tasks', { title: newTaskTitle, project: id, status: 'To Do' });
      setNewTaskTitle('');
    } catch (err) {
      console.error(err);
    }
  };

  const handleInvite = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/projects/${id}/members`, { email: inviteEmail });
      setInviteEmail('');
      setShowInviteModal(false);
    } catch (err) {
      alert(err.response?.data?.message || 'Error inviting member');
    }
  };

  if (!project) return <div className="flex items-center justify-center h-screen">Loading...</div>;

  return (
    <div className="app-layout">
      <div style={{ padding: '24px 24px 0 24px' }}>
        <div className="flex justify-between items-center" style={{ marginBottom: '16px' }}>
          <div>
            <h2 className="text-gradient" style={{ display: 'inline-block' }}>{project.name}</h2>
            <p style={{ color: 'var(--text-secondary)' }}>{project.description}</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center">
               {project.members.map(m => (
                 <div key={m._id} className="avatar" title={m.username} style={{ marginLeft: '-8px', border: '2px solid var(--bg-primary)' }}>
                   {m.username.charAt(0).toUpperCase()}
                 </div>
               ))}
            </div>
            <button className="btn btn-secondary" onClick={() => setShowInviteModal(true)}>
              <Users size={18} /> Invite
            </button>
          </div>
        </div>
      </div>

      <div className="kanban-board">
        <DragDropContext onDragEnd={handleDragEnd}>
          {COLUMNS.map(columnId => (
            <div key={columnId} className="kanban-column">
              <div className="kanban-column-header">
                {columnId}
                <span style={{ background: 'var(--bg-tertiary)', padding: '2px 8px', borderRadius: '10px', fontSize: '0.8rem' }}>
                  {tasks[columnId].length}
                </span>
              </div>
              
              {columnId === 'To Do' && (
                <form onSubmit={handleCreateTask} style={{ marginBottom: '12px' }}>
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="+ Add new task..." 
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    style={{ background: 'rgba(30, 41, 59, 0.4)' }}
                  />
                </form>
              )}

              <Droppable droppableId={columnId}>
                {(provided) => (
                  <div 
                    className="kanban-column-content" 
                    ref={provided.innerRef} 
                    {...provided.droppableProps}
                  >
                    {tasks[columnId].map((task, index) => (
                      <Draggable key={task._id} draggableId={task._id} index={index}>
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                            className="task-card"
                            style={{ 
                              ...provided.draggableProps.style,
                              transform: snapshot.isDragging ? `${provided.draggableProps.style.transform} scale(1.05)` : provided.draggableProps.style.transform,
                              boxShadow: snapshot.isDragging ? 'var(--shadow-glow)' : 'var(--shadow-md)',
                              zIndex: snapshot.isDragging ? 99 : 'auto'
                            }}
                            onClick={() => { setActiveTask(task); setShowTaskModal(true); }}
                          >
                            <h4 style={{ marginBottom: '8px' }}>{task.title}</h4>
                            {task.assignedTo && (
                              <div className="flex items-center gap-2 mt-2">
                                <div className="avatar" style={{ width: '20px', height: '20px', fontSize: '10px' }} title={task.assignedTo.username}>
                                  {task.assignedTo.username.charAt(0).toUpperCase()}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </div>
          ))}
        </DragDropContext>
      </div>

      {showTaskModal && activeTask && (
        <TaskModal 
          task={activeTask} 
          onClose={() => { setShowTaskModal(false); setActiveTask(null); }} 
          projectId={id}
          projectMembers={project.members}
        />
      )}

      {showInviteModal && (
        <div className="modal-overlay">
          <div className="glass-panel modal-content animate-fade-in">
            <h3 style={{ marginBottom: '24px' }}>Invite Team Member</h3>
            <form onSubmit={handleInvite}>
              <div className="form-group">
                <label className="form-label">User Email</label>
                <input 
                  type="email" 
                  className="form-input" 
                  value={inviteEmail} 
                  onChange={(e) => setInviteEmail(e.target.value)} 
                  required 
                />
              </div>
              <div className="flex gap-4" style={{ marginTop: '24px' }}>
                <button type="submit" className="btn btn-primary">Send Invite</button>
                <button type="button" className="btn btn-secondary" onClick={() => setShowInviteModal(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectBoard;
