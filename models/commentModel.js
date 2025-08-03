const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
    text: {
        type: String,
        required: [true, 'Comment content cannot be empty'],
        trim: true,
        maxlength: [500, 'Comment must have less or equal than 500 characters'],
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Comment must belong to a user'],
    },
    post: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Post',
        required: [true, 'Comment must belong to a post'],
    },
    }, 
    {   timestamps: true, // Automatically add createdAt and updatedAt fields
    }
);

const Comment = mongoose.model('Comment', commentSchema);
module.exports = Comment;