import express from 'express';
// import { loginEnd, registerEnd } from '../controllers/auth.controller.js'
import { checkBottleInfo } from '../middlewares/checker.midware.js';
import {
    deleteResidencesEnd,
    getEntResidencesEnd,
    getResidenceEnd,
    getBottlesEnd,
    updateResidenceEnd,
    updateResidenceStateEnd,
    getMyBottlesEnd,
    countResidencesEnd,
    newBottleEnd,
    updateBottleEnd,
    deleteBottlesEnd,
    reAddBottlesEnd,
    getStoreBottlesEnd,
} from '../controllers/bottles.controller.js';
import { authStrictToken, authToken } from '../middlewares/auth.midware.js';
import { checkPermissions } from '../middlewares/permission.midware.js';
import { getFile, storeFile } from '../controllers/upload.controller.js';
import { UploadService } from '../services/upload.service.js';

const router = express.Router();

const upload = new UploadService();

router.post(
    '/bottle/new',
    authStrictToken,
    getFile,
    checkPermissions,
    checkBottleInfo,
    newBottleEnd
);
router.patch(
    '/bottle/update',
    authStrictToken,
    getFile,
    checkPermissions,
    checkBottleInfo,
    updateBottleEnd
);
router.patch('/bottle/readd', authStrictToken, checkPermissions, reAddBottlesEnd);
router.delete('/bottle/delete', authStrictToken, checkPermissions, deleteBottlesEnd);

// getters
router.post('/all/bottles', authToken, getBottlesEnd);
router.post('/user/bottles', authStrictToken, getMyBottlesEnd);
router.post('/store/bottles', authStrictToken, getStoreBottlesEnd);
// ----------------------
router.post('/residence/:residenceId?', authToken, getResidenceEnd);
router.post('/ent/residences', authToken, getEntResidencesEnd);
router.post('/count/residences', authToken, countResidencesEnd);

export { router as residenceRoute };
