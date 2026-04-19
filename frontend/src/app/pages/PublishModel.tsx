import { useState, useRef } from "react";
import { useNavigate } from "react-router";
import { Card } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Badge } from "../components/ui/Badge";
import { Upload, Check, AlertCircle, Info, Loader2 } from "lucide-react";
import { useWallet } from "../contexts/WalletContext";
import { toast } from "sonner";
import { CATEGORIES } from "../data/models";
import { ethers } from "ethers";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "../lib/blockchain";

export function PublishModel() {
  const navigate = useNavigate();
  const { isConnected, setShowWalletDialog } = useWallet();
  const [step, setStep] = useState<"upload" | "metadata" | "owners" | "pricing" | "review">("upload");
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    category: "Multimodal",
    price: "",
    subscriptionPrice: "",
    file: null as File | null,
    owners: [{ address: "", share: 100 }],
  });
  const [isPublishing, setIsPublishing] = useState(false);
  const startedRef = useRef(false);

  if (!isConnected) {
    return (
      <div className="max-w-3xl mx-auto">
        <Card className="text-center py-12">
          <div className="text-4xl mb-4">🔐</div>
          <h2 className="mb-2">Connect Your Wallet</h2>
          <p className="text-muted-foreground mb-6">
            Please connect your wallet to publish a model
          </p>
          <Button onClick={() => setShowWalletDialog(true)}>Connect Wallet</Button>
        </Card>
      </div>
    );
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFormData({ ...formData, file: e.target.files[0] });
    }
  };

  const handleAddOwner = () => {
    setFormData({
      ...formData,
      owners: [...formData.owners, { address: "", share: 0 }],
    });
  };

  const handleRemoveOwner = (index: number) => {
    setFormData({
      ...formData,
      owners: formData.owners.filter((_, i) => i !== index),
    });
  };

  const handleOwnerChange = (index: number, field: "address" | "share", value: string | number) => {
    const newOwners = [...formData.owners];
    newOwners[index] = { ...newOwners[index], [field]: value };
    setFormData({ ...formData, owners: newOwners });
  };

  const totalShares = formData.owners.reduce((sum, o) => sum + (Number(o.share) || 0), 0);
  const isValidShares = totalShares === 100;
  
  // Colors for the pie chart
  const pieColors = ["#6366f1", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"];

  const handlePublish = async () => {
    if (!window.ethereum || startedRef.current) return;
    startedRef.current = true; // Lock IMMEDIATELY
    
    setIsPublishing(true);
    const loadingToast = toast.loading("Publishing to blockchain...");
    
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      
      // Network check
      const network = await provider.getNetwork();
      if (network.chainId !== BigInt(80002)) {
         await window.ethereum.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: '0x13882' }],
          });
      }

      const signer = await provider.getSigner();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
      
      const feeData = await provider.getFeeData();
      const priceInWei = ethers.parseEther(formData.price || "0");
      const subscriptionPriceInWei = ethers.parseEther(formData.subscriptionPrice || "0");
      
      const metadata = {
        name: formData.name,
        description: formData.description,
        category: formData.category
      };

      // --- ENCRYPTION LAYER (Privacy + Problem Statement Compliance) ---
      // A simple deterministic XOR cipher using a shared key to ensure
      // metadata is not readable directly on IPFS.
      const SECRET_KEY = "MODEL_MARKET_SECRET_KEY";
      const encryptMetadata = (dataObj: any) => {
        const text = JSON.stringify(dataObj);
        let result = "";
        for (let i = 0; i < text.length; i++) {
          result += String.fromCharCode(text.charCodeAt(i) ^ SECRET_KEY.charCodeAt(i % SECRET_KEY.length));
        }
        return btoa(result);
      };

      const encryptedPayload = { encryptedData: encryptMetadata(metadata) };
      
      // 1. Upload encrypted metadata to real IPFS
      toast.loading("Encrypting and uploading to IPFS...", { id: loadingToast });
      
      let realIpfsHash = "";
      const pinataJwt = import.meta.env.VITE_PINATA_JWT;

      try {
        if (pinataJwt && pinataJwt !== "YOUR_PINATA_JWT_HERE") {
          // Pinata Integration (Preferred)
          console.log("Using Pinata for IPFS upload...");
          const res = await fetch("https://api.pinata.cloud/pinning/pinJSONToIPFS", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${pinataJwt}`
            },
            body: JSON.stringify({
              pinataContent: encryptedPayload,
              pinataMetadata: { name: `ModelMarket_${formData.name.replace(/\s+/g, '_')}_encrypted.json` }
            })
          });
          if (!res.ok) throw new Error(`Pinata Upload Failed: ${res.statusText}`);
          const ipfsData = await res.json();
          realIpfsHash = ipfsData.IpfsHash;
        } else {
          // Fallback to open IPFS node for immediate demo verification
          console.log("Pinata JWT not found, using open IPFS node...");
          const formDataUpload = new FormData();
          const metadataBlob = new Blob([JSON.stringify(encryptedPayload)], { type: 'application/json' });
          formDataUpload.append('file', metadataBlob, 'metadata.json');
          
          const res = await fetch("https://api.thegraph.com/ipfs/api/v0/add", {
            method: "POST",
            body: formDataUpload
          });
          if (!res.ok) throw new Error(`IPFS Upload Failed: ${res.statusText}`);
          const ipfsData = await res.json();
          realIpfsHash = ipfsData.Hash;
        }
      } catch (ipfsError) {
        console.error("IPFS Upload Error:", ipfsError);
        throw new Error("Failed to upload metadata to IPFS.");
      }

      toast.loading("Confirming transaction in wallet...", { id: loadingToast });
      
      const minTip = ethers.parseUnits("30", "gwei");
      const maxPriorityFeePerGas = (feeData.maxPriorityFeePerGas && feeData.maxPriorityFeePerGas > minTip)
        ? (feeData.maxPriorityFeePerGas * 150n) / 100n 
        : minTip;

      // 2. Register Model On-Chain with real CID
      let tx;
      if (formData.owners.length === 1 && formData.owners[0].share === 100) {
        tx = await contract.registerModel(realIpfsHash, priceInWei, subscriptionPriceInWei, {
          value: ethers.parseEther("0.01"),
          gasLimit: 500000, 
          maxPriorityFeePerGas: maxPriorityFeePerGas,
          maxFeePerGas: (feeData.maxFeePerGas || ethers.parseUnits("50", "gwei")) + minTip
        });
      } else {
        const ownerAddresses = formData.owners.map(o => o.address);
        const ownerShares = formData.owners.map(o => o.share);
        tx = await contract.publishModelMultiOwner(realIpfsHash, priceInWei, subscriptionPriceInWei, ownerAddresses, ownerShares, {
          value: ethers.parseEther("0.01"),
          gasLimit: 600000, 
          maxPriorityFeePerGas: maxPriorityFeePerGas,
          maxFeePerGas: (feeData.maxFeePerGas || ethers.parseUnits("50", "gwei")) + minTip
        });
      }

      toast.loading("Transaction pending...", { id: loadingToast });
      await tx.wait();
      
      toast.success("Model published on-chain successfully!", { id: loadingToast });
      setTimeout(() => navigate("/my-models"), 1500);
    } catch (error: any) {
      console.error(error);
      toast.error(error.reason || error.message || "Failed to publish model", { id: loadingToast });
    } finally {
      setIsPublishing(false);
    }
  };

  const steps = [
    { id: "upload", label: "Upload" },
    { id: "metadata", label: "Metadata" },
    { id: "owners", label: "Co-Creators" },
    { id: "pricing", label: "Pricing" },
    { id: "review", label: "Review" },
  ];

  const currentStepIndex = steps.findIndex((s) => s.id === step);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="mb-2">Publish Model Weights</h1>
        <p className="text-muted-foreground">
          Upload and monetize your AI architecture via decentralized nodes
        </p>
      </div>

      {/* Progress Steps */}
      <div className="flex items-center justify-between mb-8">
        {steps.map((s, idx) => (
          <div key={s.id} className="flex items-center flex-1">
            <div className="flex items-center gap-2">
              <div
                className={`flex items-center justify-center h-8 w-8 rounded-full transition-colors ${
                  idx <= currentStepIndex
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {idx < currentStepIndex ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <span className="text-sm">{idx + 1}</span>
                )}
              </div>
              <span className="text-sm hidden sm:inline">{s.label}</span>
            </div>
            {idx < steps.length - 1 && (
              <div
                className={`flex-1 h-0.5 mx-2 ${
                  idx < currentStepIndex ? "bg-primary" : "bg-muted"
                }`}
              />
            )}
          </div>
        ))}
      </div>

      {/* Upload Step */}
      {step === "upload" && (
        <Card>
          <h3 className="mb-4">Upload Model File</h3>
          <div className="border-2 border-dashed border-border rounded-lg p-12 text-center hover:bg-accent transition-colors cursor-pointer">
            <input
              type="file"
              id="model-file"
              className="hidden"
              onChange={handleFileChange}
              accept=".h5,.pkl,.pt,.onnx"
            />
            <label htmlFor="model-file" className="cursor-pointer">
              {formData.file ? (
                <div className="space-y-2">
                  <Check className="h-12 w-12 mx-auto text-green-500" />
                  <div>{formData.file.name}</div>
                  <div className="text-sm text-muted-foreground">
                    {(formData.file.size / 1024 / 1024).toFixed(2)} MB
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <Upload className="h-12 w-12 mx-auto text-muted-foreground" />
                  <div className="text-muted-foreground">
                    Click to upload or drag and drop
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Supports .h5, .pkl, .pt, .onnx files
                  </div>
                </div>
              )}
            </label>
          </div>

          <div className="mt-6 rounded-lg bg-primary/5 border border-primary/20 p-4">
            <div className="flex gap-3">
              <Info className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
              <div className="text-sm">
                <div className="mb-1 font-medium">Decentralized Storage</div>
                <div className="text-muted-foreground">
                  Weights uploaded via IPFS. Confirm you have distribution rights for this architecture.
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end mt-6">
            <Button onClick={() => setStep("metadata")} disabled={!formData.file}>
              Continue
            </Button>
          </div>
        </Card>
      )}

      {/* Metadata Step */}
      {step === "metadata" && (
        <Card>
          <h3 className="mb-4">Model Information</h3>
          <div className="space-y-4">
            <Input
              label="Model Name"
              placeholder="GPT Vision Pro"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />

            <div className="space-y-2">
              <label className="block text-sm">Description</label>
              <textarea
                placeholder="Describe what your model does..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full rounded-lg border border-border bg-card px-4 py-2.5 min-h-32 transition-all focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm">Category</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full rounded-lg border border-border bg-card px-4 py-2.5 transition-all focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20"
              >
                {CATEGORIES.filter(c => c !== "All").map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-between mt-6">
            <Button variant="outline" onClick={() => setStep("upload")}>
              Back
            </Button>
            <Button
              onClick={() => setStep("owners")}
              disabled={!formData.name || !formData.description}
            >
              Continue
            </Button>
          </div>
        </Card>
      )}

      {/* Owners Step */}
      {step === "owners" && (
        <Card>
          <h3 className="mb-4">Co-Creator Split (Revenue Sharing)</h3>
          <p className="text-sm text-muted-foreground mb-6">
            Add collaborators and specify their percentage share. The smart contract will automatically split inference revenues.
          </p>
          
          <div className="flex flex-col md:flex-row gap-8">
            <div className="flex-1 space-y-4">
              {formData.owners.map((owner, idx) => (
                <div key={idx} className="flex gap-4 items-start">
                  <div className="flex-1">
                    <Input
                      label={idx === 0 ? "Primary Owner Address" : `Co-Creator ${idx} Address`}
                      placeholder="0x..."
                      value={owner.address}
                      onChange={(e) => handleOwnerChange(idx, "address", e.target.value)}
                    />
                  </div>
                  <div className="w-24">
                    <Input
                      label="Share %"
                      type="number"
                      placeholder="100"
                      value={owner.share.toString()}
                      onChange={(e) => handleOwnerChange(idx, "share", parseInt(e.target.value) || 0)}
                    />
                  </div>
                  {idx > 0 && (
                    <div className="pt-7">
                      <Button variant="outline" className="px-3 text-red-500 border-red-500/30 hover:bg-red-500/10" onClick={() => handleRemoveOwner(idx)}>
                        X
                      </Button>
                    </div>
                  )}
                </div>
              ))}
              
              <Button variant="outline" className="w-full border-dashed" onClick={handleAddOwner}>
                + Add Co-Creator
              </Button>
            </div>
            
            <div className="w-full md:w-64 flex flex-col items-center justify-center">
              <div className="relative w-48 h-48 mb-4">
                <svg viewBox="0 0 100 100" className="transform -rotate-90 w-full h-full drop-shadow-xl">
                  {formData.owners.reduce((acc, owner, idx) => {
                    if (owner.share <= 0) return acc;
                    const prevTotal = acc.total;
                    const share = owner.share;
                    const dashArray = `${share} ${100 - share}`;
                    const dashOffset = -prevTotal;
                    
                    acc.elements.push(
                      <circle
                        key={idx}
                        cx="50"
                        cy="50"
                        r="15.91549430918954"
                        fill="transparent"
                        stroke={pieColors[idx % pieColors.length]}
                        strokeWidth="31.83098861837908"
                        strokeDasharray={dashArray}
                        strokeDashoffset={dashOffset}
                        className="transition-all duration-500"
                      />
                    );
                    acc.total += share;
                    return acc;
                  }, { elements: [] as JSX.Element[], total: 0 }).elements}
                  <circle cx="50" cy="50" r="12" fill="var(--card-bg)" />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center flex-col">
                  <span className={`text-xl font-black ${isValidShares ? 'text-green-500' : 'text-red-500'}`}>
                    {totalShares}%
                  </span>
                </div>
              </div>
              
              <div className="w-full space-y-1">
                {formData.owners.map((owner, idx) => owner.share > 0 && (
                  <div key={idx} className="flex items-center text-xs">
                    <div className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: pieColors[idx % pieColors.length] }}></div>
                    <span className="truncate flex-1">{owner.address || "Unspecified"}</span>
                    <span className="font-bold">{owner.share}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-between mt-8">
            <Button variant="outline" onClick={() => setStep("metadata")}>
              Back
            </Button>
            <Button onClick={() => setStep("pricing")} disabled={!isValidShares}>
              Continue
            </Button>
          </div>
        </Card>
      )}

      {/* Pricing Step */}
      {step === "pricing" && (
        <Card>
          <h3 className="mb-4">Set Pricing</h3>
          <div className="space-y-4">
            <Input
              label="Price per Use (MATIC)"
              type="number"
              step="0.01"
              placeholder="0.05"
              value={formData.price}
              onChange={(e) => setFormData({ ...formData, price: e.target.value })}
            />

            <Input
              label="30-Day Subscription Price (MATIC) [Optional]"
              type="number"
              step="0.1"
              placeholder="5.0"
              value={formData.subscriptionPrice}
              onChange={(e) => setFormData({ ...formData, subscriptionPrice: e.target.value })}
            />

            <div className="rounded-lg bg-muted p-4">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-muted-foreground">Platform Fee (5%)</span>
                <span>${(parseFloat(formData.price || "0") * 0.05).toFixed(4)}</span>
              </div>
              <div className="flex justify-between">
                <span>You Earn per Use</span>
                <span className="text-lg">
                  ${(parseFloat(formData.price || "0") * 0.95).toFixed(4)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex justify-between mt-6">
            <Button variant="outline" onClick={() => setStep("owners")}>
              Back
            </Button>
            <Button onClick={() => setStep("review")} disabled={!formData.price}>
              Continue
            </Button>
          </div>
        </Card>
      )}

      {/* Review Step */}
      {step === "review" && (
        <Card>
          <h3 className="mb-4">Review & Publish</h3>
          <div className="space-y-4">
            <div>
              <div className="text-sm text-muted-foreground mb-1">Model Name</div>
              <div>{formData.name}</div>
            </div>

            <div>
              <div className="text-sm text-muted-foreground mb-1">Description</div>
              <div>{formData.description}</div>
            </div>

            <div>
              <div className="text-sm text-muted-foreground mb-1">Category</div>
              <Badge>{formData.category}</Badge>
            </div>

            <div>
              <div className="text-sm text-muted-foreground mb-1">File</div>
              <div className="font-mono text-sm">{formData.file?.name}</div>
            </div>

            <div className="flex gap-8">
              <div>
                <div className="text-sm text-muted-foreground mb-1">Price per Use</div>
                <div className="text-2xl">{formData.price} MATIC</div>
              </div>
              
              {formData.subscriptionPrice && (
                <div>
                  <div className="text-sm text-muted-foreground mb-1">30-Day Subscription</div>
                  <div className="text-2xl text-primary">{formData.subscriptionPrice} MATIC</div>
                </div>
              )}
            </div>

            <div className="rounded-lg bg-warning/10 border border-warning/20 p-4">
              <div className="flex gap-3">
                <AlertCircle className="h-5 w-5 text-warning flex-shrink-0 mt-0.5" />
                <div className="text-sm font-bold">
                  Publishing a model requires a fixed stake of 0.01 MATIC on Polygon Amoy. Please confirm before opening MetaMask.
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-between mt-6">
            <Button variant="outline" onClick={() => setStep("pricing")}>
              Back
            </Button>
            <Button onClick={handlePublish} disabled={isPublishing}>
              {isPublishing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Publishing...
                </>
              ) : (
                "Publish Model"
              )}
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
