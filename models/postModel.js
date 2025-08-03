const mongoose = require('mongoose');
const { trim } = require('validator');

const postSchema = new mongoose.Schema({
    caption : {
        type: String,
        maxlength: [500, 'Caption must have less or equal than 500 characters'],
        default: '',
        trim: true,    
    },
    image: {
        url: {
            type: String,
            required: [true, 'Post must have an image URL'],
        },
        publicId: {
            type: String,
            required: [true, 'Post must have a public ID for the image'],
        },
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Post must belong to a user'],
    },
    likes: {
        type: [mongoose.Schema.Types.ObjectId],
        ref: 'User',
        // default: [],
    },
    comments: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Comment',
    }],
    
}, {
    timestamps: true, // Automatically add createdAt and updatedAt fields
});

postSchema.index({ user:1, createdAt:-1 }); // Create a text index on the caption field for search

const Post = mongoose.model('Post', postSchema);
module.exports = Post;