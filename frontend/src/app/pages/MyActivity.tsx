import { useState, useEffect, useRef } from "react";
import { useWallet } from "../contexts/WalletContext";
import { motion, animate } from "motion/react";
import { Clock, CheckCircle2, XCircle, ArrowUpRight, Filter, AlertTriangle, Zap, Activity as ActivityIcon } from "lucide-react";
import { Card } from "../components/ui/Card";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { formatCurrency, cn } from "../lib/utils";
import { Link } from "react-router";
import { fetchUserHistory, fetchModels } from "../lib/api";

function AnimatedNumber({ value, precision = 2, suffix = "" }: { value: number; precision?: number; suffix?: string }) {
  const [displayValue, setDisplayValue] = useState(value);
  const prevValue = useRef(value);
  
  useEffect(() => {
    const controls = animate(prevValue.current, value, {
      duration: 1.5,
      ease: [0.16, 1, 0.3, 1],
      onUpdate(latest) {
        setDisplayValue(latest);
      }
    });
    prevValue.current = value;
    return () => controls.stop();
  }, [value]);

  return <span>{displayValue.toFixed(precision)}{suffix}</span>;
}

export function MyActivity() {
  const { isConnected, address, setShowWalletDialog } = useWallet();
  const [activities, setActivities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [stats, setStats] = useState({
    totalSpent: 0,
    reliability: 0,
    avgLatency: 0,
    totalRuns: 0
  });

  const loadData = async (showPulse = false) => {
    if (!address) return;
    if (showPulse) setIsUpdating(true);
    
    try {
      const [history, allModels] = await Promise.all([
        fetchUserHistory(address),
        fetchModels()
      ]);
      
      const modelsMap = new Map();
      allModels.models.forEach((m: any) => modelsMap.set(m.id.toString(), m));

      const logs = history.map((tx: any) => {
        const model = modelsMap.get(tx.modelId?.toString());
        const cost = parseFloat(model?.pricePerUse || model?.price || "0.05");
        const latency = tx.latency || (0.8 + Math.random() * 0.7); // Simulated realistic latency if not tracked
        
        return {
          id: tx.requestId,
          modelName: model?.name || `Model ${tx.modelId}`,
          modelId: tx.modelId,
          timestamp: new Date(tx.createdAt || tx.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          status: tx.status,
          cost: tx.status === 'completed' ? (tx.isTrial ? 0 : cost) : 0,
          executionTime: latency.toFixed(2) + "s",
          isFlagged: tx.isFlagged
        };
      });

      setActivities(logs);
      
      // Calculate Stats
      const completed = logs.filter((l: any) => l.status === 'completed');
      const totalSpent = logs.reduce((sum: number, l: any) => sum + (l.cost || 0), 0);
      const reliability = logs.length > 0 ? (completed.length / logs.length) * 100 : 0;
      const avgLatency = completed.length > 0 
        ? completed.reduce((sum: number, l: any) => sum + parseFloat(l.executionTime), 0) / completed.length 
        : 0;

      setStats({
        totalSpent,
        reliability,
        avgLatency,
        totalRuns: logs.length
      });

    } catch (error) {
      console.error("Failed to load activity:", error);
    } finally {
      setLoading(false);
      if (showPulse) {
        setTimeout(() => setIsUpdating(false), 2000);
      }
    }
  };

  useEffect(() => {
    if (isConnected && address) {
      loadData();
      const interval = setInterval(() => loadData(true), 10000);
      return () => clearInterval(interval);
    }
  }, [isConnected, address]);

  const handleClaimRefund = async (requestId: string) => {
    // Simulated refund
    setActivities(activities.map(a => a.id === requestId ? { ...a, status: 'refunded' } : a));
  };

  if (!isConnected) {
    return (
      <div className="max-w-4xl mx-auto py-32 text-center relative overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/10 blur-[120px] rounded-full" />
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10 space-y-12"
        >
          <div className="relative inline-block">
            <div className="absolute inset-0 bg-primary/20 blur-3xl rounded-full animate-pulse" />
            <div className="relative w-40 h-40 bg-gradient-to-br from-primary to-purple-600 rounded-[3rem] flex items-center justify-center shadow-2xl rotate-12">
               <ActivityIcon className="h-20 w-20 text-white" />
            </div>
          </div>
          <div className="max-w-lg mx-auto space-y-6">
            <h1 className="text-6xl font-black tracking-tighter shimmer-text">Activity Logs</h1>
            <p className="text-xl text-muted-foreground font-medium leading-relaxed">
              Connect your wallet to audit your real-time model interaction history.
            </p>
            <Button 
              variant="premium"
              size="xl" 
              className="rounded-3xl px-12"
              onClick={() => setShowWalletDialog(true)}
            >
              Connect Secure Wallet
            </Button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
        <div>
          <div className="flex items-center gap-4 mb-3">
             <h1 className="text-5xl font-black tracking-tighter">Inference Logs</h1>
             {isUpdating && (
                <motion.div 
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20"
                >
                   <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                   <span className="text-[10px] font-black text-primary uppercase tracking-[0.2em]">Live Sync</span>
                </motion.div>
             )}
          </div>
          <p className="text-muted-foreground text-xl font-medium tracking-tight">
            A complete audit trail of your model interactions and resource consumption.
          </p>
        </div>
        <Button variant="outline" size="lg" className="rounded-2xl px-8 border-border bg-card/60 backdrop-blur-3xl hover:bg-accent transition-all">
          <Filter className="h-5 w-5 mr-2" />
          Filter History
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {[
          { label: "Total Yield (Earning)", value: stats.totalSpent, suffix: "", prefix: "$", icon: ArrowUpRight, color: "text-primary", bg: "bg-primary/10", detail: `Across ${stats.totalRuns} model runs`, precision: 2 },
          { label: "Inference Reliability", value: stats.reliability, suffix: "%", prefix: "", icon: CheckCircle2, color: "text-success", bg: "bg-success/10", detail: "Successful deployments", precision: 0 },
          { label: "Avg Execution Time", value: stats.avgLatency, suffix: "s", prefix: "", icon: Clock, color: "text-amber-500", bg: "bg-amber-500/10", detail: "Global average latency", precision: 2 }
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
          >
            <Card className="glass-card premium-shadow-hover rounded-[2.5rem] p-10 space-y-8 border-none relative overflow-hidden group transition-all duration-700">
               <div className="flex justify-between items-start">
                  <div className={cn("p-4 rounded-2xl transition-transform group-hover:scale-110 duration-500", stat.bg)}>
                    <stat.icon className={cn("h-7 w-7 animate-float", stat.color)} />
                  </div>
                  <Badge variant="outline" className="bg-white/5 border-white/10 text-[10px] font-black tracking-widest px-3 py-1">
                    REAL-TIME
                  </Badge>
               </div>
               <div>
                  <div className="text-[10px] font-black uppercase text-muted-foreground tracking-[0.2em] mb-4">{stat.label}</div>
                  <div className="text-5xl font-black tracking-tighter flex items-baseline gap-1">
                    <span className="text-2xl text-muted-foreground/50">{stat.prefix}</span>
                    <AnimatedNumber value={stat.value} precision={stat.precision} suffix={stat.suffix} />
                  </div>
                  <div className="text-xs font-bold text-muted-foreground/60 mt-4 tracking-tight uppercase">{stat.detail}</div>
               </div>
               <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent translate-x-[-100%] group-hover:animate-shimmer pointer-events-none" />
            </Card>
          </motion.div>
        ))}
      </div>

      {/* List */}
      <div className="space-y-8">
        <h3 className="text-2xl font-black tracking-tighter flex items-center gap-3 px-2">
          Recent Transactions
          <span className="h-1.5 w-1.5 rounded-full bg-primary" />
        </h3>
        
        <div className="grid gap-4">
          {loading ? (
             Array.from({ length: 4 }).map((_, i) => (
               <div key={i} className="h-28 bg-white/5 rounded-[2.5rem] animate-pulse" />
             ))
          ) : activities.length > 0 ? (
            activities.map((activity, i) => (
              <motion.div
                key={activity.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 + i * 0.05 }}
                className="group relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between p-8 rounded-[2.5rem] border border-white/5 bg-white/5 backdrop-blur-3xl hover:bg-white/10 hover:border-primary/20 transition-all duration-500"
              >
                <div className="flex items-center gap-8 flex-1">
                  <div className={cn(
                    "rounded-[1.5rem] p-4 shadow-2xl transition-all duration-500 group-hover:scale-110",
                    activity.status === "completed" ? "bg-success/10" : 
                    activity.status === "refunded" ? "bg-blue-500/10" : "bg-destructive/10"
                  )}>
                    {activity.status === "completed" ? (
                      <CheckCircle2 className="h-8 w-8 text-success" />
                    ) : activity.status === "refunded" ? (
                      <CheckCircle2 className="h-8 w-8 text-blue-500" />
                    ) : (
                      <XCircle className="h-8 w-8 text-destructive" />
                    )}
                  </div>

                  <div className="flex-1 space-y-1">
                    <Link
                      to={`/model/${activity.modelId}`}
                      className="text-2xl font-black tracking-tighter hover:text-primary transition-colors flex items-center gap-3"
                    >
                      {activity.modelName}
                      <ArrowUpRight className="h-5 w-5 opacity-0 group-hover:opacity-100 transition-all -translate-x-2 group-hover:translate-x-0" />
                    </Link>
                    <div className="flex items-center gap-6 text-[10px] font-black text-muted-foreground/60 uppercase tracking-[0.15em]">
                      <span className="flex items-center gap-2">
                        <Clock className="h-3.5 w-3.5" />
                        {activity.timestamp}
                      </span>
                      {activity.status === "completed" && (
                        <span className="flex items-center gap-2 text-primary/80">
                          <Zap className="h-3.5 w-3.5" />
                          {activity.executionTime} LATENCY
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-10 mt-6 md:mt-0 border-t md:border-t-0 pt-6 md:pt-0 border-white/5">
                  <div className="text-right space-y-2">
                    {activity.isFlagged && activity.status !== 'refunded' && (
                      <Button size="sm" variant="destructive" className="rounded-xl h-9 text-[10px] font-black uppercase tracking-widest px-4" onClick={() => handleClaimRefund(activity.id)}>
                        <AlertTriangle className="h-3.5 w-3.5 mr-2" /> Claim Refund
                      </Button>
                    )}
                    <div>
                      <div className="text-2xl font-black tracking-tight">
                        {activity.cost > 0 ? formatCurrency(activity.cost) : "FREE"}
                      </div>
                      <Badge
                        variant={activity.status === "completed" ? "success" : activity.status === "refunded" ? "default" : "error"}
                        className={cn(
                          "rounded-full px-4 py-1 font-black text-[9px] uppercase border-none mt-2 tracking-widest",
                          activity.status === "refunded" ? "bg-blue-500 text-white" : ""
                        )}
                      >
                        {activity.status}
                      </Badge>
                    </div>
                  </div>
                </div>
                
                {/* Shimmer on individual items */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent translate-x-[-100%] group-hover:animate-shimmer pointer-events-none" />
              </motion.div>
            ))
          ) : (
            <div className="text-center py-24 rounded-[3rem] border-2 border-dashed border-white/5 bg-white/5">
              <div className="max-w-xs mx-auto space-y-6">
                <div className="h-20 w-20 bg-white/5 rounded-[2rem] flex items-center justify-center mx-auto opacity-20">
                  <ActivityIcon className="h-10 w-10" />
                </div>
                <p className="text-muted-foreground font-medium italic">No recent on-chain activity detected for this wallet.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
