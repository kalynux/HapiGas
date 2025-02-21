import { COLLECTION, MIN_PAYABLE_AMOUNT, PAYMENT_CONFIG, PAYMENT_GATEWAY, PAYMENT_METHODS, PAYMENT_STATUS, PAYMENT_TYPE } from "../constants/db.constant";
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
                    const { transData, responseData } = await this.processMyCoolPayment(paymentInfo);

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
                    if (transData.transaction_amount < MIN_PAYABLE_AMOUNT) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, `Amount paid is less than the minimum amount: ${MIN_PAYABLE_AMOUNT} XAF`)));
                    }

                    // Save payment information
                    const paymentTransaction = {
                        payerId: userId, // User making the payment
                        receiverId: orderData.storeId, // Store receiving the payment
                        middleManId: paymentType === PAYMENT_METHODS.CASH ? orderData.agentId : 'SYSTEM', // Agent for cash payments, otherwise 'SYSTEM'
                        paymentType: PAYMENT_TYPE.ORDER, // Payment type is ORDER
                        typeId: orderId, // Reference to the order
                        amount: transData.transaction_amount, // Amount paid
                        paymentMethod: paymentType, // Payment method (e.g., MOMO, OM, CASH)
                        status: responseData.action, // Payment status (e.g., COMPLETED, PENDING)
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
                    const { data: updatedOrder, status: updateStatus } = await this.updateOrderPayment({ orderId, totalAmount: orderData.totalAmount, amountPaid: 0, savedPaymentId: savedPayment._id });

                    if (updateStatus === 'error' || !updatedOrder) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, updatedOrder)));
                    }

                    // Return success response
                    return resolve(this.resp.setCustomRes({
                        response: this.resp.getRes({ ...responseData, gateway, paymentInfo: savedPayment }),
                        message: "Payment initiated successfully",
                        field: 'info',
                    }));
                } else {
                    throw new Error('Unsupported payment gateway');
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
            const { gateway } = req.body;

            try {
                if (gateway === PAYMENT_GATEWAY.MYCOOLPAY) {
                    const response = await getMyCoolPaymentStatus(transaction_ref)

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

                        // Update the order
                        const { data: updatedOrder, status: updateStatus } = await this.updateOrderPayment({ orderId: savedPayment.typeId, totalAmount: orderData.totalAmount, amountPaid, savedPaymentId: savedPayment._id });

                        if (updateStatus === 'error' || !updatedOrder) {
                            return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, updatedOrder)));
                        }

                        // Return success response
                        return resolve(this.resp.getRes({ ...response, gateway, paymentInfo: savedPayment }));
                    } else {
                        return resolve(req.body.params);
                    }
                } else {
                    throw new Error('Unsupported payment gateway');
                }
            } catch (error) {
                console.error('Error in initPayment:', error.message);
                throw error;
            }
        })
    }

    processMyCoolPayment(paymentInfo) {
        return new Promise(async (resolve, reject) => {
            const transRef = this.utils.generateRandomString({ type: 'character', length: 16 });

            const test_data = {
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
            const test_responseData = {
                "status": "success",
                "action": "PENDING",
                "transaction_ref": "13bec0bf-58c5-4484-884e-3bc996ee050b",
                "ussd": "*126#"
            }

            resolve({ transData: test_data, responseData: test_responseData });
            return

            try {
                // Initiate payment using got
                const responseData = await got.post(`${this.paymentConfig.BASE_URL}/api/${this.paymentConfig.PUBLIC_KEY}/payin`, {
                    headers: {
                        "Content-Type": "application/json",
                        Accept: "application/json",
                    },
                    json: test_data, // Use testData for now
                }).json();

                console.log("Payment initiated:", responseData);

                resolve({ transData: test_data, responseData });
            } catch (error) {
                console.error("Payment initiation failed:", error.message);
                reject(error);
            }
        });
    }

    async getMyCoolPaymentStatus(transaction_ref) {
        const testResponse = {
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
        try {
            const response = await got.get(`${this.paymentConfig.BASE_URL}/api/${this.paymentConfig.PUBLIC_KEY}/checkStatus/${transaction_ref}`).json();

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
                const { data: updatedOrder, status: updateStatus } = await this.updateOrderPayment({ orderId, totalAmount: orderData.totalAmount, amountPaid: amountCollected, savedPaymentId: savedPayment._id });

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

    initMobileCashOut({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userInfo, paymentInfo, requestInfo } = req.paymentRequestInfo;
            const { gateway } = req.body;

            try {
                if (gateway === PAYMENT_GATEWAY.MYCOOLPAY) {

                    // apply the system fee on cashout
                    if (requestInfo.requestType === PAYMENT_TYPE.CASHOUT) {
                        paymentInfo.amount = this.applySystemCashOutFee(paymentInfo.amount);
                    }

                    // Process MyCoolPay cash out
                    const { transData, responseData } = await this.processMyCoolPayCashOut({ userInfo, paymentInfo });

                    // Save payment information
                    const paymentTransaction = {
                        payerId: userInfo.payerId, // User making the payment
                        receiverId: userInfo._id, // Store receiving the payment
                        middleManId: 'SYSTEM',
                        paymentType: PAYMENT_TYPE.CASHOUT, // Payment type is ORDER
                        typeId: requestInfo._id, // Reference to the request
                        amount: paymentInfo.amount, // Amount paid
                        paymentMethod: PAYMENT_METHODS.MOMO, // Payment method (e.g., MOMO, OM, CASH)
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

    applySystemCashOutFee(amount) {
        if (typeof amount !== 'number' || amount < 0) {
            throw new Error('Invalid amount');
        }

        // Calculate the fee
        const percentageFee = this.paymentConfig.SYSTEM_PAYOUT_FEE || 2;

        const fee = (amount * percentageFee) / 100

        // Calculate the net amount after deducting the fee
        const netAmount = amount - fee;

        // Ensure the net amount is not negative
        if (netAmount < 0) {
            throw new Error('Amount after fee deduction is negative');
        }

        return netAmount;
    }

    processMyCoolPayCashOut({ userInfo, paymentInfo }) {
        return new Promise(async (resolve, reject) => {
            const transRef = this.utils.generateRandomString({ type: 'character', length: 16 });


            const publicKey = 'your_public_key'; // Replace with your actual public key
            const privateKey = 'your_private_key'; // Replace with your actual private key

            const url = `${this.paymentConfig.BASE_URL}/api/${this.paymentConfig.PUBLIC_KEY}/payout`;

            const payload = {
                transaction_amount: paymentInfo.amount,
                transaction_currency: paymentInfo?.currency || 'XAF',
                transaction_reason: paymentInfo?.reason || 'Customer refund',
                transaction_operator: 'CM_OM',
                app_transaction_ref: transRef,
                customer_phone_number: userInfo.paymentNumber || userInfo.primaryPhone,
                customer_name: userInfo?.firstName ? `${userInfo?.firstName} ${userInfo?.lastName}` : userInfo?.nickname ? userInfo?.nickname : userInfo?.username || userInfo.role,
                customer_email: userInfo?.email || 'noemail@email.com',
                customer_lang: userInfo?.language || "en",
            };
            const test_payload = {
                "transaction_amount": 15,
                "transaction_currency": "XAF",
                "transaction_reason": "Customer refund",
                "transaction_operator": "CM_OM",
                "app_transaction_ref": transRef,
                "customer_phone_number": "699009900",
                "customer_name": "Bob MARLEY",
                "customer_email": "bob@mail.com",
                "customer_lang": "en",
            };

            const test_responseData = {
                "status": "success",
                "message": "Successful transaction !",
                "transaction_ref": "17178321-c6d229f2-5c12-43a7-85d3-2c687425e2fe"
            }

            resolve({ transData: test_payload, responseData: test_responseData });
            return

            try {
                const responseData = await got.post(url, {
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                        'X-PRIVATE-KEY': this.paymentConfig.PRIVATE_KEY,
                    },
                    json: test_payload,
                });

                console.log('Payout successful:', response.body);
                resolve({ transData: test_payload, responseData });
            } catch (error) {
                console.error('Payout failed:', error.response ? error.response.body : error.message);
            }

        });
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

    async updateOrderPayment({ orderId, totalAmount, amountPaid, savedPaymentId }) {
        const amountLeft = totalAmount - amountPaid;
        const paidStatus = amountLeft <= 0; // Set paidStatus to true if amountLeft is 0 or negative

        const allowedUpdates = {
            'paymentInfo.amountPaid': amountPaid,
            'paymentInfo.amountLeft': amountLeft,
            'paymentInfo.paidStatus': paidStatus,
            conditions: { 'paymentInfo.paymentTransactionId': { push: savedPaymentId } }, // Add the new payment transaction ID
            published: amountPaid > 0, // Set published to true if the user paid an amount greater than 0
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
}
