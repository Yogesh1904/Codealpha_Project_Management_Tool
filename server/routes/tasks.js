const express = require('express');
const router = express.Router();
const Task = require('../models/Task');
const auth = require('../middleware/auth');

// Create task in a project
router.post('/', auth, async (req, res) => {
  try {
    const { title, description, project, status } = req.body;
    const task = new Task({
      title,
      description,
      project,
      status: status || 'To Do'
    });
    await task.save();
    
    const populatedTask = await Task.findById(task._id).populate('assignedTo', 'username');
    req.io.to(project).emit('task_created', populatedTask);
    
    res.status(201).json(populatedTask);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get tasks for a project
router.get('/project/:projectId', auth, async (req, res) => {
  try {
    const tasks = await Task.find({ project: req.params.projectId }).populate('assignedTo', 'username');
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Update task status (drag and drop)
router.patch('/:id/status', auth, async (req, res) => {
  try {
    const { status } = req.body;
    const task = await Task.findByIdAndUpdate(req.params.id, { status }, { new: true }).populate('assignedTo', 'username');
    if (!task) return res.status(404).json({ message: 'Task not found' });
    
    req.io.to(task.project.toString()).emit('task_updated', task);
    res.json(task);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Assign task
router.patch('/:id/assign', auth, async (req, res) => {
  try {
    const { userId } = req.body;
    const task = await Task.findByIdAndUpdate(req.params.id, { assignedTo: userId }, { new: true }).populate('assignedTo', 'username');
    if (!task) return res.status(404).json({ message: 'Task not found' });
    
    req.io.to(task.project.toString()).emit('task_updated', task);
    res.json(task);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Delete task
router.delete('/:id', auth, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });
    
    const projectId = task.project.toString();
    await task.deleteOne();
    
    req.io.to(projectId).emit('task_deleted', req.params.id);
    res.json({ message: 'Task deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
