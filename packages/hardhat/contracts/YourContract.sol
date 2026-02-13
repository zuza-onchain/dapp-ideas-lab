// SPDX-License-Identifier: MIT
pragma solidity ^0.8.30;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract ZUZAIdeaStaking is ReentrancyGuard {
    using SafeERC20 for IERC20;

    address public constant BURN_ADDRESS = 0x000000000000000000000000000000000000dEaD;
    address public constant ADMIN_WALLET = 0x84B95b11b36c52Dd5A14827A55e8c1D94A377F66;

    uint256 public constant MIN_TITLE_CHARS = 8;
    uint256 public constant MAX_TITLE_CHARS = 120;
    uint256 public constant MIN_DESCRIPTION_CHARS = 24;
    uint256 public constant MAX_DESCRIPTION_CHARS = 420;
    uint256 public constant MIN_LINK_CHARS = 8;
    uint256 public constant MAX_LINK_CHARS = 280;

    IERC20 public immutable zuzaToken;
    uint256 public immutable baseProposalStake;
    uint256 public immutable proposalStakeStep;
    uint256 public proposalCount;
    uint256 public completedCount;

    struct Proposal {
        uint256 id;
        address proposer;
        string title;
        string description;
        uint256 totalStake;
        uint256 backerCount;
        uint64 createdAt;
        bool isCompleted;
        uint64 completedAt;
        string githubUrl;
        string domainUrl;
    }

    mapping(uint256 => Proposal) private _proposals;
    mapping(uint256 => mapping(address => bool)) private _hasBackedProposal;

    event ProposalSubmitted(
        uint256 indexed proposalId,
        address indexed proposer,
        uint256 burnAmount,
        string title,
        string description
    );
    event ProposalStakeAdded(
        uint256 indexed proposalId,
        address indexed staker,
        uint256 burnAmount,
        uint256 newTotalStake,
        uint256 backerCount
    );
    event ProposalCompleted(
        uint256 indexed proposalId,
        address indexed completedBy,
        string githubUrl,
        string domainUrl,
        uint64 completedAt
    );

    error InvalidTokenAddress();
    error InvalidStakeConfig();
    error InvalidProposalId();
    error InvalidStakeAmount();
    error ProposalAlreadyCompleted();
    error UnauthorizedAdmin();
    error InvalidTextLength(string field);
    error TextCannotBeBlank(string field);

    constructor(address tokenAddress, uint256 baseStakeAmount, uint256 stakeStepAmount) {
        if (tokenAddress == address(0)) revert InvalidTokenAddress();
        if (baseStakeAmount == 0) revert InvalidStakeConfig();

        zuzaToken = IERC20(tokenAddress);
        baseProposalStake = baseStakeAmount;
        proposalStakeStep = stakeStepAmount;
    }

    function requiredStakeForNextProposal() public view returns (uint256) {
        // Submission fee increases per proposal submitted and decreases per proposal completed,
        // clamped to never go below the base stake.
        uint256 netCount = proposalCount > completedCount ? (proposalCount - completedCount) : 0;
        return baseProposalStake + (netCount * proposalStakeStep);
    }

    function submitProposal(
        string calldata title,
        string calldata description
    ) external nonReentrant returns (uint256 proposalId) {
        _validateField(title, MIN_TITLE_CHARS, MAX_TITLE_CHARS, "title");
        _validateField(description, MIN_DESCRIPTION_CHARS, MAX_DESCRIPTION_CHARS, "description");

        uint256 burnAmount = requiredStakeForNextProposal();
        _burnFromSender(burnAmount);

        proposalId = ++proposalCount;
        _proposals[proposalId] = Proposal({
            id: proposalId,
            proposer: msg.sender,
            title: title,
            description: description,
            totalStake: burnAmount,
            backerCount: 1,
            createdAt: uint64(block.timestamp),
            isCompleted: false,
            completedAt: 0,
            githubUrl: "",
            domainUrl: ""
        });
        _hasBackedProposal[proposalId][msg.sender] = true;

        emit ProposalSubmitted(proposalId, msg.sender, burnAmount, title, description);
    }

    function stakeOnProposal(uint256 proposalId, uint256 amount) external nonReentrant {
        Proposal storage proposal = _proposals[proposalId];
        if (proposal.id == 0) revert InvalidProposalId();
        if (amount == 0) revert InvalidStakeAmount();
        if (proposal.isCompleted) revert ProposalAlreadyCompleted();

        _burnFromSender(amount);
        proposal.totalStake += amount;
        if (!_hasBackedProposal[proposalId][msg.sender]) {
            _hasBackedProposal[proposalId][msg.sender] = true;
            proposal.backerCount += 1;
        }

        emit ProposalStakeAdded(proposalId, msg.sender, amount, proposal.totalStake, proposal.backerCount);
    }

    function getProposal(uint256 proposalId) external view returns (Proposal memory) {
        Proposal memory proposal = _proposals[proposalId];
        if (proposal.id == 0) revert InvalidProposalId();
        return proposal;
    }

    function getAllProposals() external view returns (Proposal[] memory proposals) {
        proposals = new Proposal[](proposalCount);
        for (uint256 i = 0; i < proposalCount; i++) {
            proposals[i] = _proposals[i + 1];
        }
    }

    function submitProjectLinks(
        uint256 proposalId,
        string calldata githubUrl,
        string calldata domainUrl
    ) external {
        if (msg.sender != ADMIN_WALLET) revert UnauthorizedAdmin();

        Proposal storage proposal = _proposals[proposalId];
        if (proposal.id == 0) revert InvalidProposalId();
        if (proposal.isCompleted) revert ProposalAlreadyCompleted();

        _validateField(githubUrl, MIN_LINK_CHARS, MAX_LINK_CHARS, "githubUrl");
        _validateField(domainUrl, MIN_LINK_CHARS, MAX_LINK_CHARS, "domainUrl");

        proposal.isCompleted = true;
        proposal.completedAt = uint64(block.timestamp);
        proposal.githubUrl = githubUrl;
        proposal.domainUrl = domainUrl;
        completedCount += 1;

        emit ProposalCompleted(proposalId, msg.sender, githubUrl, domainUrl, proposal.completedAt);
    }

    function _burnFromSender(uint256 amount) internal {
        zuzaToken.safeTransferFrom(msg.sender, BURN_ADDRESS, amount);
    }

    function _validateField(
        string calldata value,
        uint256 minChars,
        uint256 maxChars,
        string memory fieldName
    ) internal pure {
        bytes calldata raw = bytes(value);
        if (raw.length < minChars || raw.length > maxChars) revert InvalidTextLength(fieldName);

        bool hasVisibleChar = false;
        for (uint256 i = 0; i < raw.length; i++) {
            bytes1 ch = raw[i];
            if (ch != 0x20 && ch != 0x09 && ch != 0x0A && ch != 0x0D) {
                hasVisibleChar = true;
                break;
            }
        }
        if (!hasVisibleChar) revert TextCannotBeBlank(fieldName);
    }
}
