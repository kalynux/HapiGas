import mongoose from "mongoose";
import { COLLECTION } from "../constants/db.constant.js";

export const commissionFeeSchema = new mongoose.Schema({
    date: {
        type: Date,
        default: Date.now
    },
    payerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: COLLECTION.USERS,
    },
    puchaserId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: COLLECTION.USERS,
    },
    purchaserPhone: {
        type: String,
    },
    paymentStatus: {
        type: String,
        required: true // ['complete', 'failed']
    },
    paymentReason: {
        type: String,
    },
    amountPaid: {
        type: Number,
        required: true
    },
    amountLeftToPay: {
        type: Number,
        required: true,
        default: 0
    },
    trans_reference: {
        type: String,
    },
    currency: {
        type: String,
    },
    OPTRXREF: {
        type: String,
    },
    referenceId: {
        type: String,
    },
    paymentPhone: {
        type: String,
    }
});

const CommissionFee = mongoose.model(COLLECTION.COMMISSION_FEE, commissionFeeSchema);
export default CommissionFee;