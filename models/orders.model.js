import mongoose from 'mongoose';
import { COLLECTION, ORDER_STATUS, PAYMENT_METHODS } from "../constants/db.constant";


const orderSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId, // Reference to the User model
        required: true,
        index: true,
        ref: COLLECTION.USERS
    },
    agencyId: {
        type: mongoose.Schema.Types.ObjectId, // Reference to the Agency model
        required: true,
        index: true,
        ref: COLLECTION.AGENCE_STORES
    },
    agentId: {
        type: mongoose.Schema.Types.ObjectId, // Reference to the Agent model
        required: true,
        index: true,
        ref: COLLECTION.DELIVERY_AGENT
    },
    orderItems: [
        {
            gasBottleId: {
                type: mongoose.Schema.Types.ObjectId, // Reference to the Gas Bottle model
                required: true,
                ref: COLLECTION.BOTTLES
            },
            quantity: {
                type: Number,
                required: true,
                min: 1, // Minimum quantity must be 1
            },
            service_price: {
                type: Number,
                required: true,
                min: 0, // Price must not be negative
            },
        },
    ],
    totalAmount: {
        type: Number,
        required: true,
        min: 0, // Total amount must not be negative
    },
    paymentMethod: {
        type: String,
        enum: Object.keys(PAYMENT_METHODS),
        required: true,
    },
    paidStatus: {
        type: Boolean,
        default: false,
    },
    amountPaid: {
        type: Number,
        min: 0,
    },
    amountLeft: {
        type: Number,
        min: 0,
    },
    paymentTransactionId: [
        {
            type: mongoose.Schema.Types.ObjectId, // Reference to the PaymentTransaction model
            required: true,
            ref: COLLECTION.PAYMENT_TRANSACTIONS,
        }
    ],
    status: {
        type: String,
        enum: ORDER_STATUS,
        default: 'PENDING',
    },
    deliveryAddress: {
        type: String,
        required: true,
    },
}, { timestamps: true });

const Tickets = mongoose.model(COLLECTION.TICKETS, ticketSchema);
export default Tickets;
