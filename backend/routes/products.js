const express = require('express');
const { body, validationResult } = require('express-validator');
const Product = require('../models/Product');
const Stock = require('../models/Stock');
const { auth, authorize } = require('../middleware/auth');

const router = express.Router();

// Get all products with pagination and search
router.get('/', auth, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || '';
    const category = req.query.category || '';
    const skip = (page - 1) * limit;

    let query = { isActive: true };
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { sku: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    if (category) {
      query.category = category;
    }

    const products = await Product.find(query)
      .populate('supplier', 'name contactPerson email phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Product.countDocuments(query);

    // Get stock information for each product
    const productsWithStock = await Promise.all(
      products.map(async (product) => {
        const stock = await Stock.findOne({ product: product._id });
        return {
          ...product.toObject(),
          stock: stock ? stock.currentStock : 0,
          availableStock: stock ? stock.availableStock : 0,
          reservedStock: stock ? stock.reservedStock : 0
        };
      })
    );

    res.json({
      products: productsWithStock,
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

// Get single product
router.get('/:id', auth, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('supplier', 'name contactPerson email phone address');

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const stock = await Stock.findOne({ product: product._id });

    res.json({
      ...product.toObject(),
      stock: stock ? stock.currentStock : 0,
      availableStock: stock ? stock.availableStock : 0,
      reservedStock: stock ? stock.reservedStock : 0
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create product
router.post('/', [
  auth,
  authorize('admin', 'manager', 'employee'),
  body('name').trim().notEmpty().withMessage('Product name is required'),
  body('sku').trim().notEmpty().withMessage('SKU is required'),
  body('category').trim().notEmpty().withMessage('Category is required'),
  body('price').isNumeric().withMessage('Price must be a number'),
  body('cost').isNumeric().withMessage('Cost must be a number'),
  body('supplier').isMongoId().withMessage('Valid supplier is required'),
  body('unit').isIn(['piece', 'kg', 'liter', 'box', 'pack', 'dozen']).withMessage('Invalid unit')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const product = new Product(req.body);
    await product.save();

    // Create initial stock entry
    const stock = new Stock({
      product: product._id,
      currentStock: 0
    });
    await stock.save();

    const populatedProduct = await Product.findById(product._id)
      .populate('supplier', 'name contactPerson email phone');

    res.status(201).json(populatedProduct);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'SKU already exists' });
    }
    res.status(500).json({ message: 'Server error' });
  }
});

// Update product
router.put('/:id', [
  auth,
  authorize('admin', 'manager', 'employee'),
  body('name').optional().trim().notEmpty().withMessage('Product name cannot be empty'),
  body('sku').optional().trim().notEmpty().withMessage('SKU cannot be empty'),
  body('price').optional().isNumeric().withMessage('Price must be a number'),
  body('cost').optional().isNumeric().withMessage('Cost must be a number'),
  body('unit').optional().isIn(['piece', 'kg', 'liter', 'box', 'pack', 'dozen']).withMessage('Invalid unit')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const product = await Product.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate('supplier', 'name contactPerson email phone');

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.json(product);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'SKU already exists' });
    }
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete product (soft delete)
router.delete('/:id', [auth, authorize('admin', 'manager', 'employee')], async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get product categories
router.get('/categories/list', auth, async (req, res) => {
  try {
    const categories = await Product.distinct('category', { isActive: true });
    res.json(categories);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
