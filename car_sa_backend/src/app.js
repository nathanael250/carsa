const {environment} = require('./config/env');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const {connectDB} = require('./config/database');



const app = express();
app.use(express.json());
app.use(cors());
app.use(helmet());
app.use(morgan('dev'));



require('./models/User');
require('./models/Garage');
require('./models/Vehicle');
require('./models/CarRegisterRequest');
require('./models/Notification');
require('./models/EmailVerification');
require('./models/ServiceCatalog');
require('./models/OilProduct');
require('./models/PushDeviceToken');
require('./models/Service');
require('./models/BusinessDocument');
require('./models/Reseller');
require('./models/VehicleTransfer');
const OilChangeReminder = require('./models/OilChangeReminder');
const MileageReminder = require('./utils/mileageReminder');

(async () => {
    await connectDB();
    // Not in tests or scripts that only import the app: only when the server process starts.
    if (require.main && /server\.js$/.test(require.main.filename)) {
        OilChangeReminder.startScheduler();
        MileageReminder.startScheduler();
    }
})();


const masterRoutes = require('./routes/master.routes');
const paymentWebhookRoutes = require('./routes/paymentWebhook.routes');
const appUpdateRoutes = require('./routes/appUpdate.routes');
const path = require('path');

app.get('/health', (req, res) => {
    res.status(200).json({status: 'ok', environment});
});

app.use('/app-update', appUpdateRoutes);

// Serve uploaded files statically
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Payment provider callbacks
app.use('/payments', paymentWebhookRoutes);

// Master command endpoint (single controller)
app.use('/', masterRoutes);

module.exports = app;
