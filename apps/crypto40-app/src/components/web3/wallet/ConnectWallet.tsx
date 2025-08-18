"use client";

import React from "react";
import { useAccount, useConnect, useDisconnect, useEnsName } from "wagmi";

const ConnectWallet: React.FC = () => {
  const { address, isConnected } = useAccount();
  const { data: ensName } = useEnsName({ address });
  const { connectors, connect, status, error } = useConnect();
  const { disconnect } = useDisconnect();

  const formatAddress = (addr: string) => {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  if (isConnected) {
    return (
      <div className="wallet-connected">
        <div className="wallet-info">
          <p className="wallet-label">Connected Wallet:</p>
          <p className="wallet-address">
            {ensName ? `${ensName} (${formatAddress(address!)})` : formatAddress(address!)}
          </p>
        </div>
        <button onClick={() => disconnect()} className="disconnect-btn">
          Disconnect
        </button>
      </div>
    );
  }

  return (
    <div className="wallet-connect">
      <h3>Connect Your Wallet</h3>
      <div className="connectors">
        {connectors.map((connector) => (
          <button
            key={connector.uid}
            onClick={() => connect({ connector })}
            disabled={status === "pending"}
            className="connector-btn"
          >
            {connector.name}
            {status === "pending" && " (connecting...)"}
          </button>
        ))}
      </div>
      {error && (
        <div className="error-message">
          <p>Error: {error.message}</p>
        </div>
      )}
    </div>
  );
};

export default ConnectWallet;
