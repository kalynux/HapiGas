import mongoose from 'mongoose';
import { AGENT_STATUS_IN_STORE, COLLECTION } from '../constants/db.constant.js';

const agenceStoreDeliveryAgentSchema = new mongoose.Schema({
    storeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: COLLECTION.AGENCE_STORES,
        required: true,
    },
    agentId: {
        type: mongoose.Schema.Types.ObjectId, // Reference to the Delivery Agent model
        ref: COLLECTION.DELIVERY_AGENT,
        required: true,
    },
    requestStatus: {
        type: String,
        enum: Object.keys(AGENT_STATUS_IN_STORE), // Status of the request
        default: AGENT_STATUS_IN_STORE.PENDING,
    },
    roleRequesting: {
        type: String,
        enum: ['DELIVERY_AGENT', 'ASSISTANT', 'ADMIN'],
        required: true,
    },
    logInfo: {
        type: String,
        required: true,
    }
}, { timestamps: true });

const AgenceStoreDeliveryAgent = mongoose.model(COLLECTION.AGENCE_STORE_DELIVERY_AGENT, agenceStoreDeliveryAgentSchema);
export default AgenceStoreDeliveryAgent;
