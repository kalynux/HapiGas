import mongoose from 'mongoose';
import { COLLECTION } from "../constants/db.constant.js";
import { Common } from "../services/common.service.js";


const logsSchema = new mongoose.Schema({
    actioner: {
        type: mongoose.Schema.Types.ObjectId,
    },
    actionerRole: {
        type: String,
    },
    actionerStore: {
        type: mongoose.Schema.Types.ObjectId,
        ref: COLLECTION.AGENCE_STORES
    },
    action: {
        type: String,
    },
    data: {
        type: String,
    }
}, { timestamps: true });


logsSchema.virtual('actionerData', {
    ref: function () {
        const common = new Common();
        return common.getCollectionForRole[this.actionerRole];
    },
    localField: 'actioner',
    foreignField: '_id',
    justOne: true,
});

const Logs = mongoose.model(COLLECTION.LOGS, logsSchema);
export default Logs;
