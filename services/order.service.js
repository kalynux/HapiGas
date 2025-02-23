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
        this.userOldOrderStatus = [ORDER_STATUS.ON_RETURN, ORDER_STATUS.DELIVERED, ORDER_STATUS.COMPLETED, ORDER_STATUS.CANCELLED]
        this.storeOldOrderStatus = [ORDER_STATUS.COMPLETED, ORDER_STATUS.CANCELLED]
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
                restrictions: { ...this.restrictions, ...restrictions },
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

    addOrders({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const details = req.cleanOrderData;
            const { userId } = req.authInfo;

            const userOrderCode = Number(this.utils.generateRandomString({ type: 'number', length: 6 }))
            const storeOrderCode = Number(this.utils.generateRandomString({ type: 'number', length: 6 }))
            const orderCode = (this.utils.generateRandomString({ type: 'character', length: 9 })).toUpperCase()

            // check if the total is actually the total the user should pay for
            let totalServiceFee = 0;
            let totalDeliveryFee = 0;

            details.orderItems.forEach(item => {
                totalServiceFee += item.service_fee * item.quantity;
                totalDeliveryFee += item.delivery_fee * item.quantity;
            });

            details["totalServiceFee"] = totalServiceFee;
            details["totalDeliveryFee"] = totalDeliveryFee;
            details["totalAmount"] = totalServiceFee + totalDeliveryFee;

            const { data, status } = await this.db.save({
                modelName: COLLECTION.ORDERS,
                data: { ...details, userId, userOrderCode, storeOrderCode, orderCode },
            });

            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            }

            return resolve(this.resp.getRes(data));
        });
    }

    updateOrders({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { role: userRole, userId, storeId } = req.authInfo;
            const { orderId, ...rest } = req.cleanOrderData;

            try {
                // Fetch the existing order to check its current status and fields
                const existingOrder = await this.db.getOne({
                    modelName: COLLECTION.ORDERS,
                    filters: { _id: orderId },
                    restrictions: this.restrictions
                });

                if (!existingOrder) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'Order not found')));
                }

                const { status: currentStatus, userId: orderUserId, storeId: orderStoreId } = existingOrder;

                // Validate user permissions and update constraints
                let allowedUpdates = {};

                if (userRole === ROLE.USER) {
                    // USER can only update storeId, orderItems, and deliveryAddress under specific conditions
                    if (rest.storeId && (currentStatus === ORDER_STATUS.PENDING || currentStatus === ORDER_STATUS.PROCESSING || currentStatus === ORDER_STATUS.CANCELLED)) {
                        allowedUpdates.storeId = rest.storeId;

                        // If status is PROCESSING and storeId is updated, revert status to PENDING
                        if (currentStatus === ORDER_STATUS.PROCESSING) {
                            allowedUpdates.status = ORDER_STATUS.PENDING;
                        }
                    }

                    if (rest.orderItems && currentStatus === ORDER_STATUS.PENDING) {
                        allowedUpdates.orderItems = rest.orderItems;
                    }

                    if (rest.deliveryAddress && (currentStatus === ORDER_STATUS.PENDING || currentStatus === ORDER_STATUS.PROCESSING)) {
                        allowedUpdates.deliveryAddress = rest.deliveryAddress;
                    }

                    // Ensure the user is updating their own order
                    if (orderUserId.toString() !== userId.toString()) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'Unauthorized to update this order')));
                    }
                } else if (userRole === ROLE.ASSISTANT || userRole === ROLE.ADMIN) {
                    // ASSISTANT and ADMIN can only update agentId under specific conditions
                    if (rest.agentId && (currentStatus === ORDER_STATUS.PENDING || currentStatus === ORDER_STATUS.PROCESSING || currentStatus === ORDER_STATUS.AWAITING)) {
                        allowedUpdates.agentId = rest.agentId;
                        allowedUpdates.agentAssignedAt = new Date();

                        // Schedule a job to reset the agentId after 1 hour
                        const job = this.jobs.doJob({
                            queueName: "resetAgent",
                            job: async () => {
                                const { data, status } = await this.db.getOne({
                                    modelName: COLLECTION.ORDERS,
                                    filters: { _id: orderId },
                                    restrictions: this.restrictions,
                                });

                                if (status === 'error' || !data) {
                                    console.error('Failed to fetch order:', data);
                                    return;
                                }

                                if (data && ['PENDING', 'PROCESSING'].includes(data.status)) {
                                    // Reset the agentId and agentAssignedAt
                                    data.agentId = null;
                                    data.agentAssignedAt = null;

                                    await this.db.updateOne({
                                        modelName: COLLECTION.ORDERS,
                                        filters: { _id: orderId },
                                        updateData: data,
                                    });

                                    console.log(`Agent ID reset for order ${orderId} because status was not updated after 1 hour`);
                                }
                            },
                            wait: 60 * 60, // 1 hour in seconds
                        });

                        // Store the job ID in the order document as agent checked Id
                        allowedUpdates.agentCheckId = job.id;

                        // If status is AWAITING and agentId is updated, revert status to PROCESSING
                        if (currentStatus === ORDER_STATUS.AWAITING) {
                            allowedUpdates.status = ORDER_STATUS.PROCESSING;
                        }
                    }

                    // Ensure the admin/assistant is updating an order from their corresponding store
                    if (orderStoreId.toString() !== storeId.toString()) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'Unauthorized to update this order')));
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

                // Log the status change
                await this.logStatusChange({ orderId, userRole, userId, currentStatus, storeId, updateDone: allowedUpdates });

                return resolve(this.resp.setCustomRes({ response: this.resp.getRes(data), message: successCode.updatedOrder.message, field: 'info' }));

            } catch (error) {
                console.log(`Error updating order: ${error.message}`);
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, error.message)));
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
                restrictions: { ...this.restrictions, storeOrderCode: 0 },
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
                restrictions: { ...this.restrictions, storeOrderCode: 0 },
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
                filters: { storeId, published: true, conditions: { status: { exclude: this.storeOldOrderStatus } } },
                restrictions: { ...this.restrictions, userOrderCode: 0 },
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
                filters: { storeId, published: true, conditions: { status: { include: this.storeOldOrderStatus } } },
                restrictions: { ...this.restrictions, userOrderCode: 0 },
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
                filters: { agentId: userId, published: true, conditions: { status: { exclude: this.storeOldOrderStatus } } },
                restrictions: { ...this.restrictions, storeOrderCode: 0, userOrderCode: 0 },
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
                filters: { agentId: userId, published: true, conditions: { status: { include: this.storeOldOrderStatus } } },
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

                if (!existingOrder) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'Order not found')));
                }

                const { status: currentStatus, userId: orderUserId, storeId: orderStoreId, userOrderCode: orderUserCode, storeOrderCode: orderStoreCode, agentCheckId } = existingOrder;

                // Validate status change based on user role
                let isValidStatusChange = false;

                if (userRole === ROLE.USER) {
                    // USER rules
                    if (newStatus === ORDER_STATUS.DELIVERED && (currentStatus === ORDER_STATUS.ON_RETURN || currentStatus === ORDER_STATUS.IN_TRANSIT)) {
                        isValidStatusChange = true;
                    } else if (newStatus === ORDER_STATUS.CANCELLED && (currentStatus === ORDER_STATUS.PENDING || currentStatus === ORDER_STATUS.PROCESSING)) {
                        isValidStatusChange = true;
                    } else {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'Invalid Status Provided')));
                    }
                } else if (userRole === ROLE.DELIVERY_AGENT) {
                    // DELIVERY_AGENT rules
                    if (newStatus === ORDER_STATUS.AWAITING && currentStatus === ORDER_STATUS.PROCESSING) {
                        isValidStatusChange = true;
                    } else if (newStatus === ORDER_STATUS.IN_TRANSIT && (currentStatus === ORDER_STATUS.PROCESSING || currentStatus === ORDER_STATUS.AWAITING)) {
                        isValidStatusChange = true;
                    } else if ((newStatus === ORDER_STATUS.ON_RETURN || newStatus === ORDER_STATUS.CANCELLED) && userOrderCode && userOrderCode === orderUserCode) {
                        isValidStatusChange = true;
                    } else if (newStatus === ORDER_STATUS.COMPLETED && storeOrderCode && storeOrderCode === orderStoreCode) {
                        isValidStatusChange = true;
                    } else if (newStatus === ORDER_STATUS.CANCELLED && userOrderCode && userOrderCode === orderUserCode && (currentStatus === ORDER_STATUS.AWAITING || currentStatus === ORDER_STATUS.IN_TRANSIT)) {
                        isValidStatusChange = true;
                    } else {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'Invalid Status Provided')));
                    }
                } else if (userRole === ROLE.ASSISTANT || userRole === ROLE.ADMIN) {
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
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'Invalid Status Provided')));
                    }
                } else {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'Unauthorized role')));
                }

                if (!isValidStatusChange) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'Invalid status change')));
                }


                let dataToUpdate = { status: newStatus }

                // If the status is updated to "AWAITING", cancel the reset job
                if (newStatus !== ORDER_STATUS.PENDING && newStatus !== ORDER_STATUS.PROCESSING && agentCheckId) {
                    const job = await this.jobs.findJobById({
                        queueName: "resetAgent",
                        jobId: agentCheckId,
                    });

                    if (job) await job.remove();

                    dataToUpdate = { ...dataToUpdate, agentCheckId: null }
                    console.log(`Reset job canceled for order ${orderId}`);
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

                // update the agent and store cashoutable amount
                const theUsers = {
                    store: { amount: updatedOrder.totalServiceFee, role: ROLE.ADMIN, _id: updatedOrder.storeId },
                    agent: { amount: updatedOrder.totalDeliveryFee, role: ROLE.DELIVERY_AGENT, _id: updatedOrder.agentId }
                }
                await this.users.updateStoreAgentCashoutAmount(theUsers)

                // Log the status change
                await this.logStatusChange({ orderId, userRole, userId, currentStatus, newStatus, storeId, userOrderCode, storeOrderCode, agentId });

                return resolve(this.resp.setCustomRes({ response: this.resp.getRes(updatedOrder), message: successCode.updatedOrderStatus.message, field: 'info' }));

            } catch (error) {
                console.log(`Error changing order status: ${error.message}`);
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, error.message)));
            }
        });
    }

    getTotalAmountForStore({ res, req }) {
        return new Promise(async (resolve, reject) => {
            const { storeId } = req.authInfo
            try {
                const { data, status } = await this.db.getManyAg({
                    modelName: COLLECTION.ORDERS,
                    filters: {
                        ag: [
                            {
                                $match: {
                                    storeId, // Filter by store ID
                                    'paymentInfo.paidStatus': true, // Only consider fully paid orders
                                    'paymentInfo.amountLeft': 0, // Ensure no amount is left to pay
                                },
                            },
                            {
                                $unwind: '$orderItems', // Unwind the orderItems array
                            },
                            {
                                $group: {
                                    _id: null, // Group all orders
                                    totalAmount: { $sum: '$orderItems.service_fee' }, // Sum the service_fee
                                },
                            },
                        ]
                    },
                });

                if (status === 'error' || !data) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
                }

                // If no orders are found, return 0
                return resolve(this.resp.getRes(data.length > 0 ? data[0] : { totalAmount: 0 }));
            } catch (error) {
                console.log(`Error getting total amount for store: ${error.message}`);
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, error.message)));
            }
        })
    }

    getTotalAmountForStoreInPeriod({ res, req }) {
        return new Promise(async (resolve, reject) => {
            const { agentId: storeId } = req.authInfo;
            const { startDate, endDate } = req.body.params;
            const { data, status } = await this.db.getManyAg({
                modelName: COLLECTION.ORDERS,
                filters: {
                    ag: [
                        {
                            $match: {
                                storeId,
                                'paymentInfo.paidStatus': true,
                                'paymentInfo.amountLeft': 0,
                                createdAt: { $gte: new Date(startDate), $lte: new Date(endDate) }, // Date range
                            },
                        },
                        {
                            $unwind: '$orderItems',
                        },
                        {
                            $group: {
                                _id: null,
                                totalAmount: { $sum: '$orderItems.service_fee' },
                            },
                        },
                    ]
                },
            });

            if (status === 'error' || !data) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            }

            return resolve(this.resp.getRes(data.length > 0 ? data[0] : { totalAmount: 0 }))
        })
    }


    getTotalAmountForAgent({ res, req }) {
        return new Promise(async (resolve, reject) => {
            const { userId: agentId } = req.authInfo
            try {
                const { data, status } = await this.db.getManyAg({
                    modelName: COLLECTION.ORDERS,
                    filters: {
                        ag: [
                            {
                                $match: {
                                    agentId, // Filter by store ID
                                    'paymentInfo.paidStatus': true, // Only consider fully paid orders
                                    'paymentInfo.amountLeft': 0, // Ensure no amount is left to pay
                                },
                            },
                            {
                                $unwind: '$orderItems', // Unwind the orderItems array
                            },
                            {
                                $group: {
                                    _id: null, // Group all orders
                                    totalAmount: { $sum: '$orderItems.delivery_fee' }, // Sum the service_fee
                                },
                            },
                        ]
                    },
                });

                if (status === 'error' || !data) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
                }

                // If no orders are found, return 0
                return resolve(this.resp.getRes(data.length > 0 ? data[0] : { totalAmount: 0 }));
            } catch (error) {
                console.log(`Error getting total amount for store: ${error.message}`);
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, error.message)));
            }
        })
    }

    getTotalAmountForAgentInPeriod({ res, req }) {
        return new Promise(async (resolve, reject) => {
            const { userId: agentId } = req.authInfo;
            const { startDate, endDate } = req.body.params;
            const { data, status } = await this.db.getManyAg({
                modelName: COLLECTION.ORDERS,
                filters: {
                    ag: [
                        {
                            $match: {
                                agentId,
                                'paymentInfo.paidStatus': true,
                                'paymentInfo.amountLeft': 0,
                                createdAt: { $gte: new Date(startDate), $lte: new Date(endDate) }, // Date range
                            },
                        },
                        {
                            $unwind: '$orderItems',
                        },
                        {
                            $group: {
                                _id: null,
                                totalAmount: { $sum: '$orderItems.delivery_fee' },
                            },
                        },
                    ]
                },
            });

            if (status === 'error' || !data) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            }

            return resolve(this.resp.getRes(data.length > 0 ? data[0] : { totalAmount: 0 }))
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


    getOrders({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { conditions, ag } = req.body.params;
            const { data, status } = await this.db[`${ag ? 'getManyAg' : 'getMany'}`]({
                modelName: COLLECTION.ORDERS,
                filters: { conditions, ag },
                restrictions: this.restrictions,
            });

            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            }

            return resolve(this.resp.getRes(data));
        });
    }

    count({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { conditions } = req.body.params;
            const { data, status } = await this.db.count({
                modelName: COLLECTION.RESIDENCES,
                filters: { conditions },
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
