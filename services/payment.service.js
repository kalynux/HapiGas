import { COLLECTION, PAYMENT_CONFIG, PAYMENT_GATEWAY, PAYMENT_STATUS, PAYMENT_TYPE } from "../constants/db.constant";
import successCode from "../constants/success.constant";
import DBManager from "../managers/db.manager";
import Utility from "../utils/util";
import { OrderService } from "./order.service";
import { Resp } from "./response.service";

export class PaymentService {
    constructor(req, res, next) {
        this.req = req;
        this.res = res;
        this.next = next;
        this.utils = new Utility(req, res, next);
        this.db = new DBManager(req, res, next);
        this.resp = new Resp();
        this.orderService = new OrderService(req, res, next);
        this.defaultGateway = PAYMENT_GATEWAY.MYCOOLPAY
        this.gateway = req.body.gateway || this.defaultGateway;
        this.restrictions = { __v: 0, published: 0 };
    }

    get paymentConfig() {
        // return PAYMENT_CONFIG[this.gateway] || PAYMENT_CONFIG[this.defaultGateway];
        return PAYMENT_CONFIG.MYCOOLPAY;
    }

    initMobilePayment({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId } = req.authInfo;
            const { orderId, paymentInfo, paymentType } = req.body.params;
            const { gateway } = req.body;

            try {
                if (gateway === PAYMENT_GATEWAY.MYCOOLPAY) {
                    // Initiate payment using MyCoolPay
                    const { data, info } = await this.processMyCoolPayment(paymentInfo);

                    // Fetch the order with references (if needed)
                    const { data: orderData, status: orderStatus } = await this.orderService.getOrderWithRefs({
                        orderId,
                        refs: [], // Add any necessary references
                    });

                    if (orderStatus === 'error' || !orderData) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, orderData)));
                    }

                    // Validate the payment method
                    if (orderData.paymentInfo.paymentMethod == PAYMENT_METHODS.CASH) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Invalid payment method")));
                    }

                    // Validate the amount collected
                    if (data.transaction_amount < orderData.totalAmount) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Amount paid is less than the total order amount")));
                    }

                    // Save payment information
                    const paymentTransaction = {
                        payerId: userId, // User making the payment
                        receiverId: orderData.storeId, // Store receiving the payment
                        middleManId: paymentType === PAYMENT_METHODS.CASH ? orderData.agentId : 'SYSTEM', // Agent for cash payments, otherwise 'SYSTEM'
                        paymentType: PAYMENT_TYPE.ORDER, // Payment type is ORDER
                        typeId: orderId, // Reference to the order
                        amount: data.transaction_amount, // Amount paid
                        paymentMethod: paymentType, // Payment method (e.g., MOMO, OM, CASH)
                        status: info.status, // Payment status (e.g., COMPLETED, PENDING)
                        transactionId: data.transaction_ref, // Transaction ID from MyCoolPay
                        additionalInfo: JSON.stringify(data), // Additional info as a JSON string
                    };

                    // Save the payment transaction
                    const { data: savedPayment, status: paymentStatus } = await this.savePaymentTransaction(paymentTransaction);

                    if (paymentStatus === 'error' || !savedPayment) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, savedPayment)));
                    }

                    // Update the order
                    const { data: updatedOrder, status: updateStatus } = await this.updateOrderPayment({ orderId, orderData, amountPaid: data.transaction_amount, savedPaymentId: savedPayment._id });

                    if (updateStatus === 'error' || !updatedOrder) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, updatedOrder)));
                    }

                    // Return success response
                    return resolve(this.resp.setCustomRes({
                        response: this.resp.getRes(savedPayment),
                        message: 'Payment initiated successfully',
                        field: 'info',
                    }));
                } else {
                    throw new Error('Unsupported payment gateway');
                }
            } catch (error) {
                console.error('Error in initPayment:', error.message);
                throw error;
            }
        });_________________________


    }

    processMyCoolPayment(paymentInfo) {
        return new Promise(async (resolve, reject) => {
            const transRef = this.utils.generateRandomString({ type: 'character', length: 16 });

            const testData = {
                transaction_amount: 15,
                transaction_currency: "XAF",
                transaction_reason: "NA",
                app_transaction_ref: transRef,
                customer_phone_number: "672745831",
                customer_name: "New User",
                customer_email: "kalynuxstywall@gmail.com",
                customer_lang: "en",
            };

            const data = {
                transaction_amount: paymentInfo.amount,
                transaction_currency: paymentInfo?.currency || "XAF",
                transaction_reason: paymentInfo?.reason || "N/A",
                app_transaction_ref: transRef,
                customer_phone_number: paymentInfo.phone,
                customer_name: paymentInfo.name,
                customer_email: paymentInfo.email,
                customer_lang: paymentInfo?.language || "en",
            };

            const testValues = {
                "status": "success",
                "app_transaction_ref": "35c4387cc2d6880481eb4373",
                "operator_transaction_ref": "MP240529.1618.C67751",
                "transaction_ref": "b28a36b2-f9ef-4666-b634-3dd60b610bf5",
                "transaction_type": "PAYIN",
                "transaction_amount": 200,
                "transaction_fees": 0,
                "transaction_currency": "USD",
                "transaction_operator": "CM_OM",
                "transaction_status": "SUCCESS",
                "transaction_reason": "NA",
                "transaction_message": "Votre transaction a été effectuée avec succès !",
                "customer_phone_number": "696464397"
            }

            const testInfo = {
                gateway: this.paymentConfig.GATEWAY,
                status: this.paymentConfig.COMPLETED_STATUS,
                retryCount: 1,
                message: successCode.payment.SUCCESS,
            }

            resolve({ data: testValues, info: null });
            return

            try {
                // Initiate payment using got
                const response = await got.post(`${this.paymentConfig.BASE_URL}/api/${this.paymentConfig.PUBLIC_KEY}/payin`, {
                    headers: {
                        "Content-Type": "application/json",
                        Accept: "application/json",
                    },
                    json: testData, // Use testData for now
                }).json();

                console.log("Payment initiated:", response);

                // Check payment status with retry mechanism
                const maxRetryCount = this.paymentConfig.MAX_RETRY;
                const retryDelay = this.paymentConfig.RETRY_DELAY;
                const maxTimeout = this.paymentConfig.MAX_TIMEOUT;
                let retryCount = 0;
                let responseStatus = this.paymentConfig.DEFAULT_STATUS;
                let finalStatusResponse = null;

                const startTime = Date.now();

                while (retryCount <= maxRetryCount && Date.now() - startTime < maxTimeout) {
                    try {
                        const statusResponse = await this.getMyCoolPaymentStatus(response.data.transaction_ref);
                        responseStatus = statusResponse && statusResponse.data.transaction_status;

                        if (responseStatus !== this.paymentConfig.DEFAULT_STATUS) {
                            finalStatusResponse = statusResponse;
                            break; // Exit loop if status is not pending
                        }

                        retryCount++;
                        console.log(`Retrying payment status check (attempt ${retryCount})...`);
                        await new Promise((resolve) => setTimeout(resolve, retryDelay));
                    } catch (error) {
                        console.error("Error checking payment status:", error.message);
                        retryCount++;
                    }
                }

                const info = {
                    gateway: this.paymentConfig.GATEWAY,
                    status: finalStatusResponse || responseStatus,
                    retryCount: retryCount,
                    message: !finalStatusResponse ? "Payment status check timed out or max retries exceeded" : successCode.payment[finalStatusResponse] || successCode.payment.UNKNOWN,
                };

                resolve({ data: statusResponse, info });
            } catch (error) {
                console.error("Payment initiation failed:", error.message);
                reject(error);
            }
        });
    }

    async getMyCoolPaymentStatus(transaction_ref) {
        try {
            const response = await got.post(`${this.paymentConfig.BASE_URL}/api/${this.paymentConfig.PUBLIC_KEY}/checkStatus`, {
                headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json",
                },
                json: { transaction_ref },
            }).json();

            if (response && response.transaction_ref) {
                return response;
            }
            return undefined;
        } catch (error) {
            console.error("Failed to fetch payment status:", error.message);
            throw error;
        }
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
                    additionalInfo: JSON.stringify({
                        collectedBy: userId, // User confirming the payment
                        amountCollected,
                        timestamp: new Date(),
                    }), // Additional info as a JSON string
                };

                // Save the payment transaction
                const { data: savedPayment, status: paymentStatus } = await this.savePaymentTransaction(paymentTransaction);

                if (paymentStatus === 'error' || !savedPayment) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, savedPayment)));
                }

                // Update the order
                const { data: updatedOrder, status: updateStatus } = await this.updateOrderPayment({ orderId, orderData, amountPaid: amountCollected, savedPaymentId: savedPayment._id });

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

    async savePaymentTransaction(paymentTransaction) {
        return await this.db.save({
            modelName: COLLECTION.PAYMENT_TRANSACTIONS,
            data: paymentTransaction,
        });
    }

    async updateOrderPayment({ orderId, orderData, amountPaid, savedPaymentId }) {
        const amountLeft = orderData.totalAmount - amountPaid;
        const paidStatus = amountLeft <= 0; // Set paidStatus to true if amountLeft is 0 or negative

        const allowedUpdates = {
            'paymentInfo.amountPaid': amountPaid,
            'paymentInfo.amountLeft': amountLeft,
            'paymentInfo.paidStatus': paidStatus,
            'paymentInfo.paymentTransactionId': [...orderData.paymentInfo.paymentTransactionId, savedPaymentId], // Add the new payment transaction ID
            published: amountPaid > 0, // Set published to true if the user paid an amount greater than 0
        };

        return await this.db.updateOne({
            modelName: COLLECTION.ORDERS,
            filters: { _id: orderId },
            updateData: allowedUpdates,
            restrictions: this.restrictions,
        });
    }
}
