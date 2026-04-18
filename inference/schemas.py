from pydantic import BaseModel

class InferenceRequest(BaseModel):
    modelId: str
    requestId: str
    input: str
    inputHash: str

class InferenceResponse(BaseModel):
    output: str
    outputHash: str
    signature: str
    timestamp: int
