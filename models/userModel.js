const mongoose = require('mongoose');
const validator = require('validator');
const bcrypt = require('bcryptjs');


const userSchema = new mongoose.Schema({
    userName: {
        type: String,
        required: [true, 'A user must have a name'],
        trim: true,
        unique: true,
        minlength: [3, 'A user name must have more or equal than 3 characters'],
        maxlength: [50, 'A user name must have less or equal than 50 characters'],
        index : true,
    },
    email: {
        type: String,
        required: [true, 'A user must have an email'],
        unique: true,
        lowercase: true,
        validate: [validator.isEmail, 'Please provide a valid email'],
    },
    password: {
        type: String,
        required: [true, 'A user must have a password'],
        minlength: [8, 'A password must have more or equal than 8 characters'],
        select: false, // Do not return password in queries
    },
    passwordConfirm: {
        type: String,
        required: [true, 'Please confirm your password'],
        validate: {
            // This only works on CREATE and SAVE!!!
            validator: function (el) {
                return el === this.password; // 'this' refers to the current document
            },
            message: 'Passwords are not the same!',
        },
    },
    profilePicture: {
        type: String,
        default: 'default.jpg', // Default profile picture
    },
    Bio: {
        type: String,
        maxlength: [500, 'Bio must have less or equal than 500 characters'],
        default: '',
    },
    followers:  {
        type: [mongoose.Schema.Types.ObjectId],
        ref: 'User',
        default: [],
    },
    following: {
        type: [mongoose.Schema.Types.ObjectId],
        ref: 'User',
        default: [],
    },
    posts: {
        type: [mongoose.Schema.Types.ObjectId],
        ref: 'Post',
        default: [],
    },
    savedPosts: {
        type: [mongoose.Schema.Types.ObjectId],
        ref: 'Post',
        default: [],
    },
    isVerified: {
        type: Boolean,
        default: false, // User is not verified by default
    },
    otp: {
        type: String,
        default: null, // OTP for email verification
    },
    otpExpires: {
        type: Date,
        default: null, // Expiration time for OTP
    },
    resetPasswordOTP: {
        type: String,
        default: null, // OTP for password reset
    },
    resetPasswordOTPExpires: {
        type: Date,
        default: null, // Expiration time for password reset OTP
    },
},
{
    timestamps: true, // Automatically manage createdAt and updatedAt fields
}
);

userSchema.pre('save', async function(next) {
    // Hash the password before saving
    if (this.isModified('password')) {
        this.password = await bcrypt.hash(this.password, 12);
        this.passwordConfirm = undefined; // Remove passwordConfirm after hashing
    }
    next();
});

userSchema.methods.correctPassword = async function(candidatePassword, userPassword) {
    return await bcrypt.compare(candidatePassword, userPassword);  
}

const User = mongoose.model('User', userSchema); 
module.exports = User;   
