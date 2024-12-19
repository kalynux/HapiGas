import { COLLECTION, ROLE } from '../constants/db.constant.js';
import DBManager from '../managers/db.manager.js';
import { UserService } from '../services/user.service.js';

const dbManager = new DBManager();
const restrictions = { __v: 0 };

export async function getUserRole(params) {
    const { userId } = params;
    const { data, status } = await dbManager.getOne({
        modelName: COLLECTION.USERS,
        filters: { _id: userId },
        restrictions: { role: 1 },
    });
    if (status === 'error') return false;
    return data && data.role ? data.role : false;
}

export async function getUserCredits(params) {
    const { userId, agentId } = params;
    const filters = userId ? { user: userId } : { _id: agentId };
    const { data, status } = await dbManager.getOne({
        modelName: COLLECTION.AGENT,
        filters,
        restrictions: { credits: 1 },
    });
    if (status === 'error') return false;
    return data && data.credits ? data.credits : false;
}

export async function getUserDetails(params) {
    const { userId } = params;
    const users = new UserService();
    const { status, data } = await users.getUserInfo({ userId });
    if (status === 'error') return false;
    return data ? data : false;
}

export async function getVendorDetails(params) {
    const { vendorId, role } = params;
    if (role !== ROLE.HOTEL && role !== ROLE.AGENT) return false;
    const { data, status } = await dbManager.getOne({
        modelName: role === ROLE.HOTEL ? COLLECTION.HOTEL : COLLECTION.AGENT,
        filters: { user: vendorId },
        restrictions,
    });
    if (status === 'error') return false;
    return data ? data : false;
}

export async function updateAgentCredits({ params, credits, action }) {
    if (action !== 'increment' && action !== 'decrement') return false;
    const { payerId: userId, agentId } = params;
    const filters = userId ? { user: userId } : { _id: agentId };
    const { data, status } = await dbManager.updateOne({
        modelName: COLLECTION.AGENT,
        filters,
        updateData: {
            conditions: { credits: { increment: action === 'increment' ? credits : -credits } },
        },
        restrictions,
    });
    if (status === 'error') return false;
    return data && data._id ? data : false;
}

export async function updateUserEnd(req, res, next) {
    const user = new UserService();
    return user.updateInfo({ req, res }).then((response) => {
        res.send(response);
    });
}

export async function updatgrgreEnd(req, res, next) {
    if (data.role === ROLE.AGENT) {
        const updatedAGENT = await updateAgentEnd(req);
        if (updatedAGENT.status === 'error') return res.send(getRes(updatedAGENT.data));
        res.send(getRes({ agentInfo: updatedAGENT.data, userInfo: data }));
    } else if (data.role === ROLE.HOTEL) {
        const updatedHOTEL = await updateHotelEnd(req);
        if (updatedHOTEL.status === 'error') return res.send(getRes(updatedHOTEL.data));
        res.send(getRes({ agentInfo: updatedHOTEL.data, userInfo: data }));
    }
}
