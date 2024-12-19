import mongoose from 'mongoose';
import { COLLECTION } from '../constants/db.constant.js';

const agenceSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
        },
        description: String,
        credits: {
            type: Number,
            required: true,
            default: 0,
        },
        logo: String,
        banner: String,
        address: {
            type: String,
            required: true,
        },
        location: {
            longitude: Number,
            latitude: Number,
        },
        website: String,
        facebook: String,
    },
    { timestamps: true }
);

const AGENCE = mongoose.model(COLLECTION.AGENCE, agenceSchema);
export default AGENCE;
