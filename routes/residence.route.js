import express from 'express';
// import { loginEnd, registerEnd } from '../controllers/auth.controller.js'
import { checkResidenceInfo } from '../middlewares/checker.midware.js';
import {
    deleteResidencesEnd,
    getEntResidencesEnd,
    getResidenceEnd,
    getResidencesEnd,
    addResidenceEnd,
    updateResidenceEnd,
    updateResidenceStateEnd,
    getMyResidencesEnd,
    countResidencesEnd,
} from '../controllers/residences.controller.js';
import { authStrictToken, authToken } from '../middlewares/auth.midware.js';
import { checkPermissions } from '../middlewares/permission.midware.js';
import { getFile, storeFile } from '../controllers/upload.controller.js';
import { UploadService } from '../services/upload.service.js';

const router = express.Router();

const upload = new UploadService();

router.post(
    '/add/residence',
    authStrictToken,
    getFile,
    checkPermissions,
    checkResidenceInfo,
    addResidenceEnd
);
router.post(
    '/update/residence',
    authStrictToken,
    checkPermissions,
    checkResidenceInfo,
    updateResidenceEnd
);
router.post('/update/residence/state', authStrictToken, checkPermissions, updateResidenceStateEnd);
router.post('/delete/residence', authStrictToken, checkPermissions, deleteResidencesEnd);

// getters
router.post('/residence/:residenceId?', authToken, getResidenceEnd);
router.post('/ent/residences', authToken, getEntResidencesEnd);
router.post('/my/residences', authStrictToken, getMyResidencesEnd);
router.post('/residences', authToken, getResidencesEnd);
router.post('/count/residences', authToken, countResidencesEnd);

export { router as residenceRoute };
