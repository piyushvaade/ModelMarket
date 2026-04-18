const models = require('../data/models.json');

exports.getEarningsByAddress = async (req, res) => {
  try {
    const { address } = req.params;
    
    // Mock earnings data
    const userModels = models.filter(m => m.authorAddress === address);
    const totalEarningsEth = userModels.reduce((acc, m) => acc + (m.usageCount * m.pricePerUse), 0);
    
    res.json({
      wallet: address,
      totalEarningsEth: totalEarningsEth.toFixed(4),
      claimableEth: (totalEarningsEth * 0.4).toFixed(4), // Assume 40% claimable
      breakdown: userModels.map(m => ({
        modelId: m.id,
        modelName: m.name,
        totalInferences: m.usageCount,
        earningsEth: (m.usageCount * m.pricePerUse).toFixed(4)
      }))
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
