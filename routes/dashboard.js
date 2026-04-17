const express = require('express');
const requireAuth = require('../middleware/requireAuth');
const loadTenant = require('../middleware/loadTenant');
const dashboardController = require('../controllers/dashboardController');

const router = express.Router();

router.use(requireAuth, loadTenant);
router.get('/', dashboardController.getIndex);

module.exports = router;
