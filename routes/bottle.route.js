import express from 'express';
// import { loginEnd, registerEnd } from '../controllers/auth.controller.js'
import { checkBottleInfo } from '../middlewares/checker.midware.js';
import {
    deleteResidencesEnd,
    getEntResidencesEnd,
    getResidenceEnd,
    getResidencesEnd,
    updateResidenceEnd,
    updateResidenceStateEnd,
    getMyResidencesEnd,
    countResidencesEnd,
    newBottleEnd,
    updateBottleEnd,
    deleteBottlesEnd,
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
router.delete('/bottle/delete', authStrictToken, checkPermissions, deleteBottlesEnd);

// getters
router.post('/residence/:residenceId?', authToken, getResidenceEnd);
router.post('/ent/residences', authToken, getEntResidencesEnd);
router.post('/my/residences', authStrictToken, getMyResidencesEnd);
router.post('/residences', authToken, getResidencesEnd);
router.post('/count/residences', authToken, countResidencesEnd);

export { router as residenceRoute };
