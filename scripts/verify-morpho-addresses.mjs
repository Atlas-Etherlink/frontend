// One-off check: every official Morpho address must have bytecode on Tezos X mainnet,
// and the MetaMorpho V1.1 factory's MORPHO() must return the Morpho core address.
// Usage: node scripts/verify-morpho-addresses.mjs   (reads RPC only, never signs)
const RPC = process.env.ETHERLINK_RPC_URL ?? "https://node.mainnet.etherlink.com";
const EXPECTED_CHAIN_ID = 42793;

const CONTRACTS = {
  morpho: "0xbCE7364E63C3B13C73E9977a83c9704E2aCa876e",
  metaMorphoFactoryV1_1: "0x997a79c3C04c5B9eb27d343ae126bcCFb5D74781",
  publicAllocator: "0x8b8B1bd41d36c06253203CD21463994aB752c1e6",
  bundler3: "0x69dc8086191437b55775b79C730BB3876397e7D1",
  generalAdapter1: "0xEabdAC78A7f0a9B3dF0e23D69A5a5fF7f580a910",
};

let id = 0;
async function rpc(method, params) {
  const response = await fetch(RPC, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: ++id, method, params }),
  });
  const body = await response.json();
  if (body.error) throw new Error(`${method}: ${body.error.message}`);
  return body.result;
}

const chainId = parseInt(await rpc("eth_chainId", []), 16);
if (chainId !== EXPECTED_CHAIN_ID) {
  console.error(`Wrong chain: expected ${EXPECTED_CHAIN_ID}, got ${chainId}`);
  process.exit(1);
}

let failed = false;
for (const [name, address] of Object.entries(CONTRACTS)) {
  const code = await rpc("eth_getCode", [address, "latest"]);
  const bytes = (code.length - 2) / 2;
  const ok = bytes > 0;
  failed ||= !ok;
  console.log(`${ok ? "ok  " : "FAIL"} ${name} ${address} (${bytes} bytes)`);
}

// MORPHO() selector = 0x3acb5624
const morphoOfFactory = await rpc("eth_call", [
  { to: CONTRACTS.metaMorphoFactoryV1_1, data: "0x3acb5624" },
  "latest",
]);
const returned = `0x${morphoOfFactory.slice(-40)}`.toLowerCase();
const matches = returned === CONTRACTS.morpho.toLowerCase();
failed ||= !matches;
console.log(`${matches ? "ok  " : "FAIL"} factory.MORPHO() = ${returned}`);

process.exit(failed ? 1 : 0);
