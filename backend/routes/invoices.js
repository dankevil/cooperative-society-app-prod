const express = require('express');
const { body, validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');

const { createResponse, asyncHandler, ApiError } = require('../middleware/errorMiddleware');
const { managerOrAdmin } = require('../middleware/authMiddleware');
const logger = require('../utils/logger');
const Invoice = require('../models/Invoice');
const Member = require('../models/Member');

const router = express.Router();

// @route   GET /api/v1/invoices
// @desc    Get all invoices
// @access  Private (Admin/Manager)
router.get('/', managerOrAdmin, asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, status, member_id, dateFrom, dateTo } = req.query;

  try {
    // Build MongoDB query filters
    const query = {};
    if (status && status !== 'all') {
      query.status = status;
    }
    if (member_id) {
      query.member_id = member_id;
    }
    if (dateFrom || dateTo) {
      query.invoice_date = {};
      if (dateFrom) {
        query.invoice_date.$gte = new Date(dateFrom);
      }
      if (dateTo) {
        query.invoice_date.$lte = new Date(dateTo);
      }
    }

    // Build sort object
    const sort = { invoice_date: -1, createdAt: -1 };

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Get invoices with aggregation to include member data
    const invoices = await Invoice.aggregate([
      { $match: query },
      {
        $lookup: {
          from: 'members',
          localField: 'member_id',
          foreignField: '_id',
          as: 'member',
          pipeline: [
            {
              $project: {
                customer_name: 1,
                account_number: 1,
                phone: 1
              }
            }
          ]
        }
      },
      {
        $addFields: {
          customer_name: { $arrayElemAt: ['$member.customer_name', 0] },
          account_number: { $arrayElemAt: ['$member.account_number', 0] },
          phone: { $arrayElemAt: ['$member.phone', 0] }
        }
      },
      {
        $project: {
          member: 0
        }
      },
      { $sort: sort },
      { $skip: skip },
      { $limit: parseInt(limit) }
    ]);

    // Get total count for pagination
    const totalCount = await Invoice.countDocuments(query);

    // Format response data
    const formattedData = invoices.map(invoice => ({
      id: invoice._id,
      invoice_number: invoice.invoice_number,
      member_id: invoice.member_id,
      customer_name: invoice.customer_name,
      account_number: invoice.account_number,
      phone: invoice.phone,
      invoice_date: invoice.invoice_date,
      due_date: invoice.due_date,
      amount: invoice.amount,
      status: invoice.status,
      items: invoice.items,
      created_at: invoice.createdAt
    }));

    // Calculate pagination info
    const totalPages = Math.ceil(totalCount / limit);
    const pagination = {
      page: parseInt(page),
      limit: parseInt(limit),
      total: totalCount,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1
    };

    logger.info(`Invoices list requested by user ${req.user.id}`);

    res.json(createResponse.success(formattedData, 'Invoices retrieved successfully', pagination));
  } catch (error) {
    logger.error('Error fetching invoices:', error);
    res.status(500).json(createResponse.error('Failed to retrieve invoices'));
  }
}));

// @route   POST /api/v1/invoices
// @desc    Create new invoice
// @access  Private (Admin/Manager)
router.post('/', managerOrAdmin, [
  body('member_id').notEmpty().withMessage('Member ID is required'),
  body('amount').isNumeric().withMessage('Amount must be a number'),
  body('items').isArray().withMessage('Items must be an array'),
  body('due_date').optional().isISO8601().withMessage('Invalid due date format')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: errors.array(),
      timestamp: new Date().toISOString()
    });
  }

  const {
    member_id,
    amount,
    items,
    due_date,
    invoice_date = new Date().toISOString().split('T')[0]
  } = req.body;

  // Verify member exists
  const member = await Member.findById(member_id);
  if (!member) {
    throw new ApiError('Member not found', 404, 'MEMBER_NOT_FOUND');
  }

  const invoiceId = uuidv4();
  const invoiceNumber = `INV-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;

  const invoice = new Invoice({
    _id: invoiceId,
    invoice_number: invoiceNumber,
    member_id: member_id,
    invoice_date: new Date(invoice_date),
    due_date: due_date ? new Date(due_date) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
    amount: parseFloat(amount),
    status: 'draft',
    items: items,
    created_by: req.user.id
  });

  await invoice.save();

  logger.info(`Invoice created: ${invoiceNumber} for member ${member.customer_name}`, {
    userId: req.user.id,
    invoiceId,
    memberId: member_id,
    amount
  });

  res.status(201).json(createResponse.success(
    { invoiceId, invoiceNumber },
    'Invoice created successfully'
  ));
}));

// @route   PUT /api/v1/invoices/:id/status
// @desc    Update invoice status
// @access  Private (Admin/Manager)
router.put('/:id/status', managerOrAdmin, [
  body('status').isIn(['draft', 'sent', 'paid', 'overdue']).withMessage('Invalid status')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: errors.array(),
      timestamp: new Date().toISOString()
    });
  }

  const { id } = req.params;
  const { status } = req.body;

  const invoice = await Invoice.findById(id);
  if (!invoice) {
    throw new ApiError('Invoice not found', 404, 'INVOICE_NOT_FOUND');
  }

  invoice.status = status;
  invoice.updated_at = new Date();
  await invoice.save();

  logger.info(`Invoice status updated: ${invoice.invoice_number} to ${status}`, {
    userId: req.user.id,
    invoiceId: id,
    status
  });

  res.json(createResponse.success(
    { invoiceId: id, status },
    'Invoice status updated successfully'
  ));
}));

// @route   GET /api/v1/invoices/member/:member_id
// @desc    Get invoices for a specific member
// @access  Private (Admin/Manager)
router.get('/member/:member_id', managerOrAdmin, asyncHandler(async (req, res) => {
  const { member_id } = req.params;
  const { year } = req.query;

  // Verify member exists
  const member = await Member.findById(member_id);
  if (!member) {
    throw new ApiError('Member not found', 404, 'MEMBER_NOT_FOUND');
  }

  // Build query
  const query = { member_id: member_id };
  if (year) {
    query.invoice_date = {
      $gte: new Date(`${year}-01-01`),
      $lte: new Date(`${year}-12-31`)
    };
  }

  const invoices = await Invoice.find(query)
    .sort({ invoice_date: -1 })
    .limit(50);

  // Format response data
  const formattedData = invoices.map(invoice => ({
    id: invoice._id,
    invoice_number: invoice.invoice_number,
    invoice_date: invoice.invoice_date,
    due_date: invoice.due_date,
    amount: invoice.amount,
    status: invoice.status,
    items: invoice.items,
    created_at: invoice.createdAt
  }));

  // Calculate summary
  const summary = {
    total_invoices: formattedData.length,
    total_amount: formattedData.reduce((sum, inv) => sum + inv.amount, 0),
    paid_amount: formattedData.filter(inv => inv.status === 'paid').reduce((sum, inv) => sum + inv.amount, 0),
    pending_amount: formattedData.filter(inv => ['draft', 'sent', 'overdue'].includes(inv.status)).reduce((sum, inv) => sum + inv.amount, 0),
    paid_count: formattedData.filter(inv => inv.status === 'paid').length,
    pending_count: formattedData.filter(inv => ['draft', 'sent', 'overdue'].includes(inv.status)).length
  };

  res.json(createResponse.success({
    member: {
      id: member_id,
      customer_name: member.customer_name,
      account_number: member.account_number
    },
    invoices: formattedData,
    summary
  }, 'Member invoices retrieved successfully'));
}));

// @route   GET /api/v1/invoices/months
// @desc    Get available invoice months
// @access  Private (Manager/Admin)
router.get('/months', managerOrAdmin, asyncHandler(async (req, res) => {
  try {
    // Get distinct months and years from invoices
    const months = await Invoice.aggregate([
      {
        $group: {
          _id: {
            year: '$invoice_year',
            month: '$invoice_month'
          }
        }
      },
      {
        $sort: {
          '_id.year': -1,
          '_id.month': -1
        }
      }
    ]);

    // Format months in JavaScript (more compatible than MongoDB $padLeft)
    const monthList = months
      .filter(item => item._id && item._id.year && item._id.month)
      .map(item => {
        const year = item._id.year;
        const month = String(item._id.month).padStart(2, '0');
        return `${year}-${month}`;
      });

    // If no invoices exist, return last 12 months as fallback
    if (monthList.length === 0) {
      const fallbackMonths = [];
      const currentDate = new Date();
      for (let i = 0; i < 12; i++) {
        const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
        const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        fallbackMonths.push(month);
      }
      return res.json(createResponse.success(fallbackMonths, 'Invoice months retrieved successfully'));
    }

    res.json(createResponse.success(monthList, 'Invoice months retrieved successfully'));
  } catch (error) {
    logger.error('Error fetching invoice months:', error);
    res.status(500).json(createResponse.error('Failed to retrieve invoice months', error.message));
  }
}));

// @route   POST /api/v1/invoices/send
// @desc    Send invoices via email/SMS/WhatsApp
// @access  Private (Admin/Manager)
router.post('/send', managerOrAdmin, [
  body('invoice_ids').isArray().withMessage('Invoice IDs must be an array'),
  body('methods').isObject().withMessage('Methods must be an object'),
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: errors.array(),
      timestamp: new Date().toISOString()
    });
  }

  const { invoice_ids, methods } = req.body;
  const { email, sms, whatsapp } = methods;

  try {
    // Verify all invoices exist
    const invoices = await Invoice.find({ _id: { $in: invoice_ids } })
      .populate('member_id', 'customer_name phone email');

    if (invoices.length !== invoice_ids.length) {
      throw new ApiError('One or more invoices not found', 404, 'INVOICES_NOT_FOUND');
    }

    // Update invoice status to 'sent' for each invoice
    const updatePromises = invoices.map(invoice => {
      if (invoice.status === 'draft') {
        invoice.status = 'sent';
        return invoice.save();
      }
      return Promise.resolve(invoice);
    });

    await Promise.all(updatePromises);

    // In a real implementation, this would:
    // - Queue email sending jobs if email is true
    // - Queue SMS sending jobs if sms is true
    // - Queue WhatsApp sending jobs if whatsapp is true
    // For now, we'll just log the action and return success

    const sendMethods = [];
    if (email) sendMethods.push('email');
    if (sms) sendMethods.push('SMS');
    if (whatsapp) sendMethods.push('WhatsApp');

    logger.info(`Invoices queued for sending via ${sendMethods.join(', ')}`, {
      userId: req.user.id,
      invoiceIds: invoice_ids,
      methods: sendMethods,
      count: invoices.length
    });

    res.json(createResponse.success(
      { 
        sent_count: invoices.length,
        methods: sendMethods,
        invoice_ids
      },
      `${invoices.length} invoice(s) queued for sending via ${sendMethods.join(', ')}`
    ));
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    logger.error('Error sending invoices:', error);
    res.status(500).json(createResponse.error('Failed to send invoices'));
  }
}));

// @route   POST /api/v1/invoices/bulk-generate
// @desc    Generate bulk invoices for members
// @access  Private (Admin/Manager)
router.post('/bulk-generate', managerOrAdmin, [
  body('member_ids').isArray().withMessage('Member IDs must be an array'),
  body('invoice_type').notEmpty().withMessage('Invoice type is required'),
  body('amount').optional().isNumeric().withMessage('Amount must be a number'),
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: errors.array(),
      timestamp: new Date().toISOString()
    });
  }

  const { member_ids, invoice_type, amount, items } = req.body;

  try {
    // Verify all members exist
    const members = await Member.find({ _id: { $in: member_ids } });

    if (members.length !== member_ids.length) {
      throw new ApiError('One or more members not found', 404, 'MEMBERS_NOT_FOUND');
    }

    // Generate invoices for each member
    const invoicePromises = members.map(async (member) => {
      const invoiceId = uuidv4();
      const invoiceNumber = `INV-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;

      const invoice = new Invoice({
        _id: invoiceId,
        invoice_number: invoiceNumber,
        member_id: member._id,
        invoice_date: new Date(),
        due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
        amount: amount || 0,
        status: 'draft',
        items: items || [{ description: invoice_type, amount: amount || 0 }],
        created_by: req.user.id
      });

      await invoice.save();
      return {
        invoiceId,
        invoiceNumber,
        memberId: member._id,
        memberName: member.customer_name
      };
    });

    const generatedInvoices = await Promise.all(invoicePromises);

    logger.info(`Bulk invoices generated for ${members.length} members`, {
      userId: req.user.id,
      invoiceType: invoice_type,
      count: generatedInvoices.length
    });

    res.status(201).json(createResponse.success(
      { 
        generated_count: generatedInvoices.length,
        invoices: generatedInvoices
      },
      `${generatedInvoices.length} invoice(s) generated successfully`
    ));
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    logger.error('Error generating bulk invoices:', error);
    res.status(500).json(createResponse.error('Failed to generate bulk invoices'));
  }
}));

module.exports = router;
