import dotenv from 'dotenv';
dotenv.config();

export const COLLECTION = {
    USERS: 'Users',
    DELIVERY_AGENT: 'DeliveryAgent',
    STORE_OWNER: 'StoreOwner',
    ADMINS: 'Admins',
    STORES: 'Stores',
    ORDERS: 'Orders',
    TICKETS: 'Tickets',
    ARCHIVE_ORDERS: 'ArchiveOrders',
    ORDER_PAYMENTS: 'OrderPayments',
    REQUEST_PAYMENTS: 'RequestPayments',
    PAYMENT_TRANSACTIONS: 'PaymentTransactions',
    BOTTLES: 'Bottles',
};

export const DBINFO = {
    USER: process.env.DB_USER,
    PASS: process.env.DB_PASS,
    URI: process.env.DB_URL,
    DBNAME: process.env.DB_NAME,
};

export const ROLE = {
    USER: 'USER',
    DELIVERY_AGENT: "DELIVERY_AGENT",
    STORE_OWNER: 'STORE_OWNER',
    ASSISTANT: 'ASSISTANT',
    ADMIN: 'ADMIN',
    SUPER_ADMIN: 'SUPER_ADMIN',
};

export const ORDER_FEES = {
    EXPRESS: 1800,
    SAME_DAY: 1200,
    STANDARD: 500,
};

export const SHIPPING_METHOD = {
    EXPRESS: "EXPRESS",
    SAME_DAY: "SAME_DAY",
    STANDARD: "STANDARD",
}

export const ORDERSTATUS = {
    PENDING: 'pending',
    PROCESSING: 'processing',
    APPROVED: 'approved',
    IN_TRANSIT: 'in_transit',
    RETURNED: 'returning',
    REJECTED: 'Rejected',
    COMPLETED: 'completed',
    CANCELLED: 'cancelled',
}

// REDIS DB CONSTANTS

export const REDIS_DB = {
    loggingAttempts: 2,
};

// const maxWrongAttemptsByIPperDay = 100;
// const maxConsecutiveFailsByUsernameAndIP = 5;
export const loginAttemptCount = {
    login_fail_ip_per_day: {
        points: 100,
        prefix: 'login_fail_ip_per_day',
        duration: 60 * 60 * 24, // it stays in the redis db for 1 day
        blockFor: 60 * 60 * 24, // 1 day
    },
    login_fail_consecutive_username_and_ip: {
        points: 5,
        prefix: 'login_fail_consecutive_username_and_ip',
        duration: 60 * 60 * 24 * 90, // it stays in the redis db for 90 days
        blockFor: 60 * 60, // 1 hour
    },
};

export const displayPriority = {
    normal: 0, // everyone get this by default
    high: 1, // to get this you pay, then your property is display at the top
    facebook: 2, // to get this you pay, then your property is get among the links set on facebook ads
    featured: 3, // to get this you pay, then your property is get among the links set on facebook ads at the top
};
