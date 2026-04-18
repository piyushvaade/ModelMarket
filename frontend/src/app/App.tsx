import { RouterProvider } from "react-router";
import { router } from "./routes";
import { WalletProvider } from "./contexts/WalletContext";
import { Toaster } from "./components/Toaster";

export default function App() {
  return (
    <WalletProvider>
      <RouterProvider router={router} />
      <Toaster />
    </WalletProvider>
  );
}
