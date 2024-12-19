import mongoose from "mongoose";
import { COLLECTION } from "../constants/db.constant.js";

const ratingSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: COLLECTION.USERS,
        required: true
    },
    ratedEntity: {
        type: mongoose.Schema.Types.ObjectId,
        ref: COLLECTION.USERS, // Reference to either AGENT or HOTEL
        required: true
    },
    rating: {
        type: Number,
        required: true,
        min: 1,
        max: 5
    }
}, { timestamps: true });


const Rating = mongoose.model(COLLECTION.RATING, ratingSchema);
export default Rating
