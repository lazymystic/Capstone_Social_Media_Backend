
const Post = require('../models/postModel');
const User = require('../models/userModel');
const Comment = require('../models/commentModel');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/appError');
const { cloudinary, uploadToCloudinary } = require('../utils/cloudinary');
const sharp = require('sharp');



exports.createPost = catchAsync(async (req, res, next) => {
    const { caption } = req.body;
    const image = req.file; // req.file is the uploaded file object
    const userId = req.user.id;

    if (!image) {
        return next(new AppError('Image is required for the post', 400));
    }
    //optimize image
    const optimizedImage = await sharp(image.buffer)
    .resize( {width:800, height: 600,fit: "inside"})
    .toFormat('jpeg')
    .jpeg({ quality: 80 })
    .toBuffer();

    const fileUri= `data:image/jpeg;base64,${optimizedImage.toString('base64')}`;
    const cloudResponse = await uploadToCloudinary(fileUri);


    let post = await Post.create({
        caption: caption ? caption.trim() : '',
        image: {
            url: cloudResponse.secure_url,
            publicId: cloudResponse.public_id,
        },
        user: userId,
    });

    const user= await User.findById(userId);
    if (user) {
        user.posts.push(post._id);
        await user.save({validateBeforeSave: false});
    }

    post = await post.populate({
        path: 'user',
        select: '_id userName profilePicture email Bio',
    });

    res.status(201).json({
        status: 'success',
        message: 'Post created successfully',
        data: {
            post,
        },
    });
});

exports.getAllPosts = catchAsync(async (req, res, next) => {
    const posts = await Post.find()
        .populate({
            path: 'user',
            select: '_id userName profilePicture Bio',
        })
        .populate({
            path: 'comments',
            select: 'text user createdAt',
            populate: {
                path: 'user',
                select: '_id userName profilePicture',
            },
        })
        .sort({ createdAt: -1 });
        
    return res.status(200).json({
        status: 'success',
        results: posts.length,
        data: {
            posts,
        },
    });
});

exports.getUserPosts = catchAsync(async (req, res, next) => {
    const userId = req.params.id;
    const posts = await Post.find({ user: userId })
        .populate({
            path: 'user',
            select: '_id userName profilePicture Bio',
        })
        .populate({
            path: 'comments',
            select: 'text user createdAt',
            populate: {
                path: 'user',
                select: '_id userName profilePicture',
            },
        })
        .sort({ createdAt: -1 });

    return res.status(200).json({
        status: 'success',
        results: posts.length,
        data: {
            posts,
        },
    });
});

exports.saveOrUnsavePost = catchAsync(async (req, res, next) => {
    const postId = req.params.id;
    const userId = req.user.id;

    const user = await User.findById(userId);
    if (!user) {
        return next(new AppError('User not found', 404));
    }

    const isPostSaved = user.savedPosts.includes(postId);
    if (isPostSaved) {
        user.savedPosts.pull(postId);
    }
    else {
        user.savedPosts.push(postId);
    }
    await user.save({ validateBeforeSave: false });
    return res.status(200).json({
        status: 'success',
        message: isPostSaved ? 'Post unsaved successfully' : 'Post saved successfully',
        data: {
            user,
        },
    });
});

exports.deletePost = catchAsync(async (req, res, next) => {
    const postId = req.params.id;
    const userId = req.user.id;

    const post = await Post.findById(postId).populate('user');
    if (!post) {
        return next(new AppError('Post not found', 404));
    }
    if (post.user._id.toString() !== userId.toString()) {
        return next(new AppError('You are not authorized to delete this post', 403));
    }
    await User.updateOne(
        { _id: userId },
        { $pull: { posts: postId} }
    );

    await User.updateMany(
        { savedPosts: postId },
        { $pull: { savedPosts: postId } }
    );

    //remove comments from that post
    await Comment.deleteMany({ post: postId });

    //remove image from cloudinary
    if (post.image && post.image.publicId) {
        await cloudinary.uploader.destroy(post.image.publicId);
    }

    await Post.findByIdAndDelete(postId);

    return res.status(200).json({
        status: 'success',
        message: 'Post deleted successfully',
    });
});

exports.likeOrUnlikePost = catchAsync(async (req, res, next) => {
    const postId = req.params.id;
    const userId = req.user.id;

    const post = await Post.findById(postId);
    if (!post) {
        return next(new AppError('Post not found', 404));
    }
    const isLiked = post.likes.includes(userId);
    if (isLiked) {
        post.likes.pull(userId);
    }
    else {
        post.likes.push(userId);
    }
    await post.save({ validateBeforeSave: false });
    return res.status(200).json({
        status: 'success',
        message: isLiked ? 'Post unliked successfully' : 'Post liked successfully',
        data: {
            post,
        },
    });
});

exports.addComment = catchAsync(async (req, res, next) => {
    const { text } = req.body;
    const postId = req.params.id;
    const userId = req.user.id;

    if (!text) {
        return next(new AppError('Comment text is required', 400));
    }

    const post = await Post.findById(postId);
    if (!post) {
        return next(new AppError('Post not found', 404));
    }

    const comment = await Comment.create({
        text,
        user: userId,
        post: postId,
    });

    post.comments.push(comment._id);
    await post.save({ validateBeforeSave: false });
    
    await comment.populate({
        path: 'user',
        select: '_id userName profilePicture Bio',
    });

    return res.status(201).json({
        status: 'success',
        message: 'Comment added successfully',
        data: {
            comment,
        },
    });
});