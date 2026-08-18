const express = require('express');
const router = express.Router();
const Comment = require('../models/Comment');
const Task = require('../models/Task');
const auth = require('../middleware/auth');

// Add comment
router.post('/', auth, async (req, res) => {
  try {
    const { content, taskId } = req.body;
    
    const task = await Task.findById(taskId);
    if (!task) return res.status(404).json({ message: 'Task not found' });

    const comment = new Comment({
      content,
      task: taskId,
      author: req.user._id
    });
    
    await comment.save();
    
    const populatedComment = await Comment.findById(comment._id).populate('author', 'username');
    
    // Emit event to project room
    req.io.to(task.project.toString()).emit('comment_added', populatedComment);
    
    res.status(201).json(populatedComment);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get comments for a task
router.get('/task/:taskId', auth, async (req, res) => {
  try {
    const comments = await Comment.find({ task: req.params.taskId }).populate('author', 'username').sort({ createdAt: 1 });
    res.json(comments);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
