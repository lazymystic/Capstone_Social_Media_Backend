const express= require('express');
const morgan = require('morgan');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const mongoSanitize = require('express-mongo-sanitize');
const globalErrorHandler = require('./controllers/errorController');
const path = require('path');
const userRouter = require('./routes/userRoutes');
const postRouter = require('./routes/postRoutes');

const app = express();
const appError = require('./utils/appError');

app.use(cookieParser());
app.use(helmet());
app.use(cors(
    {
        origin: true,
        credentials: true,
    }
));
app.use('/', express.static('uploads'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json({limit: '10kb'}));
if (process.env.NODE_ENV === 'development') {
    app.use(morgan('dev'));
};

app.use((req, res, next) => {
  req.headers=mongoSanitize.sanitize(req.headers);
  req.body = mongoSanitize.sanitize(req.body);
  req.query = mongoSanitize.sanitize(req.query);
  req.params = mongoSanitize.sanitize(req.params);
  next();
});

// app.use(mongoSanitize());

app.use('/api/v1/users', userRouter);
app.use('/api/v1/posts', postRouter);

app.all(/(.*)/, (req, res, next) => {
    next(new appError(`Can't find ${req.originalUrl} on this server!`, 404));
}); 

app.use(globalErrorHandler);

module.exports = app;