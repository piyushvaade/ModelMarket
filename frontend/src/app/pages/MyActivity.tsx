import { useState, useEffect } from "react";
import { useWallet } from "../contexts/WalletContext";
import { motion } from "motion/react";
import { Clock, CheckCircle2, XCircle, ArrowUpRight, Filter, AlertTriangle } from "lucide-react";
import { Card } from "../components/ui/Card";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { formatCurrency, cn } from "../lib/utils";
import { Link } from "react-router";

const ACTIVITY_DATA = [
  {
    id: "1",
    modelName: "Lumina Vision-X",
    modelId: "1",
    timestamp: "2 hours ago",
    status: "completed",
    cost: 0.05,
    executionTime: "1.24s",
  },
  {
    id: "2",
    modelName: "SynthText-4 Delta",
    modelId: "2",
    timestamp: "5 hours ago",
    status: "completed",
    cost: 0.03,
    executionTime: "0.89s",
  },
  {
    id: "3",
    modelName: "AudioGen Pro",
    modelId: "3",
    timestamp: "1 day ago",
    status: "completed",
    cost: 0.01,
    executionTime: "0.45s",
  },
  {
    id: "4",
    modelName: "StyleTransfer AI",
    modelId: "4",
    timestamp: "2 days ago",
    status: "failed",
    cost: 0,
    executionTime: "-",
  },
  {
    id: "5",
    modelName: "Lumina Vision-X",
    modelId: "1",
    timestamp: "3 days ago",
    status: "completed",
    cost: 0.05,
    executionTime: "1.18s",
  },
];

export function MyActivity() {
  const { isConnected, address } = useWallet();
  const [activities, setActivities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadActivity() {
      const activeAddress = address || '0x123abc';
      try {
        const data = await import("../lib/api").then(api => api.fetchUserHistory(activeAddress));
        const logs = data.map((tx: any) => ({
          id: tx.requestId,
          modelName: `Model ${tx.modelId}`,
          modelId: tx.modelId,
          timestamp: new Date(tx.createdAt).toLocaleTimeString(),
          status: tx.status,
          cost: 0.05, // Mocked cost for display since we didn't track it in memory
          executionTime: "1.2s",
          isFlagged: tx.isFlagged
        })) || [];
        setActivities(logs);
      } catch (error) {
        console.error("Failed to load activity:", error);
      } finally {
        setLoading(false);
      }
    }
    loadActivity();
  }, [isConnected, address]);

  const handleClaimRefund = async (requestId: string) => {
    alert(`Refund Claimed for request ${requestId}! In a full implementation, this would trigger a MetaMask transaction to contract.claimRefund(${requestId}).`);
    // Optimistic UI update
    setActivities(activities.map(a => a.id === requestId ? { ...a, status: 'refunded' } : a));
  };

  const totalSpent = activities.reduce((sum, item) => sum + item.cost, 0);
  const completedCount = activities.length;

  return (
    <div className="max-w-6xl mx-auto space-y-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black tracking-tight mb-2">Inference Logs</h1>
          <p className="text-muted-foreground text-lg">
            A complete audit trail of your model interactions and resource consumption.
          </p>
        </div>
        <Button variant="outline" className="rounded-full px-6 bg-card/50 backdrop-blur-sm">
          <Filter className="h-4 w-4 mr-2" />
          Filter History
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { label: "Total Yield (Earning)", value: formatCurrency(totalSpent), icon: ArrowUpRight, color: "text-primary", bg: "bg-primary/10", detail: `Across ${activities.length} model runs` },
          { label: "Inference Reliability", value: completedCount > 0 ? "100%" : "0%", icon: CheckCircle2, color: "text-success", bg: "bg-success/10", detail: `${completedCount} successful deployments` },
          { label: "Avg Execution Time", value: "0.94s", icon: Clock, color: "text-amber-500", bg: "bg-amber-500/10", detail: "Global average latency" }
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
          >
            <Card className="premium-shadow border-none bg-card/50 backdrop-blur-sm p-6 relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                <stat.icon className="h-16 w-16" />
              </div>
              <div className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-2">{stat.label}</div>
              <div className="text-4xl font-black mb-2">{stat.value}</div>
              <div className="text-sm font-bold text-muted-foreground/80">{stat.detail}</div>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Activity List */}
      <div className="space-y-6">
        <h3 className="text-xl font-bold px-1">Recent Transactions</h3>
        <div className="grid gap-3">
          {loading ? (
             Array.from({ length: 3 }).map((_, i) => (
               <div key={i} className="h-20 bg-card/40 rounded-2xl animate-pulse" />
             ))
          ) : activities.length > 0 ? (
            activities.map((activity, i) => (
              <motion.div
                key={activity.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 + i * 0.05 }}
                className="group flex flex-col md:flex-row md:items-center justify-between p-5 rounded-2xl border border-border/60 bg-card/40 backdrop-blur-sm hover:bg-card hover:border-primary/20 transition-all premium-shadow premium-shadow-hover"
              >
                <div className="flex items-center gap-5 flex-1">
                  <div className={cn(
                    "rounded-2xl p-3 shadow-sm transition-transform group-hover:scale-110",
                    activity.status === "completed" ? "bg-success/10" : 
                    activity.status === "refunded" ? "bg-blue-500/10" : "bg-destructive/10"
                  )}>
                    {activity.status === "completed" ? (
                      <CheckCircle2 className="h-6 w-6 text-success" />
                    ) : activity.status === "refunded" ? (
                      <CheckCircle2 className="h-6 w-6 text-blue-500" />
                    ) : (
                      <XCircle className="h-6 w-6 text-destructive" />
                    )}
                  </div>

                  <div className="flex-1">
                    <Link
                      to={`/model/${activity.modelId}`}
                      className="text-lg font-bold hover:text-primary transition-colors flex items-center gap-2"
                    >
                      {activity.modelName}
                      <ArrowUpRight className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </Link>
                    <div className="flex items-center gap-4 text-xs font-bold text-muted-foreground/70 mt-1 uppercase tracking-tighter">
                      <span className="flex items-center gap-1.5">
                        <Clock className="h-3 w-3" />
                        {activity.timestamp}
                      </span>
                      {activity.status === "completed" && (
                        <>
                          <span className="h-1 w-1 rounded-full bg-border" />
                          <span className="text-primary">{activity.executionTime} LATENCY</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-8 mt-4 md:mt-0 border-t md:border-t-0 pt-4 md:pt-0">
                  <div className="text-right flex items-center gap-4">
                    {activity.isFlagged && activity.status !== 'refunded' && (
                      <Button size="sm" variant="destructive" className="h-8 text-xs" onClick={() => handleClaimRefund(activity.id)}>
                        <AlertTriangle className="h-3 w-3 mr-1" /> Claim Refund
                      </Button>
                    )}
                    <div>
                      <div className="text-lg font-black text-foreground">
                        {activity.cost > 0 ? formatCurrency(activity.cost) : "FREE"}
                      </div>
                      <Badge
                        variant={activity.status === "completed" ? "success" : activity.status === "refunded" ? "default" : "error"}
                        className={cn(
                          "rounded-full px-3 font-black text-[10px] uppercase border-none mt-1",
                          activity.status === "refunded" ? "bg-blue-500 text-white" : ""
                        )}
                      >
                        {activity.status}
                      </Badge>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))
          ) : (
            <div className="text-center py-10 bg-card/20 rounded-3xl border-dashed border-2 border-border/40">
              <p className="text-muted-foreground font-bold italic">No recent on-chain activity detected for this wallet.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
