const express = require('express');

const router = express.Router();

const { signup, verifyEmail, resendOtp ,login ,logout, forgetPassword, resetPassword, changePassword } = require('../controllers/authController');

const { getProfile , editProfile, suggestedUsers, followUnfollow, getMe } = require('../controllers/userController');

const isAuthenticated = require('../middleware/isAuthenticated');

const upload  = require('../middleware/multer'); // Assuming you have a middleware for handling file uploads

router.post('/signup', signup);
router.post('/verify', isAuthenticated, verifyEmail);
router.post('/resend-otp', isAuthenticated, resendOtp);
router.post('/login',login);
router.post('/logout', logout);
router.post('/forget-password', forgetPassword);
router.post('/reset-password',  resetPassword);
router.post('/change-password', isAuthenticated, changePassword);

router.get('/profile/:id', getProfile); 
router.post('/edit-profile', isAuthenticated, upload.single("profilePicture"),editProfile); // Assuming this is for editing profile
router.get('/suggested-users', isAuthenticated, suggestedUsers); // Assuming this is for getting suggested users
router.post('/follow-unfollow/:id', isAuthenticated, followUnfollow); // Assuming this is for following/unfollowing users
router.get('/me', isAuthenticated, getMe); // Assuming this is for getting the authenticated user's profile
module.exports = router;
