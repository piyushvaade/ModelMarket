import { motion } from "motion/react";
import { useParams, useNavigate } from "react-router";
import { Card } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { Badge } from "../components/ui/Badge";
import { Star, User, Shield, Zap, Clock, ArrowLeft, Play, Info, AlertTriangle, Wand2 } from "lucide-react";
import { formatCurrency, formatAddress, cn } from "../lib/utils";
import { useWallet } from "../contexts/WalletContext";
import { useState, useEffect } from "react";
import { toast } from "sonner";

import { fetchModelById, submitTrial, rateModel, fetchInferenceStatus } from "../lib/api";

export function ModelDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isConnected } = useWallet();
  const [showConnectPrompt, setShowConnectPrompt] = useState(false);
  const [model, setModel] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [userInput, setUserInput] = useState("");
  const [trialStatus, setTrialStatus] = useState<'idle'|'loading'|'success'|'error'|'exhausted'>('idle');
  const [trialOutput, setTrialOutput] = useState("");
  const [trialCount, setTrialCount] = useState<number | null>(null);
  const [userRating, setUserRating] = useState(0);
  const [ratingSubmitted, setRatingSubmitted] = useState(false);

  useEffect(() => {
    async function loadModel() {
      if (!id) return;
      try {
        const data = await fetchModelById(id);
        setModel(data);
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
    
    navigate(`/inference/${model.id}`, { state: { input: userInput } });
  };

  const handleFreeTrial = async () => {
    if (!userInput.trim()) {
      toast.error("Input Required", { description: "Please enter a prompt." });
      return;
    }
    setTrialStatus('loading');
    setTrialOutput("");
    try {
      const result = await submitTrial({ modelId: model.id, input: userInput });
      setTrialCount(result.trialsRemaining);
      
      // Poll for result
      const poll = setInterval(async () => {
        try {
          const status = await fetchInferenceStatus(result.requestId);
          if (status.status === 'completed') {
            clearInterval(poll);
            setTrialOutput(status.output);
            setTrialStatus('success');
            toast.success("Trial inference completed!");
          } else if (status.status === 'failed') {
            clearInterval(poll);
            setTrialStatus('error');
            toast.error("Trial failed");
          }
        } catch(e) {
          clearInterval(poll);
          setTrialStatus('error');
        }
      }, 1500);
    } catch (err: any) {
      if (err.message.includes("limit")) {
        setTrialStatus('exhausted');
      } else {
        setTrialStatus('error');
      }
      toast.error(err.message || "Trial failed");
    }
  };

  const handleRate = async (stars: number) => {
    setUserRating(stars);
    try {
      await rateModel(model.id, stars);
      setRatingSubmitted(true);
      toast.success("Thank you for your rating!");
    } catch (err: any) {
      toast.error("Failed to submit rating");
    }
  };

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
              <Badge className="mb-4 bg-white/20 backdrop-blur-md text-white border-none font-bold px-4 py-1 mr-2">
                {model.category.toUpperCase()}
              </Badge>
              {model.isFlagged && (
                <Badge variant="destructive" className="mb-4 bg-red-500 text-white border-none font-bold px-4 py-1">
                  <AlertTriangle className="h-3 w-3 mr-1 inline" /> FLAGGED
                </Badge>
              )}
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
                    <div className="font-bold">{model.author}</div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-amber-400/10 flex items-center justify-center">
                    <Star className="h-5 w-5 text-amber-500 fill-amber-500" />
                  </div>
                  <div>
                    <div className="text-[10px] text-muted-foreground font-black uppercase tracking-widest">Rating</div>
                    <div className="font-bold">{model.rating} / 5.0</div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <Zap className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <div className="text-[10px] text-muted-foreground font-black uppercase tracking-widest">Deployments</div>
                    <div className="font-bold">{model.usageCount.toLocaleString()} calls</div>
                  </div>
                </div>
              </div>

              <h3 className="text-xl font-bold mb-4">Architecture Description</h3>
              <p className="text-muted-foreground leading-relaxed text-lg mb-8">{model.description}</p>
              
              <div className="flex flex-wrap gap-2">
                {model.tags.map((tag) => (
                  <Badge key={tag} className="bg-accent text-accent-foreground border-none font-bold rounded-md px-3 py-1">
                    #{tag}
                  </Badge>
                ))}
              </div>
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
                {model.examples.map((example, idx) => (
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
                <div className="flex items-baseline gap-2 mb-8">
                  <span className="text-5xl font-black">{formatCurrency(model.pricePerUse)}</span>
                  <span className="text-sm font-bold opacity-80 uppercase tracking-tighter">per execution</span>
                </div>

                <div className="mb-6 space-y-2">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] font-black uppercase tracking-widest opacity-80">Your Prompt / Input</label>
                    <button 
                      onClick={() => setUserInput(
                        model.id === "1" ? "The model performed exceptionally well in the benchmarks." :
                        model.id === "2" ? "DeFi (Decentralized Finance) is a revolutionary shift in the financial world..." :
                        "Bonjour, comment allez-vous aujourd'hui?"
                      )}
                      className="text-[9px] font-black uppercase tracking-widest text-white/80 hover:text-white flex items-center gap-1 transition-colors"
                    >
                      <Wand2 className="h-2.5 w-2.5" /> Sample
                    </button>
                  </div>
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

                {model.isFlagged ? (
                  <div className="mt-4 text-center p-4 bg-red-500/20 rounded-xl border border-red-500/50 backdrop-blur-sm">
                    <AlertTriangle className="h-8 w-8 text-red-400 mx-auto mb-2" />
                    <p className="text-sm font-bold text-white mb-2">Model Suspended</p>
                    <p className="text-xs text-white/80">This model has been flagged for poor quality. New deployments are disabled.</p>
                  </div>
                ) : (
                  <>
                    <Button 
                      size="lg" 
                      variant="secondary" 
                      className="w-full rounded-full h-14 font-black text-lg shadow-xl shadow-black/10 hover:scale-[1.02] active:scale-[0.98] transition-all button-tactile"
                      onClick={handleRunModel}
                    >
                      <Play className="h-5 w-5 mr-2 fill-current" />
                      Deploy Model
                    </Button>

                    {trialStatus !== 'exhausted' ? (
                      <Button 
                        size="lg" 
                        variant="outline" 
                        className="w-full rounded-full h-14 font-black text-lg mt-3 border-white/20 hover:bg-white/10"
                        onClick={handleFreeTrial}
                        disabled={trialStatus === 'loading'}
                      >
                        {trialStatus === 'loading' ? 'Running Trial...' : 'Try for Free'}
                      </Button>
                    ) : (
                      <div className="mt-4 text-center p-3 bg-red-500/20 rounded-xl border border-red-500/30">
                        <p className="text-sm font-bold text-white mb-2">Trial limit reached</p>
                        <p className="text-xs text-white/70 mb-3">Upgrade to Full Access (MetaMask) to continue.</p>
                      </div>
                    )}
                    
                    {trialCount !== null && trialCount > 0 && trialStatus !== 'exhausted' && (
                      <p className="text-center text-xs opacity-70 mt-3">{trialCount} free trials remaining</p>
                    )}
                  </>
                )}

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
                  { label: "Verified Architect", value: formatAddress(model.authorAddress), icon: Shield, color: "text-success", bg: "bg-success/10" },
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

          {/* Trial Output & Rating section */}
          {trialStatus === 'success' && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
              <Card className="p-6 premium-shadow border-none bg-card/60 backdrop-blur-sm">
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                  Trial Output <Badge variant="secondary" className="bg-blue-500/10 text-blue-500 text-[10px] border-none font-black tracking-widest uppercase">FREE TRIAL</Badge>
                </h3>
                <div className="bg-background/80 p-4 rounded-xl font-mono text-sm border border-border/60 mb-6 whitespace-pre-wrap">
                  {trialOutput}
                </div>
                
                {!ratingSubmitted ? (
                  <div className="text-center">
                    <p className="text-sm font-bold mb-3">Rate this model</p>
                    <div className="flex items-center justify-center gap-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={cn("h-8 w-8 cursor-pointer transition-colors", userRating >= star ? "text-amber-500 fill-amber-500" : "text-muted-foreground hover:text-amber-500/50")}
                          onClick={() => handleRate(star)}
                          onMouseEnter={() => setUserRating(star)}
                        />
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-center text-success font-bold text-sm bg-success/10 p-3 rounded-lg">
                    Rating submitted successfully!
                  </div>
                )}
              </Card>
            </motion.div>
          )}

        </div>
      </div>
    </div>
  );
}
