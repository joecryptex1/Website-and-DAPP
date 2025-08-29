import { WalletButton } from "./web3/wallet/WalletButton";

export const NavigationBar = () => (
  <nav className="flex items-center justify-between w-full p-6">
    <div className="flex items-center space-x-8">
      <img src="/logo.svg" alt="Crypto40" className="h-10 mr-2" />
      <a href="#" className="text-lg text-gray-800 font-semibold hover:text-purple-vibrant transition duration-200">
        Home
      </a>
      <a href="#" className="text-lg text-gray-800 font-semibold hover:text-purple-vibrant transition duration-200">
        Issue
      </a>
      <a href="#" className="text-lg text-gray-800 font-semibold hover:text-purple-vibrant transition duration-200 ">
        Redeem
      </a>
    </div>
    <div>
      <WalletButton compact={true} showChainSwitcher={true} variant="primary" size="md" />
    </div>
  </nav>
);
