// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

contract SimpleToken is ERC20, Ownable {
    uint256 public constant DECIMALS = 10 * 10**18;
    event TokenEmitted(address indexed to, uint256 amount);

    constructor() ERC20("Fudio", "FUD") Ownable(msg.sender) {
        
    }

    function mint(address to, uint256 amount) external onlyOwner {
        _mint(to, amount * DECIMALS);
        emit TokenEmitted(to, amount);
    }
}
