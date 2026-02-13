// SPDX-License-Identifier: MIT
pragma solidity ^0.8.30;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract MockZuzaToken is ERC20 {
    constructor() ERC20("Mock ZUZA", "ZUZA") {}

    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }
}
