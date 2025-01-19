import { COLLECTION, ROLE } from '../constants/db.constant.js';
import DBManager from '../managers/db.manager.js';
import Utility from '../utils/util.js';
import { Common } from './common.service.js';
import { Resp } from './response.service.js';

export class UserService {
    constructor(req, res, next) {
        this.req = req;
        this.res = res;
        this.next = next;
        this.utils = new Utility();
        this.restrictions = { __v: 0 };
        this.common = new Common();
        this.resp = new Resp();
        this.db = new DBManager();
    }

    async getAgentId({ userId }) {
        return await this.db.getOne({
            modelName: COLLECTION.AGENT,
            filters: { user: userId },
            restrictions: { _id: 1 },
        });
    }

    async getHotelId({ userId }) {
        return await this.db.getOne({
            modelName: COLLECTION.HOTEL,
            filters: { user: userId },
            restrictions: { _id: 1 },
        });
    }

    async getUserInfo({ userId, role }) {
        return await this.db.getOne({
            modelName: COLLECTION.USERS,
            filters: { _id: userId },
            restrictions: { __v: 0, password: 0 },
        });
    }

    async getVendorInfo({ vendorId, role }) {
        const roles = [ROLE.HOTEL, ROLE.AGENT];
        if (!roles.includes(role)) return null;
        const modelName = role === ROLE.HOTEL ? COLLECTION.HOTEL : COLLECTION.AGENT;
        return await this.db.getOne({
            modelName,
            filters: { user: vendorId },
            restrictions: { __v: 0, password: 0 },
        });
    }

    async updateInfo(params) {
        return new Promise(async (resolve, reject) => {
            const { email, phone, role, username } = params;
            const userInput = this.common.removeEmptyInput({ username, phone, email, role });
            const { data, status } = await this.db.updateOne({
                modelName: COLLECTION.USERS,
                filters: { _id: req.authInfo.userId },
                updateData: userInput,
                restrictions,
            });

            if (status === 'error') return resolve(this.resp.getRes(this.resp.getError(data)));
            resolve(this.resp.getRes(data));
        });
    }
}
