import mongoose from 'mongoose';
import { COLLECTION, ROLE } from '../constants/db.constant.js';

const deliveryAgentSchema = new mongoose.Schema(
    {
        firstName: {
            type: String,
            required: false,
        },
        lastName: {
            type: String,
            required: false,
        },
        nickname: {
            type: String,
            required: false,
        },
        region: {
            type: String,
        },
        agreeToTerms: {
            type: Boolean,
            required: true,
        },
        avatar: {
            type: String,
            required: false,
        },
        bio: {
            type: String,
            required: false,
        },
        primaryPhone: {
            type: String,
            required: true,
            unique: true,
        },
        paymentNumber: {
            type: String,
            required: false,
            unique: true,
        },
        otherPhones: {
            type: [String],
            required: false,
        },
        whatsapp: {
            type: String,
            required: false,
        },
        role: {
            type: String,
            default: ROLE.DELIVERY_AGENT,
        },
        address: {
            type: String,
            required: true,
        },
        cardId: {
            type: String,
            required: true,
        },
        ratings: {
            type: Number,
            default: 0,
            min: 0,
            max: 5,
        },
        agences: {
            type: [{ type: mongoose.Schema.Types.ObjectId, ref: COLLECTION.AGENCE_STORES }],
            required: false,
        }
    },
    { timestamps: true }
);

const DeliveryAgent = mongoose.model(COLLECTION.DELIVERY_AGENT, deliveryAgentSchema);
export default DeliveryAgent;
