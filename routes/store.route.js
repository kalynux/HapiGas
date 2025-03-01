import express from 'express';
// import { loginEnd, registerEnd } from '../controllers/auth.controller.js'
// import { checkStoreIdInfo, checkStoreInfo } from '../middlewares/checker.midware.js';
import {} from '../controllers/store.controller.js';
import { authStrictToken, authToken } from '../middlewares/auth.midware.js';
import { checkPermissions } from '../middlewares/permission.midware.js';
import { getFile } from '../controllers/upload.controller.js';
import { UploadService } from '../services/upload.service.js';

const router = express.Router();

const upload = new UploadService();

router.post(
    '/store/new',
    authStrictToken,
    getFile,
    checkPermissions,
    checkStoreInfo,
    addStoresEnd
);
router.patch(
    '/store/update',
    authStrictToken,
    getFile,
    checkPermissions,
    checkStoreInfo,
    updateStoreEnd
);
router.delete('/store/delete', authStrictToken, checkPermissions, deleteStoresEnd);
router.patch('/store/readd', authStrictToken, checkPermissions, reAddStoresEnd);

export { router as storeRoute };
