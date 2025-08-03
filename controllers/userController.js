const catchAsync = require('../utils/catchAsync');
const User = require('../models/userModel');
const Post = require('../models/postModel');
const AppError = require('../utils/appError');
const getDataUri = require('../utils/datauri');
const { uploadToCloudinary } = require('../utils/cloudinary');


exports.getProfile = catchAsync(async (req, res, next) => {
    const userId = req.params.id || req.user.id;
    const user = await User.findById(userId).select('-password -passwordConfirm -otp -otpExpires -resetPasswordOTP -resetPasswordOTPExpires')
    .populate({
        path: 'posts',
        options: { sort: { createdAt: -1 } },
    })
    .populate({
        path: 'savedPosts',
        options: { sort: { createdAt: -1 } },
    });
    if (!user) {
        return next(new AppError('User not found', 404));
    }

    res.status(200).json({
        status: 'success',
        data: {
            user,
        },
    });
});

exports.editProfile = catchAsync(async (req, res, next) => {
    const userId = req.user.id;
    const { Bio} = req.body;

    const profilePicture = req.file ? getDataUri(req.file) : null;
    let cloudResponse;
    if (profilePicture) {
        try {
            cloudResponse = await uploadToCloudinary(profilePicture);
        } catch (error) {
            return next(new AppError('Failed to upload profile picture', 500));
        }
    }

    const user = await User.findByIdAndUpdate(
        userId,
        {
            Bio,
            profilePicture: cloudResponse ? cloudResponse.secure_url : undefined,
        },
        { new: true, runValidators: true }
    ).select('-password -passwordConfirm -otp -otpExpires -resetPasswordOTP -resetPasswordOTPExpires');
    if (!user) {
        return next(new AppError('User not found', 404));
    }
    res.status(200).json({
        message: 'Profile updated successfully',
        status: 'success',
        data: {
            user: user,
        },
    });
});

exports.suggestedUsers = catchAsync(async (req, res, next) => {
    const userId = req.user.id;
    const users = await User.find({ _id: { $ne: userId } })
        .select('-password -passwordConfirm -otp -otpExpires -resetPasswordOTP -resetPasswordOTPExpires');
    return res.status(200).json({
        status: 'success',
        data: {
            users,
        },
    });
});

exports.followUnfollow= catchAsync(async (req, res, next) => {
    const userId = req.user._id;
    const followUserId = req.params.id;

    if (!followUserId) {
        return next(new AppError('Please provide a user ID to follow/unfollow', 400));
    }
    if(userId.toString() === followUserId) {
        return next(new AppError('You cannot follow/unfollow yourself', 400));
    }

    const user = await User.findById(userId);
    const followUser = await User.findById(followUserId);

    if (!followUser) {
        return next(new AppError('User not found', 404));
    }

    if (user.following.includes(followUserId)) {
        // Unfollow
        user.following.pull(followUserId);
        followUser.followers.pull(userId);
    } else {
        // Follow
        user.following.push(followUserId);
        followUser.followers.push(userId);
    }

    await user.save({ validateBeforeSave: false });
    await followUser.save({ validateBeforeSave: false });

    res.status(200).json({
        status: 'success',
        message: user.following.includes(followUserId) ? 'Followed successfully' : 'Unfollowed successfully',
        data: {
            user: user,
        },
    });
});

exports.getMe= catchAsync(async (req, res, next) => {
    const user = req.user;
    if (!user) {
        return next(new AppError('User not authenticated', 404));
    }
    res.status(200).json({
        status: 'success',
        message: 'User authenticated successfully',
        data: {
            user,
        },
    });
});  

