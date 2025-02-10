import mongoose from 'mongoose';
import { COLLECTION, TICKET_PRIORITY, TICKET_STATUS, TICKET_SUBJECTS } from '../constants/db.constant.js';


const ticketSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId, // Reference to the User model
        required: true,
        index: true,
    },
    userRole: {
        type: mongoose.Schema.Types.ObjectId, // Reference to the User model
        required: true,
        index: true,
    },
    agencyId: {
        type: mongoose.Schema.Types.ObjectId, // Reference to the Agency model
        required: true,
        index: true,
    },
    assignedTo: {
        type: mongoose.Schema.Types.ObjectId, // Reference to the Agency model
        index: true,
        default: null,
    },
    assignedRole: {
        type: mongoose.Schema.Types.ObjectId, // Reference to the Agency model
        index: true,
        default: null,
    },
    subject: {
        type: String,
        required: true,
        enum: Object.values(TICKET_SUBJECTS),
    },
    description: {
        type: String,
        required: true,
        minlength: 10, // Minimum length for the description
        maxlength: 1000, // Maximum length for the description
    },
    updateNotes: {
        type: [String],
        default: [],
    },
    status: {
        type: String,
        enum: Object.keys(TICKET_STATUS),
        default: 'OPEN',
    },
    priority: {
        type: String,
        enum: Object.keys(TICKET_PRIORITY),
        default: 'Medium',
    },
    ticketCode: {
        type: String,
        required: true,
        unique: true,
        index: true,
    },
}, { timestamps: true });

const Tickets = mongoose.model(COLLECTION.TICKETS, ticketSchema);
export default Tickets;
