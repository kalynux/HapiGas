import mongoose from 'mongoose';
import { COLLECTION } from '../constants/db.constant.js';

const agenceStoreSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
    },
    description: String,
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
    contact_number: String,
    website: String,
    facebook: String,
    opening_hours: [
        {
            day: String,
            open: String,
            close: String,
        },
    ],
    services_offered: [String],
    payment_methods: [String],
    bottles: [
        {
            number: Number,
            bottle: {
                type: mongoose.Schema.Types.ObjectId,
                ref: COLLECTION.BOTTLES,
            }
        }
    ],
    ratings: Number,
}, { timestamps: true });

const AgenceStore = mongoose.model(COLLECTION.AGENCE_STORES, agenceStoreSchema);
export default AgenceStore;
