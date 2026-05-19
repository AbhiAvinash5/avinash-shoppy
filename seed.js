require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('./models/Product');
const User = require('./models/User');

const products = [
  { name: 'Wireless Headphones', description: 'Premium sound, 30hr battery, noise cancellation.', price: 2999, category: 'Electronics', stock: 50, image: '🎧' },
  { name: 'Running Shoes', description: 'Lightweight, breathable, perfect grip.', price: 1499, category: 'Footwear', stock: 30, image: '👟' },
  { name: 'Leather Wallet', description: 'Genuine leather, RFID protected, slim design.', price: 799, category: 'Accessories', stock: 100, image: '👜' },
  { name: 'Smart Watch', description: 'Health tracking, notifications, 7-day battery.', price: 4999, category: 'Electronics', stock: 25, image: '⌚' },
  { name: 'Cotton T-Shirt', description: '100% cotton, comfortable fit, multiple colors.', price: 399, category: 'Clothing', stock: 200, image: '👕' },
  { name: 'Coffee Maker', description: 'Brew perfect coffee every morning, 1.5L capacity.', price: 1899, category: 'Kitchen', stock: 40, image: '☕' },
  { name: 'Sunglasses', description: 'UV400 protection, polarized lens, stylish frame.', price: 899, category: 'Accessories', stock: 60, image: '🕶️' },
  { name: 'Backpack', description: '30L capacity, laptop compartment, waterproof.', price: 1299, category: 'Bags', stock: 45, image: '🎒' }
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    await Product.deleteMany({});
    await Product.insertMany(products);
    console.log(`✅ Seeded ${products.length} products`);

    // Create admin user
    const existing = await User.findOne({ email: 'admin@shoppy.com' });
    if (!existing) {
      await User.create({ name: 'Admin', email: 'admin@shoppy.com', password: 'admin123', role: 'admin' });
      console.log('✅ Admin created: admin@shoppy.com / admin123');
    }

    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exit(1);
  }
}

seed();
