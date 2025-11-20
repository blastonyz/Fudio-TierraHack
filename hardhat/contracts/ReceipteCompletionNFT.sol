// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

contract RecipeCompletionNFT is ERC721URIStorage, Ownable {
    uint256 public nextTokenId;
    IERC20 public rewardToken;

    // Trackeo: usuario => recetaId => completado
    mapping(address => mapping(uint256 => bool)) public hasCompleted;

    event CompletionMinted(address indexed user, address indexed chef, uint256 indexed recipeId, uint256 tokenId);

    constructor(address tokenAddress) ERC721("RecipeCompletion", "RCOMP") Ownable(msg.sender){
        rewardToken = IERC20(tokenAddress);
    }

    // Mint NFT al completar receta y transferir tokens
    function mintCompletion(
        address user,
        address chef,
        uint256 recipeId,
        string memory tokenURI,
        uint256 rewardAmount
    ) external onlyOwner {
        require(!hasCompleted[user][recipeId], "Already completed");

        uint256 tokenId = ++nextTokenId;
        _mint(user, tokenId);
        _setTokenURI(tokenId, tokenURI);

        hasCompleted[user][recipeId] = true;

        // Transferencias ERC20
        rewardToken.transfer(user, rewardAmount);
        rewardToken.transfer(chef, rewardAmount / 2);

        emit CompletionMinted(user, chef, recipeId, tokenId);
    }

    function completed(address user, uint256 recipeId) external view returns (bool) {
        return hasCompleted[user][recipeId];
    }
}