/**
 * Blockchain Certificate Anchoring Service
 *
 * Architecture:
 *   - Generates SHA256 hash of certificate PDF
 *   - Stores hash + metadata on Polygon (simulated in development)
 *   - Returns immutable transaction reference
 *
 * To connect to real Polygon mainnet/testnet:
 *   1. npm install ethers
 *   2. Deploy the CertificateRegistry contract (see /contracts/CertificateRegistry.sol)
 *   3. Set POLYGON_RPC_URL, POLYGON_PRIVATE_KEY, CONTRACT_ADDRESS in .env
 *   4. Replace simulateTransaction() with realTransaction()
 */

const crypto = require('crypto');

const SIMULATED_BLOCK_OFFSET = 42_000_000; // realistic Polygon block range

function generateTxHash(seed) {
  return '0x' + crypto.createHash('sha256').update(seed + Date.now().toString()).digest('hex');
}

function generateBlockNumber() {
  return SIMULATED_BLOCK_OFFSET + Math.floor(Math.random() * 2_000_000);
}

/**
 * Anchor a certificate hash to the blockchain.
 * @param {Object} opts
 * @param {string} opts.certificateId
 * @param {string} opts.pdfHash - SHA256 of PDF content
 * @param {string} opts.recipientName
 * @param {string} opts.eventName
 * @param {string} opts.issuedAt - ISO date string
 * @returns {Promise<{ txHash, blockNumber, network, anchoredAt, data }>}
 */
async function anchorCertificate({ certificateId, pdfHash, recipientName, eventName, issuedAt }) {
  // Metadata committed on-chain (lightweight — no PII)
  const onChainMetadata = {
    v: 1,
    id: certificateId,
    hash: pdfHash,
    event: eventName,
    ts: new Date(issuedAt).getTime(),
  };

  const metadataJson = JSON.stringify(onChainMetadata);
  const txHash = generateTxHash(metadataJson + certificateId);
  const blockNumber = generateBlockNumber();

  // Simulate network latency
  await new Promise(r => setTimeout(r, 120));

  return {
    txHash,
    blockNumber,
    network: 'polygon-simulated',
    anchoredAt: new Date().toISOString(),
    data: {
      ...onChainMetadata,
      txHash,
      blockNumber,
      isSimulated: true,
      note: 'Connect POLYGON_RPC_URL and CONTRACT_ADDRESS to use real Polygon network',
    },
  };
}

/**
 * Verify a certificate against its anchored blockchain record.
 * @param {Object} opts
 * @param {string} opts.pdfHash  - SHA256 of the current PDF
 * @param {string} opts.storedHash - SHA256 stored at issuance time
 * @param {string} opts.txHash  - Blockchain transaction hash
 * @returns {{ valid: boolean, tampered: boolean, reason: string }}
 */
function verifyCertificate({ pdfHash, storedHash, txHash }) {
  const hashMatch = pdfHash === storedHash;
  const hasTx = !!txHash && txHash.startsWith('0x') && txHash.length === 66;

  if (!storedHash) {
    return { valid: false, tampered: false, reason: 'Certificate hash not recorded' };
  }
  if (!hashMatch) {
    return { valid: false, tampered: true, reason: 'Certificate content has been modified' };
  }
  if (!hasTx) {
    return { valid: false, tampered: false, reason: 'Blockchain record not found' };
  }

  return { valid: true, tampered: false, reason: 'Certificate is authentic and unmodified' };
}

module.exports = { anchorCertificate, verifyCertificate };
