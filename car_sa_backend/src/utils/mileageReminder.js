const {Op} = require('sequelize');
const {sequelize} = require('../config/database');
const User = require('../models/User');
const Vehicle = require('../models/Vehicle');
const Service = require('../models/Service');
const Notification = require('../models/Notification');

const DAY_MS = 24 * 60 * 60 * 1000;
const BATCH_SIZE = 100;

function isDue(days, completedAt, lastReminder, now) {
    if (!days || !completedAt) return false;
    const baseline = Math.max(new Date(completedAt).getTime(), lastReminder ? new Date(lastReminder).getTime() : 0);
    return now.getTime() - baseline >= days * DAY_MS;
}

async function remindOwner(vehicle, now) {
    const service = await Service.findOne({
        where: {vehicle_id: vehicle.id, status: 'completed', completed_at: {[Op.ne]: null}},
        attributes: ['id', 'completed_at', 'next_service_mileage'],
        order: [['completed_at', 'DESC'], ['id', 'DESC']],
    });
    if (!isDue(vehicle.owner.mileage_reminder_days, service?.completed_at, vehicle.last_mileage_reminder_at, now)) return;

    const notification = await sequelize.transaction(async (transaction) => {
        const current = await Vehicle.findByPk(vehicle.id, {transaction, lock: true});
        if (!current || current.owner_id !== vehicle.owner_id) return null;
        const owner = await User.findByPk(current.owner_id, {transaction, lock: true});
        const isOwner = owner?.role === 'car_owner' || (owner?.role === 'reseller' && owner.car_owner_access);
        if (!owner?.active || !isOwner ||
            !isDue(owner.mileage_reminder_days, service.completed_at, current.last_mileage_reminder_at, now)) return null;

        const car = [current.make, current.model].filter(Boolean).join(' ') || 'Your vehicle';
        const target = service.next_service_mileage;
        const mileage = target > 0 ? ` The latest service recorded a next-service target of ${Number(target).toLocaleString('en-US')} km.` : '';
        const entry = await Notification.create({
            user_id: owner.id,
            type: 'service_request',
            title: 'Check your vehicle mileage',
            message: `Check the odometer for ${car} (${current.license_plate}) so you don't miss the next service.${mileage}`,
            read: false,
            related_entity_type: 'vehicle',
            related_entity_id: current.id,
            metadata: {reminder: 'mileage_check', vehicle_id: current.id, last_service_id: service.id, next_service_mileage: target},
        }, {transaction});
        await current.update({last_mileage_reminder_at: now}, {transaction, silent: true});
        return entry;
    });

    if (notification) await Notification.dispatchPushForNotification(notification);
}

async function sendDueReminders(now = new Date()) {
    let afterId = 0;
    while (true) {
        const vehicles = await Vehicle.findAll({
            where: {id: {[Op.gt]: afterId}},
            attributes: ['id', 'owner_id', 'last_mileage_reminder_at'],
            include: [{
                model: User, as: 'owner', attributes: ['mileage_reminder_days'],
                where: {active: true, mileage_reminder_days: {[Op.gt]: 0}, [Op.or]: [
                    {role: 'car_owner'}, {role: 'reseller', car_owner_access: true},
                ]},
            }],
            order: [['id', 'ASC']],
            limit: BATCH_SIZE,
        });
        if (!vehicles.length) return;
        for (const vehicle of vehicles) {
            try {
                await remindOwner(vehicle, now);
            } catch (error) {
                console.error(`Mileage reminder failed for vehicle ${vehicle.id}:`, error);
            }
        }
        afterId = vehicles[vehicles.length - 1].id;
    }
}

let timer;
let running = false;

function startScheduler() {
    if (timer) return;
    const run = async () => {
        if (running) return;
        running = true;
        try {
            await sendDueReminders();
        } catch (error) {
            console.error('Mileage reminder check failed:', error);
        } finally {
            running = false;
        }
    };
    setTimeout(run, 60_000).unref();
    timer = setInterval(run, 60 * 60_000);
    timer.unref();
}

module.exports = {startScheduler, sendDueReminders};
