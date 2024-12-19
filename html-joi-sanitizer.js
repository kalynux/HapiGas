import { extend } from 'joi';
import SanitizeHtml from 'sanitize-html';

const customJoi = extend((joi) => {
    return {
        type: 'string',
        base: joi.string(),
        rules: {
            htmlStrip: {
                validate(value) {
                    return SanitizeHtml(value, {
                        allowedTags: [],
                        allowedAttributes: {},
                    });
                },
            },
        },
    };
});

const schema = customJoi.object({
    address: customJoi.string().htmlStrip().required(),
});

console.log(schema.validate({ address: '<a>Test</a>' }).value);
console.log(schema.validate({ address: 'Test' }).value);
