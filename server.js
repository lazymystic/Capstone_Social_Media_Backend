const dotenv = require('dotenv');
const mongoose = require('mongoose');

process.on('uncaughtException', (err) => {
    // console.error('Uncaught Exception:', err.name, err.message);  
    process.exit(1); // Exit the process
});

dotenv.config({path: './config.env'});
const app= require('./app');


const user_Schema = new mongoose.Schema({
    name: String,
    email: String,
});


// mongoose.connect("mongodb+srv://mosharrafshabab:FuSmpSx9bwBaID2G@capstone.gl4le3w.mongodb.net/?retryWrites=true&w=majority&appName=capstone");


mongoose.connect(process.env.DB).then(()=> {
    console.log('DB connection successful');
})
.catch((err) => {
    // console.error('DB connection error:', err);
});  


// const User = mongoose.model('User', user_Schema);
const PORT = process.env.PORT || 3000;


const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server is running on port ${PORT}`);
});

process.on('unhandledRejection', (err) => {
    // console.error('Unhandled Rejection:', err.name, err.message);
    server.close(() => {
        process.exit(1); // Exit the process after closing the server
    });
});