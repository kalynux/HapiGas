import { COLLECTION, ROLE } from '../constants/db.constant.js';
import DBManager from '../managers/db.manager.js';
import { UserService } from '../services/user.service.js';

const dbManager = new DBManager();
const restrictions = { __v: 0 };

export async function getMyProfileEnd(req, res, next) {
    const user = new UserService(req, res);
    return user.getMyProfile({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function updateMyProfileEnd(req, res, next) {
    const user = new UserService(req, res);
    return user.updateMyProfile({ req, res }).then((response) => {
        res.send(response);
    });
}

