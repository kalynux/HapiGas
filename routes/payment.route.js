import express from 'express'
import { authStrictToken } from '../middlewares/auth.midware.js'
import { checkPaymentStatusEnd, initCashPaymentEnd, initMobilePaymentEnd } from "../controllers/payment.controller.js"
import { checkPermissions } from "../middlewares/permission.midware.js"

const router = express.Router()

router.post("/payment/mobile", authStrictToken, checkPermissions, initMobilePaymentEnd)
router.post("/payment/checkstatus", authStrictToken, checkPermissions, checkPaymentStatusEnd)
router.post("/payment/cash", authStrictToken, checkPermissions, initCashPaymentEnd)

export { router as paymentRoute }