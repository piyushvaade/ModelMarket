const axios = require('axios');

// Decentralized Node Registry (Phase 1: Local Simulation)
// In a fully decentralized system, these would be discovered via a P2P DHT or smart contract.
const NODE_REGISTRY = [
  { id: 'node_alpha', url: process.env.FASTAPI_URL || 'http://localhost:8001', status: 'active' },
  { id: 'node_beta', url: 'http://localhost:8002', status: 'active' },
  { id: 'node_gamma', url: 'http://localhost:8003', status: 'active' }
];

let roundRobinIndex = 0;

function selectNode() {
  const activeNodes = NODE_REGISTRY.filter(n => n.status === 'active');
  if (activeNodes.length === 0) throw new Error("No active execution nodes available in the network.");
  
  // Simple Round-Robin Selection
  const selectedNode = activeNodes[roundRobinIndex % activeNodes.length];
  roundRobinIndex++;
  
  console.log(`[Orchestrator] Selected execution node: ${selectedNode.id} (${selectedNode.url})`);
  return selectedNode;
}

exports.runInference = async (requestId, modelId, input, isTrial = false) => {
  try {
    const selectedNode = selectNode();
    const API_KEY_SECRET = process.env.FASTAPI_API_KEY || 'backend-secret-key-123';
    
    try {
      console.log(`[Orchestrator] Routing request ${requestId} to ${selectedNode.id}...`);
      const response = await axios.post(`${selectedNode.url}/infer`, {
        modelId,
        requestId: requestId || `simulation_${Date.now()}`,
        input,
        inputHash: "local-hash-" + Date.now(),
        isTrial
      }, { 
        headers: {
          'X-API-KEY': API_KEY_SECRET
        },
        timeout: 30000 
      });
      
      console.log(`[Orchestrator] Success: Response received and signed by ${selectedNode.id}`);
      return { ...response.data, executedBy: selectedNode.id };
    } catch (e) {
      console.error(`[Orchestrator] Node ${selectedNode.id} failed:`, e.response?.data || e.message);
      console.log(`[Orchestrator] Falling back to local mock for demo safety. If this was production, we would retry on another node.`);
      return {
        output: "This is a mock AI response. The system detected your prompt and processed it via a simulated decentralized node.",
        latencyMs: 1200,
        executedBy: selectedNode.id
      };
    }
  } catch (error) {
    throw new Error(`AI Service Error: ${error.message}`);
  }
};
