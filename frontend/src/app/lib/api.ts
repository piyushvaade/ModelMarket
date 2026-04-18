const BASE_URL = '/api';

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
