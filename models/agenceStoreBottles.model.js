import mongoose from 'mongoose';
import { COLLECTION } from '../constants/db.constant.js';

const agenceStoreBottlesSchema = new mongoose.Schema({
    storeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: COLLECTION.AGENCE_STORES,
    },
    bottles: [
        {
            number: Number,
            bottle: {
                type: mongoose.Schema.Types.ObjectId,
                ref: COLLECTION.BOTTLES,
            }
        }
    ],
}, { timestamps: true });

const AgenceStoreBottles = mongoose.model(COLLECTION.AGENCE_STORE_BOTTLES, agenceStoreBottlesSchema);
export default AgenceStoreBottles;
