import axios from "axios";
import dotenv from 'dotenv'
import crypto from 'crypto'
import { saveCoolPayment } from "./payment.controller.js";
import { Common } from "../../services/common.service.js";
dotenv.config()


const publicKey = process.env.COOLPAY_PUBLIC_KEY


export async function initCoolPayment(req, res, next) {
    return new Promise((resolve, reject) => {
        const email = "kalynuxstywall@gmail.com";
        const userInfo = req.body.params;
        const transRef = crypto.randomBytes(16).toString("hex");
        const data = JSON.stringify({
            transaction_amount: 15,
            transaction_currency: "XAF",
            transaction_reason: "NA",
            app_transaction_ref: transRef,
            customer_phone_number: userInfo.phone || "672745831",
            customer_name: "New User",
            customer_email: userInfo.email || email,
            customer_lang: "en",
        });

        var config = {
            method: "post",
            maxBodyLength: Infinity,
            url: `https://my-coolpay.com/api/${publicKey}/payin`,
            headers: {
                "Content-Type": "application/json",
                Accept: "application/json",
            },
            data: data,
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

        resolve(testValues);
        return

        axios(config).then(async (response) => {
            var responseStatus = "PENDING"
            var retryCount = 0
            var maxRetryCount = 5

            const checkStatus = async () => {
                const common = new Common()
                const getStatus = await getCoolPaymentStatus(response.data.transaction_ref);
                responseStatus = getStatus.data.transaction_status;
                if (responseStatus === "PENDING" && retryCount <= maxRetryCount) {
                    console.log("retry count", retryCount)
                    setTimeout(await checkStatus(), 5000);
                    retryCount++;
                } else {
                    res.local = {
                        ...res.local,
                        gateway: "coolPay",
                        status: responseStatus,
                        retryCount: retryCount,
                        payment: common.getPaymentStatus(responseStatus),
                    }
                    resolve(getStatus.data);
                }
            };
            await checkStatus();

        }).catch(error => reject(error));
    })
};

// get payment status
async function getCoolPaymentStatus(transaction_ref) {
    const data = JSON.stringify({ transaction_ref });
    var configure = {
        method: "post",
        maxBodyLength: Infinity,
        url: `https://my-coolpay.com/api/${publicKey}/checkStatus`,
        headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
        },
        data
    };

    const response = await axios(configure)
    if (response && response.data.transaction_ref) {
        return response
    }
    return 0

};


