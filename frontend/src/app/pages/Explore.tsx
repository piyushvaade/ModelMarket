import { useState, useEffect, useRef } from "react";
import { Search, SlidersHorizontal, Sparkles, Zap } from "lucide-react";
import { CATEGORIES } from "../data/models";
import { ModelCard } from "../components/ModelCard";
import { Button } from "../components/ui/Button";
import { Badge } from "../components/ui/Badge";
import { cn } from "../lib/utils";
import { motion } from "motion/react";
import { fetchModels } from "../lib/api";

export function Explore() {
  const [models, setModels] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [priceRange, setPriceRange] = useState("all");
  const [loading, setLoading] = useState(true);
  const modelsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function loadModels() {
      try {
        const data = await fetchModels();
        setModels(data.models);
      } catch (error) {
        console.error("Failed to load models:", error);
      } finally {
        setLoading(false);
      }
    }
    loadModels();
  }, []);

  const filteredModels = models.filter((model) => {
    const matchesCategory = selectedCategory === "All" || model.category === selectedCategory;
    const matchesSearch = model.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         model.description.toLowerCase().includes(searchQuery.toLowerCase());

    let matchesPrice = true;
    if (priceRange === "free") matchesPrice = model.pricePerUse === 0;
    if (priceRange === "low") matchesPrice = model.pricePerUse > 0 && model.pricePerUse <= 0.05;
    if (priceRange === "mid") matchesPrice = model.pricePerUse > 0.05 && model.pricePerUse <= 0.15;
    if (priceRange === "high") matchesPrice = model.pricePerUse > 0.15;

    return matchesCategory && matchesSearch && matchesPrice;
  });

  return (
    <div className="max-w-7xl mx-auto space-y-12">
      {/* Hero Section */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative rounded-[2.5rem] overflow-hidden bg-card/40 border border-border/40 p-12 md:p-20 premium-shadow"
      >
        <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/4 w-[500px] h-[500px] bg-primary/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-0 left-0 translate-y-1/2 -translate-x-1/4 w-[500px] h-[500px] bg-primary/10 blur-[120px] rounded-full" />
        
        <div className="relative z-10 max-w-3xl">
          <Badge className="mb-6 bg-primary/10 text-primary border-primary/20 px-4 py-1.5 font-black tracking-widest text-[10px] uppercase">
            <Sparkles className="h-3 w-3 mr-2" />
            Lumina Intelligence Protocol v2.4
          </Badge>
          <h1 className="text-5xl md:text-7xl font-black tracking-tighter mb-8 leading-[0.9] text-foreground">
            Deploy <span className="text-primary italic">Intelligence</span> <br />
            at Infinite Scale.
          </h1>
          <p className="text-xl text-muted-foreground mb-10 leading-relaxed max-w-2xl font-medium">
            The decentralized marketplace for state-of-the-art AI architectures. 
            Connect your wallet, discover high-performance models, and integrate in seconds.
          </p>
          <div className="flex flex-wrap gap-5">
            <Button 
              size="lg" 
              className="rounded-full px-10 h-14 text-lg font-black shadow-2xl shadow-primary/30 button-tactile"
              onClick={() => modelsRef.current?.scrollIntoView({ behavior: "smooth" })}
            >
              Start Building
            </Button>
            <div className="flex items-center gap-6 px-4 border-l border-border/60 ml-2">
              <div className="flex flex-col">
                <span className="text-2xl font-black leading-none">4.2M+</span>
                <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Inferences</span>
              </div>
              <div className="w-px h-8 bg-border/60" />
              <div className="flex flex-col">
                <span className="text-2xl font-black leading-none">99.9%</span>
                <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Uptime</span>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Filters Bar */}
      <div className="sticky top-20 z-20 py-4 bg-background/80 backdrop-blur-xl -mx-4 px-4 border-b border-border/40 mb-8">
        <div className="flex flex-col md:flex-row gap-6 items-center justify-between max-w-7xl mx-auto">
          <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0 no-scrollbar w-full md:w-auto">
            {["All", ...CATEGORIES].map((category) => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={cn(
                  "px-5 py-2 rounded-full text-sm font-black transition-all whitespace-nowrap border uppercase tracking-widest text-[10px]",
                  selectedCategory === category
                    ? "bg-primary text-primary-foreground border-primary shadow-lg shadow-primary/20"
                    : "bg-card/50 text-muted-foreground border-border/60 hover:border-primary/40 hover:text-foreground"
                )}
              >
                {category}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-4 w-full md:w-auto">
            <div className="relative flex-1 md:w-80 group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
              <input
                type="text"
                placeholder="Search architectures..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-12 bg-card/40 border border-border/60 rounded-2xl pl-11 pr-4 text-sm font-bold focus:outline-none focus:ring-4 focus:ring-primary/5 focus:border-primary/40 transition-all"
              />
            </div>
            
            <div className="relative">
              <select
                value={priceRange}
                onChange={(e) => setPriceRange(e.target.value)}
                className="h-12 bg-card/40 border border-border/60 rounded-2xl px-6 pr-10 text-sm font-black uppercase tracking-widest text-[10px] focus:outline-none focus:ring-4 focus:ring-primary/5 transition-all cursor-pointer appearance-none"
              >
                <option value="all">All Prices</option>
                <option value="free">Free Access</option>
                <option value="low">Low Cost</option>
                <option value="mid">Mid Tier</option>
                <option value="high">Premium</option>
              </select>
              <SlidersHorizontal className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            </div>
          </div>
        </div>
      </div>

      {/* Models Grid */}
      <div ref={modelsRef} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 pb-20">
        {loading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <ModelCard key={i} loading />
          ))
        ) : filteredModels.length > 0 ? (
          filteredModels.map((model) => (
            <ModelCard key={model.id} model={model} />
          ))
        ) : (
          <div className="col-span-full py-32 text-center">
            <div className="bg-primary/5 rounded-full w-24 h-24 flex items-center justify-center mx-auto mb-8 border border-primary/10">
              <Zap className="h-10 w-10 text-primary/40" />
            </div>
            <h2 className="text-3xl font-black mb-4 tracking-tight">No architectures found</h2>
            <p className="text-muted-foreground text-lg mb-8 font-medium">Try adjusting your filters or search query to find what you're looking for.</p>
            <Button 
              variant="outline" 
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("All");
                setPriceRange("all");
              }}
              className="rounded-full px-8 font-black uppercase tracking-widest text-xs h-12"
            >
              Reset all filters
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
