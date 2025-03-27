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
        nickName: {
            type: String,
            required: false,
        },
        username: {
            type: String,
            required: false,
            unique: true,
            sparse: true,
        },
        email: {
            type: String,
            required: false,
            unique: true,
            sparse: true,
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
            sparse: true,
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
        isVerify: {
            type: Boolean,
            default: false,
        },
        delivery_fee: {
            standard: {
                type: Number,
                default: 500,
                min: 1
            },
            express: {
                type: Number,
                min: 1
            },
        },
        ratings: {
            type: Number,
            default: 0,
            min: 0,
            max: 5,
        },
        notchRecipientId: {
            type: String,
            required: false,
        },
        totalCashin: {
            type: Number,
            default: 0,
        },
        totalCashout: {
            type: Number,
            default: 0,
        }
    },
    { timestamps: true }
);

const DeliveryAgent = mongoose.model(COLLECTION.DELIVERY_AGENT, deliveryAgentSchema);
export default DeliveryAgent;
