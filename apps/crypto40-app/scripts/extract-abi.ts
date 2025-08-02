import fs from "fs";
import path from "path";

// Paths
const CONTRACTS_OUT_PATH = path.join(__dirname, "../../../packages/contracts/out");
const ABIS_OUTPUT_PATH = path.join(__dirname, "../src/lib/abis");

// Contracts we want to extract
const TARGET_CONTRACTS = ["Crypto40", "Settler"];

// Ethereum ABI entry types
type ABIInput = {
  name: string;
  type: string;
  indexed?: boolean;
  internalType?: string;
  components?: ABIInput[];
};

type ABIOutput = {
  name?: string;
  type: string;
  internalType?: string;
  components?: ABIOutput[];
};

type ABIEntry = {
  type: string;
  name?: string;
  inputs?: ABIInput[];
  outputs?: ABIOutput[];
  stateMutability?: string;
  anonymous?: boolean;
  constant?: boolean;
  payable?: boolean;
  gas?: string | number;
};

interface ContractArtifact {
  abi: ABIEntry[];
  bytecode: string;
  deployedBytecode: string;
}

function extractABI(contractName: string): ABIEntry[] | null {
  const contractPath = path.join(CONTRACTS_OUT_PATH, `${contractName}.sol`);

  if (!fs.existsSync(contractPath)) {
    console.warn(`Contract ${contractName} not found at ${contractPath}`);
    return null;
  }

  const artifactPath = path.join(contractPath, `${contractName}.json`);

  if (!fs.existsSync(artifactPath)) {
    console.warn(`Artifact for ${contractName} not found at ${artifactPath}`);
    return null;
  }

  try {
    const artifactContent = fs.readFileSync(artifactPath, "utf8");
    const artifact: ContractArtifact = JSON.parse(artifactContent);
    return artifact.abi;
  } catch (error) {
    console.error(`Error reading artifact for ${contractName}:`, error);
    return null;
  }
}

function generateABIFile(contractName: string, abi: ABIEntry[]): void {
  const abiContent = `// Auto-generated from compiled contract: ${contractName}.sol
export const ${contractName}ABI = ${JSON.stringify(abi, null, 2)} as const;

export type ${contractName}Contract = typeof ${contractName}ABI;
`;

  // Ensure output directory exists
  if (!fs.existsSync(ABIS_OUTPUT_PATH)) {
    fs.mkdirSync(ABIS_OUTPUT_PATH, { recursive: true });
  }

  const outputPath = path.join(ABIS_OUTPUT_PATH, `${contractName.toLowerCase()}.ts`);
  fs.writeFileSync(outputPath, abiContent);
  console.log(`Generated ABI file: ${outputPath}`);
}

function generateIndexFile(): void {
  const indexContent = `// Auto-generated index file for contract ABIs
${TARGET_CONTRACTS.map((contract) => `export { ${contract}ABI, type ${contract}Contract } from './${contract.toLowerCase()}';`).join("\n")}
`;

  const indexPath = path.join(ABIS_OUTPUT_PATH, "index.ts");
  fs.writeFileSync(indexPath, indexContent);
  console.log(`Generated index file: ${indexPath}`);
}

function main(): void {
  console.log("Extracting ABIs from compiled contracts...");

  // Check if contracts are compiled
  if (!fs.existsSync(CONTRACTS_OUT_PATH)) {
    console.error('Contracts not compiled. Please run "forge build" in packages/contracts first.');
    process.exit(1);
  }

  let successCount = 0;

  for (const contractName of TARGET_CONTRACTS) {
    console.log(`Extracting ABI for ${contractName}...`);
    const abi = extractABI(contractName);

    if (abi) {
      generateABIFile(contractName, abi);
      successCount++;
    }
  }

  if (successCount > 0) {
    generateIndexFile();
    console.log(`\nSuccessfully extracted ${successCount} contract ABIs`);
  } else {
    console.error("\nNo ABIs extracted");
    process.exit(1);
  }
}

// Run the script
main();
