// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract ChefCollection is ERC721URIStorage, Ownable {
    uint256 public nextTokenId;

    // NFT por cocinero
    mapping(address => uint256) public chefToToken;

    // Recetas por cocinero
    mapping(address => string[]) public chefRecipes;

    // Receta completada: chef => receta => usuario => bool
    mapping(address => mapping(string => mapping(address => bool))) public recipeCompleted;

    event ChefNFTMinted(address indexed chef, uint256 tokenId);
    event RecipeAdded(address indexed chef, string recipe);
    event RecipeCompleted(address indexed user, address indexed chef, string recipe);

    constructor() ERC721("ChefCollection", "CHEF") Ownable(msg.sender){}

    // Mint NFT para cocinero
    function mintChefNFT(string memory tokenURI) external {
        require(chefToToken[msg.sender] == 0, "Chef already has NFT");
        uint256 tokenId = ++nextTokenId;
        _mint(msg.sender, tokenId);
        _setTokenURI(tokenId, tokenURI);
        chefToToken[msg.sender] = tokenId;
        emit ChefNFTMinted(msg.sender, tokenId);
    }

    // Agregar receta al cocinero
    function addRecipe(string memory recipeName) external {
        require(chefToToken[msg.sender] != 0, "Chef must have NFT");
        chefRecipes[msg.sender].push(recipeName);
        emit RecipeAdded(msg.sender, recipeName);
    }

    // Registrar cumplimiento de receta
    function completeRecipe(address chef, string memory recipeName) external {
        require(chefToToken[chef] != 0, "Chef NFT not found");
        require(!recipeCompleted[chef][recipeName][msg.sender], "Already completed");

        recipeCompleted[chef][recipeName][msg.sender] = true;
        emit RecipeCompleted(msg.sender, chef, recipeName);
    }

    // Verificar si usuario completó receta
    function hasCompleted(address chef, string memory recipeName, address user) external view returns (bool) {
        return recipeCompleted[chef][recipeName][user];
    }

    // Obtener recetas de un cocinero
    function getRecipes(address chef) external view returns (string[] memory) {
        return chefRecipes[chef];
    }
}