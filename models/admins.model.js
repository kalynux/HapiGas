import mongoose from 'mongoose';
import { COLLECTION, ROLE } from "../constants/db.constant.js";

const adminSchema = new mongoose.Schema(
    {
        firstName: {
            type: String,
            required: false,
        },
        lastName: {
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
        primaryPhone: {
            type: String,
            required: true,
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
        region: {
            type: String,
        },
        agreeToTerms: {
            type: Boolean,
            required: true,
        },
        role: {
            type: String,
            default: ROLE.SUPER_ASSISTANT,
        },
        password: {
            type: String,
            required: true,
        },
        address: {
            type: String,
            required: true,
        },
        bio: {
            type: String,
            required: false,
        },
        cardId: {
            type: String,
            required: true,
        },
        isVerify: {
            type: Boolean,
            default: false,
        },
        isActive: {
            type: Boolean,
            default: true,
        },
        notchRecipientId: {
            type: String,
            required: false,
        }
    },
    { timestamps: true }
);

const Admins = mongoose.model(COLLECTION.ADMINS, adminSchema);
export default Admins;
