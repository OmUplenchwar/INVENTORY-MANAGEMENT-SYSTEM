const mongoose = require('mongoose');

const stockSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: [true, 'Product is required']
  },
  currentStock: {
    type: Number,
    required: [true, 'Current stock is required'],
    min: 0,
    default: 0
  },
  reservedStock: {
    type: Number,
    default: 0,
    min: 0
  },
  availableStock: {
    type: Number,
    default: 0,
    min: 0
  },
  lastUpdated: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Calculate available stock before saving
stockSchema.pre('save', function(next) {
  this.availableStock = this.currentStock - this.reservedStock;
  next();
});

// Index for better performance
stockSchema.index({ product: 1 });

module.exports = mongoose.model('Stock', stockSchema);
