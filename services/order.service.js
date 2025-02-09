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
// import { RDB } from '../redis/redis.service.js';

export class OrderService {
    constructor(req, res, next) {
        this.req = req;
        this.res = res;
        this.next = next;
        this.utils = new Utility();
        this.restrictions = { __v: 0, published: 0 };
        this.common = new Common();
        this.resp = new Resp();
        this.perm = new PermisionManager();
        this.users = new UserService();
        this.db = new DBManager();
        this.upload = new UploadService();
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

    getOrderWithRefs({ orderId: _id, refs }) {
        return new Promise(async (resolve, reject) => {
            if (!_id || !refs || !Array.isArray(refs)) reject(new Error('Invalid parameters'));

            const { data, status } = await this.db.getOneWithRefs({
                modelName: COLLECTION.ORDERS,
                filters: { _id },
                restrictions: this.restrictions,
                refs,
            })

            return resolve({ data, status });
        });
    }

    addOrders({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const details = req.cleanOrderData;
            const { userId } = req.authInfo;

            const userOrderCode = Number(this.utils.generateRandomString({ type: 'number', length: 6 }))
            const storeOrderCode = Number(this.utils.generateRandomString({ type: 'number', length: 6 }))

            const { data, status } = await this.db.save({
                modelName: COLLECTION.ORDERS,
                data: { ...details, userId, userOrderCode, storeOrderCode },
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
                const existingOrder = await this.db.findOne({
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
                const existingOrder = await this.db.findOne({
                    modelName: COLLECTION.ORDERS,
                    filters: { _id: orderId },
                    restrictions: { ...this.restrictions, orderItems: 0, totalAmount: 0, paymentInfo: 0, deliveryAddress: 0 },
                });

                if (!existingOrder) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'Order not found')));
                }

                const { status: currentStatus, userId: orderUserId, storeId: orderStoreId, userOrderCode: orderUserCode, storeOrderCode: orderStoreCode } = existingOrder;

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

                // Update the order status
                const { data, status: updateStatus } = await this.db.updateOne({
                    modelName: COLLECTION.ORDERS,
                    filters: { _id: orderId },
                    updateData: { status: newStatus },
                    restrictions: this.restrictions,
                });

                if (updateStatus === 'error' || !data) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
                }

                // Log the status change
                await this.logStatusChange({ orderId, userRole, userId, currentStatus, newStatus, storeId, userOrderCode, storeOrderCode, agentId });

                return resolve(this.resp.setCustomRes({ response: this.resp.getRes(data), message: successCode.updatedOrderStatus.message, field: 'info' }));

            } catch (error) {
                console.log(`Error changing order status: ${error.message}`);
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, error.message)));
            }
        });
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
