const axios = require('axios');

exports.runInference = async (requestId, modelId, input, isTrial = false) => {
  try {
    const FASTAPI_URL = process.env.FASTAPI_URL || 'http://localhost:8001';
    const FASTAPI_API_KEY = process.env.FASTAPI_API_KEY || 'backend-secret-key-123';
    
    try {
      const response = await axios.post(`${FASTAPI_URL}/infer`, {
        modelId,
        requestId: requestId || `simulation_${Date.now()}`,
        input,
        inputHash: "local-hash-" + Date.now(),
        isTrial
      }, { 
        headers: {
          'X-API-KEY': FASTAPI_API_KEY
        },
        timeout: 30000 
      });
      
      return response.data;
    } catch (e) {
      console.error('FastAPI Error:', e.response?.data || e.message);
      console.log('Falling back to mock response for demo safety');
      return {
        output: "This is a mock AI response. The system detected your prompt and processed it via a simulated decentralized node.",
        latencyMs: 1200
      };
    }
  } catch (error) {
    throw new Error(`AI Service Error: ${error.message}`);
  }
};

