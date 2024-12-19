const fileProperties = {
    newResiFileProps: [
        {
            field: 'images',
            fileType: 'image',
            allowedMimes: 'default',
            isNew: false,
            maxSize: 10 * 1024 * 1024,
            maxNumber: 10,
        },
        {
            field: 'videos',
            fileType: 'video',
            allowedMimes: 'default',
            isNew: false,
            maxSize: 100 * 1024 * 1024,
            maxNumber: 1,
        },
    ],
    newResiFilePropsLimits: {
        fileSize: 100 * 1024 * 1024,
        files: 11,
        headerPairs: 20,
    },
};

export default fileProperties;
