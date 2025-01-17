import mongoose from "mongoose";
import { COLLECTION } from "../constants/db.constant.js";

const ratingSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: COLLECTION.USERS,
        required: true
    },
    agenceId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: COLLECTION.AGENCE_STORES, // Reference to the store of an agence
    },
    agentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: COLLECTION.DELIVERY_AGENT, // Reference to a delivery agent
    },
    rating: {
        type: Number,
        required: true,
        min: 1,
        max: 5
    },
    comment: {
        type: String,
        required: false
    }
}, { timestamps: true });


const Rating = mongoose.model(COLLECTION.RATING, ratingSchema);
export default Rating
