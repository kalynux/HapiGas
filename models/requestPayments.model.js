import mongoose from 'mongoose';
import { COLLECTION, PAYMENT_METHODS, PAYMENT_REQUEST_STATUS, PAYMENT_STATUS } from "../constants/db.constant";


const requestPaymentSchema = new mongoose.Schema({
    deliveryAgentId: {
        type: mongoose.Schema.Types.ObjectId, // Reference to the Delivery Agent model
        required: true,
        index: true,
    },
    agencyId: {
        type: mongoose.Schema.Types.ObjectId, // Reference to the Agency model
        required: true,
        index: true,
    },
    amount: {
        type: Number,
        required: true,
        min: 0, // Amount must be non-negative
    },
    reason: {
        type: String,
        required: true,
        maxlength: 250, // Reason for requesting payment
    },
    status: {
        type: String,
        enum: PAYMENT_REQUEST_STATUS,
        default: 'PENDING',
    },
    requestDate: {
        type: Date,
        default: Date.now,
    },
    additionalInfo: {
        type: String,
        maxlength: 500, // Optional field for additional information
    },
}, { timestamps: true });

const RequestPayments = mongoose.model(COLLECTION.REQUEST_PAYMENTS, requestPaymentSchema);
export default RequestPayments;
