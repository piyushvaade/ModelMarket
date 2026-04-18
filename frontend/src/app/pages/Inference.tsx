import { useState, useEffect } from "react";
import { useParams, useNavigate, useLocation } from "react-router";
import { Card } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { CheckCircle2, Loader2, Circle } from "lucide-react";
import { motion } from "motion/react";
import { formatCurrency } from "../lib/utils";
import { toast } from "sonner";
import { fetchModelById, submitInference, fetchInferenceStatus } from "../lib/api";
import { useWallet } from "../contexts/WalletContext";

type StepStatus = "pending" | "processing" | "completed";

interface ProcessingStep {
  id: string;
  label: string;
  status: StepStatus;
}

export function Inference() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { address } = useWallet();
  const [model, setModel] = useState<any>(null);

  const [steps, setSteps] = useState<ProcessingStep[]>([
    { id: "1", label: "Confirming Transaction in Wallet...", status: "processing" },
    { id: "2", label: "Sending Prompt to Decentralized Node...", status: "pending" },
    { id: "3", label: "Generating Response...", status: "pending" },
  ]);

  const [eta, setEta] = useState(10);
  const [requestId, setRequestId] = useState<string | null>(null);

  const location = useLocation();
  const userInput = location.state?.input || "Default prompt";

  // Initial submission
  useEffect(() => {
    async function startInference() {
      if (!id || !address || !window.ethereum) return;
      
      try {
        const modelData = await fetchModelById(id);
        setModel(modelData);

        // 1. Pay the contract on-chain
        const { ethers } = await import("ethers");
        const { CONTRACT_ADDRESS, CONTRACT_ABI } = await import("../lib/blockchain");
        
        const provider = new ethers.BrowserProvider(window.ethereum);
        const signer = await provider.getSigner();
        const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
        
        console.log("Requesting inference on-chain...");
        
        // Force a minimum of 30 Gwei for the priority fee (tip) as Amoy sometimes requires it
        const minTip = ethers.parseUnits("30", "gwei");
        const feeData = await provider.getFeeData();
        const maxPriorityFeePerGas = feeData.maxPriorityFeePerGas && feeData.maxPriorityFeePerGas > minTip
          ? (feeData.maxPriorityFeePerGas * 150n) / 100n 
          : minTip;

        const price = modelData.price || modelData.pricePerUse || 0;
        const tx = await contract.requestInference(id, userInput, {
          value: ethers.parseEther(price.toString()),
          maxPriorityFeePerGas: maxPriorityFeePerGas,
          maxFeePerGas: (feeData.maxFeePerGas || ethers.parseUnits("50", "gwei")) + minTip
        });
        
        setSteps(prev => prev.map((s, i) => i === 0 ? { ...s, status: "processing" } : s));
        await tx.wait();
        console.log("Transaction confirmed:", tx.hash);
        
        // 2. Wait for backend listener to pick up the event and assign a requestId
        // In this MVP, we poll the backend using the modelId and user address to find the latest request
        // Or we just wait for the backend to "see" it.
        // Actually, the backend indexer will have the requestId.
        
        setSteps(prev => prev.map((s, i) => 
          i === 0 ? { ...s, status: "completed" } : 
          i === 1 ? { ...s, status: "processing" } : s
        ));
        
        // We'll simulate finding the requestId for a moment
        // In a real app, the listener would have already created it.
        setTimeout(() => setRequestId(`onchain_${Date.now()}`), 3000); 

      } catch (error: any) {
        console.error("Submission failed:", error);
        toast.error(error.reason || error.message || "Payment failed");
        setSteps(prev => prev.map(s => ({ ...s, status: "pending" })));
      }
    }
    startInference();
  }, [id, address, userInput]);

  // Polling
  useEffect(() => {
    if (!requestId) return;

    const pollInterval = setInterval(async () => {
      try {
        const data = await fetchInferenceStatus(requestId);
        
        if (data.status === 'processing') {
          setSteps(prev => prev.map((s, i) => 
            i === 0 ? { ...s, status: "completed" } : 
            i === 1 ? { ...s, status: "processing" } : s
          ));
        } else if (data.status === 'completed') {
          setSteps(prev => prev.map(s => ({ ...s, status: "completed" })));
          clearInterval(pollInterval);
          setTimeout(() => navigate(`/results/${requestId}`, { state: { output: data.output } }), 1500);
        } else if (data.status === 'failed') {
          clearInterval(pollInterval);
          toast.error("Inference failed: " + data.error);
        }
      } catch (error) {
        console.error("Polling failed:", error);
      }
    }, 2000);

    return () => clearInterval(pollInterval);
  }, [requestId, navigate]);

  useEffect(() => {
    const etaInterval = setInterval(() => {
      setEta(prev => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(etaInterval);
  }, []);

  if (!model) {
    return (
      <div className="max-w-2xl mx-auto py-20 text-center">
        <Loader2 className="h-10 w-10 text-primary animate-spin mx-auto mb-4" />
        <p className="text-muted-foreground font-bold">Loading model architecture...</p>
      </div>
    );
  }

  const allCompleted = steps.every(s => s.status === "completed");

  return (
    <div className="max-w-2xl mx-auto">
      <Card className="p-8">
        <div className="text-center space-y-6">
          {/* Animated Icon */}
          <div className="flex justify-center">
            {allCompleted ? (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 200 }}
                className="rounded-full bg-success/10 p-4"
              >
                <CheckCircle2 className="h-16 w-16 text-success" />
              </motion.div>
            ) : (
              <div className="relative">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                  className="rounded-full bg-primary/10 p-4"
                >
                  <div className="h-16 w-16 rounded-full border-4 border-primary border-t-transparent" />
                </motion.div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="h-12 w-12 rounded-full bg-primary/20 flex items-center justify-center">
                    <div className="text-primary text-lg">⚡</div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Title */}
          <div>
            <h2 className="mb-2">
              {allCompleted ? "Architect Inference Complete" : "Architect Inference Live"}
            </h2>
            <p className="text-muted-foreground">
              {allCompleted
                ? "Your request has been processed successfully"
                : "Processing your request via decentralized nodes..."}
            </p>
          </div>

          {/* Processing Steps */}
          <div className="space-y-3 text-left">
            {steps.map((step) => (
              <div
                key={step.id}
                className={`flex items-center gap-3 p-4 rounded-lg transition-all ${
                  step.status === "processing"
                    ? "bg-primary/5 border border-primary/20"
                    : step.status === "completed"
                    ? "bg-success/5 border border-transparent"
                    : "bg-muted/50 border border-transparent"
                }`}
              >
                {step.status === "completed" && (
                  <CheckCircle2 className="h-5 w-5 text-success flex-shrink-0" />
                )}
                {step.status === "processing" && (
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                  >
                    <Loader2 className="h-5 w-5 text-primary flex-shrink-0" />
                  </motion.div>
                )}
                {step.status === "pending" && (
                  <Circle className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                )}
                <span className={`text-sm ${
                  step.status === "processing" ? "text-primary font-medium" :
                  step.status === "completed" ? "text-foreground" :
                  "text-muted-foreground"
                }`}>
                  {step.label}
                </span>
              </div>
            ))}
          </div>

          {/* ETA */}
          <div className="flex items-center justify-between p-4 rounded-lg bg-muted/50 text-sm">
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-foreground" />
              <span className="text-muted-foreground">ETA: ~{eta} SECONDS</span>
            </div>
            <Button variant="outline" size="sm" className="text-destructive hover:text-destructive">
              Cancel
            </Button>
          </div>

          {/* Transaction Info */}
          <div className="pt-4 border-t border-border text-left text-sm space-y-2">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Model</span>
              <span>{model.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Cost</span>
              <span>{formatCurrency(model.price || model.pricePerUse || 0)}</span>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
