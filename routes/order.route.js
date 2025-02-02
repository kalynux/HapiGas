import express from 'express';
// import { loginEnd, registerEnd } from '../controllers/auth.controller.js'
import { checkBottleInfo } from '../middlewares/checker.midware.js';
import {
    getEntResidencesEnd,
    getResidenceEnd,
    getBottlesEnd,
    getMyBottlesEnd,
    countResidencesEnd,
    newBottleEnd,
    updateBottleEnd,
    deleteBottlesEnd,
    reAddBottlesEnd,
    getStoreBottlesEnd,
    addStoreBottleEnd,
    updateStoreBottleQuantityEnd,
    updateStoreBottleEnd,
    deleteStoreBottleEnd,
    addUserBottleEnd,
    deleteUserBottleEnd,
} from '../controllers/bottle.controller.js';
import { authStrictToken, authToken } from '../middlewares/auth.midware.js';
import { checkPermissions } from '../middlewares/permission.midware.js';
import { getFile, storeFile } from '../controllers/upload.controller.js';
import { UploadService } from '../services/upload.service.js';

const router = express.Router();

const upload = new UploadService();

router.post(
    '/order/new',
    authStrictToken,
    getFile,
    checkPermissions,
    checkBottleInfo,
    newBottleEnd
);
router.patch(
    '/order/update',
    authStrictToken,
    getFile,
    checkPermissions,
    checkBottleInfo,
    updateBottleEnd
);
router.patch('/bottle/readd', authStrictToken, checkPermissions, reAddBottlesEnd);
router.delete('/bottle/delete', authStrictToken, checkPermissions, deleteBottlesEnd);

// user
router.post('/user/bottle/add', authStrictToken, checkPermissions, addUserBottleEnd);
router.delete('/user/order/delete', authStrictToken, checkPermissions, deleteUserBottleEnd);


// stores
router.post('/store/bottle/add', authStrictToken, checkPermissions, addStoreBottleEnd);
router.patch('/store/bottle/update/quantity', authStrictToken, checkPermissions, updateStoreBottleQuantityEnd);
router.put('/store/order/update', authStrictToken, checkPermissions, updateStoreBottleEnd);
router.delete('/store/bottle/delete', authStrictToken, checkPermissions, deleteStoreBottleEnd);

// getters
router.post('/all/orders', authToken, getOrdersEnd);
router.post('/user/orders', authStrictToken, getMyOrdersEnd);
router.post('/agent/orders', authStrictToken, getAgentOrdersEnd);
router.post('/store/orders', authStrictToken, getStoreOrdersEnd);

// ----------------------
// ----------------------
// ----------------------

router.post('/residence/:residenceId?', authToken, getResidenceEnd);
router.post('/ent/residences', authToken, getEntResidencesEnd);
router.post('/count/residences', authToken, countResidencesEnd);

export { router as residenceRoute };
