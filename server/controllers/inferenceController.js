const { v4: uuidv4 } = require('uuid');
const aiService = require('../services/aiService');

// In-memory store for demo
const requests = new Map();
const trials = new Map(); // Track trials: IP -> { modelId: count }

exports.submitInference = async (req, res) => {
  try {
    const { modelId, userWallet, input, txHash } = req.body;
    
    // In a real app, we'd verify txHash here. 
    // For the hackathon, we'll assume it's valid if provided.
    
    const requestId = `req_${Date.now()}`;
    requests.set(requestId, {
      requestId,
      modelId,
      userWallet,
      input,
      status: 'pending',
      createdAt: new Date()
    });

    // Start background processing
    this.processInference(requestId, modelId, input);

    res.status(202).json({
      requestId,
      status: 'pending',
      estimatedLatencyMs: 2000,
      pollUrl: `/api/inference/${requestId}`
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getInferenceStatus = async (req, res) => {
  const { requestId } = req.params;
  const request = requests.get(requestId);
  
  if (!request) return res.status(404).json({ error: 'Request not found' });
  
  res.json(request);
};

exports.getUserHistory = async (req, res) => {
  try {
    const { wallet } = req.params;
    const history = Array.from(requests.values())
      .filter(r => r.userWallet.toLowerCase() === wallet.toLowerCase() && !r.isTrial)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      
    // Inject flagged status for refunds
    const { flaggedModels } = require('./modelController');
    const result = history.map(r => ({
      ...r,
      isFlagged: flaggedModels ? flaggedModels.has(r.modelId.toString()) : false
    }));
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.submitTrial = async (req, res) => {
  try {
    const { modelId, input } = req.body;
    const ip = req.ip || 'anonymous';
    
    // Check trial limits
    if (!trials.has(ip)) trials.set(ip, {});
    const userTrials = trials.get(ip);
    if (!userTrials[modelId]) userTrials[modelId] = 0;
    
    if (userTrials[modelId] >= 3) {
      return res.status(403).json({ error: 'Trial limit exceeded for this model. Please upgrade to full access.' });
    }
    
    userTrials[modelId]++;
    
    const requestId = `trial_${Date.now()}`;
    requests.set(requestId, {
      requestId,
      modelId,
      userWallet: 'TRIAL_USER',
      input,
      status: 'pending',
      isTrial: true,
      createdAt: new Date()
    });

    // Start background processing with trial flag
    this.processInference(requestId, modelId, input, true);

    res.status(202).json({
      requestId,
      status: 'pending',
      trialsRemaining: 3 - userTrials[modelId],
      estimatedLatencyMs: 2000,
      pollUrl: `/api/inference/${requestId}`
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.processInference = async (requestId, modelId, input, isTrial = false) => {
  try {
    const request = requests.get(requestId);
    request.status = 'processing';

    const aiResponse = await aiService.runInference(requestId, modelId, input, isTrial);
    
    request.status = 'completed';
    request.output = aiResponse.output;
    request.signature = aiResponse.signature;
    request.completedAt = new Date();
    
    // Perform on-chain settlement ONLY if it's a numeric on-chain requestId
    const isNumeric = /^\d+$/.test(requestId);
    if (isNumeric) {
      console.log(`Settling inference for request ${requestId} on-chain...`);
      const { contract } = require('../blockchain/contract');
      
      try {
        const tx = await contract.settleInference(requestId, aiResponse.signature);
        console.log(`✅ Settlement Transaction submitted: ${tx.hash}`);
        await tx.wait();
        console.log(`✅ Settlement Confirmed for request ${requestId}`);
      } catch (contractError) {
        console.error(`On-chain settlement failed for ${requestId}:`, contractError.message);
      }
    } else {
      console.log(`Inference request ${requestId} is off-chain (Simulation). Skipping settlement.`);
    }
    
  } catch (error) {
    console.error(`Inference failed for ${requestId}:`, error.message);
    const request = requests.get(requestId);
    if (request) {
      request.status = 'failed';
      request.error = error.message;
    }
  }
};
