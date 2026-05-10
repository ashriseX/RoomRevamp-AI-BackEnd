require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose  = require('mongoose');
const User      = require('../models/User');
const Furniture = require('../models/Furniture');
const connectDB = require('../config/db');

// ─── Seed users ───────────────────────────────────────────────────────────────
const users = [
  {
    fullName:         'Admin User',
    email:            'admin@roomrevamp.com',
    password:         'Admin@12345',
    role:             'admin',
    stylePreferences: ['modern', 'minimalist'],
    currency:         'USD',
  },
  {
    fullName:         'Mustafa',
    email:            'mustafa@roomrevamp.com',
    password:         'Mustafa@12345',
    role:             'homeowner',
    stylePreferences: ['modern'],
    currency:         'USD',
  },
  {
    fullName:         'Abdul Saboor',
    email:            'saboor@roomrevamp.com',
    password:         'User@12345',
    role:             'homeowner',
    stylePreferences: ['scandinavian', 'bohemian'],
    currency:         'PKR',
  },
  {
    fullName:         'Sara Ahmed',
    email:            'sara@roomrevamp.com',
    password:         'User@12345',
    role:             'designer',
    stylePreferences: ['industrial', 'classic'],
    currency:         'USD',
  },
];

// ─── Seed furniture ───────────────────────────────────────────────────────────
const furnitureItems = [
  {
    name:        'Oslo Sectional Sofa',
    description: 'A spacious L-shaped sectional with deep-seated cushions and clean Scandinavian lines. Perfect for large living rooms.',
    category:    'sofa',
    style:       'scandinavian',
    brand:       'IKEA',
    price:       1299,
    currency:    'USD',
    imageUrl:    '/uploads/furniture/sample_sofa_1.jpg',
    galleryImages: [],
    dimensions:  { width: 280, depth: 160, height: 85, unit: 'cm' },
    material:    'Linen fabric, solid wood legs',
    colorVariants: [
      { name: 'Light Grey', hex: '#C0C0C0' },
      { name: 'Beige',      hex: '#F5F5DC' },
      { name: 'Charcoal',   hex: '#36454F' },
    ],
    tags:        ['sofa', 'sectional', 'living room', 'large', 'scandinavian'],
    vendorLink:  'https://www.ikea.com',
    inStock:     true,
    isFeatured:  true,
    rating:      4.7,
    reviewCount: 238,
  },
  {
    name:        'Accent Barrel Chair',
    description: 'A bold barrel chair with velvet upholstery and brass legs. Adds an instant focal point to any room.',
    category:    'chair',
    style:       'modern',
    brand:       'CB2',
    price:       599,
    currency:    'USD',
    imageUrl:    '/uploads/furniture/sample_chair_1.jpg',
    galleryImages: [],
    dimensions:  { width: 82, depth: 84, height: 78, unit: 'cm' },
    material:    'Velvet, brass-finish metal',
    colorVariants: [
      { name: 'Emerald Green', hex: '#50C878' },
      { name: 'Dusty Pink',    hex: '#DCAE96' },
      { name: 'Navy Blue',     hex: '#1B2A4A' },
    ],
    tags:        ['chair', 'accent', 'velvet', 'living room', 'modern'],
    vendorLink:  'https://www.cb2.com',
    inStock:     true,
    isFeatured:  true,
    rating:      4.5,
    reviewCount: 127,
  },
  {
    name:        'Herringbone Coffee Table',
    description: 'Solid walnut top with herringbone inlay pattern and black hairpin legs.',
    category:    'table',
    style:       'industrial',
    brand:       'Article',
    price:       449,
    currency:    'USD',
    imageUrl:    '/uploads/furniture/sample_table_1.jpg',
    galleryImages: [],
    dimensions:  { width: 120, depth: 60, height: 45, unit: 'cm' },
    material:    'Walnut veneer, black steel legs',
    colorVariants: [
      { name: 'Walnut', hex: '#773F1A' },
    ],
    tags:        ['coffee table', 'walnut', 'industrial', 'living room', 'table'],
    vendorLink:  'https://www.article.com',
    inStock:     true,
    isFeatured:  false,
    rating:      4.6,
    reviewCount: 89,
  },
  {
    name:        'King Platform Bed',
    description: 'Low-profile platform bed with a padded upholstered headboard.',
    category:    'bed',
    style:       'minimalist',
    brand:       'West Elm',
    price:       1899,
    currency:    'USD',
    imageUrl:    '/uploads/furniture/sample_bed_1.jpg',
    galleryImages: [],
    dimensions:  { width: 213, depth: 230, height: 110, unit: 'cm' },
    material:    'Performance velvet, engineered wood',
    colorVariants: [
      { name: 'Ivory',      hex: '#FFFFF0' },
      { name: 'Slate Grey', hex: '#708090' },
    ],
    tags:        ['bed', 'king', 'bedroom', 'platform', 'minimalist'],
    vendorLink:  'https://www.westelm.com',
    inStock:     true,
    isFeatured:  true,
    rating:      4.8,
    reviewCount: 315,
  },
  {
    name:        'Woven Jute Area Rug 8x10',
    description: 'Handwoven natural jute rug with a braid pattern.',
    category:    'rug',
    style:       'bohemian',
    brand:       'Pottery Barn',
    price:       329,
    currency:    'USD',
    imageUrl:    '/uploads/furniture/sample_rug_1.jpg',
    galleryImages: [],
    dimensions:  { width: 243, depth: 304, height: 1, unit: 'cm' },
    material:    '100% Natural Jute',
    colorVariants: [
      { name: 'Natural', hex: '#D2B48C' },
    ],
    tags:        ['rug', 'jute', 'bohemian', 'area rug', 'natural'],
    vendorLink:  'https://www.potterybarn.com',
    inStock:     true,
    isFeatured:  false,
    rating:      4.3,
    reviewCount: 201,
  },
  {
    name:        'Industrial Pipe Shelving Unit',
    description: 'Solid pine wood shelves on black steel pipe brackets.',
    category:    'shelf',
    style:       'industrial',
    brand:       'Rustic & Co.',
    price:       249,
    currency:    'USD',
    imageUrl:    '/uploads/furniture/sample_shelf_1.jpg',
    galleryImages: [],
    dimensions:  { width: 150, depth: 30, height: 180, unit: 'cm' },
    material:    'Solid pine, black powder-coated steel',
    colorVariants: [
      { name: 'Pine Natural', hex: '#FFE4B5' },
      { name: 'Pine Dark',    hex: '#8B4513' },
    ],
    tags:        ['shelf', 'industrial', 'storage', 'office', 'pipe'],
    vendorLink:  'https://www.rusticandco.com',
    inStock:     true,
    isFeatured:  false,
    rating:      4.4,
    reviewCount: 74,
  },
  {
    name:        'Arc Floor Lamp',
    description: 'Brushed brass arc floor lamp with a white linen shade.',
    category:    'lamp',
    style:       'contemporary',
    brand:       'Rejuvenation',
    price:       199,
    currency:    'USD',
    imageUrl:    '/uploads/furniture/sample_lamp_1.jpg',
    galleryImages: [],
    dimensions:  { width: 40, depth: 40, height: 185, unit: 'cm' },
    material:    'Brushed brass, linen shade',
    colorVariants: [
      { name: 'Brushed Brass', hex: '#B5A642' },
      { name: 'Matte Black',   hex: '#28282B' },
    ],
    tags:        ['lamp', 'floor lamp', 'arc', 'brass', 'lighting'],
    vendorLink:  'https://www.rejuvenation.com',
    inStock:     true,
    isFeatured:  true,
    rating:      4.6,
    reviewCount: 153,
  },
  {
    name:        'Mid-Century Walnut Wardrobe',
    description: 'Solid walnut wardrobe with soft-close hinges and brass pulls.',
    category:    'wardrobe',
    style:       'classic',
    brand:       'Design Within Reach',
    price:       2199,
    currency:    'USD',
    imageUrl:    '/uploads/furniture/sample_wardrobe_1.jpg',
    galleryImages: [],
    dimensions:  { width: 160, depth: 60, height: 220, unit: 'cm' },
    material:    'Solid walnut, brass hardware',
    colorVariants: [
      { name: 'Dark Walnut', hex: '#5C3317' },
    ],
    tags:        ['wardrobe', 'walnut', 'bedroom', 'storage', 'mid-century'],
    vendorLink:  'https://www.dwr.com',
    inStock:     false,
    isFeatured:  false,
    rating:      4.9,
    reviewCount: 41,
  },
];

// ─── Run seed ─────────────────────────────────────────────────────────────────
const seedDatabase = async () => {
  try {
    await connectDB();
    console.log('🌱  Seeding database...\n');

    await Promise.all([User.deleteMany(), Furniture.deleteMany()]);
    console.log('🗑️   Cleared: Users, Furniture');

    // Password hashing handled by pre-save hook in User model
    const createdUsers = await User.create(users);
    console.log(`✅  Seeded ${createdUsers.length} users:`);
    createdUsers.forEach((u) => console.log(`    - ${u.email}  [${u.role}]`));

    const admin = createdUsers.find((u) => u.role === 'admin');
    const furnitureWithOwner = furnitureItems.map((f) => ({ ...f, addedBy: admin._id }));
    const createdFurniture = await Furniture.insertMany(furnitureWithOwner);
    console.log(`\n✅  Seeded ${createdFurniture.length} furniture items.`);

    console.log('\n🎉  Database seeded successfully!\n');
    console.log('Test Credentials:');
    console.log('  Admin:    admin@roomrevamp.com    /  Admin@12345');
    console.log('  Mustafa:  mustafa@roomrevamp.com  /  Mustafa@12345');
    console.log('  User:     saboor@roomrevamp.com   /  User@12345');
    console.log('  Designer: sara@roomrevamp.com     /  User@12345\n');

    process.exit(0);
  } catch (err) {
    console.error('❌  Seed failed:', err.message);
    process.exit(1);
  }
};

seedDatabase();
