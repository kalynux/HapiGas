import express from 'express'
// import { loginEnd, registerEnd } from '../controllers/auth.controller.js'
import { authStrictToken, authToken } from '../middlewares/auth.midware.js'
import { applyCommission, getUserContactsEnd } from '../controllers/user_actions.controller.js'
import { checkUserInfo } from '../middlewares/checker.midware.js'
import { updateUserEnd } from '../controllers/user.controller.js'

const router = express.Router()

router.post("/user", authStrictToken, getUserContactsEnd)
router.post("/agent/contacts", authToken, applyCommission, getUserContactsEnd)
router.post('/user/update', authStrictToken, checkUserInfo, updateUserEnd);

export { router as userRoute }