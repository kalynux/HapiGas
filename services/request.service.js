import { COLLECTION, ORDER_STATUS, PAYMENT_CONFIG, PAYMENT_GATEWAY, PAYMENT_REQUEST_STATUS, PAYMENT_STATUS, PAYMENT_TYPE, ROLE } from "../constants/db.constant.js";
import successCode from "../constants/success.constant.js";
import DBManager from "../managers/db.manager.js";
import Utility from "../utils/util.js";
import { OrderService } from "./order.service.js";
import { PaymentService } from "./payment.service.js";
import { Resp } from "./response.service.js";

export class RequestService extends PaymentService {
    constructor(req, res, next) {
        super(req, res, next);
        this.req = req;
        this.res = res;
        this.next = next;
        this.utils = new Utility(req, res, next);
        this.db = new DBManager(req, res, next);
        this.resp = new Resp();
        this.orderService = new OrderService(req, res, next);
        this.restrictions = { __v: 0, published: 0 };
    }

    addRequest({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId, role, storeId } = req.authInfo;
            const { requestType, amount, orderId } = req.cleanRequestInfo;

            const isCashout = requestType === PAYMENT_TYPE.CASHOUT;
            const isRefund = requestType === PAYMENT_TYPE.REFUND;

            const canRequest = {
                [ROLE.ADMIN]: isCashout || isRefund,
                [ROLE.DELIVERY_AGENT]: isCashout,
                [ROLE.ASSISTANT]: isRefund,
            }

            if (isRefund) {
                if (!orderId) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'Order ID is required to make a refund request.')));
                }

                const { data: orderData, status: orderStatus } = await this.db.getOne({
                    modelName: COLLECTION.ORDERS,
                    filters: { _id: orderId },
                    restrictions: { paymentInfo: 1, status: 1 }
                });

                if (orderStatus === 'error' || !orderData) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, orderData)));
                }

                if (orderData.paymentInfo.amountPaid <= 0) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, `The amount paid: ${orderData.paymentInfo.amountPaid} XAF, is not a valid request amount.`)));
                }

                const allowedStatus = [ORDER_STATUS.PENDING, ORDER_STATUS.PROCESSING, ORDER_STATUS.CANCELLED];

                if (!allowedStatus.includes(orderData.status)) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, `Orders with the ${(orderData.status).toLowerCase()} status can not be refunded, Please change status to ${(allowedStatus.join(', ')).toLowerCase()} before proceeding.`)));
                }

                req.cleanRequestInfo.amount = orderData.paymentInfo.amountPaid
            } else if (isCashout) {
                // check if total cashin is greater than amount
                const isStore = role === ROLE.ADMIN && storeId
                const modelName = isStore ? COLLECTION.AGENCE_STORES : COLLECTION.DELIVERY_AGENT
                const { data: userInfo, status: userStatus } = await this.db.getOne({
                    modelName,
                    filters: isStore ? { _id: storeId } : { _id: userId },
                    restrictions: { totalCashin: 1 }
                })

                if (userStatus === 'error' || !userInfo) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, userInfo)));
                }

                if (req.cleanRequestInfo.amount > userInfo.totalCashin) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, `The amount requester is not valid, max amount is ${userInfo.totalCashin}`)));
                }
            } else {
                req.cleanRequestInfo.amount = 0
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, `Your request is not valid. Please contact our support line for more info.`)));
            }

            if (canRequest[role]) {
                try {
                    const dataToSave = {
                        ...req.cleanRequestInfo,
                        ...(isCashout ? { requesterId: userId } : {}),
                        ...(isCashout ? { requesterRole: role } : {}),
                        ...(isRefund ? { typeId: orderId } : {}),
                        ...(storeId ? { storeId } : {}),
                        ...(isRefund ? {
                            conditions: {
                                additionalInfo: {
                                    push: JSON.stringify({
                                        userId,
                                        role,
                                    })
                                }
                            }
                        } : {})
                    }

                    const { data, status } = await this.db.save({
                        modelName: COLLECTION.REQUEST_PAYMENTS,
                        data: dataToSave
                    })

                    if (status === 'error' || !data) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
                    }

                    return resolve(this.resp.setCustomRes({
                        response: this.resp.getRes(data),
                        message: 'Request added suucessfully',
                        field: 'info',
                    }));

                    // return resolve(this.resp.getRes('Request added suucessfully'));
                } catch (error) {
                    console.error('Error in Requesting:', error.message);
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, error.message)));
                }
            } else {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'Unauthorized access')));
            }
        })
    }

    getPaymentRequests({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId, role, storeId } = req.authInfo;
            const { requestType, storeId: storeUId, requesterId, status, userId: userUId } = req.body.params;


            let filter = {}
            if (role === ROLE.USER) {
                return resolve(this.resp.getRes("Invalid Request"))
            } else if (role === ROLE.DELIVERY_AGENT || role === ROLE.ADMIN) {
                filter = {
                    requesterId: userId,
                    requestType: PAYMENT_TYPE.CASHOUT,
                    ...(status ? { status } : {}),
                }
            } else if (role === ROLE.ASSISTANT) {
                filter = {
                    storeId,
                    requestType: PAYMENT_TYPE.REFUND,
                    ...(requesterId ? { requesterId: userUId } : {}),
                    ...(status ? { status } : {}),
                }
            } else if (role === ROLE.SUPER_ADMIN || ROLE.SUPER_ASSISTANT) {
                filter = {
                    ...(requestType ? { requestType } : {}),
                    ...(storeUId ? { storeId: storeUId } : {}),
                    ...(requesterId ? { requesterId } : {}),
                    ...(status ? { status } : {}),
                }
            }

            const { data: requestData, status: fetchStatus } = this.db.getMany({
                modelName: COLLECTION.REQUEST_PAYMENTS,
                filter,
                restrictions: this.restrictions
            })

            if (fetchStatus === 'error' || !requestData) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, requestData)));
            }

            return resolve(this.resp.getRes(requestData));
        })
    }

    changeRequestStatus({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId, role } = req.authInfo; // Authenticated user ID and role
            const { requestId, newStatus, password } = req.body; // Request ID, new status, and password

            try {
                // Fetch the request
                const { data: request, status: fetchStatus } = await this.db.getOne({
                    modelName: COLLECTION.REQUEST_PAYMENTS,
                    filters: { _id: requestId },
                    restrictions: this.restrictions,
                });

                if (fetchStatus === 'error' || !request) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'Request not found')));
                }

                // Validate the request type and role
                const isRefund = request.requestType === PAYMENT_TYPE.REFUND;
                const isCashout = request.requestType === PAYMENT_TYPE.CASHOUT;

                if (isRefund && role !== ROLE.ADMIN) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'Only ADMIN can update REFUND requests')));
                }

                if (isCashout && ![ROLE.SUPER_ADMIN, ROLE.SUPER_ASSISTANT].includes(role)) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'Only Super Admin or Super Assistant can update CASHOUT requests')));
                }

                // Verify the password
                const { data: user, status: userStatus } = await this.db.getOne({
                    modelName: COLLECTION.ADMINS,
                    filters: { _id: userId },
                    restrictions: { password: 1 }, // Fetch only the password field
                });

                if (userStatus === 'error' || !user) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'User not found')));
                }

                const isPasswordValid = await bcrypt.compare(password, user.password);
                if (!isPasswordValid) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'Incorrect password')));
                }

                // Update the request status
                const { data: updatedRequest, status: updateStatus } = await this.db.updateOne({
                    modelName: COLLECTION.REQUEST_PAYMENTS,
                    filters: { _id: requestId },
                    updateData: { status: newStatus },
                    restrictions: this.restrictions,
                });

                if (updateStatus === 'error' || !updatedRequest) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'Failed to update request status')));
                }

                if (updatedRequest.status === PAYMENT_REQUEST_STATUS.APPROVED) {
                    // initiate the payout request to the requester

                    // get requester info
                    const isStore = updatedRequest.storeId && updatedRequest.requesterRole === ROLE.ADMIN

                    const modelName = isStore ? COLLECTION.AGENCE_STORES : COLLECTION.DELIVERY_AGENT

                    const { data: userInfo, status: userInfoStatus } = await this.db[isStore ? 'getOneWithARef' : 'getOne']({
                        modelName,
                        filters: { _id: isStore ? updatedRequest.storeId : updatedRequest.requesterId },
                        referenceField: 'owner',
                        restrictions: { _id: 1, paymentNumber: 1, primaryPhone: 1, firstName: 1, lastName: 1, username: 1, nickName: 1, email: 1, role: 1, language: 1, notchRecipientId: 1, owner: 1 },
                    });

                    if (userInfoStatus === 'error' || !userInfo) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'Failed to fetch requester information')));
                    }

                    if (isStore && !userInfo.owner) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'Store holder not found!!!')));
                    }

                    // setup the requestInfo object
                    const paymentRequestInfo = {
                        userInfo: { ...(isStore ? userInfo.owner : userInfo), payerId: userId },
                        paymentInfo: {
                            amount: updatedRequest.amount,
                            currency: updatedRequest.currency,
                            reason: updatedRequest.requestType
                        },
                        requestInfo: updatedRequest,
                    }

                    // initialise the payout
                    const payout = super.initMobileCashOut(paymentRequestInfo)

                    if (payout.message !== 'SUCCESS') {
                        return resolve(payout);
                    }
                }

                // Return success response
                return resolve(this.resp.setCustomRes({
                    response: this.resp.getRes(updatedRequest),
                    message: 'Request status updated and Payout processed successfully',
                    field: 'info',
                }));
            } catch (error) {
                console.error('Error in changeRequestStatus:', error.message);
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, error.message)));
            }
        });
    }
}



// userInfo: _id, paymentNumber, primaryPhone, firstName, lastName, username, nickName, email, role, language, notchRecipientId
// paymentInfo: amount, currency, reason

// cleanRequestInfo: "amount", "reason", "requestType", "requesterId", "requesterRole"
