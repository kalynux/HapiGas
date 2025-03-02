import { COLLECTION, ROLE } from "../constants/db.constant.js";
import DBManager from "../managers/db.manager.js";
import FileManager from "../managers/file.manager.js";
import PermisionManager from "../managers/perm.manager.js";
import Utility from "../utils/util.js";
import { Common } from "./common.service.js";
import { Resp } from "./response.service.js";
import { UploadService } from "./upload.service.js";
import { UserService } from "./user.service.js";

export class StoreService {
    constructor(req, res, next) {
        this.req = req;
        this.res = res;
        this.next = next;
        this.utils = new Utility();
        this.restrictions = { __v: 0 };
        this.common = new Common();
        this.resp = new Resp();
        this.perm = new PermisionManager();
        this.users = new UserService();
        this.db = new DBManager();
        this.upload = new UploadService();
        this.fileManager = new FileManager();
    }

    createStore({ req, res }) {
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
                const { data: savedOwnerData, status: savedOwnerStatus } = await this.db.save({
                    modelName: COLLECTION.AGENCE_ADMIN,
                    data: { ...ownerData, storeId: data._id, storeCode: data.storeCode }
                });

                if (savedOwnerStatus === 'error' || !savedOwnerData) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, savedOwnerData)));
                }

                // update the store with the Id of the owner
                const { data: storeUpdateData, status: storeUpdateStatus } = await this.db.updateOne({
                    modelName: COLLECTION.AGENCE_STORES,
                    filters: { _id: data._id },
                    updateData: { owner: savedOwnerData._id },
                    restrictions: { _id: 1 }
                })

                if (storeUpdateStatus === 'error' || !storeUpdateData) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, storeUpdateData)));
                }

                // return resolve(this.resp.getRes(data));
                return resolve(this.resp.setCustomRes({
                    response: this.resp.getRes({ storeInfo: data, bottles: savedBottleData.bottles, ownerInfo: savedOwnerData }),
                    message: 'Store created successfully',
                    field: 'info',
                }));
            } catch (error) {
                error.message = `Error in createStore: ${error.message}`;
                throw error;
            }
        });
    }

    updateStore({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const { userId, role, storeId } = req.authInfo;
                const updateData = req.cleanStoreData;
                const { targetStoreId } = req.body.params || { targetStoreId: storeId };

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
                const SENSITIVE_FIELDS = ['storeCode', 'name', 'owner', 'location', 'contactPhone', 'email', 'logoUrl'];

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
                const disallowedFields = Object.keys(updateData).filter(
                    key => !Object.keys(allowedUpdates).includes(key)
                );

                if (disallowedFields.length > 0) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined,
                        `You do not have permission to update the following fields: ${disallowedFields.join(', ')}`)));
                }

                // If no allowed fields are provided, return an error
                if (Object.keys(allowedUpdates).length === 0) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'No valid fields provided for update')));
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

                return resolve(this.resp.getRes(data));
            } catch (error) {
                error.message = `Error in updateStore: ${error.message}`;
                throw error;
            }
        });
    }

    fetchStoreInfo({ storeId, restrictions = {} }) {
        return this.db.getOne({
            modelName: COLLECTION.AGENCE_STORES,
            filters: { _id: storeId },
            restrictions: { ...this.restrictions, ...restrictions }
        });
    }

    getStoreDetailById({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const { storeId: requestedStoreId } = req.body.params;
                const { role, storeId: userStoreId } = req.authInfo;

                if (!requestedStoreId) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Store ID is required")));
                }

                // Determine what information to expose based on role
                let restrictions = { ...this.restrictions };

                // Hide sensitive information for regular users or if requesting another store's info
                if (role === ROLE.USER || (userStoreId && userStoreId.toString() !== requestedStoreId.toString())) {
                    restrictions = { ...restrictions, storeCode: 0, owner: 0, totalCashin: 0, totalCashout: 0 };
                }

                const { data, status } = await this.fetchStoreInfo({
                    storeId: requestedStoreId,
                    restrictions
                });

                if (status === 'error' || !data) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data || "Store not found")));
                }

                return resolve(this.resp.getRes(data));
            } catch (error) {
                error.message = `Error in getStoreDetailById: ${error.message}`;
                throw error;
            }
        });
    }

    addBottleToStore({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const { userId, storeId, role } = req.authInfo;
                const { bottleId, quantity } = req.body.params;

                // Validate input
                if (!bottleId || quantity === undefined || quantity < 0) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Valid bottle ID and quantity are required")));
                }

                // Check if user can manage bottles (Admin, Store Owner, or Super user)
                if (role !== ROLE.ADMIN && role !== ROLE.SUPER_ADMIN && role !== ROLE.SUPER_ASSISTANT) {
                    const { data: storeData } = await this.fetchStoreInfo({ storeId });
                    if (!storeData || storeData.owner.toString() !== userId.toString()) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Unauthorized to manage bottles")));
                    }
                }

                // Check if the bottle exists
                const { data: bottleData, status: bottleStatus } = await this.db.getOne({
                    modelName: COLLECTION.BOTTLES,
                    filters: { _id: bottleId }
                });

                if (bottleStatus === 'error' || !bottleData) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Bottle not found")));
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
                throw error;
            }
        });
    }

    updateBottleQuantity({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const { userId, storeId, role } = req.authInfo;
                const { bottleId, newQty } = req.body.params;

                // Validate input
                if (!bottleId || newQty === undefined || newQty < 0) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Valid bottle ID and quantity are required")));
                }

                // Check if user can manage bottles
                if (role !== ROLE.ADMIN && role !== ROLE.SUPER_ADMIN && role !== ROLE.SUPER_ASSISTANT) {
                    const { data: storeData } = await this.fetchStoreInfo({ storeId });
                    if (!storeData || storeData.owner.toString() !== userId.toString()) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Unauthorized to manage bottles")));
                    }
                }

                // Update bottle quantity
                const { data, status } = await this.db.updateOne({
                    modelName: COLLECTION.AGENCE_STORE_BOTTLES,
                    filters: { storeId, 'bottles.bottle': bottleId },
                    updateData: { '$set': { 'bottles.$.number': newQty } }
                });

                if (status === 'error' || !data) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data || "Bottle not found in store")));
                }

                return resolve(this.resp.getRes(data));
            } catch (error) {
                error.message = `Error in updateBottleQuantity: ${error.message}`;
                throw error;
            }
        });
    }

    removeBottleFromStore({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const { userId, storeId, role } = req.authInfo;
                const { bottleId } = req.body.params;

                // Validate input
                if (!bottleId) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Bottle ID is required")));
                }

                // Check if user can manage bottles
                if (role !== ROLE.ADMIN && role !== ROLE.SUPER_ADMIN && role !== ROLE.SUPER_ASSISTANT) {
                    const { data: storeData } = await this.fetchStoreInfo({ storeId });
                    if (!storeData || storeData.owner.toString() !== userId.toString()) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Unauthorized to manage bottles")));
                    }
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
                throw error;
            }
        });
    }

    getStoreBottles({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const { storeId } = req.authInfo;
                const { targetStoreId } = req.body.params || { targetStoreId: storeId };

                // Validate input
                if (!targetStoreId) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Store ID is required")));
                }

                // Get store bottles with detailed information
                const { data, status } = await this.db.getManyAg({
                    modelName: COLLECTION.AGENCE_STORE_BOTTLES,
                    filters: {
                        ag: [
                            {
                                $match: { storeId: targetStoreId }
                            },
                            {
                                $unwind: {
                                    path: '$bottles',
                                    preserveNullAndEmptyArrays: true
                                }
                            },
                            {
                                $lookup: {
                                    from: COLLECTION.BOTTLES,
                                    localField: 'bottles.bottle',
                                    foreignField: '_id',
                                    as: 'bottleDetails'
                                }
                            },
                            {
                                $unwind: {
                                    path: '$bottleDetails',
                                    preserveNullAndEmptyArrays: true
                                }
                            },
                            {
                                $project: {
                                    _id: 0,
                                    number: '$bottles.number',
                                    bottle: '$bottleDetails'
                                }
                            }
                        ]
                    },
                    restrictions: this.restrictions
                });

                if (status === 'error') {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
                }

                return resolve(this.resp.getRes(data));
            } catch (error) {
                error.message = `Error in getStoreBottles: ${error.message}`;
                throw error;
            }
        });
    }

    addAssistant({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const { userId, storeId, role } = req.authInfo;
                const assistantData = req.cleanData; // Validated assistant data from middleware

                // Check if user can add assistants (store owner or super users)
                if (role !== ROLE.SUPER_ADMIN && role !== ROLE.SUPER_ASSISTANT) {
                    const { data: storeData } = await this.fetchStoreInfo({ storeId });
                    if (!storeData || storeData.owner.toString() !== userId.toString()) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Unauthorized to add assistants")));
                    }
                }

                // Auto-generate a password
                assistantData.password = (this.utils.generateRandomString({ type: 'character', length: 8 })).toUpperCase();

                // Set role and store data
                assistantData.role = ROLE.ASSISTANT;
                assistantData.storeId = storeId;

                // Generate store code if needed
                if (!assistantData.storeCode) {
                    const { data: storeData } = await this.fetchStoreInfo({ storeId });
                    if (storeData) {
                        assistantData.storeCode = storeData.storeCode;
                    }
                }

                // Save the assistant to the database
                const { data, status } = await this.db.save({
                    modelName: COLLECTION.AGENCE_ADMIN,
                    data: assistantData
                });

                if (status === 'error' || !data) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
                }

                // Create a copy without the password to return
                const assistantResponse = { ...data.toObject() };
                delete assistantResponse.password;

                return resolve(this.resp.getRes(assistantResponse));
            } catch (error) {
                error.message = `Error in addAssistant: ${error.message}`;
                throw error;
            }
        });
    }

    removeAssistant({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const { userId, storeId, role } = req.authInfo;
                const { assistantId } = req.body.params;

                // Validate input
                if (!assistantId) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Assistant ID is required")));
                }

                // Check if user can remove assistants
                if (role !== ROLE.SUPER_ADMIN && role !== ROLE.SUPER_ASSISTANT) {
                    const { data: storeData } = await this.fetchStoreInfo({ storeId });
                    if (!storeData || storeData.owner.toString() !== userId.toString()) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Unauthorized to remove assistants")));
                    }
                }

                // Check if assistant belongs to the store
                const { data: assistantData, status: assistantStatus } = await this.db.getOne({
                    modelName: COLLECTION.AGENCE_ADMIN,
                    filters: { _id: assistantId }
                });

                if (assistantStatus === 'error' || !assistantData) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Assistant not found")));
                }

                if (assistantData.storeId.toString() !== storeId.toString()) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "This assistant does not belong to your store")));
                }

                // Delete the assistant
                const { data, status } = await this.db.deleteOne({
                    modelName: COLLECTION.AGENCE_ADMIN,
                    filters: { _id: assistantId }
                });

                if (status === 'error' || !data) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
                }

                return resolve(this.resp.getRes(data));
            } catch (error) {
                error.message = `Error in removeAssistant: ${error.message}`;
                throw error;
            }
        });
    }

    getStoreAssistants({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const { storeId } = req.authInfo;
                const { targetStoreId } = req.body.params || { targetStoreId: storeId };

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
                        password: 0,
                        storeCode: 0
                    }
                });

                if (status === 'error') {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
                }

                return resolve(this.resp.getRes(data));
            } catch (error) {
                error.message = `Error in getStoreAssistants: ${error.message}`;
                throw error;
            }
        });
    }

    addDeliveryAgentToStore({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const { userId, storeId, role } = req.authInfo;
                const { agentId } = req.body.params;

                // Check if user has permission (Admin, owner or super users)
                if (role !== ROLE.ADMIN && role !== ROLE.SUPER_ADMIN && role !== ROLE.SUPER_ASSISTANT) {
                    const { data: storeData } = await this.fetchStoreInfo({ storeId });
                    if (!storeData || storeData.owner.toString() !== userId.toString()) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Unauthorized to add delivery agents")));
                    }
                }

                // Check if agent exists
                const { data: agentData, status: agentStatus } = await this.db.getOne({
                    modelName: COLLECTION.DELIVERY_AGENT,
                    filters: { _id: agentId }
                });

                if (agentStatus === 'error' || !agentData) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Delivery agent not found")));
                }

                // Check if agent is already linked to this store
                const { data: existingLink, status: linkStatus } = await this.db.getOne({
                    modelName: COLLECTION.AGENCE_STORE_DELIVERY_AGENT,
                    filters: { storeId, agentId }
                });

                if (linkStatus === 'error') {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, existingLink)));
                }

                if (existingLink) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Agent already added to this store")));
                }

                // Add agent to store
                const logInfo = JSON.stringify({
                    action: 'Direct Addition',
                    userId,
                    timestamp: new Date()
                });

                const { data, status } = await this.db.save({
                    modelName: COLLECTION.AGENCE_STORE_DELIVERY_AGENT,
                    data: {
                        storeId,
                        agentId,
                        status: AGENT_STATUS_IN_STORE.ACTIVE,
                        roleRequesting: role,
                        logInfo
                    }
                });

                if (status === 'error' || !data) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
                }

                return resolve(this.resp.getRes(data));
            } catch (error) {
                error.message = `Error in addDeliveryAgentToStore: ${error.message}`;
                throw error;
            }
        });
    }

    getStoreDeliveryAgents({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const { storeId } = req.authInfo;
                const { status, targetStoreId } = req.body.params || {};

                const storeIdToUse = targetStoreId || storeId;

                // Validate input
                if (!storeIdToUse) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Store ID is required")));
                }

                // Build filters
                const filters = {
                    storeId: storeIdToUse,
                    ...(status ? { status } : {})
                };

                // Get store agents with agent details
                const { data, status: fetchStatus } = await this.db.getManyWithRefs({
                    modelName: COLLECTION.AGENCE_STORE_DELIVERY_AGENT,
                    filters,
                    restrictions: { ...this.restrictions, logInfo: 0 },
                    refs: {
                        path: 'agentId',
                        select: 'name email phone profilePicture rating'
                    }
                });

                if (fetchStatus === 'error') {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
                }

                return resolve(this.resp.getRes(data));
            } catch (error) {
                error.message = `Error in getStoreDeliveryAgents: ${error.message}`;
                throw error;
            }
        });
    }

    updateAgentStatus({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const { userId, role, storeId } = req.authInfo;
                const { agentLinkId, newStatus } = req.body.params;

                // Validate input
                if (!agentLinkId || !newStatus || !Object.values(AGENT_STATUS_IN_STORE).includes(newStatus)) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Valid agent link ID and status are required")));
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

                // Check if user has permission to update status
                if (role !== ROLE.SUPER_ADMIN && role !== ROLE.SUPER_ASSISTANT) {
                    const isStoreOwner = await this.isStoreOwner(userId, linkData.storeId);
                    if (!isStoreOwner && role !== ROLE.ADMIN) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Unauthorized to update agent status")));
                    }
                }

                // Log the status change
                const logInfo = JSON.stringify({
                    action: 'Status Change',
                    oldStatus: linkData.status,
                    newStatus,
                    userId,
                    timestamp: new Date()
                });

                // Update the status
                const { data, status } = await this.db.updateOne({
                    modelName: COLLECTION.AGENCE_STORE_DELIVERY_AGENT,
                    filters: { _id: agentLinkId },
                    updateData: {
                        status: newStatus,
                        logInfo
                    }
                });

                if (status === 'error' || !data) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
                }

                return resolve(this.resp.getRes(data));
            } catch (error) {
                error.message = `Error in updateAgentStatus: ${error.message}`;
                throw error;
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