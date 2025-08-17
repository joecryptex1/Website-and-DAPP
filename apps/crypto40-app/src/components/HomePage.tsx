"use client";

import { IssueForm } from "./forms/IssueForm";
import { ConnectButton } from "./web3/wallet/ConnectButton";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          <div className="flex justify-end mb-8">
            <ConnectButton />
          </div>
          <IssueForm />
        </div>
      </div>
    </div>
  );
}
