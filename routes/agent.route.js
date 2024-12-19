import express from 'express'
// import { loginEnd, registerEnd } from '../controllers/auth.controller.js'
import { authStrictToken, authToken } from '../middlewares/auth.midware.js'
import { applyCommission, getUserContactsEnd } from '../controllers/user_actions.controller.js'

const router = express.Router()

router.post("/agent/contacts", authToken, applyCommission, getUserContactsEnd)

export { router as agentRoutes }