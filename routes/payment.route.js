import express from 'express'
import { authStrictToken } from '../middlewares/auth.midware.js'
import { initCashPaymentEnd, initMobilePaymentEnd } from "../controllers/payment.controller.js"

const router = express.Router()

router.post("/payment/order/mobile", authStrictToken, initMobilePaymentEnd)
router.post("/payment/order/cash", authStrictToken, initCashPaymentEnd)

export { router as paymentRoute }