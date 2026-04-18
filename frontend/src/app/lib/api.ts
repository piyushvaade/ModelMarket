const BASE_URL = 'http://localhost:3001/api';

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
