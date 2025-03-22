import mongoose from 'mongoose';
import { COLLECTION, ORDER_STATUS, PAYMENT_METHODS } from "../constants/db.constant.js";


const orderSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId, // Reference to the User model
        required: true,
        index: true,
        ref: COLLECTION.USERS
    },
    storeId: {
        type: mongoose.Schema.Types.ObjectId, // Reference to the Agency model
        required: true,
        index: true,
        ref: COLLECTION.AGENCE_STORES
    },
    agentId: {
        type: mongoose.Schema.Types.ObjectId, // Reference to the Agent model
        // required: true,
        default: null,
        index: true,
        ref: COLLECTION.DELIVERY_AGENT
    },
    agentAssignedAt: {
        type: Date, // Timestamp when agentId is assigned
        default: null,
    },
    agentCheckId: {
        type: String, // Store the job ID for cancellation
        default: null,
    },
    orderCode: {
        type: String,
        required: true,
        unique: true, // Order code must be unique
    },
    userOrderCode: {
        type: Number,
        required: true,
    },
    storeOrderCode: {
        type: Number,
        required: true,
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
            unitPrice: {
                type: Number,
                required: true,
                min: 1, // Price must not be negative
            },
            totalPrice: {
                type: Number,
                required: true,
                min: 1, // Total price must not be negative
            }
        },
    ],
    deliveryChargeFee: {
        type: Number,
        min: 0,
        default: 0,
    },
    deliveryPercentFee: {
        type: Number,
        min: 0,
        default: 0,
    },
    totalServiceFee: {
        type: Number,
        default: 0,
        required: true,
        min: 0,
    },
    totalDeliveryFee: {
        type: Number,
        default: 0,
        required: true,
        min: 0,
    },
    totalFee: {
        type: Number,
        required: true,
        min: 1,
    },
    totalAmount: {
        type: Number,
        required: true,
        min: 1,
    },
    paymentInfo: {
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
            default: 0,
        },
        amountLeft: {
            type: Number,
            min: 0,
            default: 0,
        },
        paymentTransactionId: [
            {
                type: mongoose.Schema.Types.ObjectId, // Reference to the PaymentTransaction model
                ref: COLLECTION.PAYMENT_TRANSACTIONS,
            }
        ],
    },
    status: {
        type: String,
        enum: Object.keys(ORDER_STATUS),
        default: ORDER_STATUS.PENDING,
    },
    deliveryAddress: {
        type: String,
        required: true,
    },
    published: { // will be true when placing the order is completed (after payment if required),
        type: Boolean,
        default: false,
    }
}, { timestamps: true });

const Orders = mongoose.model(COLLECTION.ORDERS, orderSchema);
export default Orders;
