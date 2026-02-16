import deployedContracts from "./deployedContracts";
import type { Abi, Address } from "viem";
import { GenericContractsDeclaration } from "~~/utils/scaffold-eth/contract";

/**
 * @example
 * const externalContracts = {
 *   1: {
 *     DAI: {
 *       address: "0x...",
 *       abi: [...],
 *     },
 *   },
 * } as const;
 */
const baseStakingAddress = process.env.NEXT_PUBLIC_BASE_STAKING_CONTRACT_ADDRESS as Address | undefined;
const baseZuzaTokenAddress = process.env.NEXT_PUBLIC_BASE_ZUZA_TOKEN_ADDRESS as Address | undefined;

// Reuse the ABI from local deployments; only the address changes per network.
const stakingAbi = ((deployedContracts as any)?.[31337]?.ZUZAIdeaStaking?.abi ?? []) as Abi;
const zuzaTokenAbi = ((deployedContracts as any)?.[31337]?.MockZuzaToken?.abi ?? []) as Abi;

const externalContracts: GenericContractsDeclaration = {};

if (baseStakingAddress || baseZuzaTokenAddress) {
  externalContracts[8453] = {};
}

if (baseStakingAddress) {
  externalContracts[8453].ZUZAIdeaStaking = {
    address: baseStakingAddress,
    abi: stakingAbi,
  };
}

// Optional: include the ZUZA token so OZ v5 custom errors (e.g. ERC20InsufficientAllowance)
// can be decoded when the staking contract calls `transferFrom` under the hood.
if (baseZuzaTokenAddress) {
  externalContracts[8453].ZuzaToken = {
    address: baseZuzaTokenAddress,
    abi: zuzaTokenAbi,
  };
}

export default externalContracts;
