import express from 'express';
// import { loginEnd, registerEnd } from '../controllers/auth.controller.js'
import { checkStoreIdInfo, checkStoreInfo } from '../middlewares/checker.midware.js';
import { addAssistantToStoreEnd, addBottleToStoreEnd, addStoreEnd, changeAgentStatusInStoreEnd, deleteAssitantFromStoreEnd, deleteBottleFromStoreEnd, getAllStoresEnd, getStoreAssistantsEnd, getStoreBottlesEnd, getStoreInfoEnd, getStoreProfileEnd, getStoresAgentsLinksEnd, requestAgentInStoreEnd, updateAllBottlesEnd, updateBottleQuantityEnd, updateStoreProfileEnd } from '../controllers/store.controller.js';
import { authStrictToken, authToken } from '../middlewares/auth.midware.js';
import { checkPermissions } from '../middlewares/permission.midware.js';
import { getBottleFile, getStoreFile } from '../controllers/upload.controller.js';
import { UploadService } from '../services/upload.service.js';

const router = express.Router();

const upload = new UploadService();

router.post(
    '/store/new',
    authStrictToken,
    getStoreFile,
    checkPermissions,
    checkStoreInfo,
    addStoreEnd
);
router.patch(
    '/store/update',
    authStrictToken,
    getStoreFile,
    checkPermissions,
    checkStoreInfo,
    updateStoreProfileEnd
);

router.post('/store/bottle/add', authStrictToken, checkPermissions, addBottleToStoreEnd);
router.patch('/store/bottle/update/qty', authStrictToken, checkPermissions, updateBottleQuantityEnd);
router.patch('/store/bottles/update', authStrictToken, checkPermissions, updateAllBottlesEnd);
router.delete('/store/bottle/delete', authStrictToken, checkPermissions, deleteBottleFromStoreEnd);
router.post('/store/assistant/add', authStrictToken, checkPermissions, addAssistantToStoreEnd);
router.delete('/store/assistant/delete', authStrictToken, checkPermissions, deleteAssitantFromStoreEnd);
router.post('/store/agent/request', authStrictToken, checkPermissions, requestAgentInStoreEnd);
router.patch('/store/agent/update', authStrictToken, checkPermissions, changeAgentStatusInStoreEnd);

// GETTERS
router.post('/stores', authStrictToken, checkPermissions, getAllStoresEnd);
router.post('/store/info', authStrictToken, checkPermissions, getStoreInfoEnd);
router.post('/store/profile', authStrictToken, checkPermissions, getStoreProfileEnd);
router.post('/store/bottles', authStrictToken, checkPermissions, getStoreBottlesEnd);
router.post('/store/assistants', authStrictToken, checkPermissions, getStoreAssistantsEnd);
router.post('/store/agents', authStrictToken, checkPermissions, getStoresAgentsLinksEnd);

export { router as storeRoute };
