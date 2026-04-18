import { X, Wallet, Check, Shield } from "lucide-react";
import { useWallet } from "../contexts/WalletContext";
import { Button } from "./ui/Button";
import { Badge } from "./ui/Badge";
import { motion, AnimatePresence } from "motion/react";

interface WalletDialogProps {
  open: boolean;
  onClose: () => void;
}

const WALLET_OPTIONS = [
  {
    id: "metamask",
    name: "MetaMask",
    description: "Connect using browser extension",
    icon: "🦊",
  },
  {
    id: "walletconnect",
    name: "WalletConnect",
    description: "Scan with mobile wallet",
    icon: "📱",
  },
  {
    id: "coinbase",
    name: "Coinbase Wallet",
    description: "Connect to Coinbase Wallet",
    icon: "🔷",
  },
];

export function WalletDialog({ open, onClose }: WalletDialogProps) {
  const { isConnected, address, balance, connect, disconnect } = useWallet();

  const handleConnect = () => {
    connect();
    setTimeout(onClose, 500);
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.15 }}
            className="fixed left-1/2 top-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-card shadow-2xl"
          >
            <div className="flex items-center justify-between p-6 border-b border-border">
              <h2>
                {isConnected ? "Wallet Connected" : "Connect Wallet"}
              </h2>
              <button
                onClick={onClose}
                className="rounded-lg p-1.5 hover:bg-accent transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6">
              {isConnected ? (
                <div className="space-y-4">
                  <div className="rounded-lg border border-success/20 bg-success/5 p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="h-2 w-2 rounded-full bg-success animate-pulse" />
                      <span className="text-sm text-success font-medium">Connected</span>
                    </div>
                    <div className="font-mono text-lg mb-1 font-black tracking-tight">{address?.substring(0, 6)}...{address?.substring(address.length - 4)}</div>
                    <div className="text-[10px] text-muted-foreground font-black uppercase tracking-widest">Polygon Amoy Testnet</div>
                  </div>

                  <div className="rounded-xl bg-card/60 p-6 border border-border shadow-inner">
                    <div className="text-[10px] text-muted-foreground mb-3 font-black uppercase tracking-widest">Available Balance</div>
                    <div className="text-4xl font-black tracking-tighter">{parseFloat(balance).toFixed(4)} <span className="text-lg text-primary opacity-80">MATIC</span></div>
                  </div>

                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => {
                      disconnect();
                      onClose();
                    }}
                  >
                    Disconnect Wallet
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-lg bg-muted/50 p-4 mb-4">
                    <div className="flex items-start gap-3">
                      <Shield className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                      <div className="text-sm text-muted-foreground">
                        <p className="text-foreground mb-1 font-medium">Secure Connection</p>
                        <p>
                          By connecting your wallet, you agree to our Terms of Service. Your wallet will be used to verify ownership and process payments.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {WALLET_OPTIONS.map((wallet) => (
                      <button
                        key={wallet.id}
                        onClick={wallet.id === "metamask" ? handleConnect : undefined}
                        className="w-full flex items-center gap-4 rounded-lg border border-border bg-card p-4 transition-all hover:bg-accent hover:border-primary/50"
                      >
                        <div className="text-3xl">{wallet.icon}</div>
                        <div className="flex-1 text-left">
                          <div className="font-medium mb-0.5">{wallet.name}</div>
                          <div className="text-sm text-muted-foreground">
                            {wallet.description}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
