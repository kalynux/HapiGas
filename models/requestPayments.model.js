import mongoose from 'mongoose';
import { COLLECTION, PAYMENT_REQUEST_STATUS, PAYMENT_TYPE } from "../constants/db.constant.js";


const requestPaymentSchema = new mongoose.Schema({
    approverId: {
        type: mongoose.Schema.Types.ObjectId, // Reference to the Delivery Agent model
        index: true,
    },
    requesterId: {
        type: mongoose.Schema.Types.ObjectId, // Reference to the Agency model
        required: true,
        index: true,
    },
    storeId: {
        type: mongoose.Schema.Types.ObjectId, // Reference to the Store model
        index: true,
    },
    approverRole: {
        type: String,
    },
    requesterRole: {
        type: String,
        required: true,
    },
    requestType: {
        type: String,
        enum: Object.keys(PAYMENT_TYPE),
        required: true,
        index: true,
    },
    typeId: {
        type: mongoose.Schema.Types.ObjectId, // Reference to the order for teh request if refund
        ref: COLLECTION.ORDERS,
        index: true,
    },
    amount: {
        type: Number,
        required: true,
        min: 1999, // atleast 2000
    },
    reason: {
        type: String,
        required: true,
        maxlength: 250, // Reason for requesting payment
    },
    paymentTransactionId: [
        {
            type: mongoose.Schema.Types.ObjectId, // Reference to the PaymentTransaction model
            ref: COLLECTION.PAYMENT_TRANSACTIONS,
        }
    ],
    status: {
        type: String,
        enum: Object.keys(PAYMENT_REQUEST_STATUS),
        default: PAYMENT_REQUEST_STATUS.PENDING,
    },
    additionalInfo: {
        type: [String],
    },
}, { timestamps: true });

const RequestPayments = mongoose.model(COLLECTION.REQUEST_PAYMENTS, requestPaymentSchema);
export default RequestPayments;
