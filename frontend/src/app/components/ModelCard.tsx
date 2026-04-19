import { motion } from "motion/react";
import { Link } from "react-router";
import { Star, ArrowUpRight, Sparkles, AlertTriangle } from "lucide-react";
import { Badge } from "./ui/Badge";
import { Skeleton } from "./ui/Skeleton";
import { formatCurrency } from "../lib/utils";
import { cn } from "../lib/utils";

interface Model {
  id: string;
  name: string;
  description: string;
  category: string;
  author: string;
  authorAddress: string;
  pricePerUse: number;
  rating: number;
  usageCount: number;
  featured: boolean;
  tags: string[];
  isFlagged?: boolean;
}

interface ModelCardProps {
  model?: Model;
  loading?: boolean;
}

export function ModelCard({ model, loading }: ModelCardProps) {
  if (loading || !model) {
    return (
      <div className="rounded-2xl border border-border/40 bg-card/50 p-6 space-y-4 premium-shadow">
        <Skeleton className="h-44 w-full rounded-xl" />
        <div className="space-y-2">
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
        </div>
        <div className="pt-4 border-t border-border/40 flex justify-between">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-16" />
        </div>
      </div>
    );
  }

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
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
    >
      <Link to={`/model/${model.id}`} className="block group">
        <div className="relative rounded-2xl border border-border/40 bg-card/40 backdrop-blur-sm overflow-hidden transition-all duration-500 premium-shadow premium-shadow-hover hover:border-primary/30">
          {/* Gradient Thumbnail */}
          <div className="relative h-48 w-full overflow-hidden">
            <motion.div
              className="absolute inset-0 transition-transform duration-700 group-hover:scale-110 group-hover:rotate-1"
              style={{ background: gradient }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-60 group-hover:opacity-40 transition-opacity" />
            
            <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-all duration-500 transform translate-x-4 group-hover:translate-x-0">
              <div className="bg-white/20 backdrop-blur-xl rounded-full p-2.5 shadow-xl border border-white/20">
                <ArrowUpRight className="h-5 w-5 text-white" />
              </div>
            </div>

            {model.isFlagged ? (
              <div className="absolute top-4 left-4">
                <Badge className="bg-red-500 text-white border-none shadow-lg shadow-red-500/20 font-black px-3 py-1 flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3" />
                  FLAGGED
                </Badge>
              </div>
            ) : model.featured && (
              <div className="absolute top-4 left-4">
                <Badge className="bg-amber-400 text-amber-950 border-none shadow-lg shadow-amber-400/20 font-black px-3 py-1 flex items-center gap-1">
                  <Sparkles className="h-3 w-3" />
                  LIVE
                </Badge>
              </div>
            )}
          </div>

          {/* Content */}
          <div className="p-7">
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1">
                <h3 className="text-xl font-black mb-1.5 line-clamp-1 group-hover:text-primary transition-colors tracking-tight">
                  {model.name}
                </h3>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-lg bg-primary/5 text-primary border border-primary/10">
                    {model.category}
                  </span>
                </div>
              </div>
            </div>

            <p className="text-sm text-muted-foreground/80 mb-6 line-clamp-2 leading-relaxed font-medium">
              {model.description}
            </p>

            <div className="flex items-center justify-between pt-5 border-t border-border/40">
              <div className="flex items-center gap-2">
                <div className="flex items-center">
                  {[...Array(5)].map((_, i) => (
                    <Star 
                      key={i} 
                      className={cn(
                        "h-3.5 w-3.5", 
                        i < Math.floor(model.rating) 
                          ? "fill-amber-400 text-amber-400" 
                          : "fill-muted text-muted"
                      )} 
                    />
                  ))}
                </div>
                <div className="flex flex-col">
                  <span className="text-xs font-black text-foreground">{model.rating || 0}</span>
                  <span className="text-[9px] text-muted-foreground uppercase font-black tracking-tighter">
                    {(model.usageCount || 0).toLocaleString()} USES
                  </span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-lg font-black text-primary leading-none mb-1">{formatCurrency(model.pricePerUse || model.price || 0)}</div>
                <div className="text-[9px] text-muted-foreground uppercase font-black tracking-widest">per use</div>
              </div>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
