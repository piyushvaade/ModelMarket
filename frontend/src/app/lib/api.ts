const BASE_URL = 'http://127.0.0.1:3000/api';

export async function fetchModels() {
  const response = await fetch(`${BASE_URL}/models`);
  if (!response.ok) throw new Error('Failed to fetch models');
  return response.json();
}

export async function fetchModelById(id: string) {
  const response = await fetch(`${BASE_URL}/models/${id}`);
  if (!response.ok) throw new Error('Failed to fetch model');
  return response.json();
}

export async function submitInference(data: { modelId: string; userWallet: string; input: any; txHash?: string }) {
  const response = await fetch(`${BASE_URL}/inference`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error('Failed to submit inference');
  return response.json();
}

export async function fetchInferenceStatus(requestId: string) {
  const response = await fetch(`${BASE_URL}/inference/${requestId}`);
  if (!response.ok) throw new Error('Failed to fetch inference status');
  return response.json();
}

export async function fetchEarnings(address: string) {
  const response = await fetch(`${BASE_URL}/earnings/${address}`);
  if (!response.ok) throw new Error('Failed to fetch earnings');
  return response.json();
}

export async function submitTrial(data: { modelId: string; input: any }) {
  const response = await fetch(`${BASE_URL}/inference/trial`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || 'Trial request failed');
  }
  return response.json();
}

export async function submitFastApiTrial(data: { modelId: string; input: any }) {
  const FASTAPI_URL = 'http://127.0.0.1:8001';
  const response = await fetch(`${FASTAPI_URL}/trial`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || 'Trial request failed');
  }
  return response.json();
}

export async function rateModel(modelId: string, rating: number) {
  const response = await fetch(`${BASE_URL}/models/${modelId}/rate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rating }),
  });
  if (!response.ok) throw new Error('Failed to submit rating');
  return response.json();
}

export async function fetchUserHistory(wallet: string) {
  const response = await fetch(`${BASE_URL}/inference/user/${wallet}`);
  if (!response.ok) throw new Error('Failed to fetch history');
  return response.json();
}

export async function fetchModelsFromChain() {
  try {
    const { ethers } = await import("ethers");
    const { CONTRACT_ADDRESS, CONTRACT_ABI } = await import("./blockchain");
    
    // Always use a reliable RPC provider for reading on-chain data to avoid network mismatch errors in the wallet
    const provider = new ethers.JsonRpcProvider("https://rpc-amoy.polygon.technology");
    const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
    
    // Check if modelCount is available
    let count;
    try {
      count = await contract.modelCount();
    } catch (e) {
      console.warn("modelCount not available, contract might be different version");
      return [];
    }

    const models = [];
    for (let i = 1; i <= Number(count); i++) {
      try {
        const m = await contract.models(i);
        const owner = await contract.ownershipData(i); // Check singleOwner
        
        models.push({
          id: m.id.toString(),
          name: m.name,
          ipfsHash: m.ipfsHash,
          pricePerUse: Number(ethers.formatEther(m.price)),
          status: m.isActive ? "Active" : "Inactive",
          category: "Blockchain",
          usageCount: 0,
          revenue: 0,
          authorAddress: owner.singleOwner,
          isChainData: true
        });
      } catch (e) {
        console.error(`Error fetching model ${i}:`, e);
      }
    }
    return models;
  } catch (error) {
    console.error("fetchModelsFromChain failed:", error);
    return [];
  }
}
