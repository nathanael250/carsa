const assert = require('node:assert/strict');
const {test} = require('node:test');
const {setImmediate: afterTurn} = require('node:timers/promises');
const bcrypt = require('bcrypt');

process.env.EMAIL_ENABLED = 'false';
process.env.JWT_SECRET = 'password-recovery-test-secret';

const emailService = require('../src/utils/emailService');
const deliveries = [];
emailService.isEmailEnabled = () => true;
emailService.sendPasswordResetEmail = async (email, code) => {
    deliveries.push({email, code});
};
const {requestPasswordReset, resetPassword} = require('../src/utils/passwordRecovery');
const Commands = require('../src/config/commands');
const {requiresAuthentication, canAccessCommand} = require('../src/config/permissions');

test('emailed reset codes expire, limit guesses and can only be used once', async (context) => {
    const oldPassword = 'old-password';
    const password = 'new-password';
    const user = {
        id: 1, email: 'owner@example.test', active: true,
        password_hash: await bcrypt.hash(oldPassword, 4),
    };
    const User = {
        findOne: async ({where}) => where.email === user.email && user.active ? {...user} : null,
        update: async (values, {where}) => {
            if (Object.entries(where).some(([key, value]) => user[key] !== value)) return [0];
            Object.assign(user, values);
            return [1];
        },
    };

    for (const command of ['REQUEST_PASSWORD_RESET', 'RESET_PASSWORD']) {
        assert.equal(new Commands().model().includes(command), true);
        assert.equal(requiresAuthentication(command), false);
        assert.equal(canAccessCommand(null, command), true);
    }
    const accepted = requestPasswordReset(User, {email: user.email});
    assert.equal(accepted.status, 202);
    assert.deepEqual(requestPasswordReset(User, {email: 'unknown@example.test'}), accepted);
    assert.deepEqual(requestPasswordReset(User, {email: user.email}), accepted);
    await afterTurn();
    assert.equal(deliveries.length, 1);
    assert.equal(deliveries[0].email, user.email);

    const {code} = deliveries[0];
    assert.match(code, /^\d{6}$/);
    const submission = {email: user.email, code, new_password: password};
    const wrongCode = code === '000000' ? '111111' : '000000';
    const sentAt = Date.now();
    const clock = context.mock.method(Date, 'now', () => sentAt + 11 * 60_000);
    await assert.rejects(resetPassword(User, submission), {statusCode: 400});
    clock.mock.restore();

    for (let attempt = 0; attempt < 5; attempt += 1) {
        await assert.rejects(resetPassword(User, {...submission, code: wrongCode}), {statusCode: 400});
    }
    await assert.rejects(resetPassword(User, submission), {statusCode: 400});

    const resendClock = context.mock.method(Date, 'now', () => sentAt + 61_000);
    requestPasswordReset(User, {email: user.email});
    await afterTurn();
    assert.equal(deliveries.length, 2);
    submission.code = deliveries[1].code;
    resendClock.mock.restore();

    const results = await Promise.allSettled([
        resetPassword(User, submission),
        resetPassword(User, submission),
    ]);
    assert.equal(results.filter(result => result.status === 'fulfilled').length, 1);
    assert.equal(results.find(result => result.status === 'rejected').reason.statusCode, 400);
    assert.equal(await bcrypt.compare(oldPassword, user.password_hash), false);
    assert.equal(await bcrypt.compare(password, user.password_hash), true);
    await assert.rejects(resetPassword(User, {...submission, new_password: 'third-password'}), {statusCode: 400});
});
