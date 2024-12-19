import mongoose from 'mongoose';
import { COLLECTION } from '../constants/db.constant.js';

const hotelSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
        },
        description: String,
        plan: {
            type: String,
            required: true,
            default: 'BASIC-HOTEL',
        },
        address: {
            type: String,
            required: true,
        },
        website: String,
        facebook: String,
        phone: String,
        whatsapp: String,
        logo: String,
        banner: String,
    },
    { timestamps: true }
);

const HOTEL = mongoose.model(COLLECTION.HOTEL, hotelSchema);
export default HOTEL;
