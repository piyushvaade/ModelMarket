const { v4: uuidv4 } = require('uuid');
const aiService = require('../services/aiService');

// In-memory store for demo
const requests = new Map();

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

exports.processInference = async (requestId, modelId, input) => {
  try {
    const request = requests.get(requestId);
    request.status = 'processing';

    const aiResponse = await aiService.runInference(modelId, input);
    
    request.status = 'completed';
    request.output = aiResponse.output;
    request.completedAt = new Date();
    
    // In a real app, we'd trigger the on-chain settlement here
    // But for the hackathon, we'll simulate it
    console.log(`Inference completed for ${requestId}. Ready for settlement.`);
    
  } catch (error) {
    console.error(`Inference failed for ${requestId}:`, error.message);
    const request = requests.get(requestId);
    if (request) {
      request.status = 'failed';
      request.error = error.message;
    }
  }
};
