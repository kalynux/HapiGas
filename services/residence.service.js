import passport from 'passport';
import { COLLECTION, ROLE } from '../constants/db.constant.js';
import errors from '../constants/error.constant.js';
import { tokenCookieProps } from '../constants/utils.constant.js';
import DBManager from '../managers/db.manager.js';
import enc from '../managers/enc.manager.js';
import Utility from '../utils/util.js';
import { Common } from './common.service.js';
import { Resp } from './response.service.js';
import { UserService } from './user.service.js';
import bcrypt from 'bcrypt';
import successCode from '../constants/success.constant.js';
import PermisionManager from '../managers/perm.manager.js';
import { UploadService } from './upload.service.js';
// import { RDB } from '../redis/redis.service.js';

export class ResiService {
    constructor(req, res, next) {
        this.req = req;
        this.res = res;
        this.next = next;
        this.utils = new Utility();
        this.restrictions = { __v: 0 };
        this.common = new Common();
        this.resp = new Resp();
        this.perm = new PermisionManager();
        this.users = new UserService();
        this.db = new DBManager();
        this.upload = new UploadService();
    }

    createResident({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const details = req.cleanData;
            const { role: userRole, userId } = req.authInfo;
            const canPublish = false;
            const publisher = userRole === ROLE.PRIVATE ? 'privateId' : 'agentId';
            const publisherType = userRole === ROLE.PRIVATE ? 'PRIVATE' : 'AGENT';
            const { data, status } = await this.db.save({
                modelName: COLLECTION.RESIDENCES,
                data: { ...details, canPublish, [publisher]: userId, publisherType },
            });

            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError()));
            }

            // now that the data is saved in the db,
            // now save the file in firebase

            let resiData = data;
            if (req.files) {
                try {
                    const urls = await req.saveFile({
                        fileFields: req.files,
                        directory: 'residences/',
                    });

                    const updatedData = await this.db.updateOne({
                        modelName: COLLECTION.RESIDENCES,
                        filters: { _id: data._id },
                        updateData: { ...urls },
                        restrictions: this.restrictions,
                    });

                    if (updatedData.status === 'error' || !!!updatedData.data) {
                        return resolve(this.resp.getRes(this.resp.getError()));
                    }

                    resiData = updatedData.data;
                } catch (error) {
                    return resolve(this.resp.getRes(this.resp.getError()));
                }
            }
            if (!resiData.canPublish) {
                return resolve(
                    this.resp.setCustomRes({
                        response: this.resp.getRes(resiData),
                        message:
                            'You property was uploaded but will not be publish due to the LUNAS state of your account',
                        field: 'warning',
                    })
                );
            } else {
                return resolve(this.resp.getRes(resiData));
            }
        });
    }

    updateResident({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const details = req.resiObj;
            const { residencyId: _id } = req.body.params;
            const { agentId, privateId, userId } = req.authInfo;
            const publisherId = agentId || privateId || userId;
            const { data, status } = await this.db.updateOne({
                modelName: COLLECTION.RESIDENCES,
                filters: { _id, publisherId },
                updateData: details,
                restrictions: this.restrictions,
            });

            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError()));
            }

            if (!data.canPublish) {
                return resolve(
                    this.resp.setCustomRes({
                        response: this.resp.getRes(data),
                        message:
                            'You property was uploaded but will not be publish due to the state of your account',
                        field: 'warning',
                    })
                );
            } else {
                return resolve(
                    this.resp.setCustomRes({
                        response: this.resp.getRes(data),
                        message: successCode.updated,
                    })
                );
            }
        });
    }

    deleteResident({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { residencyId: _id } = req.body.params;
            const { agentId, privateId, userId } = req.authInfo;
            const publisherId = agentId || privateId || userId;
            const { data, status } = await this.db.deleteOne({
                modelName: COLLECTION.RESIDENCES,
                filters: { _id, publisherId },
                restrictions: this.restrictions,
            });

            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError()));
            }

            return resolve(
                this.resp.setCustomRes({
                    response: this.resp.getRes(data),
                    message: successCode.deleted,
                })
            );
        });
    }

    updatePublishState({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { residencyId: _id, canPublish } = req.body.params;
            const { data, status } = await this.db.updateOne({
                modelName: COLLECTION.RESIDENCES,
                filters: { _id },
                updateData: { canPublish },
                restrictions: this.restrictions,
            });

            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError()));
            }

            return resolve(
                this.resp.setCustomRes({
                    response: this.resp.getRes(data),
                    message: data.canPublish ? successCode.published : 'Not published',
                    ...(!data.canPublish ? { field: 'warning' } : {}),
                })
            );
        });
    }

    updateActiveState({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { residencyId: _id, isActive } = req.body.params;
            const { role } = req.authInfo;
            const { data, status } = await this.db.updateOne({
                modelName: COLLECTION.RESIDENCES,
                filters: { _id },
                updateData: { isActive },
                restrictions: this.restrictions,
            });

            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError()));
            }

            return resolve(
                this.resp.setCustomRes({
                    response: this.resp.getRes(data),
                    message: successCode[data.isActive ? 'activated' : 'deactivated'],
                })
            );
        });
    }

    likeResidence({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const residenceId = req.body.params.residenceId;
            const { userId } = req.authInfo;
            const { data, status } = await this.db.updateOne({
                modelName: COLLECTION.LIKED_RESIDENCES,
                filters: { user: userId },
                updateData: { conditions: { residences: { pushUnique: residenceId } } },
                option: { upsert: true },
                restrictions: this.restrictions,
            });

            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError()));
            }

            return resolve(
                this.resp.setCustomRes({
                    response: this.resp.getRes(data),
                    message: successCode.liked,
                })
            );
        });
    }

    disLikeResidence({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const residenceId = req.body.params.residenceId;
            const { userId } = req.authInfo;
            const { data, status } = await this.db.updateOne({
                modelName: COLLECTION.LIKED_RESIDENCES,
                filters: { user: userId },
                updateData: { conditions: { residences: { remove: residenceId } } },
                option: { upsert: true },
                restrictions: this.restrictions,
            });

            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError()));
            }

            return resolve(
                this.resp.setCustomRes({
                    response: this.resp.getRes(data),
                    message: successCode.disliked,
                })
            );
        });
    }

    getLikedResiIds({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId } = req.authInfo;
            const { data, status } = await this.db.getOne({
                modelName: COLLECTION.LIKED_RESIDENCES,
                filters: { user: userId },
                restrictions: this.restrictions,
            });

            if (status === 'error') {
                return resolve(this.resp.getRes(this.resp.getError()));
            }

            return resolve(this.resp.getRes(data || []));
        });
    }

    getLikedResidence({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId } = req.authInfo;
            const { data, status } = await this.db.getManyByRefs({
                modelName: COLLECTION.LIKED_RESIDENCES,
                filters: { user: userId },
                restrictions: this.restrictions,
                refs: ['residences'],
            });

            if (status === 'error') {
                return resolve(this.resp.getRes(this.resp.getError()));
            }

            return resolve(this.resp.getRes(data[0] || []));
        });
    }

    countLikedResidence({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId } = req.authInfo;
            const { data, status } = await this.db.getOne({
                modelName: COLLECTION.LIKED_RESIDENCES,
                filters: { user: userId },
                restrictions: this.restrictions,
            });

            if (status === 'error') {
                return resolve(this.resp.getRes(this.resp.getError()));
            }

            return resolve(this.resp.getRes(data ? data.residences.length : 0));
        });
    }

    getResidenceById({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const _id = req.params.residenceId || req.body.params.residenceId;
            const { data, status } = await this.db.getManyByRefs({
                modelName: COLLECTION.RESIDENCES,
                filters: { _id },
                restrictions: this.restrictions,
                // ************** replace publisher with private
                refs: ['privateId', 'agentId'],
            });

            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError()));
            }

            return resolve(this.resp.getRes(data));
        });
    }

    getAgentPrivateResidences({ req, res }) {
        // ************************ remove the publisherId from this function
        return new Promise(async (resolve, reject) => {
            const { agentId, privateId, userId: publisherId } = req.authInfo;

            let updatedPrivateId, updatedAgentId, updatedPublisherId;
            if (!agentId && !privateId && !publisherId) {
                ({
                    privateId: updatedPrivateId,
                    agentId: updatedAgentId,
                    publisherId: updatedPublisherId,
                } = req.body.params);
            }

            const { data, status } = await this.db.getManyByRefs({
                modelName: COLLECTION.RESIDENCES,
                filters: {
                    agentId: agentId || updatedAgentId,
                    privateId: privateId || updatedPrivateId,
                    publisherId: publisherId || updatedPublisherId,
                },
                restrictions: this.restrictions,
                // ************** replace publisher with private
                refs: ['agentId', 'publisherId'],
            });

            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError()));
            }

            return resolve(this.resp.getRes(data));
        });
    }

    getMyResidences({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId } = req.authInfo;
            const { data, status } = await this.db.getMany({
                modelName: COLLECTION.RESIDENCES,
                filters: { publisherId: userId },
                restrictions: this.restrictions,
                // ************** replace publisher with private
                // refs: [ 'agentId', 'publisherId' ]
            });

            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError()));
            }

            return resolve(this.resp.getRes(data));
        });
    }

    getResidences({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { conditions, ag } = req.body.params;
            const { data, status } = await this.db[`${ag ? 'getManyAg' : 'getMany'}`]({
                modelName: COLLECTION.RESIDENCES,
                filters: { conditions, ag },
                restrictions: this.restrictions,
            });

            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError()));
            }

            return resolve(this.resp.getRes(data));
        });
    }

    count({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { conditions } = req.body.params;
            const { data, status } = await this.db.count({
                modelName: COLLECTION.RESIDENCES,
                filters: { conditions },
                restrictions: this.restrictions,
            });

            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError()));
            }

            return resolve(this.resp.getRes(data));
        });
    }

    // cacheCount({ req, res }) {
    //     return new Promise(async (resolve, reject) => {
    //         const redis = new RDB(3);
    //         const count = await redis.getOrSet('resiCount', () => {
    //             return this.count({ req, res });
    //         });

    //         resolve(count);
    //     });
    // }

    // cacheGetResidences({ req, res }) {
    //     return new Promise(async (resolve, reject) => {
    //         const redis = new RDB(3);
    //         const residences = await redis.getOrSet('residences', () => {
    //             return this.getResidences({ req, res });
    //         });

    //         resolve(residences);
    //     });
    // }
}
