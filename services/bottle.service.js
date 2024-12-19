import { COLLECTION } from "../constants/db.constant";
import DBManager from "../managers/db.manager";
import PermisionManager from "../managers/perm.manager";
import Utility from "../utils/util";
import { Common } from "./common.service";
import { Resp } from "./response.service";
import { UploadService } from "./upload.service";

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
        this.db = new DBManager();
        this.upload = new UploadService();
    }

    viewBottles({req, res}){
        return new Promise(async (resolve, reject) => {
            const { data, status } = await this.db.getMany({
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
}