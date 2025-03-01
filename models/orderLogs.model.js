import mongoose from 'mongoose';
import { COLLECTION, ORDER_STATUS, PAYMENT_METHODS } from "../constants/db.constant.js";


const orderLogsSchema = new mongoose.Schema({
    info: {
        type: String,
        required: true,
    }
}, { timestamps: true });

const OrderLogs = mongoose.model(COLLECTION.ORDER_LOGS, orderLogsSchema);
export default OrderLogs;
