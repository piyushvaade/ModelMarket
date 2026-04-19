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

const CATEGORY_IMAGES: Record<string, string> = {
  'Multimodal': 'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&q=80&w=800',
  'NLP': 'https://images.unsplash.com/photo-1620712943543-bcc4628c9bb5?auto=format&fit=crop&q=80&w=800',
  'Audio': 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&q=80&w=800',
  'Code': 'https://images.unsplash.com/photo-1587620962725-abab7fe55159?auto=format&fit=crop&q=80&w=800',
  'Image': 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=800',
  'General': 'https://images.unsplash.com/photo-1639322537228-f710d846310a?auto=format&fit=crop&q=80&w=800',
  'Finance': 'https://images.unsplash.com/photo-1611974717482-aa389146522c?auto=format&fit=crop&q=80&w=800',
  'Science': 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&q=80&w=800',
};

const FALLBACK_GRADIENTS = [
  "linear-gradient(135deg, #6366F1 0%, #A855F7 100%)",
  "linear-gradient(135deg, #3B82F6 0%, #2DD4BF 100%)",
  "linear-gradient(135deg, #F43F5E 0%, #FB923C 100%)",
  "linear-gradient(135deg, #8B5CF6 0%, #D946EF 100%)",
  "linear-gradient(135deg, #10B981 0%, #3B82F6 100%)",
  "linear-gradient(135deg, #F59E0B 0%, #EF4444 100%)",
];

export function ModelCard({ model, loading }: ModelCardProps) {
  if (loading || !model) {
    return (
      <div className="rounded-2xl border border-border/40 bg-card/50 p-6 space-y-4 premium-shadow animate-pulse">
        <Skeleton className="h-44 w-full rounded-xl bg-muted/20" />
        <div className="space-y-2">
          <Skeleton className="h-6 w-2/3 bg-muted/20" />
          <Skeleton className="h-4 w-full bg-muted/20" />
        </div>
        <div className="pt-4 border-t border-border/40 flex justify-between">
          <Skeleton className="h-4 w-20 bg-muted/20" />
          <Skeleton className="h-4 w-16 bg-muted/20" />
        </div>
      </div>
    );
  }

  const categoryImage = CATEGORY_IMAGES[model.category] || CATEGORY_IMAGES['General'];
  const gradientIndex = (parseInt(model.id) || 0) % FALLBACK_GRADIENTS.length;
  const fallbackGradient = FALLBACK_GRADIENTS[gradientIndex];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      whileHover={{ y: -12, scale: 1.01 }}
      transition={{ type: "spring", stiffness: 400, damping: 30 }}
    >
      <Link to={`/model/${model.id}`} className="block group">
        <div className="relative rounded-3xl border border-border/40 bg-card/40 backdrop-blur-xl overflow-hidden transition-all duration-500 premium-shadow group-hover:shadow-2xl group-hover:shadow-primary/30 group-hover:border-primary/40">
          {/* Header Image Section */}
          <div className="relative h-56 w-full overflow-hidden">
            {/* Background Image / Fallback Gradient */}
            <motion.div
              className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-110"
              style={{ 
                backgroundImage: categoryImage ? `url(${categoryImage})` : fallbackGradient,
                backgroundSize: 'cover',
                backgroundPosition: 'center'
              }}
            >
              {!categoryImage && <div className="absolute inset-0" style={{ background: fallbackGradient }} />}
            </motion.div>

            {/* Premium Overlays */}
            <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-card/90" />
            <div className="absolute inset-0 bg-gradient-to-t from-card via-card/20 to-transparent opacity-60" />
            
            {/* Glassmorphism Action Button */}
            <div className="absolute top-5 right-5 opacity-0 group-hover:opacity-100 transition-all duration-500 transform translate-x-4 group-hover:translate-x-0">
              <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3 shadow-2xl border border-white/20 hover:bg-white/20 transition-colors">
                <ArrowUpRight className="h-6 w-6 text-white" />
              </div>
            </div>

            {/* Badges on Image */}
            <div className="absolute top-5 left-5 flex flex-col gap-2">
              {model.isFlagged && (
                <Badge className="bg-red-500/20 backdrop-blur-xl text-red-400 border border-red-500/30 shadow-[0_0_20px_rgba(239,68,68,0.2)] font-black px-4 py-1.5 flex items-center gap-1.5 rounded-full text-[10px]">
                  <AlertTriangle className="h-3 w-3" />
                  FLAGGED
                </Badge>
              )}
              {model.featured && (
                <Badge className="bg-primary/20 backdrop-blur-xl text-primary border border-primary/30 shadow-[0_0_20px_rgba(99,102,241,0.2)] font-black px-4 py-1.5 flex items-center gap-1.5 rounded-full text-[10px] animate-pulse">
                  <Sparkles className="h-3 w-3" />
                  PREMIUM
                </Badge>
              )}
              {model.rating >= 4.7 && (
                <Badge className="bg-orange-500/20 backdrop-blur-xl text-orange-400 border border-orange-500/30 shadow-[0_0_20px_rgba(249,115,22,0.2)] font-black px-4 py-1.5 flex items-center gap-1.5 rounded-full text-[10px]">
                  🔥 TRENDING
                </Badge>
              )}
            </div>
          </div>

          {/* Content */}
          <div className="p-8 -mt-12 relative z-10">
            {/* Category Tag (Glassmorphism) */}
            <div className="bg-card/90 backdrop-blur-3xl p-2 rounded-2xl border border-border/60 shadow-xl mb-4 w-fit px-4 border-l-primary/50 border-l-2">
               <span className="text-[10px] font-black uppercase tracking-[0.2em] text-primary">
                {model.category}
              </span>
            </div>
            
            <h3 className="text-2xl font-black mb-2.5 line-clamp-1 group-hover:shimmer-text transition-all tracking-tighter">
              {model.name}
            </h3>

            <p className="text-sm text-muted-foreground/90 mb-8 line-clamp-2 leading-relaxed font-medium">
              {model.description}
            </p>

            {/* Stats Footer */}
            <div className="flex items-center justify-between pt-6 border-t border-border/40">
              <div className="flex items-center gap-3">
                <div className="flex flex-col">
                  <div className="flex items-center gap-1 mb-1">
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
                  <span className="text-[10px] text-muted-foreground uppercase font-black tracking-tighter">
                    {(model.usageCount || 0).toLocaleString()} DEPLOYMENTS
                  </span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-black text-primary tracking-tighter leading-none mb-1">{formatCurrency(model.pricePerUse || 0)}</div>
                <div className="text-[10px] text-muted-foreground uppercase font-black tracking-widest">per use</div>
              </div>
            </div>

            {/* Trial CTA */}
            <div className="pt-4 mt-4 border-t border-border/40">
              <Link to="/playground" onClick={(e) => e.stopPropagation()} className="block w-full">
                <button className="w-full py-2.5 rounded-xl bg-primary/10 text-primary font-bold text-sm hover:bg-primary hover:text-white transition-all button-tactile flex items-center justify-center gap-2">
                  <Sparkles className="h-4 w-4" />
                  Try for Free (3 Trials Left)
                </button>
              </Link>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
