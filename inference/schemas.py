from pydantic import BaseModel

class InferenceRequest(BaseModel):
    modelId: str
    requestId: str
    input: str
    inputHash: str
    isTrial: bool = False

class TrialInferenceRequest(BaseModel):
    modelId: str
    input: str

class InferenceResponse(BaseModel):
    output: str
    outputHash: str
    signature: str
    timestamp: int
