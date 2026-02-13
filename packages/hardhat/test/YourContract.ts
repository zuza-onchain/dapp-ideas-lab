import { expect } from "chai";
import { ethers } from "hardhat";
import { MockZuzaToken, ZUZAIdeaStaking } from "../typechain-types";

describe("ZUZAIdeaStaking", function () {
  let staking: ZUZAIdeaStaking;
  let zuzaToken: MockZuzaToken;
  let owner: any;
  let user1: any;
  let user2: any;
  let adminSigner: any;

  const ADMIN_WALLET = "0x84B95b11b36c52Dd5A14827A55e8c1D94A377F66";

  const BASE_STAKE = ethers.parseUnits("50000", 18);
  const STAKE_STEP = ethers.parseUnits("5000", 18);
  const SUPPORT_STAKE = ethers.parseUnits("7500", 18);

  before(async () => {
    [owner, user1, user2] = await ethers.getSigners();

    const tokenFactory = await ethers.getContractFactory("MockZuzaToken");
    zuzaToken = (await tokenFactory.deploy()) as MockZuzaToken;
    await zuzaToken.waitForDeployment();

    const stakingFactory = await ethers.getContractFactory("ZUZAIdeaStaking");
    staking = (await stakingFactory.deploy(await zuzaToken.getAddress(), BASE_STAKE, STAKE_STEP)) as ZUZAIdeaStaking;
    await staking.waitForDeployment();

    await zuzaToken.mint(owner.address, ethers.parseUnits("2000000", 18));
    await zuzaToken.mint(user1.address, ethers.parseUnits("2000000", 18));
    await zuzaToken.mint(user2.address, ethers.parseUnits("2000000", 18));

    await ethers.provider.send("hardhat_setBalance", [ADMIN_WALLET, "0x3635C9ADC5DEA00000"]);
    await ethers.provider.send("hardhat_impersonateAccount", [ADMIN_WALLET]);
    adminSigner = await ethers.getSigner(ADMIN_WALLET);
  });

  after(async () => {
    await ethers.provider.send("hardhat_stopImpersonatingAccount", [ADMIN_WALLET]);
  });

  it("starts with a 50k ZUZA required stake", async function () {
    expect(await staking.requiredStakeForNextProposal()).to.equal(BASE_STAKE);
  });

  it("burns required amount on proposal submit and increases required stake", async function () {
    const burnAddress = "0x000000000000000000000000000000000000dEaD";

    await zuzaToken.approve(await staking.getAddress(), BASE_STAKE);
    await staking.submitProposal(
      "Cross-chain reputation portal",
      "A public reputation graph for builders and contributors.",
    );

    const proposal = await staking.getProposal(1);
    expect(proposal.totalStake).to.equal(BASE_STAKE);
    expect(proposal.backerCount).to.equal(1);

    expect(await zuzaToken.balanceOf(burnAddress)).to.equal(BASE_STAKE);
    expect(await staking.requiredStakeForNextProposal()).to.equal(BASE_STAKE + STAKE_STEP);
  });

  it("lets other users burn tokens to support an existing proposal", async function () {
    const burnAddress = "0x000000000000000000000000000000000000dEaD";

    const burnBefore = await zuzaToken.balanceOf(burnAddress);
    await zuzaToken.connect(user1).approve(await staking.getAddress(), SUPPORT_STAKE);
    await staking.connect(user1).stakeOnProposal(1, SUPPORT_STAKE);

    const proposal = await staking.getProposal(1);
    expect(proposal.totalStake).to.equal(BASE_STAKE + SUPPORT_STAKE);
    expect(proposal.backerCount).to.equal(2);
    expect(await zuzaToken.balanceOf(burnAddress)).to.equal(burnBefore + SUPPORT_STAKE);
  });

  it("enforces sanity checks for content length", async function () {
    await zuzaToken.connect(user2).approve(await staking.getAddress(), BASE_STAKE + STAKE_STEP);
    await expect(staking.connect(user2).submitProposal("short", "tiny")).to.be.reverted;
  });

  it("rejects staking on non-existent proposals", async function () {
    await zuzaToken.connect(user2).approve(await staking.getAddress(), SUPPORT_STAKE);
    await expect(staking.connect(user2).stakeOnProposal(999, SUPPORT_STAKE)).to.be.reverted;
  });

  it("returns all proposals", async function () {
    await zuzaToken.connect(user2).approve(await staking.getAddress(), BASE_STAKE + STAKE_STEP);
    await staking
      .connect(user2)
      .submitProposal("Onchain grant matching", "A quadratic matching pool where ZUZA stake signals confidence.");

    const all = await staking.getAllProposals();
    expect(all.length).to.equal(2);
    expect(all[0].id).to.equal(1);
    expect(all[1].id).to.equal(2);
    expect(all[1].backerCount).to.equal(1);
  });

  it("allows only admin wallet to submit completion links", async function () {
    const requiredBefore = await staking.requiredStakeForNextProposal();
    await expect(
      staking
        .connect(user1)
        .submitProjectLinks(1, "https://github.com/zuza/project-one", "https://project-one.zuza.app"),
    ).to.be.reverted;

    await staking
      .connect(adminSigner)
      .submitProjectLinks(1, "https://github.com/zuza/project-one", "https://project-one.zuza.app");

    const proposal = await staking.getProposal(1);
    expect(proposal.isCompleted).to.equal(true);
    expect(proposal.githubUrl).to.equal("https://github.com/zuza/project-one");
    expect(proposal.domainUrl).to.equal("https://project-one.zuza.app");
    expect(proposal.completedAt).to.be.greaterThan(0);

    // Each completed proposal reduces the next submission fee by one step (5k ZUZA).
    const requiredAfter = await staking.requiredStakeForNextProposal();
    expect(requiredAfter).to.equal(requiredBefore - STAKE_STEP);
  });

  it("blocks further staking after a proposal is completed", async function () {
    await zuzaToken.connect(user2).approve(await staking.getAddress(), SUPPORT_STAKE);
    await expect(staking.connect(user2).stakeOnProposal(1, SUPPORT_STAKE)).to.be.reverted;
  });
});
