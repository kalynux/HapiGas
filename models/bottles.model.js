import mongoose from 'mongoose';
import { COLLECTION } from '../constants/db.constant.js';

const bottleSchema = new mongoose.Schema(
    {
        type: {
            type: String,
            required: true,
            default: 'Butane',
        },
        brand: {
            type: String,
            required: true,
        },
        size: {
            type: Number,
            required: true,
        },
        sizeUnit: {
            type: {
                symbol: String,
                label: String,
            },
            required: true,
            default: { symbol: 'Kg', label: 'Kilograms', }
        },
        price: {
            type: Number,
            required: true,
        },
        currency: {
            type: {
                code: {
                    type: String,
                    required: true,
                },
                label: String,
                symbol: String,
            },
            default: { code: 'XAF', symbol: 'FCFA', label: 'CFA Franc BEAC' },
            required: true,
        },
        images: {
            type: [String],
            default: [],
        }
    },
    { timestamps: true }
);

const Bottles = mongoose.model(COLLECTION.BOTTLES, bottleSchema);
export default Bottles;