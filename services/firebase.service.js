import { initializeApp } from 'firebase/app';
import { getStorage, ref, getDownloadURL, uploadBytesResumable } from 'firebase/storage';
import dotenv from 'dotenv';
import GoogleService from './google.service.js';
dotenv.config();

export default class FirebaseService extends GoogleService {
    constructor(options) {
        super();
        this.config = {
            apiKey: process.env.FIREBASE_API_KEY,
            authDomain: process.env.FIREBASE_AUTH_DOMAIN,
            databaseURL: process.env.FIREBASE_DATABASE_URL,
            projectId: process.env.FIREBASE_PROJECT_ID,
            storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
            messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID,
            appId: process.env.FIREBASE_APP_ID,
            measurementId: process.env.FIREBASE_MEASUREMENT_ID,
        };

        this.app = initializeApp(this.config);
        this.storageBucket = getStorage();
    }

    set customBucket(bucket) {
        if (!bucket) throw new Error('Please provide a bucket');

        this.storageBucket = getStorage(this.app, bucket);
    }

    async storeFile({ file, path }) {
        try {
            if (!file) throw new Error('Please provide a file to store in Firebase');

            const filePath = `${path}/${file.filename}`;
            const storageRef = ref(this.storageBucket, filePath);
            const metadata = {
                contentType: file.mimetype,
                customMetadata: {
                    canAccess: true,
                },
            };
            // await storageRef.put(file, { metadata: metadata });
            const snapShot = await uploadBytesResumable(storageRef, file.buffer, metadata);
            const downloadUrl = await getDownloadURL(snapShot.ref);

            console.log('Got URL:', downloadUrl);
            return downloadUrl;
        } catch (error) {
            console.log({ 'ERROR GETTING URL': error });
            throw new Error(`Error storing file: ${error.message}`);
        }
    }
}
