const client = require('prom-client');

const register = new client.Registry();
register.setDefaultLabels({ app: 'headsapp-backend' });

client.collectDefaultMetrics({ register });

// ── HTTP metrics ───────────────────────────────────────────────────────────────
const httpDuration = new client.Histogram({
    name: 'http_request_duration_seconds',
    help: 'Duration of HTTP requests in seconds',
    labelNames: ['method', 'route', 'status_code'],
    buckets: [0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
    registers: [register],
});

const httpRequests = new client.Counter({
    name: 'http_requests_total',
    help: 'Total number of HTTP requests',
    labelNames: ['method', 'route', 'status_code'],
    registers: [register],
});

// ── Business metrics ───────────────────────────────────────────────────────────
const qrScans = new client.Counter({
    name: 'headsapp_qr_scans_total',
    help: 'Total QR code check-in scans',
    labelNames: ['status'],   // success | failed
    registers: [register],
});

const certificatesGenerated = new client.Counter({
    name: 'headsapp_certificates_generated_total',
    help: 'Total blockchain certificates generated',
    labelNames: ['template'], // participation | completion | excellence
    registers: [register],
});

const userLogins = new client.Counter({
    name: 'headsapp_user_logins_total',
    help: 'Total user login attempts',
    labelNames: ['method', 'status'], // oauth/jwt · success/failed
    registers: [register],
});

const aiMatchingRequests = new client.Counter({
    name: 'headsapp_ai_matching_requests_total',
    help: 'AI matching requests forwarded to Python microservice',
    registers: [register],
});

const activeEvents = new client.Gauge({
    name: 'headsapp_active_events',
    help: 'Number of currently active medical events',
    registers: [register],
});

// ── Middleware ─────────────────────────────────────────────────────────────────
const metricsMiddleware = (req, res, next) => {
    if (req.path === '/metrics') return next();

    const start = Date.now();
    res.on('finish', () => {
        const duration = (Date.now() - start) / 1000;
        const route = (req.route?.path || req.path)
            .replace(/\/[0-9a-fA-F]{24}/g, '/:id')
            .replace(/\/\d+/g, '/:id');

        httpDuration.observe({ method: req.method, route, status_code: res.statusCode }, duration);
        httpRequests.inc({ method: req.method, route, status_code: res.statusCode });
    });

    next();
};

module.exports = {
    register,
    metricsMiddleware,
    metrics: { qrScans, certificatesGenerated, userLogins, aiMatchingRequests, activeEvents },
};
