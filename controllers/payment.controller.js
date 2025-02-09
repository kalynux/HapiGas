import axios from "axios";
import dotenv from 'dotenv'
import crypto from 'crypto'
import { initCoolPayment } from "./payment/coolPay.controller.js";
import { initNotchPayment } from "./payment/notchPay.controller.js";
import DBManager from "../managers/db.manager.js";
import { COLLECTION } from "../constants/db.constant.js";
import { updateAgentCredits } from "./user.controller.js";
import PermisionManager from "../managers/perm.manager.js";
import successCode from "../constants/success.constant.js";
import { error } from "console";
import exRate from "../managers/currency.manager.js";
import { Resp } from "../services/response.service.js";
import { Common } from "../services/common.service.js";
import { PaymentService } from "../services/payment.service.js";
dotenv.config()

const dbManager = new DBManager()
const perm = new PermisionManager()
const resp = new Resp()
const common = new Common()

// will be accessible by when BackAction is processPayment

export async function initMobilePaymentEnd(req, res, next) {
    const payment = new PaymentService(req, res, next);
    payment.initMobilePayment({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function initCashPaymentEnd(req, res, next) {
    const payment = new PaymentService(req, res, next);
    payment.initCashPayment({ req, res }).then((response) => {
        res.send(response);
    });
}





export async function notchPayHook(req, res, next) {
    const secret = process.env.NPAY_HASH_KEY
    const hash = crypto.createHmac('sha256', secret).update(JSON.stringify(req.body.params)).digest('hex');
    if (hash == req.headers['x-notch-signature']) {
        // Retrieve the request's body
        const event = req.body.params.event;

        console.log(event)
        if (event === "payment.complete") {
            console.log("COMPLETED")
            console.log(event)
        }
    }
    res.send(200);
}

export async function createPayment(req, res, next) {
    const { isResidencePusblished } = req.body.params
    const gateway = req.body.params.gateway
    if (gateway !== "notch") {
        initCoolPayment(req, res, next).then(async (response) => {
            req.payment = response
            const savedPayment = await saveCoolPayment(req, res, next)

            if (savedPayment.status === "error" || response.transaction_status !== "SUCCESS") return res.send(resp.getRes(resp.setCustomRes({ message: res.local, response: savedPayment })))

            res.local = {
                ...res.local,
                isResidencePusblished,
                payment: savedPayment,
            }

            if (savedPayment && savedPayment.data._id) {
                const credits = await exRate.getCredits(savedPayment.data.amountPaid, savedPayment.data.currency)

                const updatedCredit = await updateAgentCredits({ params: savedPayment.data, credits, action: "increment" })

                if (!updatedCredit) {
                    res.send(resp.getRes(resp.setCustomRes({ message: res.local, response: updatedCredit })))
                    return
                }

                if (!perm.isEnoughCredits(updatedCredit.credits)) {
                    res.local = {
                        ...res.local,
                        isResidencePusblished: false,
                        publishMessage: `Oops! Your residences has NOT been ${successCode.published.message}`,
                        creditState: resp.getError("permission", "lackCredits"),
                        credits: updatedCredit.credits,
                    }

                    res.send(resp.getRes(res.local))
                    return
                }

                if (!!isResidencePusblished) {
                    res.local = {
                        ...res.local,
                        publishMessage: `Your residences are already ${successCode.published.message}`,
                        creditState: perm.isEnoughCredits(updatedCredit.credits) ? "OK" : resp.getError("permission", "lackCredits"),
                        credits: updatedCredit.credits,
                    }

                    res.send(resp.getRes(res.local))
                    return
                } else {
                    req.credits = updatedCredit
                    next()
                }
            } else {
                res.send(resp.getRes(resp.setCustomRes({ message: res.local, response: resp.getError() })))
            }

        }).catch((err) => { res.send(resp.getRes(resp.getError(undefined, undefined, err))) })
    } else {
        const payment = await initNotchPayment(req, res, next)
        return
    }
}

export async function saveNotchPayment(req, res, next) {

}

export async function saveCoolPayment(req, res, next) {

    const { purchaserId, purchaserPhone } = req.body.params
    const { transaction_status: paymentStatus, transaction_reason: paymentReason, transaction_amount: amountPaid, transaction_ref: trans_reference, operator_transaction_ref: OPTRXREF, app_transaction_ref: referenceId, customer_phone_number: paymentPhone, transaction_currency: currency } = req.payment
    const { role: userRole, userId: payerId } = req.authInfo

    const data = common.removeEmptyInput({ purchaserId, purchaserPhone, paymentPhone, payerId, paymentStatus, trans_reference, OPTRXREF, amountPaid, referenceId, paymentReason, currency })

    return await dbManager.save({ modelName: COLLECTION.COMMISSION_FEE, data })
}