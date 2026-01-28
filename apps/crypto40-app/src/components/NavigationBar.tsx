import { WalletButton } from "./web3/wallet/WalletButton";

interface NavigationBarProps {
  onHomeClick?: () => void;
  onIssueClick?: () => void;
  onRedeemClick?: () => void;
  activeTab?: "home" | "issue" | "redeem";
}

export const NavigationBar = ({ onHomeClick, onIssueClick, onRedeemClick, activeTab = "home" }: NavigationBarProps) => {
  const getLinkClassName = (tab: "home" | "issue" | "redeem") => {
    const baseClasses = "text-lg font-semibold transition duration-200 cursor-pointer bg-transparent border-none";
    const activeClasses = "text-purple-vibrant";
    const inactiveClasses = "text-gray-800 hover:text-purple-vibrant";

    return `${baseClasses} ${activeTab === tab ? activeClasses : inactiveClasses}`;
  };

  return (
    <nav className="flex items-center justify-between w-full p-6">
      <div className="flex items-center space-x-8">
        <img src="/logo.svg" alt="Cryptex40" className="h-10 mr-2" />
        <button type="button" onClick={onHomeClick} className={getLinkClassName("home")}>
          Home
        </button>
        <button type="button" onClick={onIssueClick} className={getLinkClassName("issue")}>
          Issue
        </button>
        <button type="button" onClick={onRedeemClick} className={getLinkClassName("redeem")}>
          Redeem
        </button>
      </div>
      <div>
        <WalletButton compact={true} showChainSwitcher={true} variant="primary" size="md" />
      </div>
    </nav>
  );
};
