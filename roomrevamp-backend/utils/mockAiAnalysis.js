/**
 * mockAiAnalysis.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Returns deterministic, realistic analysis results derived from the image
 * file path (used as a stable seed). All values are fixed per image — no
 * re-running the same image gives a different result.
 *
 * In production, replace analyzeRoomImage() with a call to your real
 * CV/ML service endpoint.
 * ─────────────────────────────────────────────────────────────────────────────
 */

const fs   = require('fs');
const path = require('path');

// Fixed object catalogue — positions are realistic (not random)
const OBJECT_CATALOGUE = [
  { label: 'sofa',     confidence: 0.94, x: 15,  y: 55, w: 32, h: 22 },
  { label: 'door',     confidence: 0.97, x: 3,   y: 18, w: 10, h: 52 },
  { label: 'window',   confidence: 0.91, x: 60,  y: 8,  w: 26, h: 28 },
  { label: 'table',    confidence: 0.88, x: 40,  y: 62, w: 20, h: 14 },
  { label: 'chair',    confidence: 0.85, x: 70,  y: 58, w: 12, h: 18 },
  { label: 'wardrobe', confidence: 0.82, x: 80,  y: 10, w: 14, h: 55 },
  { label: 'lamp',     confidence: 0.79, x: 6,   y: 42, w: 6,  h: 20 },
  { label: 'rug',      confidence: 0.76, x: 20,  y: 65, w: 40, h: 22 },
];

const STYLES    = ['Modern minimalist', 'Scandinavian', 'Industrial', 'Bohemian', 'Classic'];
const LIGHTING  = ['good', 'medium', 'poor'];

// Recommendations keyed by detected style
const RECOMMENDATIONS = {
  'Modern minimalist': [
    'Declutter surfaces to emphasise clean lines.',
    'Add a statement floor lamp to improve ambience.',
    'Use a neutral rug to define the seating area.',
  ],
  'Scandinavian': [
    'Introduce natural wood accents for warmth.',
    'Add indoor plants to bring life to corners.',
    'Use light linen curtains to maximise natural light.',
  ],
  'Industrial': [
    'Expose brick or concrete where possible.',
    'Add metal-frame shelving for open storage.',
    'Use warm Edison-bulb lighting to soften the space.',
  ],
  'Bohemian': [
    'Layer rugs and textiles for a cozy feel.',
    'Mix vintage and handcrafted accessories.',
    'Add macramé wall art or hanging plants.',
  ],
  'Classic': [
    'Symmetry is key — balance furniture on both sides.',
    'Crown moulding and wainscoting add authentic detail.',
    'Opt for rich fabrics like velvet or brocade.',
  ],
};

/**
 * Simple numeric hash from a string — gives a stable integer seed per path.
 * @param {string} str
 * @returns {number}
 */
function hashString(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) + h) + str.charCodeAt(i);
    h |= 0; // keep 32-bit
  }
  return Math.abs(h);
}

/**
 * Picks a fixed subset of objects based on the seed.
 * Always returns 4-6 objects in a stable order.
 */
function pickObjects(seed) {
  // Use seed to determine count (4–6) and which objects to include
  const count = 4 + (seed % 3); // 4, 5, or 6
  // Rotate the catalogue by seed offset so different images surface different objects
  const offset = seed % OBJECT_CATALOGUE.length;
  const rotated = [
    ...OBJECT_CATALOGUE.slice(offset),
    ...OBJECT_CATALOGUE.slice(0, offset),
  ];
  return rotated.slice(0, count).map((obj, i) => ({
    label:      obj.label,
    confidence: obj.confidence,
    boundingBox: {
      x:      obj.x,
      y:      obj.y,
      width:  obj.w,
      height: obj.h,
    },
    // Flat fields the frontend also reads
    x: obj.x,
    y: obj.y,
    w: obj.w,
    h: obj.h,
    color: ['#6C63FF', '#2EC4B6', '#FFD166', '#EF476F', '#06D6A0', '#118AB2'][i % 6],
    id: i + 1,
  }));
}

/**
 * Analyzes a room image and returns deterministic realistic results.
 * @param {string} imagePath  - Absolute path to the uploaded image file
 * @returns {Promise<object>} - Analysis result
 */
const analyzeRoomImage = async (imagePath) => {
  const start = Date.now();

  // Stable seed derived from the filename (not random)
  const filename = path.basename(imagePath);
  const seed     = hashString(filename);

  // Validate image exists (will throw → caller handles cleanup)
  if (!fs.existsSync(imagePath)) {
    throw new Error(`Image file not found at path: ${imagePath}`);
  }

  // Fixed processing delay: 800ms (realistic, not variable)
  await new Promise((r) => setTimeout(r, 800));

  const detectedObjects = pickObjects(seed);

  // Deterministic but plausible room dimensions derived from seed
  const width  = parseFloat((3.5 + (seed % 40) / 10).toFixed(1));  // 3.5m – 7.4m
  const length = parseFloat((3.0 + (seed % 30) / 10).toFixed(1));  // 3.0m – 5.9m
  const height = parseFloat((2.4 + (seed % 8)  / 10).toFixed(1));  // 2.4m – 3.1m

  const styleDetected    = STYLES[seed % STYLES.length];
  const lightingCondition = LIGHTING[seed % LIGHTING.length];
  const accuracy         = parseFloat((0.87 + (seed % 10) / 100).toFixed(3)); // 0.87–0.96

  const dimensions = {
    width:        `${width}m`,
    length:       `${length}m`,
    height:       `${height}m`,
    area:         `${(width * length).toFixed(1)} m²`,
    squareFootage: parseFloat((width * length * 10.764).toFixed(2)),
    unit:         'meters',
  };

  const recommendations = RECOMMENDATIONS[styleDetected] || RECOMMENDATIONS['Modern minimalist'];

  return {
    success: true,
    accuracy,
    dimensions,
    detectedObjects,
    lightingCondition,
    styleDetected,
    recommendations,
    layoutMapJson: {
      version:    '1.0',
      roomBounds: { width, length },
      walls: [
        { start: { x: 0,     y: 0      }, end: { x: width, y: 0      } },
        { start: { x: width, y: 0      }, end: { x: width, y: length } },
        { start: { x: width, y: length }, end: { x: 0,     y: length } },
        { start: { x: 0,     y: length }, end: { x: 0,     y: 0      } },
      ],
      objects: detectedObjects.map((o) => ({ type: o.label, bbox: o.boundingBox })),
    },
    processingTimeMs: Date.now() - start,
  };
};

module.exports = { analyzeRoomImage };
