import { MongoClient, ServerApiVersion } from 'mongodb';
import { connect } from 'mongoose';
import { DBINFO } from '../../constants/db.constant.js';
const uri = DBINFO.URI;
const db = DBINFO.DBNAME;

class MongoConnect {
    constructor(dbName) {
        this.dbName = dbName;
    }

    async mongoose(dbName) {
        const dbname = dbName || this.dbName;
        try {
            await connect(`${uri}${dbname}`, {
                serverApi: {
                    version: ServerApiVersion.v1,
                    // strict: true, // activating this prevents search function to work (text indexing)
                    deprecationErrors: true,
                }
            });

            // console.log('Connected to MongoDB successfully!');
        } catch (error) {
            console.error('Error connecting to MongoDB:', error.message);
            // throw new Error(error)
        }
    }

    async mongo(dbName) {
        const dbname = dbName || this.dbName;
        try {
            const client = new MongoClient(uri, {
                serverApi: {
                    version: ServerApiVersion.v1,
                    strict: true,
                    deprecationErrors: true,
                }
            });
            await client.connect();
            return client.db(dbname);
        } catch (error) {
            console.log(error)
            // throw new Error(error)
        }
    }

}

const dbConnection = new MongoConnect(db)

export default dbConnection
