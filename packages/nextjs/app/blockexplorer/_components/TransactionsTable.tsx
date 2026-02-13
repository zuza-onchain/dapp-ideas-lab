import { TransactionHash } from "./TransactionHash";
import { Address } from "@scaffold-ui/components";
import { formatEther } from "viem";
import { hardhat } from "viem/chains";
import { useTargetNetwork } from "~~/hooks/scaffold-eth/useTargetNetwork";
import { TransactionWithFunction } from "~~/utils/scaffold-eth";
import { TransactionsTableProps } from "~~/utils/scaffold-eth/";

export const TransactionsTable = ({ blocks, transactionReceipts }: TransactionsTableProps) => {
  const { targetNetwork } = useTargetNetwork();

  return (
    <div className="flex justify-center px-2 sm:px-4 md:px-0">
      <div className="overflow-x-auto w-full shadow-2xl rounded-xl">
        <table className="table bg-base-100 table-zebra w-full table-xs sm:table-sm md:table-md">
          <thead>
            <tr className="rounded-xl text-xs sm:text-sm text-base-content">
              <th className="bg-primary whitespace-nowrap">Transaction Hash</th>
              <th className="hidden md:table-cell bg-primary whitespace-nowrap">Function Called</th>
              <th className="bg-primary whitespace-nowrap">Block Number</th>
              <th className="hidden lg:table-cell bg-primary whitespace-nowrap">Time Mined</th>
              <th className="bg-primary whitespace-nowrap">From</th>
              <th className="bg-primary whitespace-nowrap">To</th>
              <th className="bg-primary text-end whitespace-nowrap">Value ({targetNetwork.nativeCurrency.symbol})</th>
            </tr>
          </thead>
          <tbody>
            {blocks.map(block =>
              (block.transactions as TransactionWithFunction[]).map(tx => {
                const receipt = transactionReceipts[tx.hash];
                const timeMined = new Date(Number(block.timestamp) * 1000).toLocaleString();
                const functionCalled = tx.input.substring(0, 10);

                return (
                  <tr key={tx.hash} className="hover text-xs sm:text-sm">
                    <td className="md:py-4 whitespace-nowrap">
                      <TransactionHash hash={tx.hash} />
                    </td>
                    <td className="hidden md:table-cell md:py-4 whitespace-nowrap">
                      {tx.functionName === "0x" ? "" : <span className="mr-1">{tx.functionName}</span>}
                      {functionCalled !== "0x" && (
                        <span className="badge badge-primary font-bold text-xs">{functionCalled}</span>
                      )}
                    </td>
                    <td className="md:py-4 whitespace-nowrap">{block.number?.toString()}</td>
                    <td className="hidden lg:table-cell md:py-4 whitespace-nowrap">{timeMined}</td>
                    <td className="md:py-4">
                      <Address
                        address={tx.from}
                        size="sm"
                        onlyEnsOrAddress
                        blockExplorerAddressLink={
                          targetNetwork.id === hardhat.id ? `/blockexplorer/address/${tx.from}` : undefined
                        }
                      />
                    </td>
                    <td className="md:py-4">
                      {!receipt?.contractAddress ? (
                        tx.to && (
                          <Address
                            address={tx.to}
                            size="sm"
                            onlyEnsOrAddress
                            blockExplorerAddressLink={
                              targetNetwork.id === hardhat.id ? `/blockexplorer/address/${tx.to}` : undefined
                            }
                          />
                        )
                      ) : (
                        <div>
                          <Address
                            address={receipt.contractAddress}
                            size="sm"
                            onlyEnsOrAddress
                            blockExplorerAddressLink={
                              targetNetwork.id === hardhat.id
                                ? `/blockexplorer/address/${receipt.contractAddress}`
                                : undefined
                            }
                          />
                          <small className="block text-[10px] text-base-content/70 mt-0.5">(Contract Creation)</small>
                        </div>
                      )}
                    </td>
                    <td className="text-right md:py-4">
                      {formatEther(tx.value)} {targetNetwork.nativeCurrency.symbol}
                    </td>
                  </tr>
                );
              }),
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
