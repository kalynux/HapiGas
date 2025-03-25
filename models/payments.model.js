import mongoose from 'mongoose';
import { COLLECTION, PAYMENT_GATEWAY, PAYMENT_METHODS, PAYMENT_STATUS, PAYMENT_TYPE } from "../constants/db.constant.js";

const paymentSchema = new mongoose.Schema({
    payerId: {
        type: mongoose.Schema.Types.ObjectId, // Reference to the User for ORDER Payments or Agence for Request Payments model
        required: true,
        index: true,
    },
    receiverId: {
        type: mongoose.Schema.Types.ObjectId, // Reference to the Agency for ORDER Payment or Delivery Agent for Request Payments model
        required: true,
        index: true,
    },
    middleManId: {
        type: String, // Will take the Id of the agent who will receive the payment in cash, or will be 'SYSTEM' for othe rpayment method
        required: false,
    },
    paymentType: {
        type: String,
        enum: Object.keys(PAYMENT_TYPE),
        required: true,
    },
    typeId: {
        type: mongoose.Schema.Types.ObjectId, // Reference to the Order or Request model
        required: true,
        index: true,
    },
    amount: {
        type: Number,
        required: true,
        min: 0, // Amount must be non-negative
    },
    paymentMethod: {
        type: String,
        enum: Object.keys(PAYMENT_METHODS),
        required: true,
    },
    status: {
        type: String,
        enum: Object.keys(PAYMENT_STATUS),
        default: 'PENDING',
    },
    gateway: {
        type: String,
        enum: Object.keys(PAYMENT_GATEWAY),
        required: true
    },
    transactionId: {
        type: String,
        required: true,
        unique: true, // Ensure unique transaction IDs
    },
    additionalInfo: { // Optional field for any extra payment-related information
        type: [String],
        maxlength: 500,
    },
}, { timestamps: true });

const PaymentTransactions = mongoose.model(COLLECTION.PAYMENT_TRANSACTIONS, paymentSchema);
export default PaymentTransactions;
