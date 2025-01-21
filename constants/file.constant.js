const fileProperties = {
    newBottleFileProps: [
        {
            field: 'images',
            fileType: 'image',
            allowedMimes: 'default',
            isNew: false,
            maxSize: 10 * 1024 * 1024,
            maxNumber: 3,
        },
    ],
    newBottleFilePropsLimits: {
        fileSize: 100 * 1024 * 1024,
        files: 11,
        headerPairs: 20,
    },
};

export default fileProperties;
