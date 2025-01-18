import mongoose from 'mongoose';
import { COLLECTION } from '../constants/db.constant.js';

const agenceStoreSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
    },
    storeCode: {
        type: String,
        required: true,
        unique: true,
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
    contactNumber: String,
    website: String,
    facebook: String,
    openingHours: [
        {
            day: String,
            open: String,
            close: String,
        },
    ],
    servicesOffered: [String],
    paymentMethods: [String],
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
