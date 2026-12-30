const assert = require('node:assert/strict');
const {test} = require('node:test');

process.env.EMAIL_ENABLED = 'false';
const {sequelize} = require('../src/config/database');
const User = require('../src/models/User');
const Vehicle = require('../src/models/Vehicle');
const Service = require('../src/models/Service');
const Notification = require('../src/models/Notification');
const {sendDueReminders} = require('../src/utils/mileageReminder');

test('mileage reminder follows a completed service, respects frequency, and avoids repeated sends', async (t) => {
    const owner = {id: 42, active: true, role: 'reseller', car_owner_access: true, mileage_reminder_days: 7};
    const vehicle = {
        id: 17, owner_id: owner.id, owner, last_mileage_reminder_at: null, license_plate: 'TEST001',
        async update(values) { Object.assign(this, values); },
    };
    let service = null;
    const inbox = [];
    const pushes = [];
    t.mock.method(Vehicle, 'findAll', async ({where}) =>
        where.id[require('sequelize').Op.gt] === 0 ? [vehicle] : []);
    t.mock.method(Vehicle, 'findByPk', async () => vehicle);
    t.mock.method(User, 'findByPk', async () => owner);
    t.mock.method(Service, 'findOne', async () => service);
    t.mock.method(sequelize, 'transaction', async callback => callback({}));
    t.mock.method(Notification, 'create', async values => {
        inbox.push(values);
        return values;
    });
    t.mock.method(Notification, 'dispatchPushForNotification', async values => pushes.push(values));

    const at = day => new Date(Date.UTC(2026, 0, day));
    await sendDueReminders(at(7));
    service = {id: 5, completed_at: at(1), next_service_mileage: 10000};
    await sendDueReminders(at(7));
    assert.equal(inbox.length, 0);
    await sendDueReminders(at(8));
    await sendDueReminders(at(8));
    assert.equal(inbox.length, 1);
    assert.deepEqual(pushes, inbox);
    assert.equal(inbox[0].user_id, owner.id);
    assert.match(inbox[0].message, /10,000 km/);

    owner.mileage_reminder_days = 14;
    await sendDueReminders(at(21));
    assert.equal(inbox.length, 1);
    service = {id: 6, completed_at: at(20)};
    await sendDueReminders(at(22));
    assert.equal(inbox.length, 1);
    await sendDueReminders(at(34));
    assert.equal(inbox.length, 2);

    owner.mileage_reminder_days = 0;
    await sendDueReminders(at(60));
    assert.equal(inbox.length, 2);
});
