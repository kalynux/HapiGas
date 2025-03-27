import mongoose from 'mongoose';
import { COLLECTION, ROLE } from "../constants/db.constant.js";

const agenceAdminSchema = new mongoose.Schema(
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
        storeId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: COLLECTION.AGENCE_STORES,
            required: true,
        },
        storeCode: {
            type: String,
            required: true,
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
        region: {
            type: String,
        },
        agreeToTerms: {
            type: Boolean,
            required: true,
        },
        role: {
            type: String,
            default: ROLE.ASSISTANT,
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
        }
    },
    { timestamps: true }
);

const AgenceAdmin = mongoose.model(COLLECTION.AGENCE_ADMIN, agenceAdminSchema);
export default AgenceAdmin;
