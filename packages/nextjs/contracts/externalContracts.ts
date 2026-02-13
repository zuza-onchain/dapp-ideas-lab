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

// Reuse the ABI from local deployments; only the address changes per network.
const stakingAbi = ((deployedContracts as any)?.[31337]?.ZUZAIdeaStaking?.abi ?? []) as Abi;

const externalContracts: GenericContractsDeclaration = {};

if (baseStakingAddress) {
  externalContracts[8453] = {
    ZUZAIdeaStaking: {
      address: baseStakingAddress,
      abi: stakingAbi,
    },
  };
}

export default externalContracts;
