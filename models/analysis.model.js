import mongoose from "mongoose";
import { COLLECTION } from "../constants/db.constant.js";

// use for recommendation and anaylysis
const analysisSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: COLLECTION.USERS,
        required: true
    },
    searches: {
        type: [{}],
    },
    filters: {
        type: [{}],
    }
});

const Analysis = mongoose.model(COLLECTION.ANALYSIS, analysisSchema);
export default Analysis