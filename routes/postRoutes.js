const express= require('express');
const isAuthenticated = require('../middleware/isAuthenticated');
const { createPost, getAllPosts, getUserPosts, saveOrUnsavePost, deletePost, likeOrUnlikePost, addComment } = require('../controllers/postController');
const upload = require('../middleware/multer');

const router= express.Router();

router.post("/create-post",isAuthenticated,upload.single("image") ,createPost); 
router.get("/get",  getAllPosts); // Assuming you have a getAllPosts function
router.get("/user-post/:id",  getUserPosts); // Assuming you have a getPostById function
router.post("/save-unsaved-post/:id", isAuthenticated, saveOrUnsavePost); // Assuming you have a saveUnsavedPost function
router.delete("/delete-post/:id", isAuthenticated, deletePost);
router.post("/like-dislike/:id", isAuthenticated, likeOrUnlikePost); // Assuming you have a likeDislikePost function
router.post("/comment/:id", isAuthenticated, addComment); // Assuming you have a createComment function

module.exports= router;