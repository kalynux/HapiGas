import { sign } from 'crypto';
import GoogleService from './google.service.js';

export default class YoutubeService extends GoogleService {
    constructor() {
        super();
    }

    uploadVideo({ snippet, file }) {
        this.youtube.videos.insert(
            {
                part: 'snippet,status',
                requestBody: {
                    snippet: {
                        title: snippet.title,
                        description: snippet.description,
                        tags: snippet.tags,
                        categoryId: snippet.categoryId,
                        // defaultLanguage: video.defaultLanguage,
                        // defaultAudioLanguage: video.defaultAudioLanguage,
                    },
                    status: {
                        privacyStatus: snippet.privacyStatus || 'private',
                    },
                },
                media: {
                    body: file,
                },
            },
            (err, data) => {
                if (err) {
                    console.error('UPLOAD TO YOUTUBE ERROR:', err);
                    return err;
                }
                return { success: 'success', data };
            }
        );
    }
}
