import mongoose from 'mongoose';
import { COLLECTION, ROLE } from '../constants/db.constant.js';

const userSchema = new mongoose.Schema(
    {
        username: {
            type: String,
            required: false,
            unique: true,
            sparse: true,
        },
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
            unique: true,
            sparse: true,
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
        avatar: {
            type: String,
            required: false,
        },
        agreeToTerms: {
            type: Boolean,
            required: true,
        },
        role: {
            type: String,
            default: ROLE.USER,
        },
        whatsapp: {
            type: String,
            required: false,
        },
        address: {
            type: String,
            required: true,
        },
        addressDescription: {
            type: String,
            required: true,
        },
        password: {
            type: String,
            required: false,
        },
        isVerify: {
            type: Boolean,
            default: false,
        },
        // bottles: {
        //     type: [mongoose.Schema.Types.ObjectId],
        //     ref: COLLECTION.BOTTLES
        // },
        bottles: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: COLLECTION.BOTTLES
        }],
        orders: {
            type: [mongoose.Schema.Types.ObjectId],
            ref: COLLECTION.ORDERS
        },
        notchRecipientId: {
            type: String,
            required: false,
        }
    },
    { timestamps: true }
);

const Users = mongoose.model(COLLECTION.USERS, userSchema);
export default Users;
