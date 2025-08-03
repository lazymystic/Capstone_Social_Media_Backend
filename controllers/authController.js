const catchAsync = require('../utils/catchAsync');
const AppError= require('../utils/appError');
const mongoose = require('mongoose');
const genrateOtp = require('../utils/generateOtp');
const User = require('../models/userModel');
const jwt = require('jsonwebtoken');
const fs= require('fs');
const path = require('path');
const hbs = require('hbs');
const sendEmail = require('../utils/email');

const loadtemplate = (templateName,replacements) => {
    const templatePath = path.join(__dirname, '../emailTemplate', templateName);
    const source = fs.readFileSync(templatePath, 'utf-8');
    const template = hbs.compile(source);
    return template(replacements);
};



// Function to generate JWT token
const signToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN}
    );
}; 

const createSendToken = (user, statusCode, res, message) => {   
    const token = signToken(user._id);
    const cookieOptions = {
        expires: new Date(
            Date.now() + process.env.JWT_COOKIE_EXPIRES_IN * 24 * 60 * 60 * 1000
        ),
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production', // Set to true in production
        sameSite: process.env.NODE_ENV === 'production' ? 'None' : 'Lax', // Allow cross-site cookies in production
    };

    res.cookie('cookie', token, cookieOptions);

    // Remove password from output
    user.password = undefined;
    user.otp = undefined;

    res.status(statusCode).json({
        status: 'success',
        message,
        token,
        data: {
            user,
        },
    });
}


exports.signup = catchAsync(async (req, res, next) => {
    const {email,password,passwordConfirm,userName}= req.body;
    
    // console.log(passwordConfirm);
    const existingUser = await User.findOne({ email });
    if (existingUser) {
        return next(new AppError('Email already exists', 400));
    }
    const otp=genrateOtp();
    const otpExpires= Date.now() + 10 * 60 * 1000; // 10 minutes from now
    const user = await User.create({
        userName,
        email,
        password,
        passwordConfirm,
        otp,
        otpExpires,
    });
    const template = loadtemplate('otptemplate.hbs', {
        userName: user.userName,
        otp: user.otp,
    });

    try {
        await sendEmail({
            email: user.email,
            subject: 'Your OTP for Email Verification',
            html: template,
        });
        createSendToken
        (user, 
        200, 
        res,
        'Signup successful! Please verify your email with the OTP sent to your email address.'
        );

    } catch (error) {
        await User.findByIdAndDelete(user._id); // Clean up if email sending fails
        return next(new AppError('There was an error sending the email. Try again later!', 500));
    }

    // res.status(200).json({
    //     status: 'success',
    //     data: {
    //         user,
    //     },
    // });

});

exports.verifyEmail = catchAsync(async (req, res, next) => {
    const { otp } = req.body;
    if (!otp) {
        return next(new AppError('Please provide the OTP', 400));
    }
    const user = await User.findOne({
        otp,
        otpExpires: { $gt: Date.now() }, // Check if OTP is still valid
    });
    if (!user) {
        return next(new AppError('Invalid or expired OTP', 400));
    }
    user.isVerified = true;
    user.otp = undefined; // Clear OTP after verification
    user.otpExpires = undefined; // Clear OTP expiration after verification
    await user.save({validateBeforeSave: false});
    createSendToken(user, 200, res, 'Email verified successfully! You can now log in.');
});

exports.resendOtp = catchAsync(async (req, res, next) => {
    const { email } = req.user;
    if (!email) {
        return next(new AppError('Please provide your email address', 400));
    }
    const user = await User.findOne({ email });
    if (!user) {
        return next(new AppError('No user found with this email address', 404));
    }
    if (user.isVerified) {
        return next(new AppError('Email is already verified', 400));
    }
    const otp = genrateOtp();
    const otpExpires = Date.now() + 10 * 60 * 1000; // 10 minutes from now
    user.otp = otp;
    user.otpExpires = otpExpires;
    await user.save({ validateBeforeSave: false });
    const template = loadtemplate('otptemplate.hbs', {
        userName: user.userName,
        otp: user.otp,
    });
    try {
        await sendEmail({
            email: user.email,
            subject: 'Your OTP for Email Verification',
            html: template,
        });
        res.status(200).json({
            status: 'success',
            message: 'OTP resent successfully! Please check your email.',
        });
    } catch (error) {
        user.otp = undefined; // Clean up OTP if email sending fails
        user.otpExpires = undefined; // Clean up OTP expiration if email sending fails
        await user.save({ validateBeforeSave: false });
        return next(new AppError('There was an error sending the email. Try again later!', 500));
    }

});

exports.login = catchAsync(async (req, res, next) => {
    const { email, password } = req.body;

    // Check if email and password are provided
    if (!email || !password) {
        return next(new AppError('Please provide email and password', 400));
    }

    // Find user by email
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.correctPassword(password, user.password))) {
        return next(new AppError('Incorrect email or password', 401));
    }

    // Check if user is verified
    if (!user.isVerified) {
        return next(new AppError('Email not verified. Please verify your email first.', 403));
    }

    // Create and send token
    createSendToken(user, 200, res, 'Login successful!');
});

exports.logout = catchAsync(async (req, res, next) => {
    res.cookie('cookie', 'loggedout', {
        expires: new Date(Date.now() + 10 * 1000), // Set cookie to expire in 10 seconds
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production', // Set to true in production
        sameSite: process.env.NODE_ENV === 'production' ? 'None' : 'Lax', // Allow cross-site cookies in production
    });

    res.status(200).json({
        status: 'success',
        message: 'Logged out successfully',
    });
});

exports.forgetPassword = catchAsync(async (req, res, next) => {
    const { email } = req.body;
    if (!email) {
        return next(new AppError('Please provide your email address', 400));
    }
    const user = await User.findOne({ email });
    if (!user) {
        return next(new AppError('No user found with this email address', 404));
    }

    const otp= genrateOtp();
    const otpExpires = Date.now() + 10 * 60 * 1000;

    user.resetPasswordOTP = otp;
    user.resetPasswordOTPExpires = otpExpires;

    await user.save({ validateBeforeSave: false });

    const template = loadtemplate('otptemplate.hbs', {
        userName: user.userName,
        otp: user.resetPasswordOTP,
    });
    try {
        // console.log('Sending OTP to:', user.email);
        await sendEmail({
            email: user.email,
            subject: 'Your OTP for Password Reset',
            html: template,
        });
        res.status(200).json({
            status: 'success',
            message: 'OTP sent successfully! Please check your email.',
        });
    } catch (error) {
        user.resetPasswordOTP = undefined; // Clean up OTP if email sending fails
        user.resetPasswordOTPExpires = undefined; // Clean up OTP expiration if email sending fails
        await user.save({ validateBeforeSave: false });
        return next(new AppError('There was an error sending the email. Try again later!', 500));
    }
});

exports.resetPassword = catchAsync(async (req, res, next) => {
    const {email, otp, password, passwordConfirm } = req.body;
    if (!otp || !password || !passwordConfirm) {
        return next(new AppError('Please provide OTP, new password, and confirm password', 400));
    }
 
    const user = await User.findOne({
        email,
        resetPasswordOTP: otp,
        resetPasswordOTPExpires: { $gt: Date.now() }, // Check if OTP is still valid
    });

    if (!user) {
        return next(new AppError('Invalid or expired OTP', 400));
    }


    user.password = password;
    user.passwordConfirm = passwordConfirm;
    user.resetPasswordOTP = undefined; // Clear OTP after reset
    user.resetPasswordOTPExpires = undefined; // Clear OTP expiration after reset
    await user.save();

    createSendToken(user, 200, res, 'Password reset successful! You can now log in with your new password.');
});

exports.changePassword = catchAsync(async (req, res, next) => {
    const { currentPassword, newPassword, newPasswordConfirm } = req.body;
    const { email } = req.user;
    const user = await User.findOne({email}).select('+password');
    if(!user) {
        return next(new AppError('User not found', 404));
    }
    if ( !(await user.correctPassword(currentPassword, user.password))) {
        return next(new AppError('Incorrect current password', 400));
    }

    user.password = newPassword;
    user.passwordConfirm = newPasswordConfirm;
    await user.save();
    createSendToken(user, 200, res, 'Password changed successfully! You can now log in with your new password.');
});