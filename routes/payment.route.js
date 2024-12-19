import express from 'express'
import { createPayment } from '../controllers/payment/payment.controller.js'
import { authStrictToken } from '../middlewares/auth.midware.js'
import { updateResidenceStateEnd } from '../controllers/residences.controller.js'

const router = express.Router()

router.post("/create/payment", authStrictToken, createPayment, updateResidenceStateEnd)

export { router as paymentRoute }