import { ethers } from 'ethers';
import ReceiptJson from '../artifacts/contracts/ReceipteCompletionNFT.sol/RecipeCompletionNFT.json' with { type: "json" };
import { tokenAddress } from '../address/address.js';

async function main() {
  const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
  const wallet = new ethers.Wallet(process.env.PK!, provider);

  const carbonFactory = new ethers.ContractFactory(
    ReceiptJson.abi,
    ReceiptJson.bytecode,
    wallet
  );

  const token = await carbonFactory.deploy(tokenAddress);
  await token.waitForDeployment();

  const address = await token.getAddress();
  console.log("✅ CarbonNFT deployed at:", address);
}

main().catch((error) => {
  console.error("❌ Error:", error);
  process.exitCode = 1;
});