const express = require('express');
const { body, validationResult } = require('express-validator');
const Stock = require('../models/Stock');
const StockTransaction = require('../models/StockTransaction');
const Product = require('../models/Product');
const Supplier = require('../models/Supplier');
const { auth, authorize } = require('../middleware/auth');

const router = express.Router();

// Get all stock levels
router.get('/', auth, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || '';
    const lowStock = req.query.lowStock === 'true';
    const skip = (page - 1) * limit;

    let query = {};
    
    if (search) {
      const products = await Product.find({
        $or: [
          { name: { $regex: search, $options: 'i' } },
          { sku: { $regex: search, $options: 'i' } }
        ],
        isActive: true
      }).select('_id');
      
      query.product = { $in: products.map(p => p._id) };
    }

    const stocks = await Stock.find(query)
      .populate({
        path: 'product',
        select: 'name sku category minStockLevel maxStockLevel unit',
        match: { isActive: true }
      })
      .sort({ lastUpdated: -1 })
      .skip(skip)
      .limit(limit);

    // Filter out stocks with inactive products and apply low stock filter
    let filteredStocks = stocks.filter(stock => stock.product);
    
    if (lowStock) {
      filteredStocks = filteredStocks.filter(stock => 
        stock.currentStock <= stock.product.minStockLevel
      );
    }

    const total = await Stock.countDocuments(query);

    res.json({
      stocks: filteredStocks,
      pagination: {
        current: page,
        pages: Math.ceil(total / limit),
        total
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get stock for specific product
router.get('/product/:productId', auth, async (req, res) => {
  try {
    const stock = await Stock.findOne({ product: req.params.productId })
      .populate('product', 'name sku category minStockLevel maxStockLevel unit');

    if (!stock) {
      return res.status(404).json({ message: 'Stock not found for this product' });
    }

    res.json(stock);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Update stock (add/remove stock)
router.post('/adjust', [
  auth,
  authorize('admin', 'manager', 'employee'),
  body('productId').isMongoId().withMessage('Valid product ID is required'),
  body('type').isIn(['in', 'out', 'adjustment']).withMessage('Invalid transaction type'),
  body('quantity').isInt({ min: 1 }).withMessage('Quantity must be a positive integer'),
  body('reason').trim().notEmpty().withMessage('Reason is required'),
  body('reference').optional().trim(),
  body('notes').optional().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { productId, type, quantity, reason, reference, notes } = req.body;

    // Get current stock
    let stock = await Stock.findOne({ product: productId });
    if (!stock) {
      // Create new stock entry if it doesn't exist
      stock = new Stock({ product: productId, currentStock: 0 });
    }

    const stockBefore = stock.currentStock;
    let stockAfter;

    // Calculate new stock level
    if (type === 'in') {
      stockAfter = stockBefore + quantity;
    } else if (type === 'out') {
      if (stockBefore < quantity) {
        return res.status(400).json({ message: 'Insufficient stock' });
      }
      stockAfter = stockBefore - quantity;
    } else if (type === 'adjustment') {
      stockAfter = quantity;
    }

    // Update stock
    stock.currentStock = stockAfter;
    stock.lastUpdated = new Date();
    await stock.save();

    // Create transaction record
    const transaction = new StockTransaction({
      product: productId,
      type,
      quantity,
      reason,
      reference,
      user: req.user._id,
      notes,
      stockBefore,
      stockAfter
    });
    await transaction.save();

    // Populate the updated stock with product info
    await stock.populate('product', 'name sku category minStockLevel maxStockLevel unit');

    res.json({
      stock,
      transaction,
      message: 'Stock updated successfully'
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get stock transactions for a product
router.get('/transactions/:productId', auth, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const transactions = await StockTransaction.find({ product: req.params.productId })
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await StockTransaction.countDocuments({ product: req.params.productId });

    res.json({
      transactions,
      pagination: {
        current: page,
        pages: Math.ceil(total / limit),
        total
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get low stock alerts
router.get('/alerts/low-stock', auth, async (req, res) => {
  try {
    const stocks = await Stock.find()
      .populate({
        path: 'product',
        select: 'name sku category minStockLevel unit',
        match: { isActive: true }
      });

    const lowStockItems = stocks
      .filter(stock => stock.product && stock.currentStock <= stock.product.minStockLevel)
      .map(stock => ({
        product: stock.product,
        currentStock: stock.currentStock,
        minStockLevel: stock.product.minStockLevel,
        unit: stock.product.unit,
        alertLevel: stock.currentStock === 0 ? 'critical' : 'warning'
      }));

    res.json({
      alerts: lowStockItems,
      count: lowStockItems.length
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get stock dashboard data
router.get('/dashboard/summary', auth, async (req, res) => {
  try {
    const totalProducts = await Product.countDocuments({ isActive: true });
    const activeSuppliers = await Supplier.countDocuments({ isActive: true });
    const totalStockValue = await Stock.aggregate([
      {
        $lookup: {
          from: 'products',
          localField: 'product',
          foreignField: '_id',
          as: 'product'
        }
      },
      {
        $unwind: '$product'
      },
      {
        $match: { 'product.isActive': true }
      },
      {
        $group: {
          _id: null,
          totalValue: { $sum: { $multiply: ['$currentStock', '$product.cost'] } }
        }
      }
    ]);

    const lowStockCount = await Stock.aggregate([
      {
        $lookup: {
          from: 'products',
          localField: 'product',
          foreignField: '_id',
          as: 'product'
        }
      },
      {
        $unwind: '$product'
      },
      {
        $match: { 
          'product.isActive': true,
          $expr: { $lte: ['$currentStock', '$product.minStockLevel'] }
        }
      },
      {
        $count: 'count'
      }
    ]);

    const recentTransactions = await StockTransaction.find()
      .populate('product', 'name sku')
      .populate('user', 'name')
      .sort({ createdAt: -1 })
      .limit(5);

    res.json({
      totalProducts,
      totalStockValue: totalStockValue[0]?.totalValue || 0,
      lowStockCount: lowStockCount[0]?.count || 0,
      activeSuppliers,
      recentTransactions
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
