import mongoose from "mongoose";
import { COLLECTION } from "../constants/db.constant.js";

const commentSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: COLLECTION.USERS,
        required: true
    },
    hotel: {
        type: mongoose.Schema.Types.ObjectId,
        ref: COLLECTION.HOTEL,
        required: true
    },
    text: {
        type: String,
        required: true
    }
});

const Comments = mongoose.model(COLLECTION.COMMENTS, commentSchema);

export default Comments;
