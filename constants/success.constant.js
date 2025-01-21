const successCode = {
    success: {
        status: 200,
        message: 'Success',
        code: 'SU200',
    },
    created: {
        status: 201,
        message: 'Created successfully',
        code: 'SU201',
    },
    updated: {
        status: 200,
        message: 'Updated successfully',
        code: 'SU210',
    },
    deleted: {
        status: 204,
        message: 'Deleted successfully',
        code: 'SU204',
    },
    accepted: {
        status: 202,
        message: 'Accepted for processing',
        code: 'SU202',
    },
    noContent: {
        status: 204,
        message: 'No content available',
        code: 'SU214',
    },
    partialContent: {
        status: 206,
        message: 'Partial content available',
        code: 'SU206',
    },
    found: {
        status: 200,
        message: 'Resource found',
        code: 'SU220',
    },
    authenticated: {
        status: 200,
        message: 'User authenticated successfully',
        code: 'SU230',
    },
    authorized: {
        status: 200,
        message: 'User authorized successfully',
        code: 'SU240',
    },
    loggedOut: {
        status: 200,
        message: 'User logged out successfully',
        code: 'SU250',
    },
    loggedIn: {
        status: 200,
        message: 'User logged in successfully',
        code: 'SU260',
    },
    sessionDestroyed: {
        status: 200,
        message: 'Session destroyed successfully',
        code: 'SU270',
    },
    paymentSuccess: {
        status: 200,
        message: 'Success! Your payment has been approved.',
        code: 'SU280',
    },
    paymentPending: {
        status: 200,
        message: 'Your payment is pending processing. Please await confirmation.',
        code: 'SU290',
    },
    paymentFailed: {
        status: 200,
        message: 'Oops! Something went wrong. Payment could not be completed.',
        code: 'SU300',
    },
    published: {
        status: 200,
        message: 'published successfully',
        code: 'SU310',
    },
    activated: {
        status: 200,
        message: 'Activated successfully',
        code: 'SU320',
    },
    deactivated: {
        status: 200,
        message: 'Deactivated successfully',
        code: 'SU330',
    },
    liked: {
        status: 200,
        message: 'Favorite Saved',
        code: 'SU340',
    },
    disliked: {
        status: 200,
        message: 'Favorite Deleted',
        code: 'SU350',
    },
    updatedBottle: {
        status: 200,
        message: 'Bottle updated successfully',
        code: 'SU360',
    },
    addedNewBottle: {
        status: 201,
        message: 'New bottle added successfully',
        code: 'SU370',
    }
};

export default successCode;
