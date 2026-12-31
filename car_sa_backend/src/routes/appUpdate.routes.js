const express = require('express');

const router = express.Router();
const playStoreUrl = 'https://play.google.com/store/apps/details?id=app.transpip.carsa';

function getPublishedRelease(platform, env = process.env) {
    if (platform !== 'android' && platform !== 'ios') return null;

    const android = platform === 'android';
    const prefix = android ? 'ANDROID' : 'IOS';
    const build = Number(env[`CARSA_${prefix}_LATEST_BUILD`]);
    const storeUrl = android ? playStoreUrl : env.CARSA_IOS_STORE_URL?.trim();
    if (!Number.isSafeInteger(build) || build < 1 || !storeUrl) return null;

    if (!android) {
        try {
            const url = new URL(storeUrl);
            if (url.origin !== 'https://apps.apple.com' || url.username || url.password ||
                !/\/id\d+\/?$/.test(url.pathname)) return null;
        } catch {
            return null;
        }
    }

    return {latest_build: build, store_url: storeUrl};
}

router.get('/', (req, res) => {
    res.set('Cache-Control', 'no-store');
    res.json({release: getPublishedRelease(req.query.platform)});
});

module.exports = router;
