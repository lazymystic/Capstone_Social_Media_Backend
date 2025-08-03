const cloudinary = require('cloudinary').v2;
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    timeout: 6000, // Set a timeout for the upload
});

const uploadToCloudinary = async (fileUri) => {
    try {
        const result = await cloudinary.uploader.upload(fileUri);
        return result;
    } catch (error) {
        throw new Error('Cloudinary upload failed: ' + error.message);
    }
}

module.exports = {
    uploadToCloudinary,
    cloudinary
};