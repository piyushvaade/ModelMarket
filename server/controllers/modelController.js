const models = require('../data/models.json');

exports.getAllModels = async (req, res) => {
  try {
    res.json({ models, pagination: { total: models.length, page: 1, limit: 10 } });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getModelById = async (req, res) => {
  try {
    const model = models.find(m => m.id === req.params.id);
    if (!model) return res.status(404).json({ error: 'Model not found' });
    res.json(model);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
