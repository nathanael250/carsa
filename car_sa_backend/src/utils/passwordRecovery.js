const {createHmac, randomBytes, randomInt, timingSafeEqual} = require('node:crypto');
const bcrypt = require('bcrypt');
const {isEmailEnabled, sendPasswordResetEmail} = require('./emailService');
const {createHttpError} = require('./httpError');

const COOLDOWN_MS = 60_000;
const CODE_LIFETIME_MS = 10 * 60_000;
const MAX_ATTEMPTS = 5;
const challenges = new Map();
const acknowledgement = 'If an account exists for that email, a password reset code will be sent.';
const invalidCode = () => createHttpError('The code is invalid or expired. Request a new code if needed.', 400);

function readEmail(body) {
    const email = typeof body?.email === 'string' ? body.email.trim() : '';
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw createHttpError('Enter a valid email address.', 400);
    }
    return email;
}

const digestCode = (user, code) => createHmac('sha256', process.env.JWT_SECRET)
    .update(JSON.stringify(['carsa-password-reset-code', user.id, user.email, user.password_hash, code]))
    .digest();

async function sendRecoveryCode(User, email) {
    const user = await User.findOne({where: {email, active: true}});
    if (!user) return;
    const now = Date.now();
    const previous = challenges.get(user.id);
    if (previous && now < previous.sentAt + COOLDOWN_MS) return;

    const code = String(randomInt(1_000_000)).padStart(6, '0');
    const challenge = {digest: digestCode(user, code), sentAt: now, attempts: 0};
    challenges.set(user.id, challenge);
    setTimeout(() => {
        if (challenges.get(user.id) === challenge) challenges.delete(user.id);
    }, CODE_LIFETIME_MS).unref();

    await sendPasswordResetEmail(user.email, code);
}

function requestPasswordReset(User, body) {
    const email = readEmail(body);
    if (!process.env.JWT_SECRET || !isEmailEnabled()) {
        throw createHttpError('Email password recovery is temporarily unavailable.', 503);
    }

    setImmediate(() => {
        sendRecoveryCode(User, email).catch(() => {
            console.error('Password reset email could not be prepared.');
        });
    });
    return {status: 202, data: {message: acknowledgement}};
}

async function findChallenge(User, body) {
    if (!process.env.JWT_SECRET) throw invalidCode();
    const email = readEmail(body);
    const user = await User.findOne({where: {email, active: true}});
    const challenge = user && challenges.get(user.id);
    if (!challenge || Date.now() >= challenge.sentAt + CODE_LIFETIME_MS) throw invalidCode();
    return {user, challenge};
}

function consumeCode(user, challenge, code) {
    if (typeof code !== 'string' || !/^\d{6}$/.test(code) ||
        challenge.attempts >= MAX_ATTEMPTS) throw invalidCode();

    challenge.attempts += 1;
    if (!timingSafeEqual(challenge.digest, digestCode(user, code))) throw invalidCode();
    challenge.attempts = MAX_ATTEMPTS;
}

async function verifyPasswordResetCode(User, body) {
    const {user, challenge} = await findChallenge(User, body);
    consumeCode(user, challenge, body.code);
    const reset_token = randomBytes(32).toString('hex');
    challenge.resetDigest = digestCode(user, reset_token);
    return {status: 200, data: {reset_token}};
}

async function resetPassword(User, body) {
    const {code, reset_token: token, new_password: password} = body || {};
    if (typeof password !== 'string' || password.length < 8 ||
        !password.trim() || Buffer.byteLength(password, 'utf8') > 72) {
        throw createHttpError('Use a password of at least 8 characters and at most 72 bytes.', 400);
    }

    const {user, challenge} = await findChallenge(User, body);
    // Keep the original code submission available to installed app versions.
    if (token === undefined) {
        consumeCode(user, challenge, code);
    } else {
        if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token) ||
            !challenge.resetDigest || !timingSafeEqual(challenge.resetDigest, digestCode(user, token))) {
            throw createHttpError('Verification expired. Request a new code.', 400);
        }
        delete challenge.resetDigest;
    }

    const password_hash = await bcrypt.hash(password, 10);
    const [updated] = await User.update({password_hash, temporary_password_expires_at: null}, {
        where: {id: user.id, email: user.email, password_hash: user.password_hash, active: true},
    });
    if (!updated) throw invalidCode();

    return {status: 200, data: {message: 'Password reset successfully.'}};
}

module.exports = {requestPasswordReset, verifyPasswordResetCode, resetPassword};
