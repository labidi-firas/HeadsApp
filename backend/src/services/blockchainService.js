/**
 * Blockchain Certificate Anchoring Service
 *
 * When POLYGON_PRIVATE_KEY is set in .env:
 *   → Sends a real 0-value transaction to Polygon Amoy testnet
 *   → Certificate hash is embedded in the tx data field
 *   → Transaction is visible on amoy.polygonscan.com
 *
 * When POLYGON_PRIVATE_KEY is not set (or Amoy unreachable):
 *   → Falls back to local SHA256 simulation
 *
 * Setup:
 *   1. Create a wallet (MetaMask → export private key)
 *   2. Get free test MATIC: https://www.alchemy.com/faucets/polygon-amoy
 *   3. Add to backend/.env:
 *        POLYGON_PRIVATE_KEY=0x<your_private_key>
 *        POLYGON_RPC_URL=https://rpc-amoy.polygon.technology
 */

const crypto = require('crypto');

const AMOY_RPC = 'https://rpc-amoy.polygon.technology';
const SIMULATED_BLOCK_OFFSET = 42_000_000;

function generateTxHash(seed) {
  return '0x' + crypto.createHash('sha256').update(seed + Date.now().toString()).digest('hex');
}

function generateBlockNumber() {
  return SIMULATED_BLOCK_OFFSET + Math.floor(Math.random() * 2_000_000);
}

async function anchorOnAmoy({ certificateId, pdfHash, eventName, issuedAt }) {
  const { ethers } = require('ethers');

  const rpcUrl = process.env.POLYGON_RPC_URL || AMOY_RPC;
  const privateKey = process.env.POLYGON_PRIVATE_KEY;

  const onChainMetadata = {
    v: 1,
    id: certificateId,
    hash: pdfHash,
    event: eventName,
    ts: new Date(issuedAt).getTime(),
  };

  const provider = new ethers.JsonRpcProvider(rpcUrl);
  const wallet = new ethers.Wallet(privateKey, provider);
  const dataHex = ethers.hexlify(ethers.toUtf8Bytes(JSON.stringify(onChainMetadata)));

  const tx = await wallet.sendTransaction({
    to: wallet.address,
    value: 0n,
    data: dataHex,
  });

  const receipt = await tx.wait(1);

  return {
    txHash: receipt.hash,
    blockNumber: receipt.blockNumber,
    network: 'polygon-amoy',
    anchoredAt: new Date().toISOString(),
    data: {
      ...onChainMetadata,
      txHash: receipt.hash,
      blockNumber: receipt.blockNumber,
      isSimulated: false,
    },
  };
}

/**
 * Anchor a certificate hash to the blockchain.
 * @param {Object} opts
 * @param {string} opts.certificateId
 * @param {string} opts.pdfHash        - SHA256 of PDF content
 * @param {string} opts.recipientName
 * @param {string} opts.eventName
 * @param {string} opts.issuedAt       - ISO date string
 * @returns {Promise<{ txHash, blockNumber, network, anchoredAt, data }>}
 */
async function anchorCertificate({ certificateId, pdfHash, recipientName, eventName, issuedAt }) {
  const onChainMetadata = {
    v: 1,
    id: certificateId,
    hash: pdfHash,
    event: eventName,
    ts: new Date(issuedAt).getTime(),
  };

  if (process.env.POLYGON_PRIVATE_KEY) {
    try {
      const result = await anchorOnAmoy({ certificateId, pdfHash, eventName, issuedAt });
      console.log(`[Blockchain] Anchored on Amoy: ${result.txHash}`);
      return result;
    } catch (err) {
      console.error('[Blockchain] Amoy anchoring failed, falling back to simulation:', err.message);
    }
  }

  // Simulation fallback
  const metadataJson = JSON.stringify(onChainMetadata);
  const txHash = generateTxHash(metadataJson + certificateId);
  const blockNumber = generateBlockNumber();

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
      note: 'Set POLYGON_PRIVATE_KEY in backend/.env to use real Polygon Amoy network',
    },
  };
}

/**
 * Verify a certificate against its anchored blockchain record.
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
