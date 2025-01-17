import mongoose from 'mongoose';
import { COLLECTION, TICKET_PRIORITY, TICKET_STATUS, TICKET_SUBJECTS } from '../constants/db.constant.js';


const ticketSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId, // Reference to the User model
        required: true,
        index: true,
    },
    agencyId: {
        type: mongoose.Schema.Types.ObjectId, // Reference to the Agency model
        required: true,
        index: true,
    },
    subject: {
        type: String,
        required: true,
        enum: TICKET_SUBJECTS,
    },
    description: {
        type: String,
        required: true,
        minlength: 10, // Minimum length for the description
        maxlength: 1000, // Maximum length for the description
    },
    status: {
        type: String,
        enum: TICKET_STATUS,
        default: 'OPEN',
    },
    priority: {
        type: String,
        enum: TICKET_PRIORITY,
        default: 'Medium',
    },
}, { timestamps: true });

const Tickets = mongoose.model(COLLECTION.TICKETS, ticketSchema);
export default Tickets;
