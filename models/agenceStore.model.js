import mongoose from 'mongoose';
import { COLLECTION, ROLE } from '../constants/db.constant.js';
import { required } from "joi";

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
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: COLLECTION.AGENCE_ADMIN,
        required: true,
    },
    totalCashin: {
        type: Number,
        default: 0,
    },
    totalCashout: {
        type: Number,
        default: 0,
    },
    ratings: Number,
}, { timestamps: true });

const AgenceStore = mongoose.model(COLLECTION.AGENCE_STORES, agenceStoreSchema);
export default AgenceStore;
