import { storage } from 'googleapis/build/src/apis/storage/index.js';
import { COLLECTION, FEETYPE } from '../constants/db.constant.js';
import successCode from '../constants/success.constant.js';
import DBManager from '../managers/db.manager.js';
import PermisionManager from '../managers/perm.manager.js';
import { Common } from '../services/common.service.js';
import { ResiService } from '../services/residence.service.js';
import { Resp } from '../services/response.service.js';
import { UploadService } from '../services/upload.service.js';
import { getUserCredits } from './user.controller.js';
import fileProperties from '../constants/file.constant.js';

const perm = new PermisionManager();
const dbManager = new DBManager();
const resp = new Resp();
const common = new Common();
const restrictions = { __v: 0, userId: 0, user: 0 };

export async function getFile(req, res, next) {
    try {
        const upload = new UploadService(req, res, next);

        const fileObject = fileProperties.newBottleFileProps;
        const customLimits = fileProperties.newBottleFilePropsLimits;

        upload.conditions = fileObject;
        const multerMiddleware = upload.getMultFile({ customLimits });
        multerMiddleware.fields(upload.multerFields)(req, res, async (err) => {
            if (err) {
                console.log({ err });
                console.log(err.code && !err.status);
                if (err.code && !err.status) {
                    if (err.code == 'LIMIT_UNEXPECTED_FILE') {
                        return res.send(
                            resp.getRes(
                                resp.setCustomRes({
                                    response: resp.getError('file', 'FileTooMany'),
                                    message: `Acceptable number of files is maximum ${fileObject[0].maxNumber} ${fileObject[0].field} and/or ${fileObject[1].maxNumber} ${fileObject[1].field}`,
                                    field: 'message',
                                })
                            )
                        );
                    } else if (err.code == 'LIMIT_FILE_SIZE') {
                        return res.send(
                            resp.getRes(
                                resp.setCustomRes({
                                    response: resp.getError('file', 'fileTooLarge'),
                                    message: `Acceptable size of files is maximum ${upload.formatFileSize(
                                        customLimits.fileSize
                                    )}`,
                                    field: 'message',
                                })
                            )
                        );
                    } else if (err.code == 'LIMIT_FILE_COUNT') {
                        return res.send(
                            resp.getRes(
                                resp.setCustomRes({
                                    response: resp.getError('file', 'FileTooMany'),
                                    message: `Acceptable number of files is maximum ${customLimits.files} files`,
                                    field: 'message',
                                })
                            )
                        );
                    }
                    return res.send(resp.getRes(resp.getError(undefined, undefined, err)));
                }
                return res.send(resp.getRes(err));
            }
            try {
                const { success, message } = await upload.checkFileType(req.files);
                if (!success) {
                    return res.send(resp.getRes(message || resp.getError()));
                }
                // const urls = await upload.storeFiles({
                //     fileFields: req.files,
                //     directory: 'residences/',
                // });
                // // req.body.urls = urls;
                // // res.status(200).json({ body: req.body });
                req.saveFile = (params) => upload.storeFiles(params);
                next();
            } catch (error) {
                return res.send(resp.getRes(resp.getError(undefined, undefined, error)));
            }
        });
    } catch (error) {
        return res.send(resp.getRes(resp.getError('file', 'fileUploadFailed', error)));
    }
}

export function storeFile(req, res, next) {
    // const urls = await upload.storeFiles({
    //     fileFields: req.files,
    //     directory: 'residences/',
    // });
    // req.body.urls = urls;
    res.status(200).json({ body: req.body });
}
