import { useLocation, useParams, useNavigate } from "react-router";
import { Card } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { Badge } from "../components/ui/Badge";
import { Copy, RotateCw, Star, CheckCircle2, Clock, DollarSign, Share2, Loader2 } from "lucide-react";
import { formatCurrency } from "../lib/utils";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { fetchModelById } from "../lib/api";

export function Results() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [model, setModel] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(0);
  const [hasRated, setHasRated] = useState(false);

  useEffect(() => {
    async function loadModel() {
      // If id is a requestId, we might need to get modelId from state or response
      const modelId = location.state?.modelId || "1";
      try {
        const data = await fetchModelById(modelId);
        setModel(data);
      } catch (error) {
        console.error("Failed to load model:", error);
      } finally {
        setLoading(false);
      }
    }
    loadModel();
  }, [id, location.state]);

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto py-20 text-center">
        <Loader2 className="h-10 w-10 text-primary animate-spin mx-auto mb-4" />
        <p className="text-muted-foreground font-bold">Loading results...</p>
      </div>
    );
  }

  if (!model) {
    return (
      <div className="max-w-2xl mx-auto">
        <Card className="text-center py-12">
          <div className="text-4xl mb-4">🔍</div>
          <h2 className="mb-4">Model not found</h2>
          <Button onClick={() => navigate("/")}>Back to Explore</Button>
        </Card>
      </div>
    );
  }

  const result = location.state?.output || `The architectural blueprint generation is complete. Your decentralized request ${id} has been processed successfully.`;

  const handleCopy = () => {
    navigator.clipboard.writeText(result);
    toast.success("Copied to clipboard");
  };

  const handleRerun = () => {
    navigate(`/inference/${id}`);
  };

  const handleRate = (stars: number) => {
    setRating(stars);
    setHasRated(true);
    toast.success(`Rated ${stars} stars`);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Success Banner */}
      <Card className="bg-success/5 border-success/20">
        <div className="flex items-center gap-3">
          <div className="rounded-full bg-success/10 p-2">
            <CheckCircle2 className="h-6 w-6 text-success" />
          </div>
          <div>
            <h3 className="text-success">Generation Results</h3>
            <p className="text-sm text-muted-foreground">
              Model executed on Slate-7A via Architect Network
            </p>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Output */}
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h3>Output</h3>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handleCopy}>
                  <Copy className="h-4 w-4 mr-1.5" />
                  Copy
                </Button>
                <Button variant="outline" size="sm">
                  <Share2 className="h-4 w-4 mr-1.5" />
                  Share
                </Button>
              </div>
            </div>

            <div className="rounded-lg bg-muted p-6 font-mono text-sm leading-relaxed whitespace-pre-wrap">
              {result}
            </div>
          </Card>

          {/* Rating */}
          <Card>
            <h3 className="mb-4">Rate This Output</h3>
            {hasRated ? (
              <div className="flex items-center gap-2 text-success">
                <CheckCircle2 className="h-5 w-5" />
                <span>Thank you for your feedback!</span>
              </div>
            ) : (
              <div>
                <p className="text-sm text-muted-foreground mb-4">
                  How would you rate the quality of this generation?
                </p>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((stars) => (
                    <button
                      key={stars}
                      onClick={() => handleRate(stars)}
                      className="transition-transform hover:scale-110"
                    >
                      <Star
                        className={`h-8 w-8 ${
                          stars <= rating
                            ? "fill-warning text-warning"
                            : "text-muted-foreground"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Execution Metadata */}
          <Card>
            <h4 className="mb-4 text-sm text-muted-foreground uppercase tracking-wide">
              Execution Details
            </h4>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-primary/10 p-2">
                  <Clock className="h-4 w-4 text-primary" />
                </div>
                <div className="flex-1">
                  <div className="text-xs text-muted-foreground mb-0.5">Time</div>
                  <div className="text-sm font-medium">1.24s</div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-success/10 p-2">
                  <DollarSign className="h-4 w-4 text-success" />
                </div>
                <div className="flex-1">
                  <div className="text-xs text-muted-foreground mb-0.5">Cost</div>
                  <div className="text-sm font-medium">{formatCurrency(model.pricePerUse)}</div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-warning/10 p-2">
                  <CheckCircle2 className="h-4 w-4 text-warning" />
                </div>
                <div className="flex-1">
                  <div className="text-xs text-muted-foreground mb-0.5">Status</div>
                  <Badge variant="success">Complete</Badge>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-primary/10 p-2">
                  <Share2 className="h-4 w-4 text-primary" />
                </div>
                <div className="flex-1">
                  <div className="text-xs text-muted-foreground mb-0.5">Executed By (Node)</div>
                  <div className="text-sm font-mono text-primary">{location.state?.executedBy || "node_alpha"}</div>
                </div>
              </div>
            </div>
          </Card>

          {/* Tokenomics & Incentives */}
          <Card className="bg-primary/5 border-primary/20">
            <h4 className="mb-4 text-sm text-primary uppercase tracking-wide font-black">
              Tokenomics Breakdown
            </h4>
            <div className="space-y-3">
              {location.state?.useSubscription ? (
                <div className="p-4 bg-success/10 rounded-lg text-center">
                  <div className="font-bold text-success mb-2">Subscription Active</div>
                  <div className="text-sm text-success/80">0 MATIC Transferred</div>
                  <div className="text-xs text-muted-foreground mt-3">
                    Node {location.state?.executedBy || "node_alpha"} computed this request. Settlement logic bypassed due to active subscription.
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">Developer Payout (90%)</span>
                    <span className="font-medium text-success">
                      {formatCurrency((model.pricePerUse || 0) * 0.90)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">Node Reward (5%)</span>
                    <span className="font-medium text-primary">
                      {formatCurrency((model.pricePerUse || 0) * 0.05)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">Platform Fee (5%)</span>
                    <span className="font-medium">
                      {formatCurrency((model.pricePerUse || 0) * 0.05)}
                    </span>
                  </div>
                  <div className="pt-3 mt-3 border-t border-border/50 text-xs text-muted-foreground">
                    <span className="font-bold text-primary mr-1">Incentive Active:</span> 
                    Node {location.state?.executedBy || "node_alpha"} successfully computed the inference and received an automated execution reward.
                  </div>
                </>
              )}
            </div>
          </Card>

          {/* Model Info */}
          <Card>
            <h4 className="mb-3 text-sm text-muted-foreground uppercase tracking-wide">
              Model Used
            </h4>
            <div className="flex items-center justify-between mb-3">
              <div>
                <div className="font-medium mb-0.5">{model.name}</div>
                <div className="text-sm text-muted-foreground">by {model.author}</div>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => navigate(`/model/${model.id}`)}
            >
              View Details
            </Button>
          </Card>

          {/* Actions */}
          <div className="space-y-2">
            <Button className="w-full" onClick={handleRerun}>
              <RotateCw className="h-4 w-4 mr-2" />
              Re-run Model
            </Button>
            <Button variant="outline" className="w-full" onClick={() => navigate("/")}>
              Explore More Models
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
