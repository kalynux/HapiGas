import { COLLECTION, MIN_PAYABLE_AMOUNT, PAYMENT_CONFIG, PAYMENT_GATEWAY, PAYMENT_METHODS, PAYMENT_STATUS, PAYMENT_TYPE, ROLE } from "../constants/db.constant.js";
import successCode from "../constants/success.constant.js";
import DBManager from "../managers/db.manager.js";
import Utility from "../utils/util.js";
import { Common } from "./common.service.js";
import { MyCoolPayService } from "./mycoolpay.payment.service.js";
import { NotchPayService } from "./notchpay.payment.service.js";
import { OrderService } from "./order.service.js";
import { Resp } from "./response.service.js";

export class PaymentService {
    constructor(req, res, next) {
        this.req = req;
        this.res = res;
        this.next = next;
        this.utils = new Utility();
        this.db = new DBManager(req, res, next);
        this.common = new Common();
        this.resp = new Resp();
        this.orderService = new OrderService(req, res, next);
        this.defaultGateway = PAYMENT_GATEWAY.NOTCHPAY
        this.gateway = req.body.gateway || this.defaultGateway;
        this.restrictions = { __v: 0, published: 0 };
    }

    get paymentConfig() {
        // return PAYMENT_CONFIG[this.gateway] || PAYMENT_CONFIG[this.defaultGateway];
        return PAYMENT_CONFIG.NOTCHPAY;
    }

    initMobilePayment({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId } = req.authInfo;
            const { orderId, paymentInfo, paymentType } = req.body.params;

            try {
                if (this.gateway === PAYMENT_GATEWAY.MYCOOLPAY) {
                    // Initiate payment using MyCoolPay
                    const coolPay = new MyCoolPayService()
                    const { transData, responseData } = await coolPay.processMyCoolPayment(paymentInfo);

                    // Fetch the order with references (if needed)
                    const { data: orderData, status: orderStatus } = await this.orderService.getOrderWithRefs({
                        orderId,
                        refs: [], // Add any necessary references
                    });

                    if (orderStatus === 'error' || !orderData) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, orderData)));
                    }

                    // Validate the payment method
                    if (orderData.paymentInfo.paymentMethod == PAYMENT_METHODS.CASH || paymentType == PAYMENT_METHODS.CASH) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Invalid payment method. Should not be a CASH Payment")));
                    }

                    // Validate the amount collected
                    if (transData.transaction_amount < MIN_PAYABLE_AMOUNT) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, `Amount paid is less than the minimum amount: ${MIN_PAYABLE_AMOUNT} XAF`)));
                    }

                    // Save payment information
                    const paymentTransaction = {
                        payerId: userId, // User making the payment
                        receiverId: orderData.storeId, // Store receiving the payment
                        middleManId: 'SYSTEM', // Agent for cash payments, otherwise 'SYSTEM'
                        paymentType: PAYMENT_TYPE.ORDER, // Payment type is ORDER
                        typeId: orderId, // Reference to the order
                        amount: transData.transaction_amount, // Amount paid
                        paymentMethod: paymentType, // Payment method (e.g., MOMO, OM, CASH)
                        status: this.paymentConfig.DEFAULT_STATUS, // Payment status (e.g., COMPLETED, PENDING)
                        transactionId: responseData.transaction_ref,
                        conditions: {
                            additionalInfo: {
                                push: JSON.stringify({ transData, responseData })
                            }
                        } // Additional info as a JSON string
                    };

                    // Save the payment transaction
                    const { data: savedPayment, status: paymentStatus } = await this.savePaymentTransaction(paymentTransaction);

                    if (paymentStatus === 'error' || !savedPayment) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, savedPayment)));
                    }

                    // Update the order
                    const { data: updatedOrder, status: updateStatus } = await this.updateOrderPayment({ orderId, amountPaid: 0, savedPaymentId: savedPayment._id });

                    if (updateStatus === 'error' || !updatedOrder) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, updatedOrder)));
                    }

                    // Return success response
                    return resolve(this.resp.setCustomRes({
                        response: this.resp.getRes({ ...responseData, gateway: this.gateway, paymentInfo: savedPayment }),
                        message: "Payment initiated successfully",
                        field: 'info',
                    }));
                } else if (this.gateway === PAYMENT_GATEWAY.NOTCHPAY) {
                    // Initiate payment using NotchPay
                    const notchPay = new NotchPayService()
                    const { transData, responseData } = await notchPay.processNotchPayment(paymentInfo);

                    // Fetch the order with references (if needed)
                    const { data: orderData, status: orderStatus } = await this.orderService.getOrderWithRefs({
                        orderId,
                        refs: [], // Add any necessary references
                    });

                    if (orderStatus === 'error' || !orderData) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, orderData)));
                    }

                    // Validate the payment method
                    if (orderData.paymentInfo.paymentMethod == PAYMENT_METHODS.CASH || paymentType == PAYMENT_METHODS.CASH) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Invalid payment method. Should not be a CASH Payment")));
                    }

                    // Validate the amount collected
                    if (transData.transaction.amount < MIN_PAYABLE_AMOUNT) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, `Amount paid is less than the minimum amount: ${MIN_PAYABLE_AMOUNT} XAF`)));
                    }

                    // Save payment information
                    const paymentTransaction = {
                        payerId: userId, // User making the payment
                        receiverId: orderData.storeId, // Store receiving the payment
                        middleManId: 'SYSTEM', // Agent for cash payments, otherwise 'SYSTEM'
                        paymentType: PAYMENT_TYPE.ORDER, // Payment type is ORDER
                        typeId: orderId, // Reference to the order
                        amount: transData.transaction.amount, // Amount paid
                        paymentMethod: paymentType, // Payment method (e.g., MOMO, OM, CASH)
                        status: this.paymentConfig.DEFAULT_STATUS, // Payment status (e.g., COMPLETED, PENDING)
                        transactionId: transData.transaction.reference,
                        conditions: {
                            additionalInfo: {
                                push: JSON.stringify({ transData, responseData })
                            }
                        } // Additional info as a JSON string
                    };

                    // Save the payment transaction
                    const { data: savedPayment, status: paymentStatus } = await this.savePaymentTransaction(paymentTransaction);

                    if (paymentStatus === 'error' || !savedPayment) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, savedPayment)));
                    }

                    // Update the order
                    const { data: updatedOrder, status: updateStatus } = await this.updateOrderPayment({ orderId, amountPaid: 0, savedPaymentId: savedPayment._id });

                    if (updateStatus === 'error' || !updatedOrder) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, updatedOrder)));
                    }

                    // Return success response
                    return resolve(this.resp.setCustomRes({
                        response: this.resp.getRes({ ...responseData, gateway: this.gateway, paymentInfo: savedPayment }),
                        message: "Payment initiated successfully",
                        field: 'info',
                    }));
                }
            } catch (error) {
                console.error('Error in initPayment:', error.message);
                throw error;
            }
        });
    }

    checkPaymentStatus({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId } = req.authInfo;
            const { transaction_ref, paymentInfo: { _id } } = req.body.params;

            try {
                if (this.gateway === PAYMENT_GATEWAY.MYCOOLPAY) {
                    const coolPay = new MyCoolPayService()
                    const response = await coolPay.getMyCoolPaymentStatus(transaction_ref)

                    if (response && response.transaction_status !== this.paymentConfig.DEFAULT_STATUS) {
                        // update transaction and order

                        const paymentInfo = {
                            status: response.transaction_status,
                            conditions: {
                                additionalInfo: {
                                    push: JSON.stringify({ ...response, timestamp: new Date(), userId })
                                }
                            }
                        }

                        // Save the payment transaction
                        const { data: savedPayment, status: paymentStatus } = await this.updatePaymentTransaction({ paymentId: _id, updateData: paymentInfo });

                        if (paymentStatus === 'error' || !savedPayment) {
                            return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, savedPayment)));
                        }

                        // Fetch the order with references (if needed)
                        const { data: orderData, status: orderStatus } = await this.orderService.getOrderWithRefs({
                            orderId: savedPayment.typeId,
                            refs: [], // Add any necessary references
                            restrictions: { totalAmount: 1 }
                        });

                        if (orderStatus === 'error' || !orderData) {
                            return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, orderData)));
                        }

                        const amountPaid = response.transaction_status === this.paymentConfig.COMPLETED_STATUS ? response.transaction_amount : 0;

                        // Update the order only if the amountpaid is different from 0
                        if (amountPaid > 0) {
                            const { data: updatedOrder, status: updateStatus } = await this.updateOrderPayment({ orderId: savedPayment.typeId, amountPaid, savedPaymentId: savedPayment._id });

                            if (updateStatus === 'error' || !updatedOrder) {
                                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, updatedOrder)));
                            }
                        }

                        // Return success response
                        return resolve(this.resp.getRes({ ...response, gateway: this.gateway, paymentInfo: savedPayment }));
                    } else {
                        return resolve(req.body.params);
                    }
                } else if (this.gateway === PAYMENT_GATEWAY.NOTCHPAY) {
                    const notchPay = new NotchPayService()
                    const response = await notchPay.getMyCoolPaymentStatus(transaction_ref)

                    if (response && response.transaction.status !== this.paymentConfig.DEFAULT_STATUS) {
                        // update transaction and order
                        const paymentInfo = {
                            status: response.transaction.status,
                            conditions: {
                                additionalInfo: {
                                    push: JSON.stringify({ ...response, timestamp: new Date(), userId })
                                }
                            }
                        }

                        // Save the payment transaction
                        const { data: savedPayment, status: paymentStatus } = await this.updatePaymentTransaction({ paymentId: _id, updateData: paymentInfo });

                        if (paymentStatus === 'error' || !savedPayment) {
                            return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, savedPayment)));
                        }

                        // Fetch the order with references (if needed)
                        const { data: orderData, status: orderStatus } = await this.orderService.getOrderWithRefs({
                            orderId: savedPayment.typeId,
                            refs: [], // Add any necessary references
                            restrictions: { totalAmount: 1 }
                        });

                        if (orderStatus === 'error' || !orderData) {
                            return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, orderData)));
                        }

                        const amountPaid = response.transaction.status === this.paymentConfig.COMPLETED_STATUS ? response.transaction.amount : 0;

                        // Update the order only if the amountpaid is different from 0
                        if (amountPaid > 0) {
                            const { data: updatedOrder, status: updateStatus } = await this.updateOrderPayment({ orderId: savedPayment.typeId, amountPaid, savedPaymentId: savedPayment._id });

                            if (updateStatus === 'error' || !updatedOrder) {
                                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, updatedOrder)));
                            }
                        }

                        // Return success response
                        return resolve(this.resp.getRes({ ...response, gateway: this.gateway, paymentInfo: savedPayment }));
                    } else {
                        return resolve(req.body.params);
                    }
                }
            } catch (error) {
                console.error('Error in initPayment:', error.message);
                throw error;
            }
        })
    }



    initCashPayment({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId } = req.authInfo; // User confirming the payment (e.g., store admin or delivery agent)
            const { orderId, amountCollected } = req.body;

            try {
                // Fetch the order
                const { data: orderData, status: orderStatus } = await this.orderService.getOrderWithRefs({
                    orderId,
                    refs: [], // Add any necessary references
                });

                if (orderStatus === 'error' || !orderData) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, orderData)));
                }

                // Validate the payment method
                if (orderData.paymentInfo.paymentMethod !== PAYMENT_METHODS.CASH) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Invalid payment method")));
                }

                // Validate the amount collected
                if (amountCollected < orderData.totalAmount) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Amount collected is less than the total order amount")));
                }

                // Save payment information
                const paymentTransaction = {
                    payerId: orderData.userId, // User who placed the order
                    receiverId: orderData.storeId, // Store receiving the payment
                    middleManId: orderData.agentId, // Delivery agent who collected the cash
                    paymentType: PAYMENT_TYPE.ORDER, // Payment type is ORDER
                    typeId: orderId, // Reference to the order
                    amount: amountCollected, // Amount collected
                    paymentMethod: PAYMENT_METHODS.CASH, // Payment method is CASH
                    status: PAYMENT_STATUS.COMPLETED, // Payment status is COMPLETED
                    transactionId: `CASH-${orderId}-${Date.now()}`, // Generate a unique transaction ID for cash payments
                    conditions: {
                        additionalInfo: {
                            push: JSON.stringify({
                                collectedBy: userId, // User confirming the payment
                                amountCollected,
                                timestamp: new Date(),
                            })
                        }
                    }, // Additional info as a JSON string
                };

                // Save the payment transaction
                const { data: savedPayment, status: paymentStatus } = await this.savePaymentTransaction(paymentTransaction);

                if (paymentStatus === 'error' || !savedPayment) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, savedPayment)));
                }

                // Update the order
                const { data: updatedOrder, status: updateStatus } = await this.updateOrderPayment({ orderId, amountPaid: amountCollected, savedPaymentId: savedPayment._id });

                if (updateStatus === 'error' || !updatedOrder) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, updatedOrder)));
                }

                // Return success response
                return resolve(this.resp.setCustomRes({
                    response: this.resp.getRes(savedPayment),
                    message: 'Cash payment saved successfully',
                    field: 'info',
                }));
            } catch (error) {
                console.error('Error in handleCashPayment:', error.message);
                throw error;
            }
        });
    }

    initMobileCashOut(paymentRequestInfo) {
        return new Promise(async (resolve, reject) => {
            const { userInfo, paymentInfo, requestInfo } = paymentRequestInfo;

            try {
                if (this.gateway === PAYMENT_GATEWAY.MYCOOLPAY) {

                    const coolPay = new MyCoolPayService()

                    // apply the system fee on cashout
                    if (requestInfo.requestType === PAYMENT_TYPE.CASHOUT) {
                        paymentInfo.amount = this.applySystemCashOutFee(paymentInfo.amount);
                    }

                    // Process MyCoolPay cash out
                    const { transData, responseData } = await coolPay.processMyCoolPayCashOut({ userInfo, paymentInfo });

                    // Save payment information
                    const paymentTransaction = {
                        payerId: userInfo.payerId, // User making the payment
                        receiverId: userInfo._id, // Store receiving the payment
                        middleManId: 'SYSTEM',
                        paymentType: PAYMENT_TYPE.CASHOUT, // Payment type is ORDER
                        typeId: requestInfo._id, // Reference to the request
                        amount: paymentInfo.amount, // Amount paid
                        paymentMethod: PAYMENT_METHODS.MOBILE, // Payment method (e.g., MOMO, OM, CASH)
                        status: requestInfo.requestType === PAYMENT_TYPE.CASHOUT ? PAYMENT_STATUS.COMPLETED : PAYMENT_STATUS.REFUNDED, // Payment status (e.g., COMPLETED, PENDING)
                        transactionId: responseData.transaction_ref,
                        conditions: {
                            additionalInfo: {
                                push: JSON.stringify({ transData, responseData })
                            }
                        } // Additional info as a JSON string
                    };

                    // Save the payment transaction
                    const { data: savedPayment, status: paymentStatus } = await this.savePaymentTransaction(paymentTransaction);

                    if (paymentStatus === 'error' || !savedPayment) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, savedPayment)));
                    }

                    // Save the transaction Id in the request
                    const { data: savedRequest, status: requestStatus } = await this.updateRequestPayment({ requestId: requestInfo._id, savedPaymentId: savedPayment._id });

                    if (requestStatus === 'error' || !savedRequest) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, savedRequest)));
                    }

                    // update the order or the user's cashout amount
                    if (isRefund) {
                        const { data: updatedOrder, status: updateStatus } = await this.updateOrderPayment({ orderId: requestInfo.typeId, amountPaid: -paymentInfo.amount, savedPaymentId: savedPayment._id });

                        if (updateStatus === 'error' || !updatedOrder) {
                            return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, updatedOrder)));
                        }
                    } else {
                        const { data: updatedUser, status: updateStatus } = await this.updateUserCashoutAmount({ userInfo, amount: paymentInfo.amount });

                        if (updateStatus === 'error' || !updatedUser) {
                            return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, updatedUser)));
                        }
                    }

                    // Return success response
                    return resolve(this.resp.setCustomRes({
                        response: this.resp.getRes('SUCCESS'),
                        message: 'Cash out proceed successfully',
                        field: 'info',
                    }));

                } else if (this.gateway === PAYMENT_GATEWAY.NOTCHPAY) {

                    const isCashout = requestInfo.requestType === PAYMENT_TYPE.CASHOUT;
                    const isRefund = requestInfo.requestType === PAYMENT_TYPE.REFUND;

                    const notchPay = new NotchPayService()

                    // apply the system fee on cashout
                    if (isCashout) {
                        paymentInfo.amount = this.applySystemCashOutFee(paymentInfo.amount);
                    }


                    // Process NotchPay cash out
                    const { transData, responseData } = await notchPay.processNotchPayCashOut({ userInfo, paymentInfo });

                    const getTrxStatus = responseData.transfer.status === this.paymentConfig.PAYMENT_STATUS.FAILED ? PAYMENT_STATUS.FAILED : responseData.transfer.status !== this.paymentConfig.COMPLETED_STATUS ? PAYMENT_STATUS.PENDING : isCashout ? PAYMENT_STATUS.COMPLETED : PAYMENT_STATUS.REFUNDED;

                    // Save payment information
                    const paymentTransaction = {
                        payerId: userInfo.payerId, // User making the payment
                        receiverId: userInfo._id, // Store receiving the payment
                        middleManId: 'SYSTEM',
                        paymentType: PAYMENT_TYPE.CASHOUT, // Payment type is ORDER
                        typeId: requestInfo._id, // Reference to the request
                        amount: paymentInfo.amount, // Amount paid
                        paymentMethod: PAYMENT_METHODS.MOBILE, // Payment method (e.g., MOMO, OM, CASH)
                        status: getTrxStatus, // Payment status (e.g., COMPLETED, PENDING)
                        transactionId: responseData.transfer.reference,
                        conditions: {
                            additionalInfo: {
                                push: JSON.stringify({ transData, responseData })
                            }
                        } // Additional info as a JSON string
                    };

                    // Save the payment transaction
                    const { data: savedPayment, status: paymentStatus } = await this.savePaymentTransaction(paymentTransaction);

                    if (paymentStatus === 'error' || !savedPayment) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, savedPayment)));
                    }

                    // Save the transaction Id in the request
                    const { data: savedRequest, status: requestStatus } = await this.updateRequestPayment({ requestId: requestInfo._id, savedPaymentId: savedPayment._id });

                    if (requestStatus === 'error' || !savedRequest) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, savedRequest)));
                    }

                    // update the order or the user's cashout amount
                    if (isRefund) {
                        const { data: updatedOrder, status: updateStatus } = await this.updateOrderPayment({ orderId: requestInfo.typeId, amountPaid: -responseData.transfer.amount, savedPaymentId: savedPayment._id });

                        if (updateStatus === 'error' || !updatedOrder) {
                            return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, updatedOrder)));
                        }
                    } else {
                        const { data: updatedUser, status: updateStatus } = await this.updateUserCashoutAmount({ userInfo, amount: responseData.transfer.amount_total });

                        if (updateStatus === 'error' || !updatedUser) {
                            return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, updatedUser)));
                        }
                    }

                    // Return success response
                    return resolve(this.resp.setCustomRes({
                        response: this.resp.getRes('SUCCESS'),
                        message: 'Cash out proceed successfully',
                        field: 'info',
                    }));
                }
            } catch (error) {
                console.error('Error in Cashing out:', error.message);
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, error.message)));
            }
        });
    }

    applySystemCashOutFee(amount, apply = true) {
        if (typeof amount !== 'number' || amount < 0) {
            throw new Error('Invalid amount');
        }

        // Calculate the fee
        const percentageFee = this.paymentConfig.SYSTEM_PAYOUT_FEE || 2;

        const fee = (amount * percentageFee) / 100

        // Calculate the net amount after deducting the fee
        const netAmount = apply ? amount - fee : amount + fee;

        // Ensure the net amount is not negative
        if (netAmount < 0) {
            throw new Error('Amount after fee deduction is negative');
        }

        return netAmount;
    }


    ///////////////////////////////
    ///////////////////////////////
    ///////////////////////////////

    async savePaymentTransaction(paymentTransaction) {
        return await this.db.save({
            modelName: COLLECTION.PAYMENT_TRANSACTIONS,
            data: paymentTransaction,
        });
    }

    async updatePaymentTransaction({ paymentId, updateData }) {
        return await this.db.updateOne({
            modelName: COLLECTION.PAYMENT_TRANSACTIONS,
            filters: { _id: paymentId },
            updateData,
            restrictions: this.restrictions
        });
    }

    async updateOrderPayment({ orderId, amountPaid, savedPaymentId }) {
        const hasAmount = amountPaid > 0
        const allowedUpdates = {
            ...(hasAmount ? {
                $set: {
                    'paymentInfo.amountPaid': { $add: ['$paymentInfo.amountPaid', amountPaid] },
                    'paymentInfo.amountLeft': { $subtract: ['$paymentInfo.amountLeft', amountPaid] },
                    'paymentInfo.paidStatus': {
                        $cond: [
                            { $eq: ['$paymentInfo.amountLeft', 0] },
                            true,
                            false
                        ]
                    }
                }
            } : {}),
            conditions: { 'paymentInfo.paymentTransactionId': { push: savedPaymentId } }, // Add the new payment transaction ID
            published: hasAmount, // Set published to true if the user paid an amount greater than 0
        };

        return await this.db.updateOne({
            modelName: COLLECTION.ORDERS,
            filters: { _id: orderId },
            updateData: allowedUpdates,
            restrictions: { _id: 1 },
        });
    }

    async updateRequestPayment({ requestId, savedPaymentId }) {
        const allowedUpdates = {
            conditions: { paymentTransactionId: { push: savedPaymentId } }
        };

        return await this.db.updateOne({
            modelName: COLLECTION.REQUEST_PAYMENTS,
            filters: { _id: requestId },
            updateData: allowedUpdates,
            restrictions: { _id: 1 },
        });
    }

    async updateUserCashoutAmount({ userInfo, amount }) {
        const newAmount = this.applySystemCashOutFee(amount, false) // reapply the deducted fee before updating the user info
        const isStore = userInfo.role === ROLE.ADMIN
        if (isStore && !userInfo.storeId) throw new Error(`Error associating the admin ${userInfo._id} to with store`)
        const modelName = isStore ? COLLECTION.AGENCE_STORES : COLLECTION.DELIVERY_AGENT

        const dataToUpdate = {
            $set: {
                'totalCashout': { $add: ['$totalCashout', newAmount] },
                'totalCashin': { $subtract: ['$totalCashin', newAmount] },
            }
        }

        return await this.db.updateOne({
            modelName,
            filters: { _id: isStore ? userInfo.storeId : userInfo._id },
            updateData: dataToUpdate,
            restrictions: { _id: 1 },
        });
    }
}
