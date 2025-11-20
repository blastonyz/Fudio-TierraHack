import { ethers } from 'ethers';
import ChefJson from '../artifacts/contracts/ChefCollectionNft.sol/ChefCollection.json' with { type: "json" };

async function main() {
  const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
  const wallet = new ethers.Wallet(process.env.PK!, provider);

  const carbonFactory = new ethers.ContractFactory(
    ChefJson.abi,
    ChefJson.bytecode,
    wallet
  );

  const token = await carbonFactory.deploy();
  await token.waitForDeployment();

  const address = await token.getAddress();
  console.log("✅ CarbonNFT deployed at:", address);
}

main().catch((error) => {
  console.error("❌ Error:", error);
  process.exitCode = 1;
});