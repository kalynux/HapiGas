import { AGENT_STATUS_IN_STORE, COLLECTION, ROLE } from '../constants/db.constant.js';
import DBManager from '../managers/db.manager.js';
import Utility from '../utils/util.js';
import { Common } from './common.service.js';
import { Resp } from './response.service.js';
import { AuthService } from "./auth.service.js";
import bcrypt from 'bcrypt';

export class UserService extends AuthService {
    constructor(req, res, next) {
        super();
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
                const sensitiveFields = ["primaryPhone", "address", "region", "cardId", "paymentNumber"];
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


    async fetchStoreInfo({ storeId: _id, restrictions = {} }) {
        return await this.db.getOne({
            modelName: COLLECTION.AGENCE_STORES,
            filters: { _id },
            restrictions: { ...this.restrictions, ...restrictions },
        });
    }

    async fetchStoreBottles({ storeId, restrictions = {} }) {
        return await this.db.getOne({
            modelName: COLLECTION.AGENCE_STORE_BOTTLES,
            filters: { storeId },
            restrictions: { ...this.restrictions, ...restrictions },
        });
    }

    getStores({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { conditions, ag } = req.body.params;

            console.log("body" + JSON.stringify(req.body.params))

            const { data, status } = await this.db[`${ag ? 'getManyAg' : 'getMany'}`]({
                modelName: COLLECTION.AGENCE_STORES,
                filters: { conditions, ag },
                restrictions: { ...this.restrictions, storeCode: 0 },
            });

            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            }

            return resolve(this.resp.getRes(data));
        });
    }

    getAllStores({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { conditions, ag } = req.body.params;

            console.log("body" + JSON.stringify(req.body.params))

            const { data, status } = await this.db[`${ag ? 'getManyAg' : 'getMany'}`]({
                modelName: COLLECTION.AGENCE_STORES,
                filters: { conditions, ag }
            });

            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            }

            return resolve(this.resp.getRes(data));
        });
    }

    getStoreInfo({ req, res }) { // this will return store info with insensitive information (storeCode)
        return new Promise(async (resolve, reject) => {
            const { role } = req.authInfo;
            const { storeId } = req.body.params;

            try {
                // Validate input data
                if (!storeId) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Store ID is required")));
                }

                // Fetch store information with insensitive fields only
                const { data: storeInfo, status: fetchInfoStatus } = await this.fetchStoreInfo({
                    storeId,
                    restrictions: { storeCode: 0 },
                });

                if (fetchInfoStatus === 'error' || !storeInfo) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, storeInfo)));
                }

                // Fetch store bottles only
                const { data: storeBottles, status: fetchBottlesStatus } = await this.fetchStoreBottles({ storeId, restrictions: { bottles: 1 } });

                if (fetchBottlesStatus === 'error' || !storeBottles) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, storeBottles)));
                }

                // Return success response with store information
                return resolve(this.resp.setCustomRes({
                    response: this.resp.getRes({ ...storeInfo, bottles: storeBottles.bottles }),
                    message: 'Store information fetched successfully',
                    field: 'info',
                }));
            } catch (error) {
                error.message = 'Error in getStoreInfo:', error.message
                throw error;
            }
        });
    }

    getStoreProfile({ req, res }) { // this return all the store data
        return new Promise(async (resolve, reject) => {
            const { storeId } = req.authInfo; // Store ID from request parameters

            try {
                // Validate input data
                if (!storeId) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Store ID is required")));
                }

                // Fetch all store data
                const { data: storeData, status: fetchStatus } = await this.fetchStoreInfo({ storeId });

                if (fetchStatus === 'error' || !storeData) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, storeData)));
                }

                // Return success response with store profile data
                return resolve(this.resp.setCustomRes({
                    response: this.resp.getRes(storeData),
                    message: 'Store profile fetched successfully',
                    field: 'info',
                }));
            } catch (error) {
                error.message = 'Error in getStoreProfile:', error.message
                throw error;
            }
        });
    }

    updateStoreProfile({ req, res }) {
        const ALLOWED_UPDATE_FIELDS = [
            'paymentMethods',
            'servicesOffered',
            'openingHours',
            'website',
            'facebook',
            'banner',
            'description',
        ];
        return new Promise(async (resolve, reject) => {
            const { userId, role: userRole, storeId } = req.authInfo;
            const updateData = req.cleanStoreData; // Extract storeId and the rest of the data

            // Filter out disallowed fields
            const allowedUpdates = {};
            for (const key in updateData) {
                if (ALLOWED_UPDATE_FIELDS.includes(key)) {
                    allowedUpdates[key] = updateData[key];
                }
            }

            // Check if any disallowed fields were attempted to be updated
            const disallowedFields = Object.keys(updateData).filter(
                (key) => !ALLOWED_UPDATE_FIELDS.includes(key)
            );
            if (disallowedFields.length > 0) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, `The following fields cannot be updated: ${disallowedFields.join(', ')}. Please contact the development team for assistance.`)));
            }

            // If no allowed fields are provided, return an error
            if (Object.keys(allowedUpdates).length === 0) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'No valid fields provided for update')));
            }

            const { data, status } = await this.db.updateOne({
                modelName: COLLECTION.AGENCE_STORES,
                filters: { _id: storeId },
                updateData: allowedUpdates,
                restrictions: this.restrictions,
            });

            if (status === 'error' || !data) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            }

            return resolve(this.resp.getRes(data));
        });
    }

    getStoreAssistants({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { storeId } = req.authInfo;

            const { data, status } = await this.db.getMany({
                modelName: COLLECTION.AGENCE_ADMIN,
                filters: { storeId },
                restrictions: { ...this.restrictions, storeId: 0, storeCode: 0, cardId: 0 },
                // sort: { createdAt: -1 },
            })

            if (status === 'error' || !data) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            }

            return resolve(this.resp.getRes(data));
        })
    }

    addAssistantToStore({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const assistantData = req.cleanData; // Validated assistant data from middleware
            const { userId, role: userRole } = req.authInfo;

            // Auto-generate a password in Uppercase
            assistantData.password = (this.utils.generateRandomString({ type: 'character', length: 8 })).toUpperCase();

            // Set default role to ASSISTANT
            assistantData.role = ROLE.ASSISTANT;

            // Save the assistant to the database
            const { data, status } = await this.db.save({
                modelName: COLLECTION.AGENCE_ADMIN,
                data: assistantData
            });

            if (status === 'error' || !data) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            }

            return resolve(this.resp.getRes(data));
        });
    }

    deleteAssitantFromStore({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId, role: userRole } = req.authInfo;
            const { assistantId } = req.body.params;

            const { data, status } = await this.db.deleteOne({
                modelName: COLLECTION.AGENCE_ADMIN,
                filters: { _id: assistantId },
                restrictions: this.restrictions,
            })

            if (status === 'error' || !data) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            }

            return resolve(this.resp.getRes(data));
        });
    }

    getAgentInStore({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId, role, storeId } = req.authInfo; // Authenticated user ID
            const { status } = req.body; // Optional filters

            try {
                const filters = {
                    ...(status ? { status } : {}),
                    ...(role === ROLE.DELIVERY_AGENT ? { agentId: userId } : { storeId }),
                };

                const { data: agentInStore, status: fetchStatus } = await this.db.getMany({
                    modelName: COLLECTION.AGENCE_STORE_DELIVERY_AGENT,
                    filters,
                    restrictions: { ...this.restrictions, logInfo: 0, roleRequesting: 0 },
                });

                if (fetchStatus === 'error' || !agentInStore) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, agentInStore)));
                }

                return resolve(this.resp.getRes(agentInStore));
            } catch (error) {
                error.message = `Error in ${req.backAction || 'getAgentInStore'}: ${error.message}`;
                throw error;
            }
        });
    }

    requestAddAgentToStore({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId, role, storeId } = req.authInfo;
            const { storeId: agencyId, agentId } = req.body.params;
            const isAgent = role === ROLE.DELIVERY_AGENT;

            const requestPayload = isAgent ? { storeId: agencyId, agentId: userId } : { storeId, agentId };
            const logInfo = JSON.stringify({
                action: 'Request',
                userId,
                timestamp: new Date(),
            })

            const { data, status } = await this.db.save({
                modelName: COLLECTION.AGENCE_STORE_DELIVERY_AGENT,
                data: { ...requestPayload, roleRequesting: role, logInfo },
                restrictions: this.restrictions,
            });

            if (status === 'error' || !data) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            }

            return resolve(this.resp.getRes("Your request was successfully submitted."));
        });
    }

    changeAgentStatusInStore({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId, role, storeId } = req.authInfo;
            const { newStatus, linkId } = req.body.params;

            const { data: existingLinkData, status: existingLinkStatus } = await this.db.getOne({
                modelName: COLLECTION.AGENCE_STORE_DELIVERY_AGENT,
                filters: { _id: linkId },
                restrictions: this.restrictions,
            })

            if (existingLinkStatus === 'error' || !existingLinkData) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, existingLinkData)));
            }

            const isBlocking = newStatus === AGENT_STATUS_IN_STORE.BLOCKED;
            const isAgentRequest = existingLinkData.roleRequesting === ROLE.DELIVERY_AGENT;

            const canUpdate = {
                [ROLE.ADMIN]: isBlocking ? true : isAgentRequest ? true : false,
                [ROLE.DELIVERY_AGENT]: isBlocking ? true : isAgentRequest ? false : true,
                [undefined]: false,
            }

            if (!canUpdate[role]) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'You are not authorized to update this agent status')));
            }

            const logInfo = JSON.stringify({
                action: 'Changing Status',
                oldStatus: existingLinkData.status,
                newStatus,
                userId,
                timestamp: new Date(),
            })

            const { data, status } = await this.db.save({
                modelName: COLLECTION.AGENCE_STORE_DELIVERY_AGENT,
                data: { status: newStatus, logInfo },
                restrictions: this.restrictions,
            });

            if (status === 'error' || !data) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            }

            return resolve(this.resp.getRes('Agent request status was successfully updated.'));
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
