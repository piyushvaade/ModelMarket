import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { Link } from "react-router";
import { Card } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { Badge } from "../components/ui/Badge";
import { Plus, TrendingUp, Eye, MoreVertical, Star, Activity, ArrowUpRight, Loader2 } from "lucide-react";
import { formatCurrency, cn } from "../lib/utils";
import { useWallet } from "../contexts/WalletContext";
import { fetchModels } from "../lib/api";

export function MyModels() {
  const { isConnected, address } = useWallet();
  const [models, setModels] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadModels() {
      try {
        const data = await fetchModels();
        // Filter models where authorAddress matches current wallet
        // In a real app, the backend would provide an endpoint for this
        const myModels = data.models.filter((m: any) => 
          m.authorAddress === address || m.ownerWallet === address || m.owner === address
        );
        setModels(myModels);
      } catch (error) {
        console.error("Failed to load models:", error);
      } finally {
        setLoading(false);
      }
    }
    if (isConnected) loadModels();
  }, [isConnected, address]);

  const totalRevenue = models.reduce((sum, m) => sum + (parseFloat(m.revenue) || ((m.usageCount || 0) * (parseFloat(m.pricePerUse || m.price) || 0))), 0);
  const totalUsage = models.reduce((sum, m) => sum + (m.usageCount || 0), 0);
  const liveModels = models.length;

  return (
    <div className="max-w-6xl space-y-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black tracking-tight mb-2">My Model Fleet</h1>
          <p className="text-muted-foreground text-lg">
            Monitor performance and revenue for your deployed architectures.
          </p>
        </div>
        <Link to="/publish">
          <Button size="lg" className="rounded-full px-8 shadow-lg shadow-primary/25 hover:scale-105 active:scale-95 transition-all">
            <Plus className="h-5 w-5 mr-2" />
            Launch New Architecture
          </Button>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { label: "Fleet Revenue", value: formatCurrency(totalRevenue), icon: TrendingUp, trend: "+12.5%", color: "text-success", bg: "bg-success/10", detail: "Monthly yield growth" },
          { label: "Total Inferences", value: totalUsage.toLocaleString(), icon: Activity, trend: "+8.3%", color: "text-primary", bg: "bg-primary/10", detail: "Global usage volume" },
          { label: "Live Deployment", value: liveModels, icon: Eye, trend: "Stable", color: "text-amber-500", bg: "bg-amber-500/10", detail: `${models.length} architectures online` }
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
          >
            <Card className="premium-shadow border-none bg-card/50 backdrop-blur-sm p-8 relative overflow-hidden group h-full">
              <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                <stat.icon className="h-20 w-20" />
              </div>
              <div className="flex items-center justify-between mb-6">
                <div className={cn("rounded-2xl p-3", stat.bg)}>
                  <stat.icon className={cn("h-6 w-6", stat.color)} />
                </div>
                <div className={cn(
                  "flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black tracking-widest uppercase",
                  typeof stat.trend === 'string' && stat.trend.startsWith("+") ? "bg-success/10 text-success" : "bg-primary/10 text-primary"
                )}>
                  {typeof stat.trend === 'string' && stat.trend.startsWith("+") && <ArrowUpRight className="h-3 w-3" />}
                  {stat.trend}
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">{stat.label}</div>
                <div className="text-4xl font-black tracking-tighter">{stat.value}</div>
                <div className="text-sm font-bold text-muted-foreground/70">{stat.detail}</div>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Models List */}
      <div className="space-y-6">
        <h3 className="text-xl font-bold flex items-center gap-2 px-1">
          Active Managed Architectures
          <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-accent text-accent-foreground uppercase tracking-wider">
            {models.length}
          </span>
        </h3>
        <div className="space-y-4">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-32 bg-card/40 rounded-3xl animate-pulse" />
            ))
          ) : models.length > 0 ? (
            models.map((model, i) => (
              <motion.div
                key={model.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 + i * 0.1 }}
                className="group flex flex-col md:flex-row md:items-center gap-6 p-6 rounded-3xl border border-border bg-card/40 backdrop-blur-sm hover:bg-card hover:border-primary/20 transition-all premium-shadow premium-shadow-hover"
              >
                {/* Thumbnail */}
                <div
                  className="h-20 w-20 rounded-2xl flex-shrink-0 shadow-lg group-hover:scale-105 transition-transform duration-500"
                  style={{ background: `linear-gradient(135deg, ${['#667eea', '#f093fb', '#4facfe', '#43e97b'][i % 4]} 0%, ${['#764ba2', '#f5576c', '#00f2fe', '#38f9d7'][i % 4]} 100%)` }}
                />

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-2">
                    <h4 className="text-xl font-bold truncate group-hover:text-primary transition-colors">{model.name}</h4>
                    <Badge variant="success" className="rounded-full px-3 font-bold uppercase text-[10px]">
                      Live
                    </Badge>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest bg-accent/50 px-2 py-1 rounded-md">
                      {model.category}
                    </span>
                    <div className="flex items-center gap-1">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      <span className="text-xs font-bold">{model.rating || 0}</span>
                    </div>
                  </div>
                </div>

                {/* Stats */}
                <div className="flex items-center gap-10 md:gap-14 border-t md:border-t-0 md:border-l border-border/60 pt-6 md:pt-0 md:pl-10">
                  <div>
                    <div className="text-[10px] text-muted-foreground uppercase font-black tracking-widest mb-1">Inferences</div>
                    <div className="font-bold text-lg">{(model.usageCount || 0).toLocaleString()}</div>
                  </div>

                  <div>
                    <div className="text-[10px] text-muted-foreground uppercase font-black tracking-widest mb-1">Revenue</div>
                    <div className="font-bold text-lg text-primary">{formatCurrency(model.revenue || ((model.usageCount || 0) * (parseFloat(model.pricePerUse || model.price) || 0)) || 0)}</div>
                  </div>

                  <div className="flex-shrink-0">
                    <button className="flex items-center justify-center h-10 w-10 rounded-full hover:bg-accent transition-all hover:rotate-90">
                      <MoreVertical className="h-5 w-5 text-muted-foreground" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))
          ) : (
            <Card className="p-12 text-center bg-card/20 border-dashed">
              <p className="text-muted-foreground font-bold">No architectures deployed from this wallet yet.</p>
              <Link to="/publish" className="mt-4 inline-block">
                <Button variant="outline" size="sm">Launch Your First Model</Button>
              </Link>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
