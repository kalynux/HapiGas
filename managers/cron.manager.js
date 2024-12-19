import cron from "node-cron"
import dotenv from "dotenv"
dotenv.config()

class CronManager {
    constructor() { }

    everyDay(load = () => { console.log('No function set for Every Day') }) {
        if (typeof load !== "function") return null
        cron.schedule('0 0 * * *', () => {
            load();
        });
    }

    everyHour(load = () => { console.log('No function set for Every Hours') }) {
        if (typeof load !== "function") return null
        cron.schedule('0 * * * *', () => {
            load();
        });
    }
    
    everyMinute(load = () => { console.log('No function set for Every Minutes') }) {
        if (typeof load !== "function") return null
        cron.schedule('* * * * *', () => {
            load();
        });
    }

    everyWorkingDay(load = () => { console.log('No function set for Every Minutes') }) {
        if (typeof load !== "function") return null
        cron.schedule('0 0 * * 1-5', () => {
            load();
        });
        // Monday to Friday
    }

    everySunday(load = () => { console.log('No function set for Every Sunday') }) {
        if (typeof load !== "function") return null
        cron.schedule('0 0 * * 7', () => {
            load();
        });
    }

    everyMonth(load = () => { console.log('No function set for Every month') }) {
        if (typeof load !== "function") return null
        cron.schedule('0 0 1 * *', () => {
            load();
        });
    }

    everyNewYear(load = () => { console.log('No function set for Every New Year') }) {
        if (typeof load !== "function") return null
        cron.schedule('0 0 1 1 *', () => {
            load();
        });
    }

}

const cronManager = new CronManager()

export default cronManager;