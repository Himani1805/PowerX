import prisma from '../utils/prisma.js';
import AppError from '../utils/AppError.js';
import { sendLeadStatusUpdateEmail } from '../services/email.service.js'; // Email Service Import
import { isDemoAccount } from '../../prisma/seedData.js';

const LEAD_STATUSES = ['NEW', 'CONTACTED', 'QUALIFIED', 'LOST', 'WON'];

const parseId = (value) => {
    const id = Number(value);
    if (!Number.isInteger(id) || id < 1 || id > 2147483647) {
        throw new AppError('Invalid lead ID format.', 400);
    }
    return id;
};

// Utility function to determine Prisma filtering based on role
const getLeadFiltering = (user) => {
    if (user.role === 'ADMIN' || user.role === 'MANAGER') {
        return {}; // Admins/Managers see all leads
    }
    // Sales Executives only see leads they own
    return { ownerId: user.id };
};

/**
 * @desc Create a new lead
 * @route POST /api/v1/leads
 * @access Private (All Sales Roles)
 */
export const createLead = async (req, res, next) => {
    try {
        const { firstName, lastName, email, phone, organization } = req.body;
        const ownerId = req.user.id; // Set owner to the authenticated user

        // Basic validation
        if (!firstName || !lastName || !email) {
            return next(new AppError('Please provide first name, last name, and email for the lead.', 400));
        }

        const newLead = await prisma.lead.create({
            data: {
                firstName,
                lastName,
                email,
                phone,
                organization,
                status: 'NEW', // Default status
                ownerId,
            },
            include: { owner: { select: { name: true, role: true } } },
        });

        res.status(201).json({
            status: 'success',
            data: newLead,
        });
    } catch (error) {
        // Handle unique constraint error (e.g., email already exists)
        if (error.code === 'P2002') {
            return next(new AppError('A lead with this email already exists.', 400));
        }
        next(error);
    }
};

/**
 * @desc Get all leads (with role-based filtering)
 * @route GET /api/v1/leads
 * @access Private (All Roles)
 */
export const getLeads = async (req, res, next) => {
    try {
        const filter = getLeadFiltering(req.user);
        const { search, status, page = 1, limit = 10, sort = 'desc' } = req.query;

        // 1. Search Filter
        if (search) {
            filter.OR = [
                { firstName: { contains: search, mode: 'insensitive' } },
                { lastName: { contains: search, mode: 'insensitive' } },
                { email: { contains: search, mode: 'insensitive' } },
                { organization: { contains: search, mode: 'insensitive' } },
                { phone: { contains: search, mode: 'insensitive' } },
            ];
        }

        // 2. Status Filter
        if (status && status !== 'ALL') {
            if (!LEAD_STATUSES.includes(status)) {
                return next(new AppError('Invalid lead status.', 400));
            }
            filter.status = status;
        }

        // 3. Pagination
        const pageNum = Math.max(parseInt(page) || 1, 1);
        const limitNum = Math.min(Math.max(parseInt(limit) || 10, 1), 1000);
        const skip = (pageNum - 1) * limitNum;

        // 4. Execute Query
        const leads = await prisma.lead.findMany({
            where: filter,
            include: {
                owner: { select: { name: true, role: true } }
            },
            orderBy: { createdAt: sort === 'asc' ? 'asc' : 'desc' },
            skip: skip,
            take: limitNum,
        });
        const isLastPage = leads.length < limitNum && (pageNum === 1 || leads.length > 0);
        const total = isLastPage ? skip + leads.length : await prisma.lead.count({ where: filter });

        res.status(200).json({
            status: 'success',
            results: leads.length,
            pagination: {
                total,
                page: pageNum,
                limit: limitNum,
                totalPages: Math.max(Math.ceil(total / limitNum), 1)
            },
            data: leads,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc Get a single lead
 * @route GET /api/v1/leads/:id
 * @access Private (All Roles)
 */
export const getLeadById = async (req, res, next) => {
    try {
        const id = parseId(req.params.id);
        const filter = getLeadFiltering(req.user);

        const lead = await prisma.lead.findFirst({
            where: { id, ...filter },
            include: {
                owner: { select: { name: true, role: true } }
            }
        });

        if (!lead) {
            return next(new AppError('Lead not found or you do not have permission to view it.', 404));
        }

        res.status(200).json({
            status: 'success',
            data: lead,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc Update a lead (and trigger email if status changes)
 * @route PUT /api/v1/leads/:id
 * @access Private (All Sales Roles)
 */
export const updateLead = async (req, res, next) => {
    try {
        const id = parseId(req.params.id);
        const userId = req.user.id;
        const { status } = req.body;

        if (status !== undefined && !LEAD_STATUSES.includes(status)) {
            return next(new AppError('Invalid lead status.', 400));
        }

        // 1. Get the current lead and check ownership/role for modification
        const oldLead = await prisma.lead.findUnique({ where: { id } });

        if (!oldLead) {
            return next(new AppError('Lead not found.', 404));
        }

        const isOwner = oldLead.ownerId === userId;
        const isManagerOrAdmin = req.user.role === 'ADMIN' || req.user.role === 'MANAGER';

        // Restriction: Only owner, manager, or admin can modify
        if (!isOwner && !isManagerOrAdmin) {
            return next(new AppError('You do not have permission to update this lead.', 403));
        }

        // Filter allowed fields
        const allowedUpdates = ['firstName', 'lastName', 'email', 'phone', 'organization', 'status'];
        const dataToUpdate = {};
        
        Object.keys(req.body).forEach(key => {
            if (allowedUpdates.includes(key)) {
                dataToUpdate[key] = req.body[key];
            }
        });

        if (Object.keys(dataToUpdate).length === 0) {
             return next(new AppError('No valid fields provided for update.', 400));
        }

        // 2. Perform the update
        const updatedLead = await prisma.lead.update({
            where: { id },
            data: dataToUpdate,
            include: { owner: { select: { name: true, role: true } } },
        });

        // 3. Check for Status Change and Trigger Email (NEW LOGIC)
        let activity = null;
        if (status && status !== oldLead.status) {
            // Fetch user name for the activity log and email
            const [user, owner] = await Promise.all([
                prisma.user.findUnique({ where: { id: userId }, select: { name: true } }),
                prisma.user.findUnique({ where: { id: updatedLead.ownerId }, select: { email: true } }),
            ]);
            const userName = user ? user.name : 'Unknown User';

            // 3a. Create Activity Log
            const activityContent = `Status changed from ${oldLead.status} to ${status} by ${userName}.`;
            const newActivity = await prisma.activity.create({
                data: {
                    leadId: id,
                    userId: userId,
                    type: 'STATUS_CHANGE',
                    content: activityContent
                },
                include: { user: { select: { name: true, email: true } } }
            });
            activity = newActivity;

            // 3b. Emit Socket Event
            if (global.io) {
                global.io.emit('lead_activity_update', {
                    type: 'STATUS_CHANGE',
                    notification: `Lead status updated to ${status} by ${userName}`,
                    data: newActivity
                });
            }

            // 3c. Notify the lead owner by email (non-blocking)
            if (owner && !isDemoAccount(owner.email)) sendLeadStatusUpdateEmail(
                owner.email,
                updatedLead.firstName,
                updatedLead.status,
                userName
            ).catch(err => {
                console.error("Email sending failed (non-blocking):", err.message);
                // Continue execution even if email fails
            });
        }

        res.status(200).json({
            status: 'success',
            data: updatedLead,
            activity,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc Delete a lead
 * @route DELETE /api/v1/leads/:id
 * @access Private (ADMIN, MANAGER only - checked in route)
 */
export const deleteLead = async (req, res, next) => {
    try {
        const id = parseId(req.params.id);

        // Delete the lead (a missing lead surfaces as a 404 via P2025)
        // Note: Related activities are automatically deleted due to onDelete: Cascade in schema
        await prisma.lead.delete({
            where: { id },
        });

        res.status(204).json({
            status: 'success',
            data: null,
        });
    } catch (error) {
        next(error);
    }
};