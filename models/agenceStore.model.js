import mongoose from 'mongoose';
import { COLLECTION, PAYMENT_METHODS, ROLE } from '../constants/db.constant.js';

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
    logo: [String],
    banner: [String],
    address: {
        type: String,
        required: true,
    },
    location: {
        longitude: Number,
        latitude: Number,
    },
    contactNumber: [String],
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
    serviceFee: {
        type: Number,
        default: 1000,
        required: true,
        min: 1,
    },
    paymentMethods: {
        type: [String],
        default: Object.keys(PAYMENT_METHODS),
    },
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: COLLECTION.AGENCE_ADMIN,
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
    isActive: {
        type: Boolean,
        default: true,
    },
}, { timestamps: true });

const AgenceStore = mongoose.model(COLLECTION.AGENCE_STORES, agenceStoreSchema);
export default AgenceStore;
