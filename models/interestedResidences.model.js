import mongoose from "mongoose";
import { COLLECTION } from "../constants/db.constant.js";

// this is for the admin to know that some user have interest in thier card
const interestedResidenceschema = new mongoose.Schema({ 
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: COLLECTION.USERS,
        required: true
    },
    residence: {
        type: mongoose.Schema.Types.ObjectId,
        ref: COLLECTION.RESIDENCES,
        required: true
    },
    hotel: {
        type: mongoose.Schema.Types.ObjectId,
        ref: COLLECTION.HOTEL,
        required: true
    },
    contactInfo: {
        type: {
            name: String,
            email: String,
            phone: String,
            details: String,
            // Add more field for the user that is interest to help the admin
        }
    }
});


const InterestedResidences = mongoose.model(COLLECTION.INTERESTED_RESIDENCES, interestedResidenceschema);
export default InterestedResidences
