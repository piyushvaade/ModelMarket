const { contract, provider } = require('./contract');
const inferenceController = require('../controllers/inferenceController');

async function startEventListener() {
  console.log('Attempting to connect to blockchain...');
  
  try {
    // Wait for provider to be ready
    await provider.getNetwork();
    console.log('Connected to blockchain. Listening for InferenceRequested events...');

    contract.on('InferenceRequested', async (requestId, modelId, userWallet, input, event) => {
      console.log(`New Inference Request: ${requestId} (Model: ${modelId}, User: ${userWallet})`);
      
      try {
        await inferenceController.processInference(requestId.toString(), modelId.toString(), input);
      } catch (error) {
        console.error(`Error processing event ${requestId}:`, error.message);
      }
    });
  } catch (err) {
    console.error('Blockchain connection failed, event listener will not be active:', err.message);
    console.log('Server will continue to run for API requests.');
  }
}

module.exports = { startEventListener };
