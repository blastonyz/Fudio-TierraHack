import { ethers } from 'ethers';
import FUDTokenJson from '../artifacts/contracts/Token.sol/SimpleToken.json' with { type: "json" };

async function main() {
  const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
  const wallet = new ethers.Wallet(process.env.PK!, provider);

  const ghTokenFactory = new ethers.ContractFactory(
    FUDTokenJson.abi,
    FUDTokenJson.bytecode,
    wallet
  );

  const token = await ghTokenFactory.deploy();
  await token.waitForDeployment();

  const address = await token.getAddress();
  console.log("✅ Token deployed at:", address);
}

main().catch((error) => {
  console.error("❌ Error:", error);
  process.exitCode = 1;
});