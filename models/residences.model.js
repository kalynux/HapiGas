import mongoose from 'mongoose';
import { commissionFeeSchema } from './commissionFee.model.js';
import { contactFeeSchema } from './contactFee.model.js';
import { COLLECTION, displayPriority, FEETYPE, REVIEWSTATE } from '../constants/db.constant.js';

const residenciesSchema = new mongoose.Schema(
    {
        purpose: {
            type: String,
            required: true,
        },
        category: {
            type: String,
            required: true,
        },
        style: {
            type: String,
            required: true,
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
                label: { type: String },
                symbol: { type: String },
            },
            required: true,
        },
        period: {
            type: String,
            required: true,
        },
        advance: {
            type: Number,
        },
        occupancy: {
            type: Number,
        },
        recurrentPay: {
            type: Number,
        },
        country: {
            type: String,
        },
        region: {
            type: String,
        },
        address: {
            type: String,
            required: true,
        },
        isAgent: {
            type: Boolean,
            default: false,
        },
        title: {
            type: String,
        },
        description: {
            type: String,
        },
        bedrooms: {
            type: Number,
        },
        bathrooms: {
            type: Number,
        },
        lengthx: {
            type: Number,
        },
        widthx: {
            type: Number,
        },
        amenities: {
            type: [
                {
                    icon: String,
                    name: String,
                },
            ],
        },
        location: {
            type: String,
        },
        fromRoad: {
            type: Number,
        },
        images: {
            type: [String],
            required: true,
        },
        videos: {
            type: [String],
            required: true,
        },
        publisherType: {
            type: String,
            required: true,
        },
        privateId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: COLLECTION.USERS,
        },
        agentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: COLLECTION.AGENT,
        },
        useAccountContact: {
            type: Boolean,
            default: false,
        },
        contacts: {
            type: {
                email: String,
                phone: String,
                whatsapp: String,
                facebook: String,
                website: String,
            },
        },
        canPublish: {
            type: Boolean,
            default: true,
        },
        isActive: {
            type: Boolean,
            default: true,
        },
        review: {
            type: String,
            default: REVIEWSTATE.NULL,
        },
        displayPriority: {
            type: Number,
            default: displayPriority.normal,
        },
    },
    { timestamps: true }
);

const Residences = mongoose.model(COLLECTION.RESIDENCES, residenciesSchema);
export default Residences;
