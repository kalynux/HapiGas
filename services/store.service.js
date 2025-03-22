import { AGENT_STATUS_IN_STORE, COLLECTION, ORDER_STATUS, ROLE } from "../constants/db.constant.js";
import DBManager from "../managers/db.manager.js";
import FileManager from "../managers/file.manager.js";
import PermisionManager from "../managers/perm.manager.js";
import bcrypt from 'bcrypt';
import Utility from "../utils/util.js";
import { Common } from "./common.service.js";
import LogsService from "./logs.service.js";
import { Resp } from "./response.service.js";
import { UploadService } from "./upload.service.js";
import { UserService } from "./user.service.js";

export class StoreService extends LogsService {
    constructor(req, res, next) {
        super()
        this.req = req;
        this.res = res;
        this.next = next;
        this.utils = new Utility();
        this.restrictions = { __v: 0 };
        this.storeRestrict = { storeCode: 0, owner: 0, totalCashin: 0, totalCashout: 0 };
        this.common = new Common();
        this.resp = new Resp();
        this.perm = new PermisionManager();
        this.users = new UserService();
        this.db = new DBManager();
        this.upload = new UploadService();
        this.fileManager = new FileManager();
    }


    async getStoreServiceFee(storeId) {
        try {
            if (!storeId) throw new Error("Store ID is required");

            const { data, status } = await this.db.getOne({
                modelName: COLLECTION.AGENCE_STORES,
                filters: { _id: storeId },
                restrictions: { serviceFee: 1 },
            });

            if (status === 'error' || !!!data) {
                return this.resp.getError(undefined, undefined, data);
            }
            console.log({ data, status })
            return data;
        } catch (error) {
            error.message = `Error getStoreServiceFee: ${error.message}`;
            return error;
        }
    };

    addStore({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const { userId, role, isActive } = req.authInfo;
                const storeData = req.cleanStoreData;
                const ownerData = req.cleanOwnerData;

                if (!ownerData || !storeData) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Missing required data i.e Store Information and Owner Informations")));
                }

                // Check if user has permission to create a store (SUPER_ADMIN or SUPER_ASSISTANT only)
                if (isActive && role !== ROLE.SUPER_ADMIN && role !== ROLE.SUPER_ASSISTANT) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Unauthorized to create a store")));
                }

                // Save the store to the database
                const { data, status } = await this.db.save({
                    modelName: COLLECTION.AGENCE_STORES,
                    data: storeData
                });

                if (status === 'error' || !data) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
                }

                // Create an empty bottles collection for the store
                const { data: savedBottleData, status: savedBottleStatus } = await this.db.save({
                    modelName: COLLECTION.AGENCE_STORE_BOTTLES,
                    data: { storeId: data._id, bottles: [] }
                });

                if (savedBottleStatus === 'error' || !savedBottleData) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, savedBottleData)));
                }

                // Create an admin (the owner)
                // Hash password if provided
                const userPass = ownerData.password ? await bcrypt.hash(ownerData.password, 12) : null;

                const { data: savedOwnerData, status: savedOwnerStatus } = await this.db.save({
                    modelName: COLLECTION.AGENCE_ADMIN,
                    data: { ...ownerData, storeId: data._id, storeCode: data.storeCode, password: userPass }
                });

                if (savedOwnerStatus === 'error' || !savedOwnerData) {
                    // delete the store if unable to create the owner
                    await this.db.deleteOne({
                        modelName: COLLECTION.AGENCE_STORES,
                        filters: { _id: data._id }
                    });
                    if (savedOwnerData.includes('11000')) {
                        const match = savedOwnerData.match(/\{[^}]+\}/);
                        if (match) {
                            return resolve(this.resp.setCustomRes({
                                response: this.resp.getRes(this.resp.getError('auth', 'alreadyExist')),
                                message: `Duplicate key error: ${match[0]}`,
                                field: 'info',
                            }));
                        } else {
                            return resolve(
                                this.resp.getRes(this.resp.getError('auth', 'alreadyExist'))
                            );
                        };
                    }
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, savedOwnerData)));
                }

                // save the LOGO and BANNER of the store
                let urls = { logo: [], banner: [] };
                if (req.files) {
                    urls = await req.saveFile({
                        fileFields: req.files,
                        directory: `stores/${data._id}/`,
                    });

                    console.log(urls);
                }

                // update the store with the Id of the owner
                const { data: storeUpdateData, status: storeUpdateStatus } = await this.db.updateOne({
                    modelName: COLLECTION.AGENCE_STORES,
                    filters: { _id: data._id },
                    updateData: { owner: savedOwnerData._id, ...urls },
                    restrictions: this.restrictions
                })

                if (storeUpdateStatus === 'error' || !storeUpdateData) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, storeUpdateData)));
                }

                // log the activity
                req.body.backAction = req.body.backAction || 'addStore';
                await super.logActivity({ data: { ownerData, storeData }, req })

                // return resolve(this.resp.getRes(data));
                return resolve(this.resp.setCustomRes({
                    response: this.resp.getRes({ storeInfo: storeUpdateData, bottles: savedBottleData.bottles, ownerInfo: savedOwnerData }),
                    message: 'Store created successfully',
                    field: 'info',
                }));
            } catch (error) {
                error.message = `Error in createStore: ${error.message}`;
                reject(error);
            }
        });
    }

    updateStoreProfile({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const { userId, role, storeId } = req.authInfo;
                const { storeId: pStoreId, ...updateData } = req.cleanStoreData;
                const replaceBanner = updateData.replaceBanner;
                const replaceLogo = updateData.replaceLogo;
                const targetStoreId = storeId || pStoreId;

                if (!role.includes('SUPER_') && !storeId) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Unauthorized to update store profile")));
                }

                // Fetch the store to check ownership
                const { data: storeData, status: fetchStatus } = await this.db.getOne({
                    modelName: COLLECTION.AGENCE_STORES,
                    filters: { _id: targetStoreId },
                    restrictions: this.restrictions
                });

                if (fetchStatus === 'error' || !storeData) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Store not found")));
                }

                // Define sensitive fields that only the owner can update
                const SENSITIVE_FIELDS = ['storeCode', 'name', 'owner', 'replaceLogo', 'location', 'contactNumber', 'logo', 'address'];

                // Filter update data based on user role
                const allowedUpdates = {};
                const isOwner = storeData.owner.toString() === userId.toString();
                const isSuperUser = role === ROLE.SUPER_ADMIN || role === ROLE.SUPER_ASSISTANT;

                // Determine which fields can be updated based on role
                for (const key in updateData) {
                    if (SENSITIVE_FIELDS.includes(key)) {
                        // Sensitive fields can only be updated by owner or super users
                        if (isOwner || isSuperUser) {
                            allowedUpdates[key] = updateData[key];
                        }
                    } else {
                        // Non-sensitive fields can be updated by owner, super users, or admins
                        if (isOwner || isSuperUser || role === ROLE.ADMIN) {
                            allowedUpdates[key] = updateData[key];
                        }
                    }
                }

                // Check if any fields were attempted to be updated without permission
                let disallowedFields = Object.keys(updateData).filter(
                    key => !Object.keys(allowedUpdates).includes(key)
                );

                if (disallowedFields.length > 0) {
                    disallowedFields = disallowedFields.map((item) => item === "replaceLogo" ? "logo" : item === "replaceBanner" ? "banner" : item);
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, `You do not have permission to update the following fields: ${disallowedFields.join(', ')}`)));
                }

                // If no allowed fields are provided, return an error
                if (Object.keys(allowedUpdates).length === 0) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'No valid fields provided for update')));
                }

                // check if we need to update the logo or the image
                if (req.files && (replaceLogo || replaceBanner)) {
                    console.log("START FILES SWAPPING")
                    const filesToUpload = {
                        ...(!!replaceLogo ? { logo: req.files.logo } : {}),
                        ...(!!replaceBanner ? { banner: req.files.banner } : {})
                    }

                    const urls = await req.saveFile({
                        fileFields: filesToUpload,
                        directory: `stores/${targetStoreId}/`,
                    });

                    if (replaceLogo && urls.logo) allowedUpdates.logo = urls.logo;
                    if (replaceBanner && urls.banner) allowedUpdates.banner = urls.banner;

                    // Delete old files

                    const filesToDelete = [
                        ...(storeData.logo.length && replaceLogo ? [storeData.logo] : []),
                        ...(storeData.banner.length && replaceBanner ? [storeData.banner] : []),
                    ]
                    if (filesToDelete.length) {
                        const resp = await this.fileManager.deleteFiles({ fileUrls: filesToDelete, path: `stores/${targetStoreId}/` });
                        console.log({ DELETED_FILES: resp })
                    }
                }

                // Update the store
                const { data, status } = await this.db.updateOne({
                    modelName: COLLECTION.AGENCE_STORES,
                    filters: { _id: targetStoreId },
                    updateData: allowedUpdates,
                    restrictions: this.restrictions
                });

                if (status === 'error' || !data) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
                }

                // log the activity
                req.body.backAction = req.body.backAction || 'updateStoreProfile';
                await super.logActivity({ data: req.cleanStoreData, req })

                return resolve(this.resp.setCustomRes({
                    response: this.resp.getRes(data),
                    message: 'Store updated successfully',
                    field: 'info',
                }));
            } catch (error) {
                error.message = `Error in updateStore: ${error.message}`;
                reject(error);
            }
        });
    }

    fetchStoreInfo({ storeId, restrictions = {} }) {
        return this.db.getOne({
            modelName: COLLECTION.AGENCE_STORES,
            filters: { _id: storeId },
            restrictions
        });
    }

    async fetchStoreBottles({ storeId, restrictions = {} }) {
        return await this.db.getOneWithRefs({
            modelName: COLLECTION.AGENCE_STORE_BOTTLES,
            filters: { storeId },
            restrictions,
            refs: ['bottles.bottle']
        });
    }

    getAllStores({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { role } = req.authInfo
            const isAdmin = role && role.includes('SUPER_')
            const { conditions, ag, ...rest } = req.body.params;

            const { data, status } = await this.db[`${ag ? 'getManyAg' : 'getMany'}`]({
                modelName: COLLECTION.AGENCE_STORES,
                filters: { conditions, ag, ...rest, ...(isAdmin ? {} : { isActive: true }) },
                restrictions: { ...this.restrictions, ...(isAdmin ? {} : this.storeRestrict) },
            });

            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            }

            return resolve(this.resp.getRes(data));
        });
    }

    getStoreInfo({ req, res }) { // use by non-store admins
        return new Promise(async (resolve, reject) => {
            try {
                const { storeId } = req.cleanStoreIdData;

                if (!storeId) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Store ID is required")));
                }

                // Fetch store information with insensitive fields only
                const { data: storeInfo, status: fetchInfoStatus } = await this.fetchStoreInfo({
                    storeId,
                    restrictions: { ...this.restrictions, ...this.storeRestrict },
                });

                if (fetchInfoStatus === 'error' || !storeInfo) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, storeInfo || "Store not found")));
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
                error.message = `Error in getStoreDetailById: ${error.message}`;
                reject(error);
            }
        });
    }

    getStoreProfile({ req, res }) { // this return all the store data to admins and supers
        return new Promise(async (resolve, reject) => {
            const { storeId, role } = req.authInfo;
            const { storeId: pStoreId } = req.cleanStoreIdData;
            const targetStoreId = storeId || pStoreId;

            console.log({ targetStoreId })
            try {
                // Validate input data
                if (!targetStoreId) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Invalid request, Store Id not found")));
                }

                const isAdmin = role === ROLE.ADMIN || role === ROLE.SUPER_ASSISTANT || role === ROLE.SUPER_ADMIN;

                // Fetch all store data
                const { data: storeData, status: fetchStatus } = await this.fetchStoreInfo({ storeId: targetStoreId, ...(isAdmin ? {} : { restrictions: { ...this.restrictions, ...this.storeRestrict } }) });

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
                reject(error);
            }
        });
    }

    addBottleToStore({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const { userId, storeId, role } = req.authInfo;
                const { bottleId, quantity } = req.cleanStoreBottleData;

                // Validate input
                if (!bottleId || quantity === undefined || quantity < 0) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Valid bottle ID and quantity are required")));
                }

                // Add bottle to store's inventory or update quantity if already exists
                const { data: storeBottlesData, status: storeBottlesStatus } = await this.db.getOne({
                    modelName: COLLECTION.AGENCE_STORE_BOTTLES,
                    filters: { storeId }
                });

                if (storeBottlesStatus === 'error') {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, storeBottlesData)));
                }

                let updateOperation;

                if (!storeBottlesData) {
                    // Create new store bottles document
                    updateOperation = this.db.save({
                        modelName: COLLECTION.AGENCE_STORE_BOTTLES,
                        data: {
                            storeId,
                            bottles: [{ bottle: bottleId, number: quantity }]
                        }
                    });
                } else {
                    // Check if bottle already exists in store
                    const existingBottleIndex = storeBottlesData.bottles.findIndex(
                        b => b.bottle.toString() === bottleId.toString()
                    );

                    if (existingBottleIndex >= 0) {
                        // Update existing bottle quantity
                        updateOperation = this.db.updateOne({
                            modelName: COLLECTION.AGENCE_STORE_BOTTLES,
                            filters: { storeId, 'bottles.bottle': bottleId },
                            updateData: { '$set': { 'bottles.$.number': quantity } }
                        });
                    } else {
                        // Add new bottle to store
                        updateOperation = this.db.updateOne({
                            modelName: COLLECTION.AGENCE_STORE_BOTTLES,
                            filters: { storeId },
                            updateData: {
                                conditions: {
                                    bottles: {
                                        pushUnique: { bottle: bottleId, number: quantity }
                                    }
                                }
                            }
                        });
                    }
                }

                const { data, status } = await updateOperation;

                if (status === 'error' || !data) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
                }

                return resolve(this.resp.getRes(data));
            } catch (error) {
                error.message = `Error in addBottleToStore: ${error.message}`;
                reject(error);
            }
        });
    }

    updateBottleQuantity({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const { userId, storeId, role } = req.authInfo;
                const { bottleId, quantity } = req.cleanStoreBottleData;

                // Validate input
                if (!bottleId || quantity === undefined || quantity < 0) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Valid bottle ID and quantity are required")));
                }

                // Update bottle quantity
                const { data, status } = await this.db.updateOne({
                    modelName: COLLECTION.AGENCE_STORE_BOTTLES,
                    filters: { storeId, 'bottles.bottle': bottleId },
                    updateData: { '$set': { 'bottles.$.number': quantity } },
                    option: { upsert: true },
                    restrictions: this.restrictions,
                });

                if (status === 'error' || !data) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data || "Bottle not found in store")));
                }

                return resolve(this.resp.getRes(data));
            } catch (error) {
                error.message = `Error in updateBottleQuantity: ${error.message}`;
                reject(error);
            }
        });
    }

    // updateAllBottles({ req, res }) {
    //     return new Promise(async (resolve, reject) => {

    //         const { userId, storeId, storeCode } = req.authInfo;
    //         const { bottles } = req.body;

    //         const { data, status } = await this.db.updateOne({
    //             modelName: COLLECTION.AGENCE_STORE_BOTTLES,
    //             filters: { storeId },
    //             updateData: { bottles },
    //             option: { upsert: true },
    //             restrictions: this.restrictions,
    //         });


    //         if (status === 'error' || !!!data) {
    //             return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
    //         }

    //         return resolve(this.resp.getRes(data));
    //     });
    // }

    updateAllBottles({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const { userId, storeId, storeCode } = req.authInfo;
                const { bottles } = req.cleanStoreBottleData;

                // Check if store bottles document exists
                const { data: storeBottlesData, status: storeBottlesStatus } = await this.db.getOne({
                    modelName: COLLECTION.AGENCE_STORE_BOTTLES,
                    filters: { storeId }
                });

                let updateOperation;

                if (!storeBottlesData) {
                    // Create new store bottles document if it doesn't exist
                    updateOperation = this.db.save({
                        modelName: COLLECTION.AGENCE_STORE_BOTTLES,
                        data: {
                            storeId,
                            bottles: bottles
                        }
                    });
                } else {
                    // Update existing store bottles document
                    updateOperation = this.db.updateOne({
                        modelName: COLLECTION.AGENCE_STORE_BOTTLES,
                        filters: { storeId },
                        updateData: { '$set': { bottles: bottles } },
                        option: { upsert: true },
                        restrictions: this.restrictions,
                    });
                }

                const { data, status } = await updateOperation;

                if (status === 'error' || !data) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data || "Failed to update store bottles")));
                }

                return resolve(this.resp.getRes(data));
            } catch (error) {
                error.message = `Error in updateAllBottles: ${error.message}`;
                reject(error);
            }
        });
    }

    deleteBottleFromStore({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const { userId, storeId, role } = req.authInfo;
                const { bottleId } = req.cleanBottleIdData;

                // Validate input
                if (!bottleId) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Bottle ID is required")));
                }

                // Remove bottle from store
                const { data, status } = await this.db.updateOne({
                    modelName: COLLECTION.AGENCE_STORE_BOTTLES,
                    filters: { storeId },
                    updateData: {
                        conditions: {
                            bottles: {
                                remove: { bottle: bottleId }
                            }
                        }
                    },
                    restrictions: this.restrictions
                });

                if (status === 'error' || !data) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
                }

                return resolve(this.resp.getRes(data));
            } catch (error) {
                error.message = `Error in removeBottleFromStore: ${error.message}`;
                reject(error);
            }
        });
    }

    getStoreBottles({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const { storeId, role } = req.authInfo;
                const { storeId: pStoreId } = req.cleanStoreIdData;
                const targetStoreId = storeId || pStoreId;

                // Validate input
                if (!targetStoreId) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Store ID is required")));
                }

                // Fetch store bottles only
                const { data, status } = await this.fetchStoreBottles({ storeId: targetStoreId, restrictions: { bottles: 1 } });

                if (status === 'error' || !data) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
                }

                return resolve(this.resp.getRes(data));
            } catch (error) {
                error.message = `Error in getStoreBottles: ${error.message}`;
                reject(error);
            }
            // const { data, status } = await this.db.getManyAg({
            //     modelName: COLLECTION.AGENCE_STORES,
            //     filters: {
            //         ag: [
            //             {
            //                 $match: { _id: storeId || agencyId } // Match the store by ID
            //             },
            //             {
            //                 $unwind: { // Unwind the bottles array
            //                     path: '$bottles',
            //                     preserveNullAndEmptyArrays: true // Preserve the document if there are no bottles
            //                 }
            //             },
            //             {
            //                 $lookup: {
            //                     from: COLLECTION.BOTTLES, // Joining with the bottles collection
            //                     localField: 'bottles.bottle', // The field that contains the ObjectId reference
            //                     foreignField: '_id', // The field in the bottles model that matches
            //                     as: 'bottleDetails' // The resulting field that will hold matched bottle details
            //                 }
            //             },
            //             {
            //                 $unwind: { // Unwind to flatten bottleDetails array
            //                     path: '$bottleDetails',
            //                     preserveNullAndEmptyArrays: true // Keep the document if no details were found
            //                 }
            //             },
            //             {
            //                 // Project only the required fields: the number and the detailed information of the bottle
            //                 $project: {
            //                     _id: 0, // Exclude the store _id from the output, if desired
            //                     number: '$bottles.number', // Include the original number from the bottles array
            //                     bottle: '$bottleDetails' // Include the full details of the bottle
            //                 }
            //             }
            //         ]
            //     },
            //     restrictions: this.restrictions,
            // });
        });
    }

    addAssistantToStore({ req, res }) {// use by admins
        return new Promise(async (resolve, reject) => {
            try {
                const { userId, storeId, storeCode, role } = req.authInfo;
                const assistantData = req.cleanData; // Validated assistant data from middleware

                // Auto-generate a password
                // Hash password if provided
                assistantData.password = assistantData.password ? await bcrypt.hash(assistantData.password, 12) : null;

                // Set role and store data
                assistantData.role = ROLE.ASSISTANT;
                assistantData.storeId = storeId || assistantData.storeId;
                assistantData.storeCode = storeCode || assistantData.storeCode;

                // Save the assistant to the database
                const { data, status } = await this.db.save({
                    modelName: COLLECTION.AGENCE_ADMIN,
                    data: assistantData
                });

                if (status === 'error' || !data) {
                    if (data.includes('11000')) {
                        const match = data.match(/\{[^}]+\}/);
                        if (match) {
                            return resolve(this.resp.setCustomRes({
                                response: this.resp.getRes(this.resp.getError('auth', 'alreadyExist')),
                                message: `Duplicate key error: ${match[0]}`,
                                field: 'info',
                            }));
                        } else {
                            return resolve(
                                this.resp.getRes(this.resp.getError('auth', 'alreadyExist'))
                            );
                        };
                    }
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
                }

                // log the activity
                req.body.backAction = req.body.backAction || 'addAssistantToStore';
                await super.logActivity({ data: req.cleanData, req })

                return resolve(this.resp.getRes(data));
            } catch (error) {
                error.message = `Error in addAssistantToStore: ${error.message}`;
                reject(error);
            }
        });
    }

    deleteAssitantFromStore({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const { userId, storeId, role } = req.authInfo;
                const { userId: assistantId } = req.cleanUserIdData;

                // // Check if assistant belongs to the store
                // const { data: assistantData, status: assistantStatus } = await this.db.getOne({
                //     modelName: COLLECTION.AGENCE_ADMIN,
                //     filters: { _id: assistantId }
                // });

                // if (assistantStatus === 'error' || !assistantData) {
                //     return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Assistant not found")));
                // }

                // if (assistantData.storeId.toString() !== storeId.toString()) {
                //     return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "This assistant does not belong to your store")));
                // }

                // Delete the assistant
                const { data, status } = await this.db.deleteOne({
                    modelName: COLLECTION.AGENCE_ADMIN,
                    filters: { _id: assistantId, storeId }
                });

                if (status === 'error' || !data) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
                }

                // log the activity
                req.body.backAction = req.body.backAction || 'deleteAssitantFromStore';
                await super.logActivity({ data: req.cleanUserId, req })

                // Return success response with store profile data
                return resolve(this.resp.setCustomRes({
                    response: this.resp.getRes(data),
                    message: 'Assistant deleted',
                    field: 'info',
                }));
            } catch (error) {
                error.message = `Error in removeAssistant: ${error.message}`;
                reject(error);
            }
        });
    }

    getStoresAdmins({ req, res }) { // used by supers and store owners
        return new Promise(async (resolve, reject) => {
            try {
                const { storeId, role, userId } = req.authInfo;
                const { storeId: pStoreId } = req.cleanStoreIdData;
                const targetStoreId = storeId || pStoreId;

                // Validate input
                if (!targetStoreId) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Store ID is required")));
                }

                const isSuper = role.includes('SUPER_');
                let isOwner = false;

                // Fetch the store to check ownership if not a super user
                if (!isSuper) {
                    const { data: storeData, status: fetchStatus } = await this.db.getOne({
                        modelName: COLLECTION.AGENCE_STORES,
                        filters: { _id: targetStoreId },
                        restrictions: this.restrictions
                    });

                    if (fetchStatus === 'error' || !storeData) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Store not found")));
                    }

                    isOwner = storeData?.owner && storeData.owner.toString() === userId.toString();
                }

                if (!isSuper && !isOwner) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Unauthorized: Only super users and store owners can view admins")));
                }

                // Get store admins
                const { data, status } = await this.db.getMany({
                    modelName: COLLECTION.AGENCE_ADMIN,
                    filters: {
                        storeId: targetStoreId,
                        role: ROLE.ADMIN
                    },
                    restrictions: {
                        ...this.restrictions,
                        password: 0
                    }
                });

                if (status === 'error') {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
                }

                return resolve(this.resp.getRes(data));
            } catch (error) {
                error.message = `Error in getStoresAdmins: ${error.message}`;
                reject(error);
            }
        });
    }

    getStoreAssistants({ req, res }) { // use by admins and supers
        return new Promise(async (resolve, reject) => {
            try {
                const { storeId } = req.authInfo;
                const { storeId: pStoreId } = req.cleanStoreIdData;
                const targetStoreId = storeId || pStoreId;

                // Validate input
                if (!targetStoreId) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Store ID is required")));
                }

                // Get store assistants
                const { data, status } = await this.db.getMany({
                    modelName: COLLECTION.AGENCE_ADMIN,
                    filters: {
                        storeId: targetStoreId,
                        role: ROLE.ASSISTANT
                    },
                    restrictions: {
                        ...this.restrictions,
                        password: 0
                    }
                });

                if (status === 'error') {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
                }

                return resolve(this.resp.getRes(data));
            } catch (error) {
                error.message = `Error in getStoreAssistants: ${error.message}`;
                reject(error);
            }
        });
    }

    requestAgentInStore({ req, res }) { // use by both store admin and delivery agent
        return new Promise(async (resolve, reject) => {
            try {
                const { userId, storeId, role } = req.authInfo;
                const { storeId: agencyId, agentId } = req.body.params;
                const isAgent = role === ROLE.DELIVERY_AGENT;

                const requestPayload = isAgent ? { storeId: agencyId, agentId: userId } : { storeId, agentId };

                // Check if agent is already linked to this store
                const { data: existingLink, status: linkStatus } = await this.db.getOne({
                    modelName: COLLECTION.AGENCE_STORE_DELIVERY_AGENT,
                    filters: { ...requestPayload, requestStatus: { $ne: AGENT_STATUS_IN_STORE.REJECTED } }
                });

                if (linkStatus === 'error') {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, existingLink)));
                }

                if (existingLink) {
                    const isBlocked = existingLink.requestStatus === AGENT_STATUS_IN_STORE.BLOCKED;
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, isBlocked ? `This Agent\'s Request has been BLOCKED` : "Agent already added to this store")));
                }

                const { data, status } = await this.db.save({
                    modelName: COLLECTION.AGENCE_STORE_DELIVERY_AGENT,
                    data: { ...requestPayload, roleRequesting: role },
                    restrictions: this.restrictions,
                });

                if (status === 'error' || !data) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
                }

                return resolve(this.resp.getRes(data));
            } catch (error) {
                error.message = `Error in requestAgentInStore: ${error.message}`;
                reject(error);
            }
        });
    }

    getStoresAgentsLinks({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const { userId, storeId, role } = req.authInfo;
                const { status, storeId: pStoreId, agentId: pAgentId } = req.body.params;

                const isSuper = role.includes("SUPER_");
                const isAgent = role === ROLE.DELIVERY_AGENT;
                const targetStoreId = storeId || isSuper && pStoreId;
                const targetAgentId = isAgent && userId || isSuper && pAgentId;

                console.log({ targetAgentId, targetStoreId })

                // Validate input
                if (!targetStoreId && !targetAgentId) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Invalid request, Store ID or Agent ID is required")));
                }

                // Build filters
                const filters = {
                    ...(status ? { requestStatus: status } : {}),
                    ...(isSuper ? { ...(targetAgentId && { agentId: targetAgentId }), ...(targetStoreId && { storeId: targetStoreId }) } : isAgent ? { agentId: targetAgentId } : { storeId: targetStoreId }),
                };

                console.log({ filters })

                const refs = isSuper ? [{
                    path: targetAgentId ? 'storeId' : 'agentId'
                }] : isAgent ? [{
                    path: 'storeId',
                    select: '-storeCode -owner -totalCashin -totalCashout'
                }] : [{
                    path: 'agentId',
                    select: '-agreeToTerms -paymentNumber -notchRecipientId -totalCashin -totalCashout'
                }]

                // Get store agents with agent details
                const { data, status: fetchStatus } = await this.db.getManyWithRefs({
                    modelName: COLLECTION.AGENCE_STORE_DELIVERY_AGENT,
                    filters,
                    restrictions: this.restrictions,
                    refs
                });

                if (fetchStatus === 'error') {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
                }

                return resolve(this.resp.getRes(data));
            } catch (error) {
                error.message = `Error in getStoreDeliveryAgents: ${error.message}`;
                reject(error);
            }
        });
    }

    changeAgentStatusInStore({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const { userId, role, storeId } = req.authInfo;
                const { agentLinkId, newStatus } = req.body.params;

                // Validate input
                if (!agentLinkId || !newStatus || !Object.values(AGENT_STATUS_IN_STORE).includes(newStatus)) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Valid agent link ID and/or status are required")));
                }

                // Get the existing link
                const { data: linkData, status: linkStatus } = await this.db.getOne({
                    modelName: COLLECTION.AGENCE_STORE_DELIVERY_AGENT,
                    filters: { _id: agentLinkId },
                    restrictions: this.restrictions
                });

                if (linkStatus === 'error' || !linkData) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Agent link not found")));
                }

                const isBlocking = newStatus === AGENT_STATUS_IN_STORE.BLOCKED;
                const isAgentRequest = linkData.roleRequesting === ROLE.DELIVERY_AGENT;
                const isBlocked = linkData.requestStatus === AGENT_STATUS_IN_STORE.BLOCKED;

                // if is blocking, check if agent has a pending order with the store
                if (isBlocking) {
                    const { data: pendingOrders, status: orderStatus } = await this.db.getMany({
                        modelName: COLLECTION.ORDERS,
                        filters: { storeId: linkData.storeId, agentId: linkData.agentId, status: { $ne: ORDER_STATUS.COMPLETED } },
                        restrictions: { _id: 1 }
                    });

                    if (orderStatus === 'error') {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, pendingOrders)));
                    };

                    if (pendingOrders && pendingOrders.length > 0) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Agent has pending orders with the store")));
                    };
                }


                const canUpdate = {
                    [ROLE.ADMIN]: isBlocked ? false : isBlocking ? true : isAgentRequest ? true : false,
                    [ROLE.ASSISTANT]: isBlocked ? false : isBlocking ? true : isAgentRequest ? true : false,
                    [ROLE.DELIVERY_AGENT]: isBlocked ? false : isBlocking ? true : isAgentRequest ? false : true,
                    [undefined]: false,
                }

                if (!canUpdate[role]) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, isBlocked ? `This Agent\'s Request has been BLOCKED` : 'You are not authorized to update this agent status')));
                }

                // Update the status
                const { data, status } = await this.db.updateOne({
                    modelName: COLLECTION.AGENCE_STORE_DELIVERY_AGENT,
                    filters: { _id: agentLinkId },
                    updateData: {
                        requestStatus: newStatus
                    },
                    restrictions: this.restrictions,
                });

                if (status === 'error' || !data) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
                }

                // log the activity
                req.body.backAction = req.body.backAction || 'changeAgentStatusInStore';
                await super.logActivity({ data: { agentLinkId, newStatus }, req })

                return resolve(this.resp.getRes('Agent request status was successfully updated.'));
            } catch (error) {
                error.message = `Error in changeAgentStatusInStore: ${error.message}`;
                reject(error);
            }
        });
    }

    async isStoreOwner(userId, storeId) {
        const { data: storeData } = await this.fetchStoreInfo({ storeId });
        return storeData && storeData.owner.toString() === userId.toString();
    }

    // Helper method to get analytical data for a store
    // getStoreAnalytics({ req, res }) {
    //     return new Promise(async (resolve, reject) => {
    //         try {
    //             const { storeId } = req.authInfo;
    //             const { period } = req.body.params || { period: 'month' };

    //             // Get store information
    //             const { data: storeData, status: storeStatus } = await this.fetchStoreInfo({ storeId });

    //             if (storeStatus === 'error' || !storeData) {
    //                 return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Store not found")));
    //             }

    //             // Determine date range based on period
    //             const endDate = new Date();
    //             const startDate = new Date();

    //             switch(period) {
    //                 case 'week':
    //                     startDate.setDate(startDate.getDate() - 7);
    //                     break;
    //                 case 'month':
    //                     startDate.setMonth(startDate.getMonth() - 1);
    //                     break;
    //                 case 'year':
    //                     startDate.setFullYear(startDate.getFullYear() - 1);
    //                     break;
    //                 default:
    //                     startDate.setMonth(startDate.getMonth() - 1); // Default to month
    //             }

    //             // Get order data for analytics
    //             const { data: ordersData, status: ordersStatus } = await this.db.getManyAg({
    //                 modelName: COLLECTION.ORDERS,
    //                 filters: {
    //                     ag: [
    //                         {
}