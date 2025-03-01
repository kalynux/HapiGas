import express from 'express'
import { authStrictToken } from '../middlewares/auth.midware.js'
import { addRequestEnd, changeRequestStatusEnd, getPaymentRequestsEnd } from "../controllers/request.controller.js"
import { checkPermissions } from "../middlewares/permission.midware.js"

const router = express.Router()

router.post("/requests", authStrictToken, checkPermissions, getPaymentRequestsEnd)
router.post("/request/add", authStrictToken, checkPermissions, addRequestEnd)
router.post("/request/status", authStrictToken, checkPermissions, changeRequestStatusEnd)

export { router as requestRoute }