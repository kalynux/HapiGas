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
import FileManager from "../managers/file.manager.js";
// import { RDB } from '../redis/redis.service.js';

export class BottleService {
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
        this.fileManager = new FileManager()
    }

    getBottleById({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { role } = req.authInfo;
            const _id = req.params.bottleId || req.body.params.bottleId;
            const isInternal = req.body.params?.internal || false; // check if request is from end point or from function
            const isAdmin = !!role && (role === ROLE.SUPER_ASSISTANT || role === ROLE.SUPER_ADMIN)

            const { data, status } = await this.db[isInternal || !isAdmin ? 'getOne' : 'getOneWithARef']({
                modelName: COLLECTION.BOTTLES,
                filters: { _id },
                restrictions: this.restrictions,
                referenceField: {
                    path: 'publisherData',
                    // match: { status: "active" },
                    ...(role === ROLE.SUPER_ASSISTANT ? { select: "name nickName lastName firstName email role storeId" } : {})
                },
            });

            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            }

            return resolve(this.resp.getRes(data));
        });
    }

    addBottles({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const details = req.cleanBottleData;
            const { role: userRole, userId } = req.authInfo;
            const publisherInfo = { publisher: userId, publisherRole: userRole, updatePublisher: userId, updatePublisherRole: userRole };

            const { data, status } = await this.db.save({
                modelName: COLLECTION.BOTTLES,
                data: { ...details, ...publisherInfo },
            });

            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            }

            // now that the data is saved in the db,
            // now save the file in firebase

            let bottleData = data;
            if (req.files) {
                try {
                    const urls = await req.saveFile({
                        fileFields: req.files,
                        directory: `bottles/${data._id}/`,
                    });

                    console.log(urls);

                    const updatedData = await this.db.updateOne({
                        modelName: COLLECTION.BOTTLES,
                        filters: { _id: data._id },
                        updateData: { ...urls },
                        restrictions: this.restrictions,
                    });

                    if (updatedData.status === 'error' || !!!updatedData.data) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, updatedData.data)));
                    }

                    bottleData = updatedData.data;
                } catch (error) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, error)));
                }
            }

            return resolve(this.resp.getRes(bottleData));
        });
    }

    updateBottles({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { role: userRole, userId } = req.authInfo;
            const { bottleId, imagesToReplace, ...rest } = req.cleanBottleData;
            const publisherInfo = { updatePublisher: userId, updatePublisherRole: userRole };

            let newImageList = [];

            try {
                if (req.files) {
                    // Save uploaded files and get their URLs
                    const { images: newImageUrls } = await req.saveFile({
                        fileFields: req.files,
                        directory: `bottles/${bottleId}/`,
                    });


                    req.body.params = req.body.params || {};
                    req.body.params.bottleId = bottleId;
                    req.body.params.internal = true; // indicating to "getBottleById" that he is called by a function not on a request (endpoint)
                    const bottleData = await this.getBottleById({ req, res });
                    console.log({ bottleData })

                    if (!bottleData.message.images) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, bottleData)));
                    }

                    const existingImages = bottleData.message.images.slice();
                    console.log({ imagesToReplace })
                    if (imagesToReplace && imagesToReplace.length > 0) {

                        for (let i = 0; i < imagesToReplace.length; i++) {
                            const { index, url } = imagesToReplace[i];

                            if (index >= 0 && index < newImageUrls.length) {
                                const indexToChange = existingImages.findIndex((image) => image === url);
                                console.log({ indexToChange })
                                if (indexToChange !== -1) { // Only update if the image exists
                                    existingImages[indexToChange] = newImageUrls[index];
                                    newImageUrls.splice(index, 1);
                                }
                            }
                        }

                        // Delete old files 
                        const resp = await this.fileManager.deleteFiles({ fileUrls: imagesToReplace.map(obj => obj.url), path: `bottles/${bottleId}/` })
                        console.log({ DELETED_FILES: resp })
                    }

                    newImageList = [...existingImages, ...newImageUrls];

                    console.log({ newImageList })
                }

                // Proceed to update the database
                const { data, status } = await this.db.updateOne({
                    modelName: COLLECTION.BOTTLES,
                    filters: { _id: bottleId },
                    updateData: { ...rest, images: newImageList, ...publisherInfo },
                    restrictions: this.restrictions
                });

                if (status === 'error' || !data) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
                }

                return resolve(this.resp.setCustomRes({ response: this.resp.getRes(data), message: successCode.updatedBottle.message, field: 'info' }));
            } catch (error) {
                console.error('Error updating bottle:', error);
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, error)));
            }
        });
    }

    deleteBottles({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { bottleId: _id } = req.body.params;
            const { role: userRole, userId } = req.authInfo;
            const publisherInfo = { updatePublisher: userId, updatePublisherRole: userRole };

            const { data, status } = await this.db.updateOne({
                modelName: COLLECTION.BOTTLES,
                filters: { _id },
                updateData: { ...publisherInfo, active: false },
                restrictions: this.restrictions
            });

            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            }

            return resolve(
                this.resp.setCustomRes({
                    response: this.resp.getRes(data),
                    message: successCode.deactivated,
                })
            );
        });
    }

    reAddBottles({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { bottleId: _id } = req.body.params;
            const { role: userRole, userId } = req.authInfo;
            const publisherInfo = { updatePublisher: userId, updatePublisherRole: userRole };

            const { data, status } = await this.db.updateOne({
                modelName: COLLECTION.BOTTLES,
                filters: { _id },
                updateData: { ...publisherInfo, active: true },
                restrictions: this.restrictions
            });

            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            }

            return resolve(
                this.resp.setCustomRes({
                    response: this.resp.getRes(data),
                    message: successCode.activated,
                })
            );
        });
    }

    getBottles({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { role } = req.authInfo;
            const isAdmin = !!role && (role === ROLE.SUPER_ASSISTANT || role === ROLE.SUPER_ADMIN)
            const { conditions, ag } = req.body.params;

            const { data, status } = await this.db[`${ag ? 'getManyAg' : 'getMany'}`]({
                modelName: COLLECTION.BOTTLES,
                filters: { conditions, ag, ...(isAdmin ? {} : { active: true }) },
                restrictions: this.restrictions,
            });

            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            }

            return resolve(this.resp.getRes(data));
        });
    }

    getMyBottles({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId } = req.authInfo;

            const { data, status } = await this.db.getManyWithRefs({
                modelName: COLLECTION.USERS,
                filters: { _id: userId },
                restrictions: { bottles: 1 },
                refs: [
                    {
                        path: 'bottles',
                        select: 'type brand size sizeUnit price currency images'
                    }
                ],
            });

            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            }

            return resolve(this.resp.getRes(data));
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

    addUserBottle({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId } = req.authInfo;
            const { bottleId } = req.cleanBottleIdData;

            const { data, status } = await this.db.updateOne({
                modelName: COLLECTION.USERS,
                filters: { _id: userId },
                updateData: { conditions: { bottles: { pushUnique: bottleId } } },
                option: { upsert: true },
                restrictions: { bottles: 1 },
            });

            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            }

            return resolve(this.resp.getRes(data));
        });
    }

    deleteUserBottle({ req, res }) {
        return new Promise(async (resolve, reject) => {

            const { userId } = req.authInfo;
            const { bottleId } = req.cleanBottleIdData;

            const { data, status } = await this.db.updateOne({
                modelName: COLLECTION.USERS,
                filters: { _id: userId },
                updateData: { conditions: { bottles: { remove: bottleId } } },
                option: { upsert: true },
                restrictions: { bottles: 1 },
            });

            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            }

            return resolve(this.resp.getRes(data));
        });
    }

    getStoreBottles({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId, storeId, storeCode } = req.authInfo;
            const { agencyId } = req.body.params;

            if (!storeId && !agencyId) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'Invalid store ID provided')));
            }

            const { data, status } = await this.db.getManyAg({
                modelName: COLLECTION.AGENCE_STORES,
                filters: {
                    ag: [
                        {
                            $match: { _id: storeId || agencyId } // Match the store by ID
                        },
                        {
                            $unwind: { // Unwind the bottles array
                                path: '$bottles',
                                preserveNullAndEmptyArrays: true // Preserve the document if there are no bottles
                            }
                        },
                        {
                            $lookup: {
                                from: COLLECTION.BOTTLES, // Joining with the bottles collection
                                localField: 'bottles.bottle', // The field that contains the ObjectId reference
                                foreignField: '_id', // The field in the bottles model that matches
                                as: 'bottleDetails' // The resulting field that will hold matched bottle details
                            }
                        },
                        {
                            $unwind: { // Unwind to flatten bottleDetails array
                                path: '$bottleDetails',
                                preserveNullAndEmptyArrays: true // Keep the document if no details were found
                            }
                        },
                        {
                            // Project only the required fields: the number and the detailed information of the bottle
                            $project: {
                                _id: 0, // Exclude the store _id from the output, if desired
                                number: '$bottles.number', // Include the original number from the bottles array
                                bottle: '$bottleDetails' // Include the full details of the bottle
                            }
                        }
                    ]
                },
                restrictions: this.restrictions,
            });

            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            }

            return resolve(this.resp.getRes(data));
        });
    }

    addStoreBottle({ req, res }) {
        return new Promise(async (resolve, reject) => {

            const { userId, storeId, storeCode } = req.authInfo;
            const { bottleId, newQty } = req.body.params;

            const { data, status } = await this.db.updateOne({
                modelName: COLLECTION.AGENCE_STORE_BOTTLES,
                filters: { storeId },
                updateData: { conditions: { bottles: { pushUnique: { bottle: bottleId, number: newQty } } } },
                option: { upsert: true },
                restrictions: this.restrictions,
            });

            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            }

            return resolve(this.resp.getRes(data));
        });
    }

    updateStoreBottleQuantity({ req, res }) {
        return new Promise(async (resolve, reject) => {

            const { userId, storeId, storeCode } = req.authInfo;
            const { bottleId, newQty } = req.body;
            // Validate input for newQty
            if (newQty < 0) {
                throw new Error('Quantity must be non-negative.');
            }

            // Update the specific bottle quantity
            const { data, status } = await this.db.updateOne({
                modelName: COLLECTION.AGENCE_STORE_BOTTLES,
                filters: { storeId, 'bottles.bottle': bottleId },
                updateData: { '$set': { 'bottles.$.number': newQty } },
                option: { upsert: true },
                restrictions: this.restrictions,
            });


            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            }

            return resolve(this.resp.getRes(data));
        });
    }

    updateStoreBottle({ req, res }) {
        return new Promise(async (resolve, reject) => {

            const { userId, storeId, storeCode } = req.authInfo;
            const { bottles } = req.body;

            const { data, status } = await this.db.updateOne({
                modelName: COLLECTION.AGENCE_STORE_BOTTLES,
                filters: { storeId },
                updateData: { bottles },
                option: { upsert: true },
                restrictions: this.restrictions,
            });


            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            }

            return resolve(this.resp.getRes(data));
        });
    }

    deleteStoreBottle({ req, res }) {
        return new Promise(async (resolve, reject) => {

            const { userId, storeId, storeCode } = req.authInfo;
            const { bottleId } = req.body;

            const { data, status } = await this.db.updateOne({
                modelName: COLLECTION.AGENCE_STORE_BOTTLES,
                filters: { storeId },
                updateData: { conditions: { bottles: { remove: { bottle: bottleId } } } },
                restrictions: this.restrictions,
            });



            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            }

            return resolve(this.resp.getRes(data));
        });
    }


    // ---------------------------------
    // ---------------------------------
    // ---------------------------------
    // ---------------------------------
    // ---------------------------------


    // count({ req, res }) {
    //     return new Promise(async (resolve, reject) => {
    //         const { conditions } = req.body.params;
    //         const { data, status } = await this.db.count({
    //             modelName: COLLECTION.RESIDENCES,
    //             filters: { conditions },
    //             restrictions: this.restrictions,
    //         });

    //         if (status === 'error' || !!!data) {
    //             return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
    //         }

    //         return resolve(this.resp.getRes(data));
    //     });
    // }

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
