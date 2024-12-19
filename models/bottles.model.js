import mongoose from 'mongoose';
import { commissionFeeSchema } from './commissionFee.model.js';
import { contactFeeSchema } from './contactFee.model.js';
import { COLLECTION, displayPriority, FEETYPE, REVIEWSTATE } from '../constants/db.constant.js';

const residenciesSchema = new mongoose.Schema(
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
            default: {symbol: 'Kg', label: 'Kilograms',}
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
                symbol:String,
            },
            required: true,
        },
        images: {
            type: [String],
            default: [],
        }
    },
    { timestamps: true }
);

const Residences = mongoose.model(COLLECTION.RESIDENCES, residenciesSchema);
export default Residences;
