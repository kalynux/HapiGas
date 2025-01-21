import mongoose from 'mongoose';
import { COLLECTION, ROLE } from '../constants/db.constant.js';
import { Common } from "../services/common.service.js";

const bottleSchema = new mongoose.Schema(
    {
        type: {
            type: String,
            required: true,
            default: 'Butane',
        },
        brand: {
            type: String,
            required: true,
        },
        size: {
            type: Number,
            required: true,
        },
        sizeUnit: {
            type: {
                symbol: String,
                label: String,
            },
            required: true,
            default: { symbol: 'Kg', label: 'Kilograms', }
        },
        price: {
            type: Number,
            required: true,
        },
        currency: {
            type: {
                code: {
                    type: String,
                    required: true,
                },
                label: String,
                symbol: String,
            },
            default: { code: 'XAF', symbol: 'FCFA', label: 'CFA Franc BEAC' },
            required: true,
        },
        images: {
            type: [String],
            default: [],
        },
        publisher: {
            type: mongoose.Schema.Types.ObjectId,
            required: true, // this is the id that will reference the person uploading the bottle
        },
        publisherRole: {
            type: String,
            enum: Object.values(ROLE), // Use enumeration to restrict to 'SELLER' or 'COMPANY'
            required: true,
        },
        updatePublisher: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
        },
        updatePublisherRole: {
            type: String,
            enum: Object.values(ROLE), // Use enumeration to restrict to 'SELLER' or 'COMPANY'
            required: true,
        },
        active: {
            type: Boolean,
            default: true
        }
    },
    { timestamps: true }
);

bottleSchema.virtual('publisherData', {
    ref: function () {
        const common = new Common();
        return common.getCollectionForRole[this.publisherRole];
    },
    localField: 'publisher',
    foreignField: '_id',
    justOne: true,
});

bottleSchema.virtual('updatePublisherData', {
    ref: function () {
        const common = new Common();
        return common.getCollectionForRole[this.updatePublisherRole];
    },
    localField: 'updatePublisher',
    foreignField: '_id',
    justOne: true,
});

const Bottles = mongoose.model(COLLECTION.BOTTLES, bottleSchema);
export default Bottles;