const fs = require('fs');
const path = require('path');
const staticModels = require('../data/models.json');
const DB_PATH = path.join(__dirname, '../data/dynamic_models.json');

// Ensure DB file exists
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

exports.getAllModels = async (req, res) => {
  try {
    const dynamic = getDynamicModels();
    const allModels = [...staticModels, ...dynamic];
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
