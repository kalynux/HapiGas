import mongoose from "mongoose";
import { COLLECTION } from "../constants/db.constant.js";

const likedResidenceschema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: COLLECTION.USERS,
        required: true
    },
    residences: {
        type: [mongoose.Schema.Types.ObjectId],
        ref: COLLECTION.RESIDENCES,
        required: true
    }
});

const LikedResidences = mongoose.model(COLLECTION.LIKED_RESIDENCES, likedResidenceschema);
export default LikedResidences