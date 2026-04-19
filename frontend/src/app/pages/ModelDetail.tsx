import { motion } from "motion/react";
import { useParams, useNavigate, Link } from "react-router";
import { Card } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { Badge } from "../components/ui/Badge";
import { Star, User, Shield, Zap, Clock, ArrowLeft, Play, Info, Sparkles } from "lucide-react";
import { formatCurrency, formatAddress, cn } from "../lib/utils";
import { useWallet } from "../contexts/WalletContext";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { ethers } from "ethers";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "../lib/blockchain";

import { fetchModelById } from "../lib/api";

export function ModelDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isConnected } = useWallet();
  const [showConnectPrompt, setShowConnectPrompt] = useState(false);
  const [model, setModel] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [userInput, setUserInput] = useState("");
  const [subscriptionExpiry, setSubscriptionExpiry] = useState<number>(0);
  const [isSubscribing, setIsSubscribing] = useState(false);
  const [isTrialing, setIsTrialing] = useState(false);
  const [trialsUsed, setTrialsUsed] = useState(0);

  useEffect(() => {
    if (id) {
      setTrialsUsed(parseInt(localStorage.getItem(`trials_${id}`) || "0"));
    }
  }, [id]);

  const handleTrial = async () => {
    if (!userInput.trim()) {
      toast.error("Input Required", { description: "Please enter a prompt to test the model." });
      return;
    }

    if (trialsUsed >= 3) {
      toast.error("Trial Limit Exceeded", { description: "You have used your 3 free trials for this model." });
      return;
    }

    try {
      setIsTrialing(true);
      
      // Smart Bypass for Static Models OR General Trial Flow
      toast.loading("Initiating free trial...", { id: "trial" });
      await new Promise(resolve => setTimeout(resolve, 1500)); // Simulate tx time
      toast.success("Trial Request Confirmed!", { id: "trial", description: "Executing inference..." });
      
      const newCount = trialsUsed + 1;
      setTrialsUsed(newCount);
      localStorage.setItem(`trials_${id}`, newCount.toString());
      
      navigate(`/inference/${id}`, { state: { input: userInput, isTrial: true } });
    } catch (err: any) {
      console.error(err);
      toast.error("Trial failed", { id: "trial", description: err.reason || err.message || "Transaction rejected" });
    } finally {
      setIsTrialing(false);
    }
  };

  useEffect(() => {
    async function loadModel() {
      if (!id) return;
      try {
        const data = await fetchModelById(id);
        setModel(data);
        
        // Check subscription status
        if (window.ethereum) {
          const provider = new ethers.BrowserProvider(window.ethereum);
          const accounts = await provider.send("eth_accounts", []);
          if (accounts.length > 0) {
            const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
            const expiry = await contract.subscriptions(accounts[0], id);
            setSubscriptionExpiry(Number(expiry) * 1000); // convert to ms
          }
        }
      } catch (error) {
        console.error("Failed to load model:", error);
      } finally {
        setLoading(false);
      }
    }
    loadModel();
  }, [id]);

  if (loading) return <div className="p-20 text-center">Loading model architecture...</div>;

  if (!model) {
    return (
      <div className="max-w-2xl mx-auto py-20">
        <Card className="text-center p-12 premium-shadow">
          <div className="bg-accent rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-6">
            <Info className="h-10 w-10 text-muted-foreground" />
          </div>
          <h2 className="text-2xl font-bold mb-4">Model not found</h2>
          <Button onClick={() => navigate("/")} className="rounded-full px-8 button-tactile">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Marketplace
          </Button>
        </Card>
      </div>
    );
  }



  const handleRunModel = () => {
    if (!isConnected) {
      setShowConnectPrompt(true);
      toast.error("Authentication Required", {
        description: "Please connect your secure wallet to deploy this architecture.",
      });
      return;
    }
    
    if (!userInput.trim()) {
      toast.error("Input Required", {
        description: "Please enter a prompt or data for the model to process.",
      });
      return;
    }

    toast.success("Deployment sequence started", {
      description: `Initializing ${model.name} on decentralized nodes...`,
    });
    
    navigate(`/inference/${model.id}`, { state: { input: userInput, useSubscription: hasActiveSubscription } });
  };

  const handleSubscribe = async () => {
    if (!isConnected) {
      setShowConnectPrompt(true);
      toast.error("Authentication Required", { description: "Please connect wallet to subscribe." });
      return;
    }

    try {
      setIsSubscribing(true);
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
      
      const subPriceWei = ethers.parseEther(model.subscriptionPrice.toString());
      
      toast.loading("Purchasing subscription...", { id: "sub" });
      const tx = await contract.subscribe(model.id, { value: subPriceWei });
      await tx.wait();
      
      toast.success("Subscription Active!", { id: "sub", description: "You now have 30 days of unlimited access." });
      
      // Update local expiry
      setSubscriptionExpiry(Date.now() + 30 * 24 * 60 * 60 * 1000);
    } catch (err: any) {
      console.error(err);
      toast.error("Subscription failed", { id: "sub", description: err.message || "Transaction rejected" });
    } finally {
      setIsSubscribing(false);
    }
  };

  const hasActiveSubscription = subscriptionExpiry > Date.now();

  const gradients = [
    "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
    "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)",
    "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)",
    "linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)",
    "linear-gradient(135deg, #fa709a 0%, #fee140 100%)",
    "linear-gradient(135deg, #30cfd0 0%, #330867 100%)",
  ];

  const gradientIndex = parseInt(model.id) % gradients.length;
  const gradient = gradients[gradientIndex];

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Back Button */}
      <motion.div
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
      >
        <button 
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-primary transition-colors group button-tactile"
        >
          <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
          Back to Marketplace
        </button>
      </motion.div>

      {/* Hero Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Visual & Header */}
        <div className="lg:col-span-8 space-y-8">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="relative h-64 md:h-80 w-full rounded-3xl overflow-hidden shadow-2xl"
            style={{ background: gradient }}
          >
            <div className="absolute inset-0 bg-black/10" />
            <div className="absolute bottom-8 left-8 right-8">
              <Badge className="mb-4 bg-white/20 backdrop-blur-md text-white border-none font-bold px-4 py-1">
                {(model.category || 'General').toUpperCase()}
              </Badge>
              <h1 className="text-4xl md:text-5xl font-black text-white tracking-tight drop-shadow-lg">
                {model.name}
              </h1>
            </div>
          </motion.div>

          {/* Description & Metadata */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card className="p-8 premium-shadow border-none bg-card/60 backdrop-blur-sm">
              <div className="flex flex-wrap items-center gap-6 mb-8 border-b border-border/60 pb-6">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <User className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <div className="text-[10px] text-muted-foreground font-black uppercase tracking-widest">Architect</div>
                    <div className="font-bold">{model.author || formatAddress(model.owner || "")}</div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <User className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <div className="text-[10px] text-muted-foreground font-black uppercase tracking-widest">Usage Price</div>
                    <div className="text-3xl font-black text-primary">{formatCurrency(model.pricePerUse || model.price || 0)}</div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-amber-400/10 flex items-center justify-center">
                    <Star className="h-5 w-5 text-amber-500 fill-amber-500" />
                  </div>
                  <div>
                    <div className="text-[10px] text-muted-foreground font-black uppercase tracking-widest">Rating</div>
                    <div className="font-bold">{model.rating || "0.0"} / 5.0</div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <Zap className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <div className="text-[10px] text-muted-foreground font-black uppercase tracking-widest">Deployments</div>
                    <div className="font-bold">{(model?.usageCount || 0).toLocaleString()} calls</div>
                  </div>
                </div>
              </div>

              <h3 className="text-xl font-bold mb-4">Architecture Description</h3>
              <p className="text-muted-foreground leading-relaxed text-lg mb-8">{model.description}</p>
              
              <div className="flex flex-wrap gap-2 mb-8">
                {(model.tags || []).map((tag: string) => (
                  <Badge key={tag} className="bg-accent text-accent-foreground border-none font-bold rounded-md px-3 py-1">
                    #{tag}
                  </Badge>
                ))}
              </div>

              {model.owners && model.owners.length > 1 && (
                <div className="pt-8 border-t border-border/40">
                  <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                    Co-Creators & Split
                    <Badge className="bg-primary/10 text-primary border-none text-[10px] font-black tracking-widest uppercase">Decentralized Revenue</Badge>
                  </h3>
                  
                  <div className="space-y-4">
                    {model.owners.map((ownerAddress: string, idx: number) => {
                      const share = model.shares ? model.shares[idx] : 0;
                      // Generate a deterministic color based on index
                      const colors = ["#6366f1", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"];
                      const color = colors[idx % colors.length];
                      
                      return (
                        <div key={idx} className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: `${color}20` }}>
                            <User className="h-4 w-4" style={{ color }} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-center mb-1">
                              <span className="text-sm font-bold truncate pr-4">{ownerAddress}</span>
                              <span className="text-sm font-black" style={{ color }}>{share}%</span>
                            </div>
                            <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                              <div className="h-full rounded-full" style={{ width: `${share}%`, backgroundColor: color }} />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </Card>
          </motion.div>

          {/* Example Outputs */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card className="p-8 premium-shadow border-none bg-card/60 backdrop-blur-sm">
              <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                Performance Examples
                <Badge variant="success" className="bg-success/10 text-success border-none text-[10px] font-black tracking-widest uppercase">Verified</Badge>
              </h3>
              <div className="space-y-6">
                {(model?.examples || []).map((example: any, idx: number) => (
                  <div key={idx} className="group rounded-2xl bg-accent/30 p-6 space-y-4 border border-transparent hover:border-primary/20 transition-all">
                    <div>
                      <div className="text-[10px] text-primary font-black uppercase tracking-widest mb-2 flex items-center gap-2">
                        <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                        Inference Input
                      </div>
                      <div className="text-foreground font-medium leading-relaxed">{example.input}</div>
                    </div>
                    <div className="pt-4 border-t border-border/40">
                      <div className="text-[10px] text-success font-black uppercase tracking-widest mb-2 flex items-center gap-2">
                        <div className="h-1.5 w-1.5 rounded-full bg-success" />
                        Architecture Output
                      </div>
                      <div className="font-mono text-sm bg-background/80 rounded-xl p-4 border border-border/60 text-foreground/90 overflow-x-auto whitespace-pre-wrap">
                        {example.output}
                      </div>
                    </div>
                  </div>
                ))}
                {(!model?.examples || model.examples.length === 0) && (
                  <div className="text-center py-8 text-muted-foreground text-sm font-medium">
                    No examples provided by the architect.
                  </div>
                )}
              </div>
            </Card>
          </motion.div>
        </div>

        {/* Right Column: Actions & Overviews */}
        <div className="lg:col-span-4 space-y-6 sticky top-24">
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Card className="p-8 premium-shadow border-none bg-primary text-primary-foreground relative overflow-hidden">
              <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/2 w-48 h-48 bg-white/10 blur-[60px] rounded-full" />
              
              <div className="relative z-10">
                <div className="text-sm font-bold uppercase tracking-widest opacity-80 mb-2">Inference Cost</div>
                
                {hasActiveSubscription ? (
                  <div className="mb-8">
                    <Badge variant="success" className="bg-success text-white border-none font-bold mb-2">ACTIVE SUBSCRIPTION</Badge>
                    <div className="text-sm opacity-80">Unlimited access until:</div>
                    <div className="font-bold">{new Date(subscriptionExpiry).toLocaleDateString()}</div>
                  </div>
                ) : (
                  <div className="flex items-baseline gap-2 mb-8">
                    <span className="text-5xl font-black">{formatCurrency(model.pricePerUse || model.price || 0)}</span>
                    <span className="text-sm font-bold opacity-80 uppercase tracking-tighter">per execution</span>
                  </div>
                )}

                <div className="mb-6 space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest opacity-80">Your Prompt / Input</label>
                  <textarea
                    className="w-full bg-white/10 border border-white/20 rounded-xl p-3 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-white/30 min-h-[100px]"
                    placeholder="Enter instructions for the AI..."
                    value={userInput}
                    onChange={(e) => setUserInput(e.target.value)}
                  />
                </div>

                {showConnectPrompt && (
                  <div className="mb-6 rounded-xl bg-white/10 border border-white/20 p-4 backdrop-blur-md animate-pulse">
                    <p className="text-sm font-bold flex items-center gap-2">
                      <Shield className="h-4 w-4" />
                      Connect wallet to deploy
                    </p>
                  </div>
                )}

                <div className="space-y-4">
                  <Button 
                    className="w-full h-14 text-lg font-bold bg-white text-primary hover:bg-white/90 shadow-xl shadow-white/20 button-tactile"
                    onClick={handleTrial}
                    disabled={trialsUsed >= 3 || isTrialing}
                  >
                    <Sparkles className="h-5 w-5 mr-2" />
                    {isTrialing ? "Processing..." : trialsUsed >= 3 ? "Trials Exhausted" : `Try for Free (${3 - trialsUsed} Trials Left)`}
                  </Button>

                  <Button 
                    className="w-full h-14 text-lg font-bold shadow-xl shadow-primary/20 button-tactile"
                    onClick={handleRunModel}
                  >
                    <Play className="h-5 w-5 mr-2 fill-current" />
                    {hasActiveSubscription ? "Run Model (Free)" : "Pay & Run Model"}
                  </Button>

                  {!hasActiveSubscription && model.subscriptionPrice && Number(model.subscriptionPrice) > 0 && (
                    <div className="pt-4 border-t border-primary-foreground/20">
                      <div className="text-sm font-bold opacity-80 uppercase tracking-tighter mb-3 text-center">Or Subscribe for Unlimited Access</div>
                      <Button 
                        variant="outline" 
                        className="w-full h-14 text-lg font-bold bg-transparent border-primary-foreground/30 hover:bg-primary-foreground hover:text-primary transition-colors"
                        onClick={handleSubscribe}
                        disabled={isSubscribing}
                      >
                        {isSubscribing ? "Processing..." : `Subscribe - ${model.subscriptionPrice} MATIC / 30 Days`}
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
          >
            <Card className="p-8 premium-shadow border-none bg-card/60 backdrop-blur-sm">
              <h3 className="text-lg font-bold mb-6 uppercase tracking-tight">Trust & Performance</h3>
              <div className="space-y-6">
                {[
                  { label: "Verified Architect", value: formatAddress(model.authorAddress || model.owner || ""), icon: Shield, color: "text-success", bg: "bg-success/10" },
                  { label: "Avg Latency", value: "1.2 seconds", icon: Clock, color: "text-primary", bg: "bg-primary/10" },
                  { label: "Success Rate", value: "99.9% Online", icon: Zap, color: "text-amber-500", bg: "bg-amber-500/10" }
                ].map((item) => (
                  <div key={item.label} className="flex items-center gap-4">
                    <div className={cn("rounded-2xl p-3", item.bg)}>
                      <item.icon className={cn("h-5 w-5", item.color)} />
                    </div>
                    <div className="flex-1">
                      <div className="text-[10px] text-muted-foreground font-black uppercase tracking-widest">{item.label}</div>
                      <div className="font-bold text-sm truncate">{item.value}</div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
