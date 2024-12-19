import mongoose from "mongoose";
import { COLLECTION } from "../constants/db.constant.js";

// report the residence
const flaggedResidenceschema = new mongoose.Schema({
    residence: {
        type: mongoose.Schema.Types.ObjectId,
        ref: COLLECTION.RESIDENCES,
        required: true
    },
    flaggedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: COLLECTION.USERS,
        required: true
    },
    reason: {
        type: String,
        required: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const FlaggedResidences = mongoose.model(COLLECTION.FLAGGED_RESIDENCES, flaggedResidenceschema);
export default FlaggedResidences
