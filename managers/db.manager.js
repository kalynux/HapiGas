import dbConnection from '../config/dbConfigs/connect.mongo.js';
import Residences from '../models/residences.model.js';
import Comments from '../models/comments.model.js';
import CommissionFee from '../models/commissionFee.model.js';
import HOTEL from '../models/hotel.model.js';
import ContactFees from '../models/contactFee.model.js';
import FlaggedResidences from '../models/flaggedResidences.model.js';
import InterestedResidences from '../models/interestedResidences.model.js';
import LikedResidences from '../models/likedResidences.model.js';
import Analysis from '../models/analysis.model.js';
import Rating from '../models/rating.model.js';
import AGENT from '../models/agence.model.js';
import Users from '../models/users.model.js';
import Utility from '../utils/util.js';
import errorHandler from './error.manager.js';

const utils = new Utility();

export default class DBManager {
    constructor() {
        this.Residences = Residences;
        this.Comments = Comments;
        this.CommissionFee = CommissionFee;
        this.HOTEL = HOTEL;
        this.ContactFees = ContactFees;
        this.FlaggedResidenceslaggedResidences = FlaggedResidences;
        this.InterestedResidences = InterestedResidences;
        this.LikedResidences = LikedResidences;
        this.Rating = Rating;
        this.Analysis = Analysis;
        this.AGENT = AGENT;
        this.Users = Users;

        dbConnection.mongoose();
    }

    db(dbName, deps = 'mongoose') {
        dbConnection[deps](dbName);
    }

    getModel(model) {
        return this[model.toLowerCase()];
    }

    // getModels() {
    //     return {
    //         Residences: this.Residences,
    //         comments: this.comments,
    //         commissionFee: this.commissionFee,
    //         hotel: this.hotel,
    //         contactFees: this.contactFees,
    //         flaggedResidences: this.flaggedResidences,
    //         interestedResidences: this.interestedResidences,
    //         likedResidences: this.likedResidences,
    //         rating: this.rating,
    //         savedResidences: this.savedResidences,
    //         agent: this.agent,
    //         users: this.users
    //     }
    // }

    // Function to create a record
    async save({ modelName, data }) {
        try {
            const newData = new this[modelName](data);
            const result = await newData.save();
            return this.succeed(result);
        } catch (error) {
            console.log(`Error creating ${modelName} record: ${error.message}`);
            return this.failed(error);
        }
    }

    // Function to create many record
    async saveMany({ modelName, data }) {
        try {
            const result = await this[modelName].insertMany(data);
            return this.succeed(result);
        } catch (error) {
            console.log(`Error creating ${modelName} record: ${error.message}`);
            return this.failed(error);
        }
    }

    // Function to read a record
    async getOne({ modelName, filters = {}, restrictions: projection = {} }) {
        const newFilters = filters.conditions ? this.preparedFilter(filters) : filters;
        try {
            const result = await this[modelName].findOne(newFilters, projection);
            return this.succeed(result);
        } catch (error) {
            console.log(`Error reading ${modelName} records: ${error.message}`);
            return this.failed(error);
        }
    }

    // Function to read records
    async getMany({ modelName, filters = {}, restrictions: projection = {} }) {
        const newFilters = filters.conditions ? this.preparedFilter(filters) : filters;
        try {
            const result = await this[modelName].find(newFilters, projection);
            return this.succeed(result);
        } catch (error) {
            console.log(`Error reading ${modelName} records: ${error.message}`);
            return this.failed(error);
        }
    }

    // Function to read records
    async getManyAg({ modelName, filters = {}, restrictions: projection = {} }) {
        const newFilters = filters.conditions ? this.preparedFilter(filters) : filters;
        if (!newFilters?.ag) {
            return this.failed(`Error reading aggregated filters from the filters`);
        }
        try {
            const result = await this[modelName].aggregate(newFilters.ag).exec();
            return this.succeed(result);
        } catch (error) {
            console.log(`Error reading ${modelName} records: ${error.message}`);
            return this.failed(error);
        }
    }

    // Function to read records
    async getManyByRefs({ modelName, filters = {}, restrictions: projection = {}, refs = {} }) {
        const newFilters = filters.conditions ? this.preparedFilter(filters) : filters;
        try {
            let query = this[modelName].find(newFilters, projection);

            if (!refs) return this.failed(error);

            if (Array.isArray(refs)) {
                for (const field of refs) {
                    query = query.populate(field);
                }
            } else {
                query = query.populate(field);
            }

            const result = await query.exec();
            return this.succeed(result);
        } catch (error) {
            console.log(`Error reading ${modelName} records: ${error.message}`);
            return this.failed(error);
        }
    }

    // Function to read records
    async getManyWithPopulated({
        modelName,
        filters = {},
        restrictions: projection = {},
        referenceField = {},
    }) {
        const newFilters = filters.conditions ? this.preparedFilter(filters) : filters;
        try {
            const result = await this[modelName]
                .find(newFilters, projection)
                .populate(referenceField);
            return this.succeed(result);
        } catch (error) {
            console.log(`Error reading ${modelName} records: ${error.message}`);
            return this.failed(error);
        }
    }

    // Function to read records
    async getManyBy2Ref({
        modelName,
        filters = {},
        restrictions: projection = {},
        referenceField = {},
        referenceField2 = {},
    }) {
        const newFilters = filters.conditions ? this.preparedFilter(filters) : filters;
        try {
            const result = await this[modelName]
                .find(newFilters, projection)
                .populate(referenceField)
                .populate(referenceField2);
            return this.succeed(result);
        } catch (error) {
            console.log(`Error reading ${modelName} records: ${error.message}`);
            return this.failed(error);
        }
    }

    // Function to update a record
    async updateOne({
        modelName,
        filters,
        updateData,
        restrictions: projection = {},
        option = {},
    }) {
        const newFilters = this.preparedFilter(filters);
        const newUpdateData = this.preparedFilter(updateData);
        try {
            const updated = await this[modelName].updateOne(newFilters, newUpdateData, option);
            if (!!updated.acknowledged) {
                const result = await this[modelName].findOne(newFilters, projection);
                return this.succeed(result);
            }
            return this.failed(updated);
        } catch (error) {
            console.log(`Error updating ${modelName} record: ${error.message}`);
            return this.failed(error);
        }
    }

    // Function to update records
    async update({ modelName, filters, updateData, restrictions: projection = {}, option = {} }) {
        const newFilters = this.preparedFilter(filters);
        const newUpdateData = this.preparedFilter(updateData);
        try {
            const updated = await this[modelName].updateMany(newFilters, newUpdateData, option);
            if (!!updated.acknowledged) {
                const result = await this[modelName].find(newFilters, projection);
                return this.succeed(result);
            }
            return this.failed(updated);
        } catch (error) {
            console.log(`Error updating ${modelName} record: ${error.message}`);
            return this.failed(error);
        }
    }

    // Function to delete a record
    async deleteOne({ modelName, filters }) {
        const newFilters = this.preparedFilter(filters);
        try {
            const result = await this[modelName].deleteOne(newFilters);
            return this.succeed(result);
        } catch (error) {
            console.log(`Error deleting ${modelName} record: ${error.message}`);
            return this.failed(error);
        }
    }

    // Function to delete records
    async delete({ modelName, filters }) {
        const newFilters = this.preparedFilter(filters);
        try {
            const result = await this[modelName].deleteMany(newFilters);
            return this.succeed(result);
        } catch (error) {
            console.log(`Error deleting ${modelName} record: ${error.message}`);
            return this.failed(error);
        }
    }

    // Function to delete records
    async count({ modelName, filters }) {
        const newFilters = this.preparedFilter(filters);
        try {
            const result = await this[modelName].countDocuments(newFilters);
            return this.succeed(result);
        } catch (error) {
            console.log(`Error deleting ${modelName} record: ${error.message}`);
            return this.failed(error);
        }
    }

    succeed(data) {
        return {
            status: 'ok',
            data,
        };
    }

    failed(data) {
        errorHandler.logErrorsToFile(data);
        return {
            status: 'error',
            data: data.message,
        };
    }

    preparedFilter(filters) {
        if (filters.conditions) return utils.formatFilter(filters);
        return filters;
    }
}
