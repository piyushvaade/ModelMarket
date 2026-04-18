import { createContext, useContext, useState, ReactNode, useEffect } from "react";
import { ethers } from "ethers";

interface WalletContextType {
  isConnected: boolean;
  address: string | null;
  balance: string;
  connect: () => Promise<void>;
  disconnect: () => void;
  showWalletDialog: boolean;
  setShowWalletDialog: (show: boolean) => void;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export function WalletProvider({ children }: { children: ReactNode }) {
  const [isConnected, setIsConnected] = useState(false);
  const [address, setAddress] = useState<string | null>(null);
  const [balance, setBalance] = useState("0.00");
  const [showWalletDialog, setShowWalletDialog] = useState(false);

  const connect = async () => {
    if (typeof window.ethereum !== 'undefined') {
      try {
        const provider = new ethers.BrowserProvider(window.ethereum);
        
        // Enforce Polygon Amoy Network
        const network = await provider.getNetwork();
        if (network.chainId !== 80002n) {
          try {
            await window.ethereum.request({
              method: "wallet_switchEthereumChain",
              params: [{ chainId: "0x13882" }]
            });
          } catch (switchError) {
            alert("Please switch to the Polygon Amoy Testnet to use this application.");
            return;
          }
        }

        const accounts = await provider.send("eth_requestAccounts", []);
        const signer = await provider.getSigner();
        const addr = await signer.getAddress();
        const bal = await provider.getBalance(addr);
        
        setAddress(addr);
        setBalance(ethers.formatEther(bal));
        setIsConnected(true);
      } catch (error) {
        console.error("Wallet connection failed:", error);
      }
    } else {
      alert("Please install MetaMask!");
    }
  };

  const disconnect = () => {
    setIsConnected(false);
    setAddress(null);
    setBalance("0.00");
  };

  useEffect(() => {
    const checkConnection = async () => {
      if (typeof window.ethereum !== 'undefined') {
        const provider = new ethers.BrowserProvider(window.ethereum);
        const accounts = await provider.listAccounts();
        if (accounts.length > 0) {
          const network = await provider.getNetwork();
          if (network.chainId === 80002n) {
            const addr = accounts[0].address;
            const bal = await provider.getBalance(addr);
            setAddress(addr);
            setBalance(ethers.formatEther(bal));
            setIsConnected(true);
          }
        }
      }
    };
    checkConnection();
  }, []);

  return (
    <WalletContext.Provider value={{ isConnected, address, balance, connect, disconnect, showWalletDialog, setShowWalletDialog }}>
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const context = useContext(WalletContext);
  if (!context) throw new Error("useWallet must be used within WalletProvider");
  return context;
}
