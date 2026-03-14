const Product = require('../models/Product');

// Get all products
exports.getAllProducts = async (req, res) => {
  try {
    const { category, search, page = 1, limit = 20 } = req.query;
    
    if (page) {
      const result = await Product.getPaginated(
        parseInt(page),
        parseInt(limit),
        category,
        search
      );
      return res.json({
        success: true,
        data: result
      });
    }
    
    const products = category 
      ? await Product.getByCategory(category)
      : await Product.getAll();
    
    if (search) {
      const searched = await Product.search(search);
      return res.json({
        success: true,
        data: searched
      });
    }
    
    res.json({
      success: true,
      data: products
    });
  } catch (error) {
    console.error('Get products error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching products'
    });
  }
};

// Get product by ID
exports.getProductById = async (req, res) => {
  try {
    const { productId } = req.params;
    const product = await Product.findById(productId);
    
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }
    
    res.json({
      success: true,
      data: product
    });
  } catch (error) {
    console.error('Get product error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching product'
    });
  }
};

// Get product by barcode
exports.getProductByBarcode = async (req, res) => {
  try {
    const { barcode } = req.params;
    const product = await Product.findByBarcode(barcode);
    
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }
    
    res.json({
      success: true,
      data: product
    });
  } catch (error) {
    console.error('Get product by barcode error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching product'
    });
  }
};

// Create product
exports.createProduct = async (req, res) => {
  try {
    const { product_name, category, price, quantity, barcode, supplier, description } = req.body;
    
    if (!product_name || !category || !price) {
      return res.status(400).json({
        success: false,
        message: 'Product name, category, and price are required'
      });
    }
    
    const productId = await Product.create({
      product_name,
      category,
      price: parseFloat(price),
      quantity: parseInt(quantity) || 0,
      barcode,
      supplier,
      description
    });
    
    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: { productId }
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({
        success: false,
        message: 'Product with this barcode already exists'
      });
    }
    console.error('Create product error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating product'
    });
  }
};

// Update product
exports.updateProduct = async (req, res) => {
  try {
    const { productId } = req.params;
    const { product_name, category, price, barcode, supplier, description } = req.body;
    
    const existingProduct = await Product.findById(productId);
    if (!existingProduct) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }
    
    await Product.update(productId, {
      product_name: product_name || existingProduct.product_name,
      category: category || existingProduct.category,
      price: price ? parseFloat(price) : existingProduct.price,
      barcode: barcode || existingProduct.barcode,
      supplier: supplier || existingProduct.supplier,
      description: description || existingProduct.description
    });
    
    res.json({
      success: true,
      message: 'Product updated successfully'
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({
        success: false,
        message: 'Product with this barcode already exists'
      });
    }
    console.error('Update product error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating product'
    });
  }
};

// Delete product
exports.deleteProduct = async (req, res) => {
  try {
    const { productId } = req.params;
    
    const existingProduct = await Product.findById(productId);
    if (!existingProduct) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }
    
    await Product.delete(productId);
    
    res.json({
      success: true,
      message: 'Product deleted successfully'
    });
  } catch (error) {
    console.error('Delete product error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting product'
    });
  }
};

// Get categories
exports.getCategories = async (req, res) => {
  try {
    const categories = await Product.getCategories();
    res.json({
      success: true,
      data: categories
    });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching categories'
    });
  }
};

// Get low stock products
exports.getLowStock = async (req, res) => {
  try {
    const { threshold = 10 } = req.query;
    const products = await Product.getLowStock(parseInt(threshold));
    res.json({
      success: true,
      data: products
    });
  } catch (error) {
    console.error('Get low stock error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching low stock products'
    });
  }
};
