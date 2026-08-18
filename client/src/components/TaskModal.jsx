import React, { useState, useEffect, useContext } from 'react';
import api from '../../services/api';
import { SocketContext } from '../../context/SocketContext';
import { AuthContext } from '../../context/AuthContext';
import { Send, UserPlus } from 'lucide-react';

const TaskModal = ({ task, onClose, projectId, projectMembers }) => {
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [assigneeId, setAssigneeId] = useState(task.assignedTo?._id || '');
  const socket = useContext(SocketContext);
  const { user } = useContext(AuthContext);

  useEffect(() => {
    fetchComments();
    
    if (socket) {
      const handleCommentAdded = (comment) => {
        if (comment.task === task._id) {
          setComments(prev => [...prev, comment]);
        }
      };
      
      socket.on('comment_added', handleCommentAdded);
      return () => socket.off('comment_added', handleCommentAdded);
    }
  }, [task._id, socket]);

  const fetchComments = async () => {
    try {
      const res = await api.get(`/comments/task/${task._id}`);
      setComments(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    try {
      await api.post('/comments', { content: newComment, taskId: task._id });
      setNewComment('');
    } catch (err) {
      console.error(err);
    }
  };

  const handleAssign = async (e) => {
    const val = e.target.value;
    setAssigneeId(val);
    try {
      await api.patch(`/tasks/${task._id}/assign`, { userId: val });
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="glass-panel modal-content animate-fade-in" onClick={e => e.stopPropagation()} style={{ display: 'flex', flexDirection: 'column', height: '80vh' }}>
        <div style={{ marginBottom: '24px' }}>
          <h2 style={{ marginBottom: '8px' }}>{task.title}</h2>
          <span style={{ padding: '4px 8px', background: 'var(--accent-primary)', borderRadius: 'var(--radius-sm)', fontSize: '0.8rem' }}>{task.status}</span>
        </div>
        
        <div className="flex gap-4" style={{ marginBottom: '24px' }}>
          <div style={{ flex: 2 }}>
            <h4 style={{ marginBottom: '8px', color: 'var(--text-secondary)' }}>Description</h4>
            <p>{task.description || 'No description provided.'}</p>
          </div>
          <div style={{ flex: 1, padding: '16px', background: 'rgba(15,23,42,0.5)', borderRadius: 'var(--radius-sm)' }}>
            <h4 style={{ marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
               <UserPlus size={16} /> Assignee
            </h4>
            <select className="form-input" value={assigneeId} onChange={handleAssign}>
              <option value="">Unassigned</option>
              {projectMembers.map(m => (
                <option key={m._id} value={m._id}>{m.username}</option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <h4 style={{ marginBottom: '16px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>Activity & Comments</h4>
          
          <div style={{ flex: 1, overflowY: 'auto', marginBottom: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {comments.map(c => (
              <div key={c._id} style={{ background: 'var(--bg-secondary)', padding: '12px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px', fontSize: '0.85rem' }}>
                  <span style={{ fontWeight: 'bold', color: 'var(--accent-primary)' }}>{c.author.username}</span>
                  <span style={{ color: 'var(--text-secondary)' }}>{new Date(c.createdAt).toLocaleString()}</span>
                </div>
                <p style={{ fontSize: '0.95rem' }}>{c.content}</p>
              </div>
            ))}
            {comments.length === 0 && <p style={{ color: 'var(--text-secondary)', textAlign: 'center', marginTop: '20px' }}>No comments yet.</p>}
          </div>

          <form onSubmit={handleAddComment} style={{ display: 'flex', gap: '8px' }}>
            <input 
              type="text" 
              className="form-input" 
              placeholder="Write a comment..." 
              value={newComment}
              onChange={e => setNewComment(e.target.value)}
            />
            <button type="submit" className="btn btn-primary" style={{ padding: '0 16px' }}>
              <Send size={18} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default TaskModal;
