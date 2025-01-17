import mongoose from 'mongoose';
import { COLLECTION, ROLE } from "../constants/db.constant";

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
            email: {
                type: String,
                required: false,
            },
            primaryPhone: {
                type: String,
                required: true,
                unique: true,
            },
            momoPaymentNumber: {
                type: String,
                required: false,
                unique: true,
            },
            omPaymentNumber: {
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
    },
    { timestamps: true }
);

const AgenceAdmin = mongoose.model(COLLECTION.AGENCE_ADMIN, agenceAdminSchema);
export default AgenceAdmin;
