import express from 'express';
// import { loginEnd, registerEnd } from '../controllers/auth.controller.js'
import { checkOrderInfo } from '../middlewares/checker.midware.js';
import {
    getEntResidencesEnd,
    getResidenceEnd,
    getOrdersEnd,
    getMyOrdersEnd,
    countResidencesEnd,
    newOrderEnd,
    updateOrderEnd,
    deleteOrdersEnd,
    getStoreOrdersEnd,
} from '../controllers/order.controller.js';
import { authStrictToken, authToken } from '../middlewares/auth.midware.js';
import { checkChangeStatusPermission, checkPermissions } from '../middlewares/permission.midware.js';
import { UploadService } from '../services/upload.service.js';

const router = express.Router();

const upload = new UploadService();

router.post(
    '/order/new',
    authStrictToken,
    checkPermissions,
    checkOrderInfo,
    newOrderEnd
);
router.patch(
    '/order/update',
    authStrictToken,
    checkPermissions,
    checkOrderInfo,
    updateOrderEnd
);
router.patch('/order/status', authStrictToken, checkPermissions, checkChangeStatusPermission, changeOrderStatusEnd);
router.delete('/order/delete', authStrictToken, checkPermissions, deleteOrdersEnd);

// user
router.post('/user/orders', authStrictToken, checkPermissions, getMyOrdersEnd);
router.post('/user/orders/history', authStrictToken, checkPermissions, getMyOrderHistoryEnd);
router.delete('/user/orders/delete', authStrictToken, checkPermissions, deleteMyOrderHistoryEnd);


// stores
router.post('/store/orders', authStrictToken, checkPermissions, getStoreOrdersEnd);
router.post('/store/orders/history', authStrictToken, checkPermissions, getStoreOrderHistoryEnd);
// router.delete('/store/orders/delete', authStrictToken, checkPermissions, deleteStoreOrderEnd);


// stores
router.post('/agent/orders', authStrictToken, checkPermissions, getAgentOrdersEnd);
router.post('/agent/orders/history', authStrictToken, checkPermissions, getAgentOrderHistoryEnd);
// router.delete('/agent/orders/delete', authStrictToken, checkPermissions, deleteAgentOrderEnd);

// getters
router.post('/all/orders', authToken, checkPermissions, getOrdersEnd);
router.post('/all/orders/history', authToken, checkPermissions, getOrderHistoryEnd);

// ----------------------
// ----------------------
// ----------------------

router.post('/residence/:residenceId?', authToken, getResidenceEnd);
router.post('/ent/residences', authToken, getEntResidencesEnd);
router.post('/count/residences', authToken, countResidencesEnd);

export { router as residenceRoute };
