import mongoose from "mongoose";
import { COLLECTION } from "../constants/db.constant.js";

export const contactFeeSchema = new mongoose.Schema({
    contactDate: {
        type: Date,
        default: Date.now
    },
    contactMedium: {
        type: String,
        required: true
    },
    contactingUser: {
        type: mongoose.Schema.Types.ObjectId,
        ref: COLLECTION.USERS,
        required: true
    },
    contactingAGENT: {
        type: mongoose.Schema.Types.ObjectId,
        ref: COLLECTION.USERS,
        required: true
    },
    residenceId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: COLLECTION.RESIDENCES,
        required: true
    },
    hasAnotherOwner: {
        type: Boolean,
        default: false
    },
    feeApplied: {
        amount: { type: Number, required: true },
        currency: { type: String, required: true },
        credits: { type: Number, required: true }
    }
});

const ContactFees = mongoose.model(COLLECTION.CONTACT_FEES, contactFeeSchema);
export default ContactFees