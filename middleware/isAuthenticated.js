const jwt=require('jsonwebtoken');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/appError');
const User = require('../models/userModel');

const isAuthenticated = catchAsync(async (req, res, next) => {
    let token;
    
    // Check if the token is in the cookies
    if (req.cookies.cookie) {
        token = req.cookies.cookie;
    }

    // If no token, return an error
    if (!token) {
        return next(new AppError('You are not logged in! Please log in to get access.', 401));
    }

    // Verify the token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Check if the user still exists
    const currentUser = await User.findById(decoded.id);
    if (!currentUser) {
        return next(new AppError('The user belonging to this token does no longer exist.', 401));
    }

    // Grant access to the protected route
    req.user = currentUser;
    next();
});

module.exports = isAuthenticated;