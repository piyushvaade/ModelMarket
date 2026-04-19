import os
import time
import logging
import uuid
from fastapi import FastAPI, HTTPException, Header, Request
from fastapi.responses import JSONResponse
from dotenv import load_dotenv

from schemas import InferenceRequest, InferenceResponse
from engine import execute_model, MODEL_REGISTRY
from security import generate_output_hash, generate_ethereum_signature

# Load environment variables
load_dotenv()

# --- Logging Configuration ---
LOG_LEVEL = os.getenv("LOG_LEVEL", "INFO")
logging.basicConfig(
    level=getattr(logging, LOG_LEVEL),
    format='%(asctime)s | %(levelname)-8s | %(name)-12s | %(message)s',
    datefmt='%Y-%m-%d %H:%M:%S'
)
logger = logging.getLogger("InferenceService")

from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="ModelMarket AI Inference Layer")

# --- CORS Configuration ---
# Allow frontend access to trial endpoints directly
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, restrict this to your frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Configuration ---
API_KEY_SECRET = os.getenv("API_KEY_SECRET", "default-backend-secret")
PORT = int(os.getenv("PORT", 8001))
HOST = os.getenv("HOST", "0.0.0.0")

@app.middleware("http")
async def add_process_time_header(request: Request, call_next):
    request_id = str(uuid.uuid4())[:8]
    request.state.request_id = request_id
    start_time = time.time()
    
    # Pre-processing logs
    logger.info(f"[{request_id}] Incoming {request.method} {request.url.path}")
    
    response = await call_next(request)
    
    process_time = time.time() - start_time
    response.headers["X-Request-ID"] = request_id
    response.headers["X-Process-Time"] = str(process_time)
    
    logger.info(f"[{request_id}] Completed in {process_time:.4f}s | Status: {response.status_code}")
    return response

@app.get("/")
async def root():
    return {"message": "ModelMarket AI Inference Layer is running", "version": "1.1.0"}

@app.get("/health")
async def health():
    return {"status": "healthy", "timestamp": int(time.time())}

@app.post("/infer", response_model=InferenceResponse)
async def infer(request_data: InferenceRequest, request: Request, x_api_key: str = Header(None)):
    req_id = getattr(request.state, "request_id", "unknown")
    
    # 0. Execution Discipline: Validate API Key from Backend
    if x_api_key != API_KEY_SECRET:
        logger.warning(f"[{req_id}] Unauthorized access attempt with key: {x_api_key}")
        return JSONResponse(
            status_code=401,
            content={"error": "Unauthorized: Invalid API Key"}
        )

    try:
        logger.info(f"[{req_id}] Inference requested for model: {request_data.modelId}")
        
        # 1. Validate input not empty
        if not request_data.input.strip():
            logger.error(f"[{req_id}] Validation failed: Empty input")
            return JSONResponse(
                status_code=400,
                content={"error": "Input string cannot be empty"}
            )

        # 2. Check if model exists
        if request_data.modelId not in MODEL_REGISTRY:
            logger.error(f"[{req_id}] Model not found: {request_data.modelId}")
            return JSONResponse(
                status_code=404,
                content={"error": f"Model '{request_data.modelId}' not found in registry"}
            )

        # 3. Execute the local model
        logger.debug(f"[{req_id}] Running PyTorch inference engine...")
        result = execute_model(request_data.modelId, request_data.input)
        
        # 4. Handle unexpected execution errors
        if result.startswith("Error:"):
             logger.error(f"[{req_id}] Model execution failed: {result}")
             return JSONResponse(
                status_code=500,
                content={"error": result}
            )

        # Apply trial mode formatting (No watermark per user request, limited by usage count instead)
        # if request_data.isTrial:
        #     pass


        # 5. Generate integrity fields (Proof of Execution)
        logger.debug(f"[{req_id}] Generating hash and signature...")
        output_hash = generate_output_hash(result)
        signature = generate_ethereum_signature(request_data.requestId)
        
        logger.info(f"[{req_id}] Inference successful. Signature generated.")
        
        return {
            "output": result,
            "outputHash": output_hash,
            "signature": signature,
            "timestamp": int(time.time())
        }
    except Exception as e:
        logger.exception(f"[{req_id}] Unexpected system error: {str(e)}")
        return JSONResponse(
            status_code=500,
            content={"error": f"Internal server error: {str(e)}"}
        )

# --- Trial Mode System ---
trial_counts = {} # { "ip": {"modelId": count} }
MAX_TRIALS = 3

from schemas import TrialInferenceRequest

@app.post("/trial")
async def trial_infer(request_data: TrialInferenceRequest, request: Request):
    req_id = getattr(request.state, "request_id", "unknown")
    client_ip = request.client.host if request.client else "unknown"
    
    logger.info(f"[{req_id}] Trial requested for model: {request_data.modelId} from IP: {client_ip}")

    # 1. Initialize tracking for IP
    if client_ip not in trial_counts:
        trial_counts[client_ip] = {}
    
    if request_data.modelId not in trial_counts[client_ip]:
        trial_counts[client_ip][request_data.modelId] = 0

    # 2. Check limits
    if trial_counts[client_ip][request_data.modelId] >= MAX_TRIALS:
        logger.warning(f"[{req_id}] Trial limit exceeded for {client_ip} on model {request_data.modelId}")
        return JSONResponse(
            status_code=403,
            content={"error": "Trial limit exceeded for this model. Please connect your wallet and upgrade to full access."}
        )

    # 3. Validate input
    if not request_data.input.strip():
        return JSONResponse(status_code=400, content={"error": "Input string cannot be empty"})

    if request_data.modelId not in MODEL_REGISTRY:
        return JSONResponse(status_code=404, content={"error": f"Model '{request_data.modelId}' not found in registry"})

    # 4. Execute the local model
    try:
        logger.debug(f"[{req_id}] Running PyTorch inference engine (TRIAL)...")
        result = execute_model(request_data.modelId, request_data.input)
        
        if result.startswith("Error:"):
            return JSONResponse(status_code=500, content={"error": result})

        # 5. Apply Watermark
        watermarked_output = f"[TRIAL MODE]\n{result}\n\n[End of Trial Output. Upgrade for full access.]"

        # 6. Increment counter
        trial_counts[client_ip][request_data.modelId] += 1
        trials_remaining = MAX_TRIALS - trial_counts[client_ip][request_data.modelId]

        logger.info(f"[{req_id}] Trial successful. Remaining for {client_ip}: {trials_remaining}")
        
        return {
            "output": watermarked_output,
            "trialsRemaining": trials_remaining,
            "status": "completed"
        }

    except Exception as e:
        logger.exception(f"[{req_id}] Unexpected system error in trial: {str(e)}")
        return JSONResponse(
            status_code=500,
            content={"error": f"Internal server error: {str(e)}"}
        )

if __name__ == "__main__":
    import uvicorn
    logger.info(f"Starting ModelMarket Inference Service on {HOST}:{PORT}")
    uvicorn.run(app, host=HOST, port=PORT)
