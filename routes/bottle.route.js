import express from 'express';
// import { loginEnd, registerEnd } from '../controllers/auth.controller.js'
import { checkBottleIdInfo, checkBottleInfo } from '../middlewares/checker.midware.js';
import {
    getBottlesEnd,
    getMyBottlesEnd,
    updateBottleEnd,
    deleteBottlesEnd,
    reAddBottlesEnd,
    // getStoreBottlesEnd,
    // addStoreBottleEnd,
    // updateStoreBottleQuantityEnd,
    // updateStoreBottleEnd,
    // deleteStoreBottleEnd,
    addUserBottleEnd,
    deleteUserBottleEnd,
    getBottleByIdEnd,
    addBottlesEnd,
} from '../controllers/bottle.controller.js';
import { authStrictToken, authToken } from '../middlewares/auth.midware.js';
import { checkPermissions } from '../middlewares/permission.midware.js';
import { getBottleFile } from '../controllers/upload.controller.js';
import { UploadService } from '../services/upload.service.js';

const router = express.Router();

const upload = new UploadService();

router.post(
    '/bottle/new',
    authStrictToken,
    getBottleFile,
    checkPermissions,
    checkBottleInfo,
    addBottlesEnd
);
router.patch(
    '/bottle/update',
    authStrictToken,
    getBottleFile,
    checkPermissions,
    checkBottleInfo,
    updateBottleEnd
);
router.delete('/bottle/delete', authStrictToken, checkPermissions, deleteBottlesEnd);
router.patch('/bottle/readd', authStrictToken, checkPermissions, reAddBottlesEnd);

// user
router.post('/user/bottle/add', authStrictToken, checkPermissions, checkBottleIdInfo, addUserBottleEnd);
router.delete('/user/bottle/delete', authStrictToken, checkPermissions, checkBottleIdInfo, deleteUserBottleEnd);


// stores
// router.post('/store/bottle/add', authStrictToken, checkPermissions, addStoreBottleEnd);
// router.patch('/store/bottle/update/quantity', authStrictToken, checkPermissions, updateStoreBottleQuantityEnd);
// router.put('/store/bottle/update', authStrictToken, checkPermissions, updateStoreBottleEnd);
// router.delete('/store/bottle/delete', authStrictToken, checkPermissions, deleteStoreBottleEnd);

// getters
router.post('/bottle/id', authToken, getBottleByIdEnd);
router.post('/all/bottles', authToken, getBottlesEnd);
router.post('/user/bottles', authStrictToken, checkPermissions, getMyBottlesEnd);
// router.post('/store/bottles', authStrictToken, checkPermissions, getStoreBottlesEnd);


export { router as bottleRoute };
