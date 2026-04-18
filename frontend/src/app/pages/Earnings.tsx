import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { Download, TrendingUp, DollarSign, ArrowUpRight, Wallet, History, CreditCard, Loader2 } from "lucide-react";
import { Card } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { formatCurrency, cn } from "../lib/utils";
import { useWallet } from "../contexts/WalletContext";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { toast } from "sonner";
import { fetchEarnings } from "../lib/api";

const EARNINGS_DATA = [
  { id: "1", date: "Mon", earnings: 12.5 },
  { id: "2", date: "Tue", earnings: 18.2 },
  { id: "3", date: "Wed", earnings: 15.8 },
  { id: "4", date: "Thu", earnings: 25.4 },
  { id: "5", date: "Fri", earnings: 22.1 },
  { id: "6", date: "Sat", earnings: 30.5 },
  { id: "7", date: "Sun", earnings: 28.9 },
];

export function Earnings() {
  const { isConnected, address, setShowWalletDialog } = useWallet();
  const [earnings, setEarnings] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadEarnings() {
      if (!address) return;
      try {
        const data = await fetchEarnings(address);
        setEarnings(data);
      } catch (error) {
        console.error("Failed to load earnings:", error);
      } finally {
        setLoading(false);
      }
    }
    if (isConnected) loadEarnings();
  }, [isConnected, address]);

  const handleWithdraw = () => {
    if (!earnings) return;
    toast.success("Withdrawal initiated successfully", {
      description: `Transfering ${earnings.claimableEth} ETH to your connected wallet.`,
    });
  };

  if (!isConnected) {
    return (
      <div className="max-w-4xl mx-auto py-20 text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="space-y-8"
        >
          <div className="relative inline-block">
            <div className="absolute inset-0 bg-primary/20 blur-3xl rounded-full" />
            <img 
              src="/wallet_connection_illustration.png" 
              alt="Connect Wallet" 
              className="relative w-64 h-64 object-contain mx-auto"
            />
          </div>
          <div className="max-w-md mx-auto">
            <h1 className="text-4xl font-black mb-4 tracking-tight">Connect to track earnings</h1>
            <p className="text-muted-foreground text-lg mb-8 font-medium">
              Bridge your secure wallet to view real-time revenue analytics, transaction history, and manage your payouts.
            </p>
              <Button 
                size="lg" 
                className="rounded-full px-12 h-14 font-black shadow-2xl shadow-primary/20 button-tactile"
                onClick={() => setShowWalletDialog(true)}
              >
                <Wallet className="h-5 w-5 mr-3" />
                Connect Secure Wallet
              </Button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black tracking-tight mb-2">Revenue Analytics</h1>
          <p className="text-muted-foreground text-lg font-medium">
            Monitor your model yields and manage your decentralized treasury.
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="rounded-full px-6 bg-card/40 backdrop-blur-sm border-border/60">
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
          <Button onClick={handleWithdraw} className="rounded-full px-8 shadow-lg shadow-primary/20 button-tactile font-black uppercase tracking-widest text-[10px]">
            Withdraw Funds
          </Button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <Card key={i} className="premium-shadow border-none bg-card/40 p-8 h-48 animate-pulse" />
          ))
        ) : (
          [
            { label: "Total Yield", value: `${earnings?.totalEarningsEth || "0.00"} ETH`, icon: DollarSign, trend: "+12.5%", color: "text-primary", bg: "bg-primary/10" },
            { label: "Claimable Balance", value: `${earnings?.claimableEth || "0.00"} ETH`, icon: History, trend: "+4.2%", color: "text-amber-500", bg: "bg-amber-500/10" },
            { label: "Model Architecture Payouts", value: `${earnings?.breakdown?.length || 0} Models`, icon: TrendingUp, trend: "+2", color: "text-success", bg: "bg-success/10" }
          ].map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
            >
              <Card className="premium-shadow border-none bg-card/40 backdrop-blur-sm p-8 relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                  <stat.icon className="h-20 w-20" />
                </div>
                <div className="flex items-center justify-between mb-4">
                  <div className={cn("rounded-2xl p-3", stat.bg)}>
                    <stat.icon className={cn("h-6 w-6", stat.color)} />
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-success/10 text-success text-[10px] font-black">
                    <ArrowUpRight className="h-3 w-3" />
                    {stat.trend}
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">{stat.label}</div>
                  <div className="text-4xl font-black tracking-tight">{stat.value}</div>
                </div>
              </Card>
            </motion.div>
          ))
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Chart */}
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
          className="lg:col-span-8"
        >
          <Card className="premium-shadow border-none bg-card/40 backdrop-blur-sm p-8 h-[450px]">
            <h3 className="text-xl font-bold mb-8 flex items-center gap-2">
              Yield Velocity
              <span className="text-[10px] font-black px-2 py-0.5 rounded-lg bg-primary/10 text-primary uppercase tracking-widest ml-2">Last 7 Days</span>
            </h3>
            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={EARNINGS_DATA}>
                  <defs>
                    <linearGradient id="lineGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.1}/>
                      <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" opacity={0.4} />
                  <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 12, fontWeight: 700, fill: "var(--color-muted-foreground)" }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fontWeight: 700, fill: "var(--color-muted-foreground)" }} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: "var(--color-card)", borderRadius: "16px", border: "1px solid var(--color-border)", boxShadow: "var(--shadow-premium-lg)" }}
                    itemStyle={{ fontWeight: 800, color: "var(--color-primary)" }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="earnings" 
                    stroke="var(--color-primary)" 
                    strokeWidth={4} 
                    dot={{ r: 6, fill: "var(--color-primary)", strokeWidth: 0 }} 
                    activeDot={{ r: 8, strokeWidth: 0, shadow: "0 0 10px var(--color-primary)" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </motion.div>

        {/* Transactions */}
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
          className="lg:col-span-4"
        >
          <Card className="premium-shadow border-none bg-card/40 backdrop-blur-sm p-8 flex flex-col h-[450px]">
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-xl font-bold">Recent</h3>
              <Button variant="link" className="text-xs font-black uppercase tracking-widest p-0 h-auto text-primary">View All</Button>
            </div>
            <div className="space-y-6 flex-1 overflow-y-auto pr-2 no-scrollbar">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-16 bg-white/5 rounded-2xl animate-pulse" />
                ))
              ) : (
                earnings?.breakdown?.map((item: any) => (
                  <div key={item.modelId} className="group flex items-center justify-between gap-4 p-4 rounded-2xl hover:bg-white/5 transition-all">
                    <div className="flex items-center gap-4">
                      <div className="rounded-xl p-2.5 bg-success/10">
                        <TrendingUp className="h-5 w-5 text-success" />
                      </div>
                      <div>
                        <div className="text-sm font-bold truncate max-w-[120px]">{item.modelName}</div>
                        <div className="text-[10px] font-black text-muted-foreground uppercase tracking-tighter">{item.totalInferences} calls</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-black text-success">
                        +{item.earningsEth}
                      </div>
                      <div className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">Inference Yield</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
