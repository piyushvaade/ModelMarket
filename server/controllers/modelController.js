const fs = require('fs');
const path = require('path');
const staticModels = require('../data/models.json');
const DB_PATH = path.join(__dirname, '../data/dynamic_models.json');

// Ensure DB file exists
const ratings = new Map(); // Store ratings: modelId -> { sum, count, negativeCount }
const flaggedModels = new Set(); // Track models flagged for poor quality
if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify([], null, 2));
}

function getDynamicModels() {
    try {
        const data = fs.readFileSync(DB_PATH, 'utf8');
        return JSON.parse(data);
    } catch (e) {
        return [];
    }
}

exports.flaggedModels = flaggedModels;

exports.getAllModels = async (req, res) => {
  try {
    const dynamic = getDynamicModels();
    const allModels = [...staticModels, ...dynamic].map(m => {
      const r = ratings.get(m.id.toString());
      const mObj = { ...m, isFlagged: flaggedModels.has(m.id.toString()) };
      if (r) {
        mObj.rating = (r.sum / r.count).toFixed(1);
      }
      return mObj;
      return m;
    });
    res.json({ models: allModels, pagination: { total: allModels.length, page: 1, limit: 10 } });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getModelById = async (req, res) => {
  try {
    const dynamic = getDynamicModels();
    const allModels = [...staticModels, ...dynamic];
    const model = allModels.find(m => m.id.toString() === req.params.id.toString());
    if (!model) return res.status(404).json({ error: 'Model not found' });
    const r = ratings.get(model.id.toString());
    model.isFlagged = flaggedModels.has(model.id.toString());
    if (r) {
      model.rating = (r.sum / r.count).toFixed(1);
    }
    res.json(model);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.addModel = (model) => {
    const dynamic = getDynamicModels();
    // Check if exists
    if (dynamic.some(m => m.id === model.id)) return;
    
    dynamic.push(model);
    fs.writeFileSync(DB_PATH, JSON.stringify(dynamic, null, 2));
    console.log(`Model ${model.id} saved to persistent DB.`);
};

exports.rateModel = async (req, res) => {
  try {
    const { id } = req.params;
    const { rating } = req.body;
    
    if (rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5' });
    }
    
    if (!ratings.has(id)) {
      ratings.set(id, { sum: 0, count: 0, negativeCount: 0 });
    }
    
    const r = ratings.get(id);
    r.sum += rating;
    r.count += 1;
    
    if (rating <= 2) {
      r.negativeCount += 1;
      // Threshold check
      if (r.negativeCount === 3 && !flaggedModels.has(id)) {
        flaggedModels.add(id);
        const isNumeric = /^\d+$/.test(id);
        if (isNumeric) {
          try {
            console.log(`[Quality Enforcement] Flagging model ${id} on-chain due to negative reviews...`);
            const { contract } = require('../blockchain/contract');
            const tx = await contract.flagModel(id);
            await tx.wait();
            console.log(`✅ Model ${id} flagged successfully on-chain. TX: ${tx.hash}`);
          } catch (contractErr) {
            console.error(`Failed to flag model ${id} on-chain:`, contractErr.message);
          }
        } else {
          console.log(`[Quality Enforcement] Off-chain Model ${id} flagged internally.`);
        }
      }
    }
    
    res.json({ success: true, newRating: (r.sum / r.count).toFixed(1), isFlagged: flaggedModels.has(id) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

