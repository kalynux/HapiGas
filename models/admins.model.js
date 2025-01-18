import mongoose from 'mongoose';
import { COLLECTION, ROLE } from "../constants/db.constant";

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
            email: {
                type: String,
                required: false,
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
    },
    { timestamps: true }
);

const Admins = mongoose.model(COLLECTION.ADMINS, adminSchema);
export default Admins;
