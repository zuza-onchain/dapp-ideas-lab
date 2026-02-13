"use client";

import React from "react";
import { useTargetNetwork } from "~~/hooks/scaffold-eth";

export const Footer = () => {
  const { targetNetwork } = useTargetNetwork();

  return (
    <footer className="border-t border-base-content/10 graph-paper bg-base-200 px-5 py-5">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-base-content/70">
        <p>Zuza Labs</p>
        <p className="font-mono">Network: {targetNetwork.name}</p>
      </div>
    </footer>
  );
};
