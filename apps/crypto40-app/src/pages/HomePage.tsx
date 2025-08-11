import React from "react";
import ConnectWallet from "../components/ConnectWallet";

const HomePage: React.FC = () => {
  return (
    <div className="home-page">
      <header className="home-header">
        <h1>Welcome to Crypto40</h1>
        <p>Your whitelabel crypto solution</p>
      </header>

      <main className="home-content">
        <section className="hero-section">
          <h2>Get Started</h2>
          <p>Connect your wallet to begin using the Crypto40 platform.</p>

          <div className="wallet-section">
            <ConnectWallet />
          </div>
        </section>
      </main>
    </div>
  );
};

export default HomePage;
