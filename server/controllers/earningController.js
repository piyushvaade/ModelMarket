const fs = require('fs');
const path = require('path');


const DB_PATH = path.join(__dirname, '../data/dynamic_models.json');
const TX_PATH = path.join(__dirname, '../data/transactions.json');

function getData(p) {
    try { return JSON.parse(fs.readFileSync(p, 'utf8')); }
    catch (e) { return []; }
}

exports.getEarningsByAddress = async (req, res) => {
  try {
    const { address } = req.params;
    const addr = address.toLowerCase();
    
    const dynamicModels = getData(DB_PATH);
    const transactions = getData(TX_PATH);
    
    // Only use dynamic on-chain models. Mock data is removed for production.
    const allModels = [...dynamicModels];
    const userModels = allModels.filter(m => (m.owner || "").toLowerCase() === addr);
    
    const userEarnings = transactions.filter(tx => tx.developer.toLowerCase() === addr);
    const totalEarningsEth = userEarnings.reduce((acc, tx) => acc + parseFloat(tx.amount), 0);
    
    res.json({
      wallet: address,
      totalEarningsEth: totalEarningsEth.toFixed(4),
      claimableEth: "0.0000",
      transactions: userEarnings,
      breakdown: userModels.map(m => {
          const modelTxs = userEarnings.filter(tx => tx.modelId === m.id.toString());
          const modelEarned = modelTxs.reduce((acc, tx) => acc + parseFloat(tx.amount), 0);
          return {
            modelId: m.id,
            modelName: m.name,
            totalInferences: modelTxs.length,
            earningsEth: modelEarned.toFixed(4)
          };
      })
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
