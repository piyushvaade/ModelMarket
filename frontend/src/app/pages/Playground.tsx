import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { Card } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { Badge } from "../components/ui/Badge";
import { fetchModels, submitTrial, fetchInferenceStatus, rateModel } from "../lib/api";
import { toast } from "sonner";
import { Play, Star, AlertTriangle, ExternalLink } from "lucide-react";
import { Link } from "react-router";
import { cn } from "../lib/utils";
import { useWallet } from "../contexts/WalletContext";

export function Playground() {
  const { isConnected, address } = useWallet();
  const [models, setModels] = useState<any[]>([]);
  const [selectedModelIds, setSelectedModelIds] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [results, setResults] = useState<Record<string, any>>({});
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const data = await fetchModels();
        setModels(data.models);
      } catch (err) {
        toast.error("Failed to load models");
      }
    }
    load();
  }, []);

  const toggleModel = (id: string) => {
    if (selectedModelIds.includes(id)) {
      setSelectedModelIds(prev => prev.filter(m => m !== id));
    } else {
      if (selectedModelIds.length >= 3) {
        toast.error("You can compare up to 3 models at a time");
        return;
      }
      setSelectedModelIds(prev => [...prev, id]);
    }
  };

  const handleRunComparison = async () => {
    if (selectedModelIds.length === 0) {
      toast.error("Please select at least one model to compare");
      return;
    }
    if (!input.trim()) {
      toast.error("Please enter a prompt");
      return;
    }

    setIsProcessing(true);
    
    const newResults: Record<string, any> = {};
    selectedModelIds.forEach(id => {
      newResults[id] = { status: 'loading', output: '', error: '', ratingSubmitted: false };
    });
    setResults(newResults);

    await Promise.all(selectedModelIds.map(async (modelId) => {
      try {
        const res = await submitTrial({ modelId, input, userWallet: address || undefined });
        
        return new Promise<void>((resolve) => {
          const poll = setInterval(async () => {
            try {
              const status = await fetchInferenceStatus(res.requestId);
              if (status.status === 'completed') {
                clearInterval(poll);
                setResults(prev => ({
                  ...prev,
                  [modelId]: { ...prev[modelId], status: 'success', output: status.output, trialsRemaining: res.trialsRemaining }
                }));
                resolve();
              } else if (status.status === 'failed') {
                clearInterval(poll);
                setResults(prev => ({
                  ...prev,
                  [modelId]: { ...prev[modelId], status: 'error', error: 'Inference failed' }
                }));
                resolve();
              }
            } catch(e) {
              clearInterval(poll);
              setResults(prev => ({
                ...prev,
                [modelId]: { ...prev[modelId], status: 'error', error: 'Polling failed' }
              }));
              resolve();
            }
          }, 1500);
        });

      } catch (err: any) {
        const exhausted = err.message.includes("limit");
        setResults(prev => ({
          ...prev,
          [modelId]: { 
            ...prev[modelId], 
            status: exhausted ? 'exhausted' : 'error', 
            error: err.message || 'Trial request failed' 
          }
        }));
      }
    }));

    setIsProcessing(false);
  };

  const handleRate = async (modelId: string, rating: number) => {
    try {
      await rateModel(modelId, rating);
      setResults(prev => ({
        ...prev,
        [modelId]: { ...prev[modelId], ratingSubmitted: true }
      }));
      toast.success("Rating submitted");
    } catch(err) {
      toast.error("Failed to submit rating");
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-black mb-4">Model Playground</h1>
        <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
          Try models for free, compare their outputs side-by-side, and decide which architecture best fits your needs.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <div className="lg:col-span-1 space-y-6">
          <Card className="p-6 premium-shadow bg-card/60 backdrop-blur-sm border-none">
            <h3 className="font-bold text-lg mb-4">1. Select Models (Max 3)</h3>
            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
              {models.map(model => (
                <div 
                  key={model.id}
                  onClick={() => toggleModel(model.id)}
                  className={cn(
                    "p-3 rounded-xl border cursor-pointer transition-all",
                    selectedModelIds.includes(model.id) 
                      ? "border-primary bg-primary/10 shadow-sm" 
                      : "border-border/40 bg-background/50 hover:border-primary/40"
                  )}
                >
                  <div className="font-bold text-sm">{model.name}</div>
                  <div className="text-[10px] text-muted-foreground uppercase tracking-widest">{model.category}</div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="lg:col-span-3 space-y-6">
          <Card className="p-6 premium-shadow bg-card/60 backdrop-blur-sm border-none">
            <h3 className="font-bold text-lg mb-4">2. Enter Prompt</h3>
            <textarea
              className="w-full bg-background border border-border/60 rounded-xl p-4 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 min-h-[120px]"
              placeholder="E.g. Analyze the sentiment of this text..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <div className="mt-4 flex justify-end">
              <Button 
                onClick={handleRunComparison} 
                disabled={isProcessing || selectedModelIds.length === 0}
                className="rounded-full px-8 font-black button-tactile"
              >
                {isProcessing ? 'Processing Trials...' : 'Run Comparison'}
                {!isProcessing && <Play className="h-4 w-4 ml-2" />}
              </Button>
            </div>
          </Card>

          {Object.keys(results).length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {selectedModelIds.map(modelId => {
                const model = models.find(m => m.id === modelId);
                const res = results[modelId];
                if (!model || !res) return null;

                return (
                  <motion.div key={modelId} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
                    <Card className="p-6 premium-shadow h-full flex flex-col bg-card/60 backdrop-blur-sm border-none">
                      <div className="flex justify-between items-start mb-4 pb-4 border-b border-border/40">
                        <div>
                          <h4 className="font-black text-lg">{model.name}</h4>
                          <Badge className="mt-1 bg-primary/10 text-primary border-none text-[10px]">TRIAL MODE</Badge>
                        </div>
                        <Link to={`/model/${model.id}`} className="p-2 hover:bg-accent rounded-full transition-colors">
                          <ExternalLink className="h-4 w-4 text-muted-foreground" />
                        </Link>
                      </div>

                      <div className="flex-1">
                        {res.status === 'loading' && (
                          <div className="flex items-center justify-center h-40">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                          </div>
                        )}
                        
                        {res.status === 'success' && (
                          <div className="space-y-4">
                            <div className="bg-background/80 p-4 rounded-xl font-mono text-sm border border-border/60 whitespace-pre-wrap max-h-[300px] overflow-y-auto">
                              {res.output}
                            </div>
                            <div className="text-center pt-2">
                              {!res.ratingSubmitted ? (
                                <div>
                                  <span className="text-xs font-bold text-muted-foreground">Rate this model:</span>
                                  <div className="flex justify-center gap-1 mt-2">
                                    {[1, 2, 3, 4, 5].map(star => (
                                      <Star
                                        key={star}
                                        className="h-5 w-5 cursor-pointer text-muted-foreground hover:text-amber-500 hover:fill-amber-500 transition-colors"
                                        onClick={() => handleRate(modelId, star)}
                                      />
                                    ))}
                                  </div>
                                </div>
                              ) : (
                                <Badge variant="success" className="bg-success/10 text-success">Rated!</Badge>
                              )}
                            </div>
                          </div>
                        )}

                        {res.status === 'exhausted' && (
                          <div className="bg-red-500/10 border border-red-500/30 p-6 rounded-xl text-center h-full flex flex-col justify-center">
                            <AlertTriangle className="h-8 w-8 text-red-500 mx-auto mb-3" />
                            <h5 className="font-bold text-red-500 mb-2">Trials Exhausted</h5>
                            <p className="text-xs text-muted-foreground mb-4">You've reached the free limit for this model.</p>
                            <Link to={`/model/${model.id}`}>
                              <Button size="sm" className="rounded-full w-full">Upgrade to Full</Button>
                            </Link>
                          </div>
                        )}

                        {res.status === 'error' && (
                          <div className="text-red-500 text-sm p-4 bg-red-500/10 rounded-xl">
                            {res.error}
                          </div>
                        )}
                      </div>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
