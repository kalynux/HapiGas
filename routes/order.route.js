import express from 'express';
// import { loginEnd, registerEnd } from '../controllers/auth.controller.js'
import { checkChangeOrderStatusInfo, checkOrderInfo } from '../middlewares/checker.midware.js';
import {
    getMyOrdersEnd,
    getStoreOrdersEnd,
    addOrdersEnd,
    updateOrdersEnd,
    getMyOrderHistoryEnd,
    getStoreOrderHistoryEnd,
    getAgentOrdersEnd,
    getAgentOrderHistoryEnd,
    changeOrderStatusEnd,
    getTotalAmountForStoreEnd,
    getTotalAmountForAgentEnd,
    getAllOrdersEnd,
    countOrdersEnd,
} from '../controllers/order.controller.js';
import { authStrictToken, authToken } from '../middlewares/auth.midware.js';
import { checkChangeStatusPermission, checkPermissions } from '../middlewares/permission.midware.js';
import { UploadService } from '../services/upload.service.js';
import { resetAgentProcessor } from "../middlewares/processes.midware.js";

const router = express.Router();

const upload = new UploadService();

router.post(
    '/order/new',
    authStrictToken,
    checkPermissions,
    checkOrderInfo,
    addOrdersEnd
);
router.patch(
    '/order/update',
    resetAgentProcessor,
    authStrictToken,
    checkPermissions,
    checkOrderInfo,
    updateOrdersEnd
);
router.patch('/order/status', authStrictToken, checkPermissions, checkChangeStatusPermission, checkChangeOrderStatusInfo, changeOrderStatusEnd);
// router.delete('/order/delete', authStrictToken, checkPermissions, deleteOrdersEnd);

// user
router.post('/user/orders', authStrictToken, checkPermissions, getMyOrdersEnd);
router.post('/user/orders/history', authStrictToken, checkPermissions, getMyOrderHistoryEnd);
// router.delete('/user/orders/delete', authStrictToken, checkPermissions, deleteMyOrderHistoryEnd);


// stores
router.post('/store/orders', authStrictToken, checkPermissions, getStoreOrdersEnd);
router.post('/store/orders/history', authStrictToken, checkPermissions, getStoreOrderHistoryEnd);
router.post('/store/orders/totalamount', authStrictToken, checkPermissions, getTotalAmountForStoreEnd);
// router.delete('/store/orders/delete', authStrictToken, checkPermissions, deleteStoreOrderEnd);


// agent
router.post('/agent/orders', authStrictToken, checkPermissions, getAgentOrdersEnd);
router.post('/agent/orders/history', authStrictToken, checkPermissions, getAgentOrderHistoryEnd);
router.post('/agent/orders/totalamount', authStrictToken, checkPermissions, getTotalAmountForAgentEnd);
// router.delete('/agent/orders/delete', authStrictToken, checkPermissions, deleteAgentOrderEnd);

// getters
router.post('/all/orders', authStrictToken, checkPermissions, getAllOrdersEnd);
router.post('/all/orders/count', authStrictToken, checkPermissions, countOrdersEnd);


export { router as orderRoute };
