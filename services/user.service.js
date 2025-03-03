import { AGENT_STATUS_IN_STORE, COLLECTION, ROLE } from '../constants/db.constant.js';
import DBManager from '../managers/db.manager.js';
import Utility from '../utils/util.js';
import { Common } from './common.service.js';
import { Resp } from './response.service.js';
import bcrypt from 'bcrypt';

export class UserService {
    constructor(req, res, next) {
        this.req = req;
        this.res = res;
        this.next = next;
        this.utils = new Utility();
        this.restrictions = { __v: 0, password: 0, orders: 0, agreeToTerms: 0 };
        this.common = new Common();
        this.resp = new Resp();
        this.db = new DBManager();
    }

    async getUserInfo({ userId, role }) {
        const modelName = this.common.getCollectionForRole[role]
        return await this.db.getOne({
            modelName,
            filters: { _id: userId },
            restrictions: this.restrictions,
        });
    }

    getMyProfile({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId, role } = req.authInfo;
            const { data, status } = await this.getUserInfo({ userId, role });
            if (status === 'error') return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            resolve(this.resp.getRes(data));
        });
    }

    updateMyProfile({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId, role } = req.authInfo;
            const { password, oldPassword, newPassword, ...updateData } = req.cleanUserInfo;
            const modelName = this.common.getCollectionForRole[role];
            try {
                // Check if sensitive fields are being updated
                const sensitiveFields = ["primaryPhone", "address", "addressDescription", "region", "cardId", "paymentNumber"];
                const isSensitiveUpdate = sensitiveFields.some((field) => updateData[field] !== undefined);

                // Verify password if sensitive fields are being updated
                if (isSensitiveUpdate) {
                    if (!password) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'Password is required for this operation')));
                    }

                    // get user information
                    const { data: userData, status: userStatus } = await this.db.getOne({
                        modelName,
                        filters: { _id: userId },
                        restrictions: { ...this.restrictions, password: 1 },
                    });

                    if (userStatus === 'error' || !userData) return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, userData)));

                    // Compare the provided password with the hashed password
                    const verifiedPassword = await bcrypt.compare(password, userData.password);
                    if (!verifiedPassword) {
                        return resolve(this.resp.getRes(this.resp.getError('auth', 'wrongPassword')));
                    }
                }

                // Handle password update
                if (newPassword && oldPassword) {
                    // get user information
                    const { data: userData, status: userStatus } = await this.db.getOne({
                        modelName,
                        filters: { _id: userId },
                        restrictions: { ...this.restrictions, password: 1 },
                    });

                    if (userStatus === 'error' || !userData) return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, userData)));

                    // Verify the old password
                    const isOldPasswordValid = await bcrypt.compare(oldPassword, userData.password);

                    if (!isOldPasswordValid) {
                        return resolve(this.resp.getRes(this.resp.getError('auth', 'wrongPassword')));
                    }

                    // Hash the new password
                    updateData.password = await bcrypt.hash(newPassword, 12);
                }

                // Update the user's profile in the database
                const { data: updatedUser, status: updateStatus } = await this.db.updateOne({
                    modelName,
                    filters: { _id: userId }, // Filter by user ID
                    updateData, // Fields to update
                    restrictions: this.restrictions, // Optional restrictions
                });

                if (updateStatus === 'error' || !updatedUser) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, updatedUser)));
                }

                // Return success response with updated profile data
                return resolve(this.resp.setCustomRes({
                    response: this.resp.getRes(updatedUser),
                    message: 'Profile updated successfully',
                    field: 'info',
                }));
            } catch (error) {
                console.error('Error in updateMyProfile:', error.message);
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, error)));
            }
        });
    }

    async updateStoreAgentCashoutAmount(data) {
        Object.keys(data).forEach(async key => {
            const amount = data[key].amount;
            const userId = data[key]._id;
            const role = data[key].role;
            const modelName = this.common.getCollectionForRole[role]
            return await this.db.updateOne({
                modelName,
                filters: { _id: userId },
                updateData: { $inc: { totalCashin: amount } },
                restrictions: { _id: 1 },
            });
        })


    }
}
