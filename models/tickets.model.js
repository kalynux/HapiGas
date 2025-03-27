import mongoose from 'mongoose';
import { COLLECTION, TICKET_PRIORITY, TICKET_STATUS, TICKET_SUBJECTS } from '../constants/db.constant.js';
import { Common } from "../services/common.service.js";


const ticketSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        index: true,
    },
    userRole: {
        type: String,
        required: true,
    },
    agencyId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        index: true,
    },
    assignedTo: {
        type: mongoose.Schema.Types.ObjectId,
        index: true,
        default: null,
    },
    assignedRole: {
        type: String,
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
        minlength: 10,
        maxlength: 1000,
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
        default: 'MEDIUM',
    },
    ticketCode: {
        type: String,
        required: true,
        index: true,
    },
}, { timestamps: true });


ticketSchema.virtual('userInfo', {
    ref: function () {
        const common = new Common();
        return common.getCollectionForRole[this.userRole];
    },
    localField: 'userId',
    foreignField: '_id',
    justOne: true,
});


ticketSchema.virtual('assignedToInfo', {
    ref: function () {
        const common = new Common();
        return common.getCollectionForRole[this.assignedRole];
    },
    localField: 'assignedTo',
    foreignField: '_id',
    justOne: true,
});

const Tickets = mongoose.model(COLLECTION.TICKETS, ticketSchema);
export default Tickets;
