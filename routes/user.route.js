import express from 'express'
// import { loginEnd, registerEnd } from '../controllers/auth.controller.js'
import { authStrictToken } from '../middlewares/auth.midware.js'
import { checkUserInfo, checkUserUpdateInfo } from '../middlewares/checker.midware.js'
import { getMyProfileEnd, updateMyProfileEnd } from '../controllers/user.controller.js'

const router = express.Router()

router.post("/user/info", authStrictToken, getMyProfileEnd)
router.post('/user/update', authStrictToken, checkUserUpdateInfo, updateMyProfileEnd);

export { router as userRoute }