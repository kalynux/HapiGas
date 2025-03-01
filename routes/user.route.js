import express from 'express'
// import { loginEnd, registerEnd } from '../controllers/auth.controller.js'
import { authStrictToken } from '../middlewares/auth.midware.js'
import { checkUserUpdateInfo } from '../middlewares/checker.midware.js'
import { addAssistantToStoreEnd, changeAgentStatusInStoreEnd, deleteAssitantFromStoreEnd, getAllStoresEnd, getMyProfileEnd, getStoreAgentsEnd, getStoreAssistantsEnd, getStoreInfoEnd, getStoreProfileEnd, requestAddAgentToStoreEnd, updateMyProfileEnd, updateStoreProfileEnd } from '../controllers/user.controller.js'
import { checkPermissions } from "../middlewares/permission.midware.js"

const router = express.Router()

router.post("/user/profile", authStrictToken, checkPermissions, getMyProfileEnd)
router.post('/user/update', authStrictToken, checkPermissions, checkUserUpdateInfo, updateMyProfileEnd);

router.post('/store/profile/update', authStrictToken, checkPermissions, updateStoreProfileEnd);

// Getters
router.post('/stores', authStrictToken, checkPermissions, getAllStoresEnd);
router.post('/store/info', authStrictToken, checkPermissions, getStoreInfoEnd);
router.post('/store/profile', authStrictToken, checkPermissions, getStoreProfileEnd);

router.post('/store/agents', authStrictToken, checkPermissions, getStoreAgentsEnd);
router.post('/store/agents/request', authStrictToken, checkPermissions, requestAddAgentToStoreEnd);
router.post('/store/agents/status', authStrictToken, checkPermissions, changeAgentStatusInStoreEnd);

router.post('/store/assistants', authStrictToken, checkPermissions, getStoreAssistantsEnd);
router.post('/store/assistant/add', authStrictToken, checkPermissions, addAssistantToStoreEnd);
router.post('/store/assistant/delete', authStrictToken, checkPermissions, deleteAssitantFromStoreEnd);

export { router as userRoute }