import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate, useLocation } from "react-router";
import { Card } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { CheckCircle2, Loader2, Circle, AlertCircle, XCircle } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { formatCurrency } from "../lib/utils";
import { toast } from "sonner";
import { fetchModelById, fetchInferenceStatus } from "../lib/api";
import { useWallet } from "../contexts/WalletContext";
import { ethers } from "ethers";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "../lib/blockchain";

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
    { id: "1", label: "Confirming Transaction in Wallet...", status: "pending" },
    { id: "2", label: "Sending Prompt to Decentralized Node...", status: "pending" },
    { id: "3", label: "Generating Response...", status: "pending" },
  ]);

  const [eta, setEta] = useState(10);
  const [requestId, setRequestId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const location = useLocation();
  const userInput = location.state?.input || "Default prompt";

  const startedRef = useRef(false);

  // Initial submission
  useEffect(() => {
    async function startInference() {
      if (!id || !address || !window.ethereum || startedRef.current) return;
      startedRef.current = true; // Lock IMMEDIATELY to prevent race conditions
      
      try {
        const modelData = await fetchModelById(id);
        setModel(modelData);
        setSteps(prev => prev.map((s, i) => i === 0 ? { ...s, status: "processing" } : s));

        const isTrialMode = location.state?.isTrial || ["1", "2", "3"].includes(id.toString());
        const useSubscription = location.state?.useSubscription || false;

        if (isTrialMode) {
          // --- DEMO TRIAL FLOW ---
          const { submitTrial } = await import("../lib/api");
          const data = await submitTrial({
            modelId: id,
            input: userInput,
            userWallet: address || "anonymous"
          } as any);
          if (data.trialsRemaining !== undefined) {
            localStorage.setItem(`trials_${id}`, (3 - data.trialsRemaining).toString());
          }

          setRequestId(data.requestId);
          setSteps(prev => prev.map((s, i) => 
            i === 0 ? { ...s, label: "Initializing Free Trial...", status: "completed" } : 
            i === 1 ? { ...s, status: "processing" } : s
          ));
        } else {
          // --- STANDARD ON-CHAIN FLOW ---
          const provider = new ethers.BrowserProvider(window.ethereum);
          const network = await provider.getNetwork();
          
          if (network.chainId !== BigInt(80002)) {
            await window.ethereum.request({
              method: 'wallet_switchEthereumChain',
              params: [{ chainId: '0x13882' }],
            });
          }

          const signer = await provider.getSigner();
        const useSubscription = location.state?.useSubscription || false;
        const contractInterface = new ethers.Interface(CONTRACT_ABI);
        const encodedData = contractInterface.encodeFunctionData(
          useSubscription ? "requestSubscribedInference" : "requestInference", 
          [BigInt(id), userInput]
        );
        
        const feeData = await provider.getFeeData();
        const priceValue = modelData.pricePerUse || modelData.price || "0";
        const priceInWei = useSubscription ? 0n : ethers.parseEther(priceValue.toString());
        
        const tipGwei = ethers.parseUnits("35", "gwei");
        const maxGwei = ethers.parseUnits("70", "gwei");

        const tx = await signer.sendTransaction({
          to: CONTRACT_ADDRESS,
          data: encodedData,
          value: priceInWei,
          gasLimit: 400000,
          gasPrice: tipGwei
        });
        
        await tx.wait();
        
        setSteps(prev => prev.map((s, i) => 
          i === 0 ? { ...s, status: "completed" } : 
          i === 1 ? { ...s, status: "processing" } : s
        ));
        
        setTimeout(() => setRequestId(`onchain_${Date.now()}`), 2000); 
        }
      } catch (err: any) {
        console.error("Inference submission failed:", err);
        setError(err.reason || err.message || "Payment failed");
        
        // Auto-exit after 10 seconds as requested
        setTimeout(() => {
          // Only navigate if we are still on the inference page
          if (window.location.pathname.includes("inference")) {
            navigate(-1);
          }
        }, 15000);
      }
    }
    startInference();
  }, [id, address, userInput, navigate]);

  // Polling logic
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
          setTimeout(() => navigate(`/results/${requestId}`, { state: { output: data.output, executedBy: data.executedBy, useSubscription: location.state?.useSubscription } }), 1000);
        } else if (data.status === 'failed') {
          clearInterval(pollInterval);
          toast.error("Inference failed: " + data.error);
          setTimeout(() => navigate(-1), 2000);
        }
      } catch (error) {
        console.error("Polling error:", error);
      }
    }, 2500);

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
        <p className="text-muted-foreground font-bold">Initializing pipeline...</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto relative min-h-[600px] flex items-center justify-center">
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 flex items-center justify-center p-6 bg-background/40 backdrop-blur-md rounded-2xl"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="max-w-md w-full p-10 bg-card border border-destructive/30 shadow-[0_0_50px_-12px_rgba(239,68,68,0.3)] rounded-3xl text-center space-y-8"
            >
              <div className="flex justify-center">
                <div className="relative">
                  <motion.div
                    animate={{ scale: [1, 1.1, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                    className="rounded-full bg-destructive/10 p-6"
                  >
                    <XCircle className="h-20 w-20 text-destructive" />
                  </motion.div>
                </div>
              </div>
              
              <div className="space-y-2">
                <h1 className="text-3xl font-bold tracking-tight text-foreground">Transaction Failed</h1>
                <p className="text-muted-foreground leading-relaxed px-4">
                  {error.includes("insufficient funds") 
                    ? "Insufficient MATIC balance for this request." 
                    : error.includes("user rejected") 
                    ? "Transaction was declined in your wallet." 
                    : "The smart contract call was reverted."}
                </p>
                <div className="pt-2 text-[10px] font-mono text-muted-foreground/50 uppercase tracking-widest">
                  Error Ref: 0x{Math.random().toString(16).slice(2, 8).toUpperCase()}
                </div>
              </div>

              <div className="flex flex-col gap-4">
                <Button 
                  className="w-full bg-destructive hover:bg-destructive/90 text-white rounded-xl h-12 text-lg font-bold shadow-lg shadow-destructive/20"
                  onClick={() => navigate(-1)}
                >
                  Return to Dashboard
                </Button>
                <div className="text-[10px] text-muted-foreground/60 uppercase tracking-tighter">
                  Automatic redirection in 15 seconds
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <Card className={`p-8 transition-all duration-500 w-full ${error ? 'blur-md grayscale opacity-50 pointer-events-none' : ''}`}>
        <div className="text-center space-y-6">
          <div className="flex justify-center">
            <div className="relative">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                className="rounded-full bg-primary/10 p-4"
              >
                <div className="h-16 w-16 rounded-full border-4 border-primary border-t-transparent" />
              </motion.div>
              <div className="absolute inset-0 flex items-center justify-center text-primary text-2xl">⚡</div>
            </div>
          </div>

          <div>
            <h2 className="text-2xl font-bold tracking-tight">Architect Inference Live</h2>
            <p className="text-muted-foreground">Processing your request via decentralized nodes...</p>
          </div>

          <div className="space-y-3 text-left">
            {steps.map((step) => (
              <div
                key={step.id}
                className={`flex items-center gap-3 p-4 rounded-lg transition-all ${
                  step.status === "processing" ? "bg-primary/5 border border-primary/20" :
                  step.status === "completed" ? "bg-success/5 border border-transparent" :
                  "bg-muted/50 border border-transparent"
                }`}
              >
                {step.status === "completed" ? <CheckCircle2 className="h-5 w-5 text-success" /> :
                 step.status === "processing" ? <Loader2 className="h-5 w-5 text-primary animate-spin" /> :
                 <Circle className="h-5 w-5 text-muted-foreground" />}
                <span className={`text-sm ${step.status === "processing" ? "text-primary font-medium" : ""}`}>
                  {step.label}
                </span>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between p-4 rounded-lg bg-muted/50 text-sm">
            <span>ETA: ~{eta}s</span>
            <Button variant="ghost" size="sm" className="text-destructive" onClick={() => navigate(-1)}>
              Cancel
            </Button>
          </div>

          <div className="pt-4 border-t border-border text-left text-sm space-y-2">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Model</span>
              <span className="font-medium">{model.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Cost</span>
              <span className="font-bold text-primary">{formatCurrency(model.pricePerUse || model.price || 0)}</span>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
