"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import type { NextPage } from "next";
import { formatUnits, parseUnits } from "viem";
import { base } from "viem/chains";
import { useAccount } from "wagmi";
import { useReadContract, useWriteContract } from "wagmi";
import { XMarkIcon } from "@heroicons/react/24/outline";
import { useDeployedContractInfo, useScaffoldReadContract, useScaffoldWriteContract } from "~~/hooks/scaffold-eth";
import { useTargetNetwork } from "~~/hooks/scaffold-eth";
import { APP_DESCRIPTION } from "~~/utils/appConfig";
import { notification } from "~~/utils/scaffold-eth";

const isProductionApp = process.env.NEXT_PUBLIC_PRODUCTION === "true";
const BASE_ZUZA_TOKEN_ADDRESS =
  process.env.NEXT_PUBLIC_BASE_ZUZA_TOKEN_ADDRESS || "0xD378098b7fBC5db89f450fCC8363385022623B07";
const ADMIN_WALLET = "0x84B95b11b36c52Dd5A14827A55e8c1D94A377F66";
const DEFAULT_DECIMALS = 18;
const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";

const erc20Abi = [
  {
    type: "function",
    name: "approve",
    stateMutability: "nonpayable",
    inputs: [
      { name: "spender", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    type: "function",
    name: "allowance",
    stateMutability: "view",
    inputs: [
      { name: "owner", type: "address" },
      { name: "spender", type: "address" },
    ],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "function",
    name: "balanceOf",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "function",
    name: "decimals",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint8" }],
  },
] as const;

const minTitleChars = 8;
const minDescriptionChars = 24;

type ProposalView = {
  id: bigint;
  proposer: `0x${string}`;
  title: string;
  description: string;
  totalStake: bigint;
  backerCount: bigint;
  createdAt: number;
  isCompleted: boolean;
  completedAt: number;
  githubUrl: string;
  domainUrl: string;
};

const textHasVisibleChars = (value: string) => value.trim().length > 0;
const formatToken = (amount: bigint, decimals: number) =>
  new Intl.NumberFormat("en-US").format(Number(formatUnits(amount, decimals)));
const shortenAddress = (address?: string) => (address ? `${address.slice(0, 6)}...${address.slice(-4)}` : "-");

const Home: NextPage = () => {
  const { address: connectedAddress } = useAccount();
  const { targetNetwork } = useTargetNetwork();
  const { data: stakingContract } = useDeployedContractInfo({ contractName: "ZUZAIdeaStaking" });
  const [form, setForm] = useState({ title: "", description: "" });
  const [supportInputs, setSupportInputs] = useState<Record<string, string>>({});
  const [completionInputs, setCompletionInputs] = useState<Record<string, { githubUrl: string; domainUrl: string }>>(
    {},
  );
  const [ideasTab, setIdeasTab] = useState<"active" | "completed">("active");
  const [bannerVisible, setBannerVisible] = useState(true);

  const { data: requiredStake, refetch: refetchRequiredStake } = useScaffoldReadContract({
    contractName: "ZUZAIdeaStaking",
    functionName: "requiredStakeForNextProposal",
    watch: true,
  });
  const { data: tokenAddressFromContract } = useScaffoldReadContract({
    contractName: "ZUZAIdeaStaking",
    functionName: "zuzaToken",
    watch: true,
  });

  const { data: proposalsRaw, refetch: refetchProposals } = useScaffoldReadContract({
    contractName: "ZUZAIdeaStaking",
    functionName: "getAllProposals",
    watch: true,
  });

  const activeTokenAddress =
    tokenAddressFromContract ?? (targetNetwork.id === base.id ? BASE_ZUZA_TOKEN_ADDRESS : undefined);
  const isContractReady = Boolean(stakingContract?.address);

  const tokenAddressForReads = (activeTokenAddress ?? ZERO_ADDRESS) as `0x${string}`;

  const { data: tokenDecimalsRaw } = useReadContract({
    abi: erc20Abi,
    address: tokenAddressForReads,
    functionName: "decimals",
    query: { staleTime: 60_000, enabled: Boolean(activeTokenAddress && isContractReady) },
  });

  const tokenDecimals = tokenDecimalsRaw ?? DEFAULT_DECIMALS;
  const stakingAddress = stakingContract?.address;

  const { data: walletBalance, refetch: refetchWalletBalance } = useReadContract({
    abi: erc20Abi,
    address: tokenAddressForReads,
    functionName: "balanceOf",
    args: [connectedAddress ?? ZERO_ADDRESS],
    query: { enabled: Boolean(connectedAddress && activeTokenAddress && isContractReady) },
  });

  const { data: allowance, refetch: refetchAllowance } = useReadContract({
    abi: erc20Abi,
    address: tokenAddressForReads,
    functionName: "allowance",
    args: [connectedAddress ?? ZERO_ADDRESS, stakingAddress ?? ZERO_ADDRESS],
    query: { enabled: Boolean(connectedAddress && stakingAddress && activeTokenAddress && isContractReady) },
  });

  const proposals = useMemo<ProposalView[]>(() => {
    const rawList = (proposalsRaw ?? []) as any[];
    const list: ProposalView[] = rawList.map((proposal: any) => ({
      id: proposal.id,
      proposer: proposal.proposer,
      title: proposal.title,
      description: proposal.description,
      totalStake: proposal.totalStake,
      backerCount: proposal.backerCount,
      createdAt: Number(proposal.createdAt),
      isCompleted: proposal.isCompleted,
      completedAt: Number(proposal.completedAt),
      githubUrl: proposal.githubUrl,
      domainUrl: proposal.domainUrl,
    }));
    return list.sort((a: ProposalView, b: ProposalView) => Number(b.totalStake - a.totalStake));
  }, [proposalsRaw]);

  const isAdminWallet = connectedAddress?.toLowerCase() === ADMIN_WALLET.toLowerCase();
  const activeProposals = proposals.filter(proposal => !proposal.isCompleted);
  const completedProposals = proposals
    .filter(proposal => proposal.isCompleted)
    .sort((a, b) => b.completedAt - a.completedAt);

  const { writeContractAsync: writeZuzaToken, isPending: isApproving } = useWriteContract();
  const { writeContractAsync: writeStaking, isMining } = useScaffoldWriteContract({ contractName: "ZUZAIdeaStaking" });

  const refreshData = async () => {
    await Promise.all([refetchWalletBalance(), refetchAllowance(), refetchProposals(), refetchRequiredStake()]);
  };

  const ensureAllowance = async (requiredAmount: bigint) => {
    if (!stakingAddress) throw new Error("Staking contract is not deployed on selected network.");
    if (!connectedAddress) throw new Error("Connect your wallet first.");
    const currentAllowance = allowance ?? 0n;
    if (currentAllowance >= requiredAmount) return;

    await writeZuzaToken({
      abi: erc20Abi,
      address: activeTokenAddress as `0x${string}`,
      functionName: "approve",
      args: [stakingAddress, requiredAmount],
    });
    await refetchAllowance();
  };

  const onSubmitProposal = async () => {
    try {
      if (!connectedAddress) throw new Error("Connect your wallet first.");
      if (!requiredStake) throw new Error("Required stake is unavailable.");
      if (!textHasVisibleChars(form.title) || form.title.trim().length < minTitleChars) {
        throw new Error(`Title must be at least ${minTitleChars} characters.`);
      }
      if (!textHasVisibleChars(form.description) || form.description.trim().length < minDescriptionChars) {
        throw new Error(`Description must be at least ${minDescriptionChars} characters.`);
      }
      if ((walletBalance ?? 0n) < requiredStake) throw new Error("Insufficient ZUZA balance.");

      await ensureAllowance(requiredStake);
      await writeStaking({
        functionName: "submitProposal",
        args: [form.title.trim(), form.description.trim()],
      });
      setForm({ title: "", description: "" });
      await refreshData();
      notification.success("Proposal submitted. ZUZA stake burned successfully.");
    } catch (error: any) {
      notification.error(error?.shortMessage || error?.message || "Failed to submit proposal.");
    }
  };

  const onStakeProposal = async (proposalId: bigint) => {
    try {
      if (!connectedAddress) throw new Error("Connect your wallet first.");
      const amountInput = supportInputs[proposalId.toString()] || "";
      const amount = parseUnits(amountInput || "0", tokenDecimals);
      if (amount <= 0n) throw new Error("Enter a valid support amount.");
      if ((walletBalance ?? 0n) < amount) throw new Error("Insufficient ZUZA balance.");

      await ensureAllowance(amount);
      await writeStaking({
        functionName: "stakeOnProposal",
        args: [proposalId, amount],
      });
      setSupportInputs(prev => ({ ...prev, [proposalId.toString()]: "" }));
      await refreshData();
      notification.success("Support stake submitted and burned.");
    } catch (error: any) {
      notification.error(error?.shortMessage || error?.message || "Failed to stake on proposal.");
    }
  };

  const onSubmitProjectLinks = async (proposalId: bigint) => {
    try {
      if (!connectedAddress) throw new Error("Connect your wallet first.");
      if (!isAdminWallet) throw new Error("Only the admin wallet can submit completed project links.");

      const input = completionInputs[proposalId.toString()] ?? { githubUrl: "", domainUrl: "" };
      const githubUrl = input.githubUrl.trim();
      const domainUrl = input.domainUrl.trim();
      if (!textHasVisibleChars(githubUrl) || githubUrl.length < 8) {
        throw new Error("Enter a valid GitHub URL.");
      }
      if (!textHasVisibleChars(domainUrl) || domainUrl.length < 8) {
        throw new Error("Enter a valid domain URL.");
      }

      await writeStaking({
        functionName: "submitProjectLinks",
        args: [proposalId, githubUrl, domainUrl],
      });

      setCompletionInputs(prev => ({ ...prev, [proposalId.toString()]: { githubUrl: "", domainUrl: "" } }));
      await refreshData();
      notification.success("Project links submitted. Idea moved to Completed.");
    } catch (error: any) {
      notification.error(error?.shortMessage || error?.message || "Failed to submit project links.");
    }
  };

  return (
    <div className="min-h-screen w-full graph-paper text-base-content">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        {bannerVisible && (
          <section className="rounded-md border border-warning bg-warning/85 px-4 py-3 flex items-start gap-3 lift-in">
            <p className="text-sm text-warning-content leading-relaxed flex-1 font-semibold">
              Safety Notice: Offensive or inappropriate content will have its staked $ZUZA burned by Zuza. This is
              experimental use at your own risk.
            </p>
            <button
              className="text-warning-content/80 hover:text-warning-content transition"
              onClick={() => setBannerVisible(false)}
              aria-label="Dismiss safety notice"
            >
              <XMarkIcon className="w-5 h-5" />
            </button>
          </section>
        )}

        <section className="lab-panel rounded-lg p-6 sm:p-8 lift-in">
          <div className="max-w-3xl mx-auto text-center">
            <div className="relative w-40 h-40 sm:w-44 sm:h-44 rounded-full overflow-hidden ring-2 ring-primary/45 bg-base-100 mx-auto mb-4">
              <Image src="/zuza-logo-labs.png" alt="ZUZA logo" fill className="object-cover" />
            </div>
            <p className="lab-label mb-2">Community-Powered Research Queue</p>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-base-content leading-tight mb-2">
              $ZUZA Labs
            </h1>
            <p className="text-base-content/80 max-w-2xl mx-auto mb-4">{APP_DESCRIPTION}</p>
            <div className="mt-5 max-w-3xl mx-auto wallet-strip text-left">
              <div className="wallet-strip-row">
                <div className="wallet-strip-item">
                  <p className="lab-label mb-0">Connected Wallet</p>
                  <p className="wallet-strip-value font-mono">
                    {connectedAddress ? shortenAddress(connectedAddress) : "No wallet connected"}
                  </p>
                </div>
                <div className="wallet-strip-divider" aria-hidden />
                <div className="wallet-strip-item wallet-strip-item-balance">
                  <p className="lab-label mb-0">ZUZA Balance</p>
                  <p className="wallet-strip-value font-mono">
                    {!isContractReady
                      ? "Contract missing"
                      : walletBalance !== undefined
                        ? `${formatToken(walletBalance, tokenDecimals)}`
                        : "Loading..."}
                  </p>
                </div>
              </div>
            </div>
            <p className="text-xs font-mono text-base-content/60 mt-3">
              Network: {targetNetwork.name}
              {activeTokenAddress ? ` • Token: ${shortenAddress(activeTokenAddress)}` : " • Token unavailable"}
            </p>
          </div>
        </section>

        <section className="lab-panel rounded-lg p-5 sm:p-6 lift-in">
          <h2 className="text-2xl font-semibold mb-4 tracking-tight">Submit Idea</h2>
          <div className="mb-4 data-display rounded-md px-4 py-3">
            <p className="text-sm text-base-content/90">
              Submission fee:{" "}
              <span className="text-primary font-semibold">
                {!isContractReady
                  ? "Contract not deployed"
                  : requiredStake !== undefined
                    ? `${formatToken(requiredStake, tokenDecimals)} $ZUZA`
                    : "Loading..."}
              </span>{" "}
              <span className="text-base-content/60">(burned on submission)</span>
            </p>
            {!isContractReady && !isProductionApp && (
              <p className="text-xs text-base-content/60 mt-2 font-mono">
                Run `yarn chain` and `yarn deploy --network localhost`, then refresh.
              </p>
            )}
            {!isContractReady && isProductionApp && (
              <p className="text-xs text-base-content/60 mt-2 font-mono">
                Missing Base contract config. Set `NEXT_PUBLIC_BASE_STAKING_CONTRACT_ADDRESS` (and ensure the contract
                is deployed on Base), then redeploy.
              </p>
            )}
          </div>
          <div className="space-y-3">
            <input
              className="w-full rounded-md border border-base-content/20 bg-base-100 px-4 py-3 text-sm outline-none focus:border-primary/80"
              placeholder={`Title (min ${minTitleChars} chars)`}
              maxLength={120}
              value={form.title}
              onChange={event => setForm(prev => ({ ...prev, title: event.target.value }))}
            />
            <textarea
              className="w-full rounded-md border border-base-content/20 bg-base-100 px-4 py-3 text-sm min-h-28 outline-none focus:border-primary/80"
              placeholder={`Description (min ${minDescriptionChars} chars)`}
              maxLength={420}
              value={form.description}
              onChange={event => setForm(prev => ({ ...prev, description: event.target.value }))}
            />
            <button
              className="w-full rounded-md border border-primary/80 bg-primary text-primary-content hover:brightness-95 transition px-4 py-3 text-sm font-semibold disabled:opacity-50"
              onClick={onSubmitProposal}
              disabled={isMining || isApproving || !connectedAddress}
            >
              {isMining || isApproving
                ? "Processing..."
                : `Submit & Burn ${requiredStake ? formatToken(requiredStake, tokenDecimals) : "..."} ZUZA`}
            </button>
          </div>
        </section>

        <section className="lab-panel rounded-lg p-5 sm:p-6 lift-in">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="text-2xl font-semibold tracking-tight">Ideas</h2>
            <p className="text-xs font-mono text-base-content/60">
              {ideasTab === "active" ? "Open for support" : "Completed projects"}
            </p>
          </div>
          <div className="mb-4 inline-flex flex-wrap rounded-md border border-base-content/15 bg-base-200/45 p-1 gap-1">
            <button
              className={`px-3 py-1.5 rounded text-sm font-medium transition ${
                ideasTab === "active"
                  ? "bg-primary text-primary-content"
                  : "text-base-content/75 hover:text-base-content hover:bg-base-100"
              }`}
              onClick={() => setIdeasTab("active")}
            >
              Active Ideas ({activeProposals.length})
            </button>
            <button
              className={`px-3 py-1.5 rounded text-sm font-medium transition ${
                ideasTab === "completed"
                  ? "bg-primary text-primary-content"
                  : "text-base-content/75 hover:text-base-content hover:bg-base-100"
              }`}
              onClick={() => setIdeasTab("completed")}
            >
              Completed Ideas ({completedProposals.length})
            </button>
          </div>
          <div className="space-y-4">
            {ideasTab === "active" && activeProposals.length === 0 && (
              <div className="rounded-md border border-base-content/15 bg-base-100 p-4 text-sm text-base-content/70">
                No active ideas right now.
              </div>
            )}
            {ideasTab === "completed" && completedProposals.length === 0 && (
              <div className="rounded-md border border-base-content/15 bg-base-100 p-4 text-sm text-base-content/70">
                No completed ideas yet.
              </div>
            )}

            {ideasTab === "active" &&
              activeProposals.map((proposal: ProposalView, index: number) => (
                <article
                  key={proposal.id.toString()}
                  className="rounded-md border border-base-content/18 bg-base-100 p-0 lift-in overflow-hidden"
                  style={{ animationDelay: `${Math.min(index, 8) * 70}ms` }}
                >
                  <div className="h-[3px] bg-gradient-to-r from-primary via-accent to-secondary" />
                  <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_220px] gap-4 p-4 sm:p-5">
                    <div className="min-w-0">
                      <p className="rank-chip inline-flex rounded px-2 py-1 text-[11px] font-medium mb-3">
                        Rank #{index + 1}
                      </p>
                      <h3 className="text-xl font-semibold tracking-tight leading-tight">{proposal.title}</h3>
                      <p className="text-sm text-base-content/80 mt-2 leading-relaxed">{proposal.description}</p>
                      <p className="text-xs text-base-content/60 mt-3 font-mono">
                        Idea by: <span className="text-base-content">{shortenAddress(proposal.proposer)}</span>
                        {proposal.createdAt > 0 ? ` • ${new Date(proposal.createdAt * 1000).toLocaleDateString()}` : ""}
                      </p>
                    </div>
                    <div className="data-display rounded-md px-4 py-3 min-w-[170px] h-fit self-start">
                      <p className="lab-label mb-1">Total funded</p>
                      <p className="text-xl font-semibold text-primary mb-3 tracking-tight">
                        {formatToken(proposal.totalStake, tokenDecimals)} ZUZA
                      </p>
                      <p className="lab-label mb-1">Backers</p>
                      <p className="text-lg font-semibold text-base-content">{proposal.backerCount.toString()}</p>
                    </div>
                  </div>
                  <div className="border-t border-base-content/14 bg-base-200/45 px-4 sm:px-5 py-3 flex flex-col gap-3">
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        className="rounded-md border border-base-content/20 bg-base-100 px-3 py-2.5 text-sm w-full sm:max-w-xs outline-none focus:border-primary/80"
                        placeholder="Stake amount (ZUZA)"
                        value={supportInputs[proposal.id.toString()] ?? ""}
                        onChange={event =>
                          setSupportInputs(prev => ({ ...prev, [proposal.id.toString()]: event.target.value }))
                        }
                      />
                      <button
                        className="rounded-md border border-secondary/70 bg-secondary/15 hover:bg-secondary/25 px-4 py-2.5 text-sm font-medium transition disabled:opacity-50 sm:w-auto w-full"
                        onClick={() => onStakeProposal(proposal.id)}
                        disabled={isMining || isApproving || !connectedAddress}
                      >
                        Stake ZUZA and support this idea
                      </button>
                    </div>

                    {isAdminWallet && (
                      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2">
                        <input
                          className="rounded-md border border-base-content/20 bg-base-100 px-3 py-2.5 text-sm outline-none focus:border-primary/80"
                          placeholder="GitHub link"
                          value={completionInputs[proposal.id.toString()]?.githubUrl ?? ""}
                          onChange={event =>
                            setCompletionInputs(prev => ({
                              ...prev,
                              [proposal.id.toString()]: {
                                githubUrl: event.target.value,
                                domainUrl: prev[proposal.id.toString()]?.domainUrl ?? "",
                              },
                            }))
                          }
                        />
                        <input
                          className="rounded-md border border-base-content/20 bg-base-100 px-3 py-2.5 text-sm outline-none focus:border-primary/80"
                          placeholder="Domain URL"
                          value={completionInputs[proposal.id.toString()]?.domainUrl ?? ""}
                          onChange={event =>
                            setCompletionInputs(prev => ({
                              ...prev,
                              [proposal.id.toString()]: {
                                githubUrl: prev[proposal.id.toString()]?.githubUrl ?? "",
                                domainUrl: event.target.value,
                              },
                            }))
                          }
                        />
                        <button
                          className="rounded-md border border-primary/70 bg-primary text-primary-content hover:brightness-95 px-4 py-2.5 text-sm font-semibold transition disabled:opacity-50"
                          onClick={() => onSubmitProjectLinks(proposal.id)}
                          disabled={isMining || isApproving}
                        >
                          Submit
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              ))}

            {ideasTab === "completed" &&
              completedProposals.map((proposal: ProposalView, index: number) => (
                <article
                  key={proposal.id.toString()}
                  className="rounded-md border border-base-content/18 bg-base-100 p-0 lift-in overflow-hidden"
                  style={{ animationDelay: `${Math.min(index, 8) * 70}ms` }}
                >
                  <div className="h-[3px] bg-gradient-to-r from-primary via-accent to-secondary" />
                  <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_220px] gap-4 p-4 sm:p-5">
                    <div className="min-w-0">
                      <p className="rank-chip inline-flex rounded px-2 py-1 text-[11px] font-medium mb-3">
                        Rank #{index + 1}
                      </p>
                      <h3 className="text-xl font-semibold tracking-tight leading-tight">{proposal.title}</h3>
                      <p className="text-sm text-base-content/80 mt-2 leading-relaxed">{proposal.description}</p>
                      <p className="text-xs text-base-content/60 mt-3 font-mono">
                        Completed{" "}
                        {proposal.completedAt > 0 ? new Date(proposal.completedAt * 1000).toLocaleDateString() : ""}
                      </p>
                      <div className="mt-3 space-y-1 text-sm">
                        <p>
                          GitHub:{" "}
                          <a
                            href={proposal.githubUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-primary hover:underline break-all"
                          >
                            {proposal.githubUrl}
                          </a>
                        </p>
                        <p>
                          Domain:{" "}
                          <a
                            href={proposal.domainUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-primary hover:underline break-all"
                          >
                            {proposal.domainUrl}
                          </a>
                        </p>
                      </div>
                    </div>
                    <div className="data-display rounded-md px-4 py-3 min-w-[170px] h-fit self-start">
                      <p className="lab-label mb-1">Total funded</p>
                      <p className="text-xl font-semibold text-primary mb-3 tracking-tight">
                        {formatToken(proposal.totalStake, tokenDecimals)} ZUZA
                      </p>
                      <p className="lab-label mb-1">Backers</p>
                      <p className="text-lg font-semibold text-base-content">{proposal.backerCount.toString()}</p>
                    </div>
                  </div>
                </article>
              ))}
          </div>
        </section>
      </div>
    </div>
  );
};

export default Home;
