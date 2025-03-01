import express from 'express';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import { authRoute } from './routes/auth.route.js';
import fs from 'fs';
import https from 'https';
import path from 'path';
// import bodyParser from 'body-parser';
import Limiter from './middlewares/limiter.midware.js';
import { MongoSanitizer, Sanitizer } from './middlewares/sanitisers.midware.js';
import errorHandler from './managers/error.manager.js';
import { paymentRoute } from './routes/payment.route.js';
import exRate from './managers/currency.manager.js';
import { userRoute } from './routes/user.route.js';
import MidErrorHandler from "./middlewares/error.midware.js";
import { bottleRoute } from "./routes/bottle.route.js";
import { orderRoute } from "./routes/order.route.js";
import { requestRoute } from "./routes/request.route.js";
import { ticketRoute } from "./routes/ticket.route.js";
import { storeRoute } from "./routes/store.route.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8900;
const version = process.env.version || 'v1'
const allSource = '0.0.0.0';
const allowedOrigins = [process.env.CLIENT_URL, 'https://localhost'];

app.use(cookieParser());
// app.use(helmet());
app.use(
    cors({
        // origin: [process.env.CLIENT_URL],
        origin: function (origin, callback) {
            // Allow requests with no origin (like mobile apps, curl requests)
            if (!origin) return callback(null, true);
            if (allowedOrigins.indexOf(origin) === -1) {
                const msg =
                    'The CORS policy for this site does not allow access from the specified Origin.';
                return callback(new Error(msg), false);
            }
            return callback(null, true);
        },
        credentials: true,
        allowedHeaders: [
            'Origin',
            'X-Requested-With',
            'Content-Type',
            'Authorization',
            'Content-Length',
        ],
        exposedHeaders: ['token'],
        methods: 'GET, POST, PUT, DELETE, PATCH',
    })
);
// app.use(bodyParser.json({ limit: "50mb" }));
// app.use(bodyParser.urlencoded({ limit: "20mb", extended: true }));
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(Limiter);

// sanitise the inputs
app.use(MongoSanitizer());
// app.use(Sanitizer) // check object validity again before activating

// save the origins in a log file
app.use((req, res, next) => {
    const origin = req.get('origin') || 'Unknown Origin';
    const logMessage = `${new Date().toISOString()} - Origin: ${origin} - Method: ${req.method
        } - URL: ${req.originalUrl}\n`;

    fs.appendFile('logs/request-log.txt', logMessage, (err) => {
        if (err) {
            console.error('Failed to write to log file:', err);
        }
    });

    next();
});

// endPoints :::: V1 API
app.use('/api/v1', authRoute);
app.use('/api/v1', bottleRoute);
app.use('/api/v1', orderRoute);
app.use('/api/v1', paymentRoute);
app.use('/api/v1', requestRoute);
app.use('/api/v1', storeRoute);
app.use('/api/v1', ticketRoute);
app.use('/api/v1', userRoute);
// app.use('/api/v1', preferenceRoute);
// app.use('/api/v1', agentRoutes);

// health check endpoint from aws load balancer
app.use('/api/v1/health-check', (req, res) => res.sendStatus(200));

// test social buttons
app.use('/isup', (req, res) => {
    res.send(
        `<iframe style="border-radius:12px" src="https://open.spotify.com/embed/track/52iLDrSoRtf9lcgFuLVfqE?utm_source=generator" width="100%" height="352" frameBorder="0" allowfullscreen="" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe>`
        // `<a href='https://wa.me/237672745831?text=Hello%20there!'> The backend is UP (version: ${version}) </a>`
        // "<a href='/api/v1/social/twitter?agreeToTerms=true&phone=+237667676767'> The API is UP </a>"
    );
});

// // crons - JOBS - Test
// app.use(() => {
//     const cronManager = new CronManager();
//     cronManager.everyDay(exRate.getLatesRate())
//     cronManager.everyDay(exRate.getCredits(5000, "XAF"))
// })

// start server
const server = app.listen(PORT, allSource, () => {
    console.log(`Server is running on port ${PORT}`);
});

// start server locally with ssl
const options = {
    key: fs.readFileSync('C:/Windows/System32/cert.key'), // Path to your private key on FANTE PC
    cert: fs.readFileSync('C:/Windows/System32/cert.crt'), // Path to your certificate on FANTE PC
};

// const server = https.createServer(options, app).listen(PORT, () => {
//     console.log(`HTTPS Server running at https://localhost:${PORT}`);
// });

// Log memory usage every 10 seconds
// setInterval(() => {
//     console.log('MEMERY DIAGONATION START');
//     console.log('MEMERY DIAGONATION START');
//     const memoryUsage = process.memoryUsage();
//     console.log('Memory Usage:');
//     console.log(`RSS: ${(memoryUsage.rss / 1024 / 1024).toFixed(2)} MB`); // Resident Set Size
//     console.log(`Heap Total: ${(memoryUsage.heapTotal / 1024 / 1024).toFixed(2)} MB`);
//     console.log(`Heap Used: ${(memoryUsage.heapUsed / 1024 / 1024).toFixed(2)} MB`);
//     console.log(`External: ${(memoryUsage.external / 1024 / 1024).toFixed(2)} MB`);
//     console.log('MEMERY DIAGONATION END');
//     console.log('MEMERY DIAGONATION END');
// }, 10000); // Log every 10 seconds

// handle uncaught async exceptions
process.on('unhandledRejection', (err) => {
    console.log('ERROR : ' + err.message);
    console.log('shutting the server for handling uncaught rejection');
    errorHandler.logErrorsToFile(err);
    server.close(() => {
        process.exit(1);
    });
});

// handle uncaught sync exceptions
process.on('uncaughtException', (err) => {
    console.log('ERROR : ' + err.message);
    console.log('shutting the server for handling uncaught exception');
    errorHandler.logErrorsToFile(err);
    server.close(() => {
        process.exit(1);
    });
});

// handle thrown errors 
app.use(MidErrorHandler);