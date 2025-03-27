import passport from 'passport';
import { COLLECTION, ORDER_STATUS, ROLE } from '../constants/db.constant.js';
import errors from '../constants/error.constant.js';
import { tokenCookieProps } from '../constants/utils.constant.js';
import DBManager from '../managers/db.manager.js';
import enc from '../managers/enc.manager.js';
import Utility from '../utils/util.js';
import { Common } from './common.service.js';
import { Resp } from './response.service.js';
import { UserService } from './user.service.js';
import bcrypt from 'bcrypt';
import successCode from '../constants/success.constant.js';
import PermisionManager from '../managers/perm.manager.js';
import { UploadService } from './upload.service.js';
import { CronManager } from "../managers/cron.manager.js";
import { BottleService } from "./bottle.service.js";
import { StoreService } from "./store.service.js";
// import { RDB } from '../redis/redis.service.js';

export class OrderService {
    constructor(req, res, next) {
        this.req = req;
        this.res = res;
        this.next = next;
        this.utils = new Utility();
        this.restrictions = { __v: 0, published: 0, agentCheckId: 0 };
        this.common = new Common();
        this.resp = new Resp();
        this.perm = new PermisionManager();
        this.users = new UserService();
        this.db = new DBManager();
        this.upload = new UploadService();
        this.jobs = new CronManager();
        this.store = new StoreService()
        this.bottle = new BottleService()
        this.userOldOrderStatus = [ORDER_STATUS.ON_RETURN, ORDER_STATUS.DELIVERED, ORDER_STATUS.COMPLETED, ORDER_STATUS.CANCELLED]
        this.storeOldOrderStatus = [ORDER_STATUS.COMPLETED, ORDER_STATUS.CANCELLED]
        this.userRestrictions = { deliveryPercentFee: 0, deliveryChargeFee: 0, totalServiceFee: 0, totalDeliveryFee: 0, 'paymentInfo.paymentTransactionId': 0, storeOrderCode: 0 }
    }

    getOrderById({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const _id = req.params.orderId || req.body.params.orderId;
            const isInternal = req.body.params?.internal || false; // check if request is from end point or from function
            console.log({ _id })
            const { data, status } = await this.db[isInternal ? 'getOne' : 'getOneWithARef']({
                modelName: COLLECTION.ORDERS,
                filters: { _id },
                restrictions: this.restrictions,
                referenceField: "publisherData",
            });

            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            }

            return resolve(this.resp.getRes(data));
        });
    }

    getOrderWithRefs({ orderId: _id, refs, restrictions = {} }) {
        return new Promise(async (resolve, reject) => {
            if (!_id || !refs || !Array.isArray(refs)) reject(new Error('Invalid parameters'));

            const { data, status } = await this.db.getOneWithRefs({
                modelName: COLLECTION.ORDERS,
                filters: { _id },
                restrictions: { ...(this.utils.isEmpty(restrictions) ? this.restrictions : restrictions) },
                refs,
            })

            return resolve({ data, status });
        });
    }

    getOrderByCode({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId, role, storeId } = req.authInfo; // Authenticated user ID
            const { orderCode: code, userOrderCode, storeOrderCode } = req.body.params;

            const orderCode = storeId.toString() + '_' + code;

            const filters = {
                ...(code ? { orderCode, storeId } : {}),
                ...(userOrderCode ? { userOrderCode, storeId } : {}),
                ...(storeOrderCode ? { storeOrderCode, storeId } : {}),
            }

            const { data: orders, status: fetchStatus } = await this.db.getOne({
                modelName: COLLECTION.ORDERS,
                filters,
            });

            if (fetchStatus === 'error') {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, orders)));
            }

            // Return success response with the updated order
            return resolve(this.resp.getRes(orders));
        });
    }

    async calculateOrderAmount(details) {

        // Get the store service fee
        const storeData = await this.store.getStoreServiceFee(details.storeId);
        if (storeData instanceof Error) {
            throw new Error(`Failed to get service fee for Store ID ${details.storeId}`);
        }

        // Initialize totals
        let totalItemsCost = 0;
        let totalFee = 0;

        const bottlePricePromises = details.orderItems.map(async item => {
            const price = await this.bottle.getBottlePrice(item.gasBottleId);
            if (price instanceof Error) {
                throw new Error(`Failed to get price for bottle ID ${item.gasBottleId}`);
            }
            return {
                bottleId: item.gasBottleId,
                price: price,
                quantity: item.quantity
            };
        });

        const bottlePrices = await Promise.all(bottlePricePromises);

        // Calculate totals
        bottlePrices.forEach(item => {
            const itemTotal = item.price * item.quantity;
            totalItemsCost += itemTotal;
        });

        // Calculate service fee (proportional to total items cost divided by 10000)
        totalFee = Math.floor((totalItemsCost / 10000) * storeData.serviceFee);

        // Update order details with calculated values
        const orderItems = details.orderItems.map(item => {
            const bottleInfo = bottlePrices.find(b => b.bottleId.toString() === item.gasBottleId.toString());
            return {
                ...item,
                unitPrice: bottleInfo.price,
                totalPrice: bottleInfo.price * item.quantity
            };
        });

        return {
            totalFee,
            totalItemsCost,
            orderItems
        }
    }

    addOrders({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const details = req.cleanOrderData;
                const { userId, role } = req.authInfo;

                if (role !== ROLE.USER && !details.userId) throw new Error("User ID is required for this operation");
                const targetUserId = details.userId || userId;


                const userOrderCode = Number(this.utils.generateRandomString({ type: 'number', length: 6 }))
                const storeOrderCode = Number(this.utils.generateRandomString({ type: 'number', length: 6 }))
                const orderCode = (this.utils.generateRandomString({ type: 'alphaNumeric', length: 9 })).toUpperCase()

                const { totalFee, totalItemsCost, orderItems } = await this.calculateOrderAmount(details);

                // Set the totals in the order details
                details.totalFee = totalFee;
                details.totalAmount = totalItemsCost + totalFee;
                details.orderItems = orderItems;
                details.paymentInfo.amountLeft = details.totalAmount;

                const { data, status } = await this.db.save({
                    modelName: COLLECTION.ORDERS,
                    data: { ...details, userId: targetUserId, userOrderCode, storeOrderCode, orderCode },
                });

                if (status === 'error' || !!!data) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
                }

                const respData = data.toObject()
                delete respData.userOrderCode;
                delete respData.storeOrderCode;
                delete respData.deliveryChargeFee;
                delete respData.deliveryPercentFee;
                delete respData.totalServiceFee;
                delete respData.totalDeliveryFee;
                delete respData.agentAssignedAt;
                delete respData.agentCheckId;


                return resolve(this.resp.getRes(respData));
            } catch (error) {
                error.message = `Error in addOrders: ${error.message}`;
                reject(error);
            }
        });
    }

    updateOrders({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { role: userRole, userId, storeId } = req.authInfo;
            const { orderId, ...rest } = req.cleanOrderData;

            try {
                // Fetch the existing order to check its current status and fields
                const { data: existingOrder, status: existingOrderStatus } = await this.db.getOne({
                    modelName: COLLECTION.ORDERS,
                    filters: { _id: orderId },
                    restrictions: this.restrictions
                });

                if (existingOrderStatus === 'error' || !existingOrder) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'Order not found')));
                }

                const { status: currentStatus, userId: orderUserId, storeId: orderStoreId } = existingOrder;

                // Validate user permissions and update constraints
                let allowedUpdates = {};

                if (userRole === ROLE.USER) {
                    // Ensure the user is updating their own order
                    if (orderUserId.toString() !== userId.toString()) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'Unauthorized to update this order')));
                    }

                    // USER can only update storeId, orderItems, payment method and deliveryAddress under specific conditions
                    if (rest.storeId && (currentStatus === ORDER_STATUS.PENDING || currentStatus === ORDER_STATUS.PROCESSING || currentStatus === ORDER_STATUS.CANCELLED)) {
                        allowedUpdates.storeId = rest.storeId;

                        // If status is PROCESSING and storeId is updated, revert status to PENDING
                        if (currentStatus === ORDER_STATUS.PROCESSING) {
                            allowedUpdates.status = ORDER_STATUS.PENDING;
                        }
                    }

                    if (rest.orderItems && currentStatus === ORDER_STATUS.PENDING) {
                        const { totalFee, totalItemsCost, orderItems } = await this.calculateOrderAmount({ ...rest, storeId: orderStoreId, });

                        // Set the totals in the order details
                        allowedUpdates.totalFee = totalFee;
                        allowedUpdates.totalAmount = totalItemsCost + totalFee;
                        allowedUpdates.orderItems = orderItems;

                        if (!allowedUpdates.$set) allowedUpdates.$set = {};

                        allowedUpdates.$set['paymentInfo.paidStatus'] = existingOrder.paymentInfo.amountPaid >= allowedUpdates.totalAmount;
                    }

                    if (rest.paymentInfo?.paymentMethod && currentStatus === ORDER_STATUS.PENDING) {

                        if (!allowedUpdates.$set) allowedUpdates.$set = {};

                        allowedUpdates.$set['paymentInfo.paymentMethod'] = rest.paymentInfo.paymentMethod;
                    }

                    if (rest.deliveryAddress && (currentStatus === ORDER_STATUS.PENDING || currentStatus === ORDER_STATUS.PROCESSING)) {
                        allowedUpdates.deliveryAddress = rest.deliveryAddress;
                    }
                } else if (userRole === ROLE.ASSISTANT || userRole === ROLE.ADMIN) {
                    // Ensure the admin/assistant is updating an order from their corresponding store
                    if (orderStoreId.toString() !== storeId.toString()) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'Unauthorized to update this order')));
                    }

                    // ASSISTANT and ADMIN can only update agentId under specific conditions
                    if (rest.agentId && (rest.deliveryChargeFee || rest.deliveryPercentFee) && (currentStatus === ORDER_STATUS.PENDING || currentStatus === ORDER_STATUS.PROCESSING || currentStatus === ORDER_STATUS.AWAITING)) {
                        // make sure the agentId is different
                        // if (rest.agentId.toString() === existingOrder.agentId.toString()) {
                        //     return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'The agent provided is already assigned to this order')));
                        // }

                        allowedUpdates.agentId = rest.agentId;
                        allowedUpdates.agentAssignedAt = new Date();

                        // calculate the delivery and service fee
                        const totalFee = existingOrder.totalFee
                        const totalDeliveryFee = rest.deliveryChargeFee || Math.floor((rest.deliveryPercentFee / 100) * totalFee);
                        if (totalDeliveryFee < 0 || totalDeliveryFee >= totalFee) throw new Error("Invalid delivery fee");
                        allowedUpdates.totalDeliveryFee = totalDeliveryFee;
                        allowedUpdates.totalServiceFee = totalFee - totalDeliveryFee;
                        allowedUpdates.deliveryChargeFee = rest.deliveryChargeFee || 0;
                        allowedUpdates.deliveryPercentFee = rest.deliveryPercentFee || 0;

                        // Schedule a job to reset the agentId after 1 hour
                        const job = await this.jobs.setJob({
                            queueName: `resetAgent`,
                            data: { orderId },
                            wait: 30, // delay for 1 hour (60*60)
                        });

                        // Store the job ID in the order document as agent checked Id
                        allowedUpdates.agentCheckId = job.id;

                        // If status is AWAITING and agentId is updated, revert status to PROCESSING
                        if (currentStatus === ORDER_STATUS.AWAITING) {
                            allowedUpdates.status = ORDER_STATUS.PROCESSING;
                        }
                    }
                } else {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'Unauthorized role')));
                }

                // If no allowed updates, return an error
                if (Object.keys(allowedUpdates).length === 0) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'No valid updates allowed for this order')));
                }

                // Update the order with allowed updates
                const { data, status } = await this.db.updateOne({
                    modelName: COLLECTION.ORDERS,
                    filters: { _id: orderId },
                    updateData: allowedUpdates,
                    restrictions: this.restrictions
                });

                if (status === 'error' || !data) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
                }

                const respData = data.toObject()
                delete respData.userOrderCode;
                delete respData.storeOrderCode;
                delete respData.deliveryChargeFee;
                delete respData.deliveryPercentFee;
                delete respData.totalServiceFee;
                delete respData.totalDeliveryFee;
                delete respData.agentCheckId;

                // Log the status change
                await this.logStatusChange({ orderId, userRole, userId, currentStatus, storeId, updateDone: allowedUpdates });

                return resolve(this.resp.setCustomRes({ response: this.resp.getRes(respData), message: successCode.updatedOrder.message, field: 'info' }));

            } catch (error) {
                error.message = `Error updating order: ${error.message}`;
                reject(error);
            }
        });
    }

    deleteOrders({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { orderId: _id } = req.body.params;
            const { role: userRole, userId } = req.authInfo;

            const { data, status } = await this.db.deleteOne({
                modelName: COLLECTION.ORDERS,
                filters: { _id, status: ORDER_STATUS.CANCELLED },
                restrictions: this.restrictions
            });

            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            }

            return resolve(
                this.resp.setCustomRes({
                    response: this.resp.getRes(data),
                    message: successCode.deactivated,
                })
            );
        });
    }

    getMyOrders({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId } = req.authInfo;
            const { data, status } = await this.db.getMany({
                modelName: COLLECTION.ORDERS,
                filters: { userId, conditions: { status: { exclude: this.userOldOrderStatus } } },
                restrictions: { ...this.restrictions, ...this.userRestrictions },
            });

            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            }

            return resolve(this.resp.getRes(data));
        });
    }

    getMyOrderHistory({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId } = req.authInfo;
            const { data, status } = await this.db.getMany({
                modelName: COLLECTION.ORDERS,
                filters: { userId, conditions: { status: { include: this.userOldOrderStatus } } },
                restrictions: { ...this.restrictions, ...this.userRestrictions },
            });

            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            }

            return resolve(this.resp.getRes(data));
        });
    }

    getStoreOrders({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { storeId } = req.authInfo;
            const { data, status } = await this.db.getMany({
                modelName: COLLECTION.ORDERS,
                filters: { storeId, conditions: { status: { exclude: this.storeOldOrderStatus } } },
                restrictions: { ...this.restrictions, userOrderCode: 0, totalServiceFee: 0 },
            });

            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            }

            return resolve(this.resp.getRes(data));
        })
    }

    getStoreOrderHistory({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { storeId } = req.authInfo;
            const { data, status } = await this.db.getMany({
                modelName: COLLECTION.ORDERS,
                filters: { storeId, conditions: { status: { include: this.storeOldOrderStatus } } },
                restrictions: { ...this.restrictions, userOrderCode: 0, totalServiceFee: 0 },
            });

            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            }

            return resolve(this.resp.getRes(data));
        })
    }

    getAgentOrders({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId } = req.authInfo;
            const { data, status } = await this.db.getMany({
                modelName: COLLECTION.ORDERS,
                filters: { agentId: userId, conditions: { status: { exclude: this.storeOldOrderStatus } } },
                restrictions: { ...this.restrictions, storeOrderCode: 0, userOrderCode: 0, totalServiceFee: 0 },
            });

            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            }

            return resolve(this.resp.getRes(data));
        });
    }

    getAgentOrderHistory({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId } = req.authInfo;
            const { data, status } = await this.db.getMany({
                modelName: COLLECTION.ORDERS,
                filters: { agentId: userId, conditions: { status: { include: this.storeOldOrderStatus } } },
                restrictions: { ...this.restrictions, storeOrderCode: 0, userOrderCode: 0 },
            });

            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            }

            return resolve(this.resp.getRes(data));
        });
    }

    changeOrderStatus({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { role: userRole, userId, storeId } = req.authInfo;
            const { orderId, newStatus, userOrderCode, storeOrderCode, agentId } = req.cleanChangeOrderStatusData;

            try {
                // Fetch the existing order
                const existingOrder = await this.db.getOne({
                    modelName: COLLECTION.ORDERS,
                    filters: { _id: orderId },
                    restrictions: { __v: 0, published: 0, orderItems: 0, totalAmount: 0, paymentInfo: 0, deliveryAddress: 0 },
                });

                if (existingOrder.status === "error" || !existingOrder.data) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'Order not found')));
                }

                const { status: currentStatus, userId: orderUserId, storeId: orderStoreId, agentId: orderAgentId, userOrderCode: orderUserCode, storeOrderCode: orderStoreCode, agentCheckId } = existingOrder.data;

                if (newStatus === currentStatus) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'Order is already in the requested status')));
                }

                // Validate status change based on user role
                let isValidStatusChange = false;

                if (userRole === ROLE.USER && userId.toString() == orderUserId.toString()) {
                    // USER rules
                    if (newStatus === ORDER_STATUS.DELIVERED && (currentStatus === ORDER_STATUS.ON_RETURN || currentStatus === ORDER_STATUS.IN_TRANSIT)) {
                        isValidStatusChange = true;
                    } else if (newStatus === ORDER_STATUS.CANCELLED && (currentStatus === ORDER_STATUS.PENDING || currentStatus === ORDER_STATUS.PROCESSING)) {
                        isValidStatusChange = true;
                    } else {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'Invalid or too early or too late status provided')));
                    }
                } else if (userRole === ROLE.DELIVERY_AGENT && userId.toString() == orderAgentId.toString()) {
                    // DELIVERY_AGENT rules
                    if (newStatus === ORDER_STATUS.AWAITING && currentStatus === ORDER_STATUS.PROCESSING) {
                        isValidStatusChange = true;
                    } else if (newStatus === ORDER_STATUS.IN_TRANSIT && (currentStatus === ORDER_STATUS.PROCESSING || currentStatus === ORDER_STATUS.AWAITING)) {
                        isValidStatusChange = true;
                    } else if ((newStatus === ORDER_STATUS.ON_RETURN || newStatus === ORDER_STATUS.CANCELLED) && userOrderCode && userOrderCode === orderUserCode) {
                        isValidStatusChange = true;
                    } else if (newStatus === ORDER_STATUS.COMPLETED && currentStatus === ORDER_STATUS.ON_RETURN && storeOrderCode && storeOrderCode === orderStoreCode) {
                        isValidStatusChange = true;
                    } else if (newStatus === ORDER_STATUS.CANCELLED && userOrderCode && userOrderCode === orderUserCode && (currentStatus === ORDER_STATUS.AWAITING || currentStatus === ORDER_STATUS.IN_TRANSIT)) {
                        isValidStatusChange = true;
                    } else {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'Invalid or too early or too late status provided')));
                    }
                } else if ((userRole === ROLE.ASSISTANT || userRole === ROLE.ADMIN) && storeId.toString() == orderStoreId.toString()) {
                    // ASSISTANT/ADMIN rules
                    if (newStatus === ORDER_STATUS.PENDING && currentStatus === ORDER_STATUS.PROCESSING) {
                        isValidStatusChange = true;
                    } else if (newStatus === ORDER_STATUS.PROCESSING && currentStatus === ORDER_STATUS.PENDING) {
                        isValidStatusChange = true;
                    } else if (newStatus === ORDER_STATUS.AWAITING && agentId && (currentStatus === ORDER_STATUS.PENDING || currentStatus === ORDER_STATUS.PROCESSING)) {
                        isValidStatusChange = true;
                    } else if (newStatus === ORDER_STATUS.IN_TRANSIT && (currentStatus === ORDER_STATUS.PROCESSING || currentStatus === ORDER_STATUS.AWAITING)) {
                        isValidStatusChange = true;
                    } else if (newStatus === ORDER_STATUS.ON_RETURN && userOrderCode && userOrderCode === orderUserCode && (currentStatus === ORDER_STATUS.PROCESSING || currentStatus === ORDER_STATUS.AWAITING || currentStatus === ORDER_STATUS.IN_TRANSIT)) {
                        isValidStatusChange = true;
                    } else if (newStatus === ORDER_STATUS.COMPLETED && currentStatus === ORDER_STATUS.ON_RETURN && storeOrderCode && storeOrderCode === orderStoreCode) {
                        isValidStatusChange = true;
                    } else if (newStatus === ORDER_STATUS.CANCELLED && (currentStatus === ORDER_STATUS.PROCESSING || currentStatus === ORDER_STATUS.PENDING || currentStatus === ORDER_STATUS.AWAITING || currentStatus === ORDER_STATUS.IN_TRANSIT)) {
                        isValidStatusChange = true;
                    } else {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'Invalid or too early or too late status provided')));
                    }
                } else {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'You are not authorized to change the status of this order')));
                }

                if (!isValidStatusChange) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'Invalid status change')));
                }

                let dataToUpdate = { status: newStatus, ...(agentId ? { agentId } : {}) }

                // if the status is updated from "PENDING" (blocking further update on the order), recalculate the fees
                if (currentStatus === ORDER_STATUS.PENDING) {
                    const totalFee = existingOrder.data.totalFee
                    const totalDeliveryFee = existingOrder.data.deliveryChargeFee || Math.round((existingOrder.data.deliveryPercentFee / 100) * totalFee);
                    if (totalDeliveryFee < 0 || totalDeliveryFee >= totalFee) throw new Error("Invalid delivery fee");
                    dataToUpdate.totalDeliveryFee = totalDeliveryFee;
                    dataToUpdate.totalServiceFee = totalFee - totalDeliveryFee;

                    if (dataToUpdate.totalServiceFee !== existingOrder.data.totalServiceFee || dataToUpdate.totalDeliveryFee !== existingOrder.data.totalDeliveryFee) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'The Fees has been updated, Please update the order again')));
                    }
                }

                // If the status is updated to "AWAITING", cancel the reset job
                if (newStatus !== ORDER_STATUS.PENDING && newStatus !== ORDER_STATUS.PROCESSING && agentCheckId) {
                    const job = await this.jobs.findJobById({
                        queueName: `resetAgent`,
                        jobId: agentCheckId,
                    });

                    if (job) await job.remove();

                    dataToUpdate = { ...dataToUpdate, agentCheckId: null }
                    console.log(`An agent was successfully assigned to the orderId: ${orderId}`);
                }

                // Update the order status
                const { data: updatedOrder, status: updateStatus } = await this.db.updateOne({
                    modelName: COLLECTION.ORDERS,
                    filters: { _id: orderId },
                    updateData: dataToUpdate,
                    restrictions: this.restrictions,
                });

                if (updateStatus === 'error' || !updatedOrder) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, updatedOrder)));
                }

                if (updatedOrder.status === ORDER_STATUS.COMPLETED) {
                    // Update agent and store cash-in amounts
                    const updateCashIn = async (modelName, id, amount) => {
                        await this.db.updateOne({
                            modelName,
                            filters: { _id: id },
                            updateData: {
                                $inc: { totalCashin: amount }
                            },
                            restrictions: { _id: 1 }
                        });
                    };

                    try {
                        // Update agent's cash-in
                        await updateCashIn(
                            COLLECTION.DELIVERY_AGENT,
                            updatedOrder.agentId,
                            updatedOrder.totalDeliveryFee
                        );

                        // Update store's cash-in
                        await updateCashIn(
                            COLLECTION.AGENCE_STORES,
                            updatedOrder.storeId,
                            updatedOrder.totalServiceFee
                        );
                    } catch (error) {
                        error.message = `Failed to update cash-in amounts of AGENT and STORE: ${error.message}`
                        reject(error)
                    }
                }

                
                const respData = updatedOrder.toObject()
                delete respData.userOrderCode;
                delete respData.storeOrderCode;
                delete respData.deliveryChargeFee;
                delete respData.deliveryPercentFee;
                delete respData.totalServiceFee;
                delete respData.totalDeliveryFee;
                delete respData.agentCheckId;

                // Log the status change
                await this.logStatusChange({ orderId, userRole, userId, currentStatus, newStatus, storeId, userOrderCode, storeOrderCode, agentId });

                return resolve(this.resp.setCustomRes({ response: this.resp.getRes(respData), message: successCode.updatedOrderStatus.message, field: 'info' }));

            } catch (error) {
                error.message = `Error changing order status: ${error.message}`;
                reject(error)
            }
        });
    }

    getTotalAmountForStore({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { storeId } = req.authInfo;
            const { startDate, endDate } = req.body.params;

            try {
                const dateFilter = {};
                if (startDate || endDate) {
                    dateFilter.createdAt = {};
                    if (startDate) dateFilter.createdAt.$gte = new Date(startDate);
                    if (endDate) dateFilter.createdAt.$lte = new Date(endDate);
                }

                const { data, status } = await this.db.getManyAg({
                    modelName: COLLECTION.ORDERS,
                    filters: {
                        ag: [
                            {
                                $match: {
                                    storeId: new this.db.mongoose.Types.ObjectId(storeId),
                                    status: { $in: [ORDER_STATUS.COMPLETED, ORDER_STATUS.ON_RETURN, ORDER_STATUS.DELIVERED] },
                                    'paymentInfo.paidStatus': true,
                                    'paymentInfo.amountLeft': 0,
                                    ...dateFilter
                                }
                            },
                            {
                                $group: {
                                    _id: null,
                                    totalAmount: { $sum: '$totalServiceFee' },
                                    count: { $sum: 1 }
                                }
                            }
                        ]
                    }
                });

                if (status === 'error') {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
                }

                return resolve(this.resp.getRes(data?.length > 0 ? data[0] : { totalAmount: 0, count: 0 }));
            } catch (error) {
                error.message = `Error in getTotalAmountForStore: ${error.message}`;
                reject(error);
            }
        });
    }

    getTotalAmountForAgent({ res, req }) {
        return new Promise(async (resolve, reject) => {
            const { userId: agentId } = req.authInfo;
            const { startDate, endDate } = req.body.params;

            try {
                const dateFilter = {};
                if (startDate || endDate) {
                    dateFilter.createdAt = {};
                    if (startDate) dateFilter.createdAt.$gte = new Date(startDate);
                    if (endDate) dateFilter.createdAt.$lte = new Date(endDate);
                }

                const { data, status } = await this.db.getManyAg({
                    modelName: COLLECTION.ORDERS,
                    filters: {
                        ag: [
                            {
                                $match: {
                                    agentId: new this.db.mongoose.Types.ObjectId(agentId),
                                    status: { $in: [ORDER_STATUS.COMPLETED, ORDER_STATUS.DELIVERED] },
                                    'paymentInfo.paidStatus': true,
                                    'paymentInfo.amountLeft': 0,
                                    ...dateFilter
                                }
                            },
                            {
                                $group: {
                                    _id: null,
                                    totalAmount: { $sum: '$totalDeliveryFee' },
                                    count: { $sum: 1 }
                                }
                            }
                        ]
                    }
                });

                // Handle errors from database operation
                if (status === 'error') {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
                }

                // Return the result or default values if no data found
                return resolve(this.resp.getRes(data?.length > 0 ? data[0] : { totalAmount: 0, count: 0 }));
            } catch (error) {
                error.message = `Error in getTotalAmountForAgent: ${error.message}`;
                reject(error);
            }
        })
    }

    // Helper function to log status changes
    async logStatusChange(logInfo) {
        const { orderId, userRole, userId, oldStatus, newStatus } = logInfo;
        const info = JSON.stringify(logInfo);
        await this.db.save({
            modelName: COLLECTION.ORDER_LOGS,
            data: { info },
        });
    }


    // ---------------------------------
    // ---------------------------------
    // ---------------------------------
    // ---------------------------------
    // ---------------------------------


    getAllOrders({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { conditions, ag, ...rest } = req.body.params;

            const { data, status } = await this.db[`${ag ? 'getManyAg' : 'getMany'}`]({
                modelName: COLLECTION.ORDERS,
                filters: { conditions, ag, ...rest },
                restrictions: this.restrictions,
            });

            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            }

            return resolve(this.resp.getRes(data));
        });
    }

    countOrders({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId, storeId, role } = req.authInfo;
            const { conditions } = req.body.params;
            const filter = {
                [ROLE.USER]: { userId },
                [ROLE.ADMIN]: { storeId },
                [ROLE.ASSISTANT]: { storeId },
                [ROLE.DELIVERY_AGENT]: { agentId: userId },
                [ROLE.SUPER_ASSISTANT]: {},
                [ROLE.SUPER_ADMIN]: {},
            }
            const { data, status } = await this.db.count({
                modelName: COLLECTION.ORDERS,
                filters: { conditions, ...filter[role] },
                restrictions: this.restrictions,
            });

            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            }

            return resolve(this.resp.getRes(data));
        });
    }

    // cacheCount({ req, res }) {
    //     return new Promise(async (resolve, reject) => {
    //         const redis = new RDB(3);
    //         const count = await redis.getOrSet('resiCount', () => {
    //             return this.count({ req, res });
    //         });

    //         resolve(count);
    //     });
    // }

    // cacheGetResidences({ req, res }) {
    //     return new Promise(async (resolve, reject) => {
    //         const redis = new RDB(3);
    //         const residences = await redis.getOrSet('residences', () => {
    //             return this.getResidences({ req, res });
    //         });

    //         resolve(residences);
    //     });
    // }
}
