import { HardhatRuntimeEnvironment } from "hardhat/types";
import { DeployFunction } from "hardhat-deploy/types";
import { Contract } from "ethers";

const deployYourContract: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployer } = await hre.getNamedAccounts();
  const { deploy, log } = hre.deployments;

  const BASE_PROPOSAL_STAKE = hre.ethers.parseUnits("50000", 18);
  const PROPOSAL_STAKE_STEP = hre.ethers.parseUnits("5000", 18);

  const isLocal = hre.network.name === "hardhat" || hre.network.name === "localhost";
  const configuredZuzaTokenAddress = process.env.ZUZA_TOKEN_ADDRESS;
  let zuzaTokenAddress = configuredZuzaTokenAddress;

  if (isLocal) {
    const mockZuza = await deploy("MockZuzaToken", {
      from: deployer,
      args: [],
      log: true,
      autoMine: true,
    });
    zuzaTokenAddress = mockZuza.address;

    const mockToken = await hre.ethers.getContractAt(
      "MockZuzaToken",
      mockZuza.address,
      await hre.ethers.getSigner(deployer),
    );
    const [, user1] = await hre.ethers.getSigners();
    await (await mockToken.mint(deployer, hre.ethers.parseUnits("5000000", 18), { gasLimit: 1_000_000 })).wait();
    await (await mockToken.mint(user1.address, hre.ethers.parseUnits("1000000", 18), { gasLimit: 1_000_000 })).wait();
    log(`Minted local test ZUZA to ${deployer} and ${user1.address}`);
  }

  if (!zuzaTokenAddress) {
    throw new Error("ZUZA_TOKEN_ADDRESS is required for non-local deployments");
  }

  const deployed = await deploy("ZUZAIdeaStaking", {
    from: deployer,
    args: [zuzaTokenAddress, BASE_PROPOSAL_STAKE, PROPOSAL_STAKE_STEP],
    log: true,
    autoMine: true,
  });

  // Use the deployed address directly to avoid any mismatch between deployments registry and RPC reads.
  const stakingContract = await hre.ethers.getContractAt(
    "ZUZAIdeaStaking",
    deployed.address,
    await hre.ethers.getSigner(deployer),
  );
  log(`ZUZAIdeaStaking deployed at ${deployed.address}`);
  log(`ZUZA token configured: ${zuzaTokenAddress}`);
  try {
    log(`Next proposal stake: ${await stakingContract.requiredStakeForNextProposal()}`);
  } catch (e) {
    log(`Next proposal stake: <unavailable> (RPC read failed)`);
  }
};

export default deployYourContract;

deployYourContract.tags = ["ZUZAIdeaStaking"];
