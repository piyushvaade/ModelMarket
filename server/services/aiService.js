const axios = require('axios');

exports.runInference = async (modelId, input) => {
  try {
    const FASTAPI_URL = process.env.FASTAPI_URL || 'http://localhost:8000';
    
    // Simulate AI call if FASTAPI_URL is not responding
    try {
      const response = await axios.post(`${FASTAPI_URL}/infer`, {
        modelId,
        input,
        timestamp: Date.now()
      }, { timeout: 2000 });
      
      return response.data;
    } catch (e) {
      console.log('FastAPI not reachable, using mock response');
      return {
        output: "This is a mock AI response. The system detected your prompt and processed it via a simulated decentralized node.",
        latencyMs: 1200
      };
    }
  } catch (error) {
    throw new Error(`AI Service Error: ${error.message}`);
  }
};
