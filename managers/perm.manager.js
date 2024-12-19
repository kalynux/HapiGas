import { ROLE } from '../constants/db.constant.js';
import dotenv from 'dotenv';
dotenv.config();

class PermisionManager {
    constructor(req, res, next) {
        this.req = req;
        this.res = res;
        this.next = next;
    }

    canRoleAddResidence(role) {
        return true; // *********************** remove this later
        return this.isPublisher(role);
    }

    canRoleChangeResidenceState(role, action) {
        return true; // *********************** remove this later
        if (action === 'update_residence_active_state') {
            return this.isSuperUser(role);
        } else {
            return this.isPublisher(role);
        }
    }

    isBackOfficeUser(role) {
        const roles = [ROLE.ADMIN, ROLE.HOTEL, ROLE.AGENT, ROLE.SUPER_ADMIN];
        return !!roles.includes(role);
    }

    isPublisher(role) {
        const roles = [ROLE.ADMIN, ROLE.HOTEL, ROLE.AGENT, ROLE.PRIVATE, ROLE.SUPER_ADMIN];
        return !!roles.includes(role);
    }

    isSuperUser(role) {
        const roles = [ROLE.ADMIN, ROLE.EMPLOYER, ROLE.SUPER_ADMIN];
        return !!roles.includes(role);
    }

    isSuperAdmin(role) {
        const roles = [ROLE.ADMIN, ROLE.SUPER_ADMIN];
        return !!roles.includes(role);
    }

    isSuperSuperAdmin(role) {
        return role === ROLE.SUPER_ADMIN;
    }

    isEnoughCredits(credits) {
        return !!(Number(credits) >= process.env.MIN_CREDITS);
    }

    isNormalCreditsState(credits) {
        return !!(Number(credits) >= process.env.NORMAL_CREDITS);
    }
}

export default PermisionManager;
