import express from 'express';
import { authenticate, authorize } from '../middleware/auth.middleware.js';
import * as dashboardController from '../controllers/dashboard.controller.js';

const router = express.Router();

router.use(authenticate, authorize(['ADMIN', 'MANAGER', 'SALES_EXECUTIVE']));

/**
 * @route GET /api/v1/dashboard/status
 * @desc Get counts of leads grouped by status (own leads for Sales Executives)
 */
router.get('/status', dashboardController.getLeadsByStatus);

/**
 * @route GET /api/v1/dashboard/owner
 * @desc Get counts of leads grouped by owner
 * @access Private (ADMIN, MANAGER)
 */
router.get('/owner', authorize(['ADMIN', 'MANAGER']), dashboardController.getLeadsByOwner);

export default router;
