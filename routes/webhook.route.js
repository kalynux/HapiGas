import express from 'express'
import { paymentWebhook } from '../controllers/payment/notchPay.controller'
import { httpSmsWebHook } from '../controllers/notification.controller'

const router = express.Router()

router.post("/webhook/pay", paymentWebhook)
router.post("/webhook/httpsms", httpSmsWebHook)

export { router as residenceRoute }