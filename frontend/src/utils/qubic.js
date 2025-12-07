// qubic.js
// Utilities for interacting with Qubic smart contracts

// Contract configuration
// Update these after deploying to testnet
export const CONTRACTS = {
  PERPETUALS: 12,  // SimplePerpetuals contract index
  BRIDGE: 13,      // MockBridge contract index
  VAULT: 14        // YieldVault contract index
};

// RPC endpoint
export const RPC_ENDPOINT = 'https://testnet-rpc.qubic.org';  // Update with actual endpoint

// Procedure IDs for YieldVault
export const VAULT_PROCEDURES = {
  DEPOSIT: 1,
  WITHDRAW: 2,
  INITIALIZE: 3,
  SIMULATE_PROFITS: 4
};

// Function IDs for YieldVault
export const VAULT_FUNCTIONS = {
  GET_DEPOSIT: 1,
  GET_VAULT_STATS: 2
};

// Procedure IDs for SimplePerpetuals
export const PERPETUALS_PROCEDURES = {
  OPEN_POSITION: 1,
  CLOSE_POSITION: 2,
  UPDATE_PRICE: 3
};

// Function IDs for SimplePerpetuals
export const PERPETUALS_FUNCTIONS = {
  GET_POSITION_VALUE: 1,
  GET_STATS: 2
};

// Bridge Procedures
export const BRIDGE_PROCEDURES = {
  BRIDGE_OUT: 1,
  BRIDGE_IN: 2,
  INITIALIZE: 3
};

// Bridge Functions
export const BRIDGE_FUNCTIONS = {
  GET_TRANSACTION: 1,
  GET_BRIDGE_STATS: 2,
  GET_LIQUIDITY: 3
};

/**
 * Call a smart contract procedure (write operation)
 */
export async function callProcedure(contractIndex, procedureId, input) {
  try {
    const response = await fetch(`${RPC_ENDPOINT}/v1/broadcast-transaction`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contractIndex,
        procedureId,
        input
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error calling procedure:', error);
    throw error;
  }
}

/**
 * Call a smart contract function (read operation)
 */
export async function callFunction(contractIndex, functionId, input = {}) {
  try {
    const response = await fetch(`${RPC_ENDPOINT}/v1/querySmartContract`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contractIndex,
        functionId,
        input
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data.output;
  } catch (error) {
    console.error('Error calling function:', error);
    throw error;
  }
}

// ============================================================================
// YIELD VAULT FUNCTIONS
// ============================================================================

/**
 * Deposit into YieldVault
 * @param {number} amount - Amount in USDC (will be scaled by 1e8)
 * @param {number} strategyIndex - 0 = Conservative, 1 = Moderate, 2 = Aggressive
 */
export async function depositToVault(amount, strategyIndex) {
  const scaledAmount = Math.floor(amount * 100000000); // Scale to 1e8
  
  const input = {
    amount: scaledAmount,
    strategyIndex
  };

  return await callProcedure(
    CONTRACTS.VAULT,
    VAULT_PROCEDURES.DEPOSIT,
    input
  );
}

/**
 * Withdraw from YieldVault
 * @param {number} depositIndex - Index of the deposit to withdraw
 */
export async function withdrawFromVault(depositIndex) {
  const input = {
    depositIndex
  };

  return await callProcedure(
    CONTRACTS.VAULT,
    VAULT_PROCEDURES.WITHDRAW,
    input
  );
}

/**
 * Get user deposit information
 * @param {number} depositIndex - Index of the deposit
 */
export async function getUserDeposit(depositIndex) {
  const input = {
    depositIndex
  };

  const output = await callFunction(
    CONTRACTS.VAULT,
    VAULT_FUNCTIONS.GET_DEPOSIT,
    input
  );

  // Scale values back down from 1e8
  return {
    exists: output.exists,
    originalAmount: output.originalAmount / 100000000,
    currentValue: output.currentValue / 100000000,
    shares: output.shares / 100000000,
    profit: output.profit / 100000000,
    currentAPY: output.currentAPY / 100, // Basis points to percentage
    strategyIndex: output.strategyIndex,
    leverage: output.leverage,
    allocation: {
      qubic: output.qubicAllocation / 100000000,
      ethereum: output.ethereumAllocation / 100000000,
      arbitrum: output.arbitrumAllocation / 100000000
    },
    daysActive: output.daysActive
  };
}

/**
 * Get vault statistics
 */
export async function getVaultStats() {
  const output = await callFunction(
    CONTRACTS.VAULT,
    VAULT_FUNCTIONS.GET_VAULT_STATS,
    {}
  );

  return {
    totalDeposits: output.totalDeposits / 100000000,
    totalShares: output.totalShares / 100000000,
    totalUsers: output.totalUsers,
    totalProfits: output.totalProfits / 100000000,
    strategies: output.strategies.map(s => ({
      leverage: s.leverage,
      targetAPY: s.targetAPY / 100, // Basis points to percentage
      tvl: s.tvl / 100000000,
      isActive: s.isActive
    })),
    yields: {
      qubic: output.qubicYield / 100,
      ethereum: output.ethereumYield / 100,
      arbitrum: output.arbitrumYield / 100
    }
  };
}

// ============================================================================
// PERPETUALS FUNCTIONS
// ============================================================================

/**
 * Open a leveraged position
 * @param {number} collateral - USDC collateral amount
 * @param {number} leverage - Leverage multiplier (2, 5, or 10)
 * @param {boolean} isLong - true for long, false for short
 */
export async function openPosition(collateral, leverage, isLong) {
  const scaledCollateral = Math.floor(collateral * 100000000);
  
  const input = {
    collateral: scaledCollateral,
    leverage,
    isLong: isLong ? 1 : 0
  };

  return await callProcedure(
    CONTRACTS.PERPETUALS,
    PERPETUALS_PROCEDURES.OPEN_POSITION,
    input
  );
}

/**
 * Close a position
 * @param {number} positionId - ID of position to close
 */
export async function closePosition(positionId) {
  const input = {
    positionId
  };

  return await callProcedure(
    CONTRACTS.PERPETUALS,
    PERPETUALS_PROCEDURES.CLOSE_POSITION,
    input
  );
}

/**
 * Get position value and health
 * @param {number} positionId - Position ID
 */
export async function getPositionValue(positionId) {
  const input = {
    positionId
  };

  const output = await callFunction(
    CONTRACTS.PERPETUALS,
    PERPETUALS_FUNCTIONS.GET_POSITION_VALUE,
    input
  );

  if (!output.exists) {
    return null;
  }

  return {
    currentValue: output.currentValue / 100000000,
    pnl: output.pnl / 100000000,
    liquidationPrice: output.liquidationPrice / 100000000,
    healthPercent: output.healthPercent,
    exists: output.exists
  };
}

/**
 * Get perpetuals contract statistics
 */
export async function getPerpetualsStats() {
  const output = await callFunction(
    CONTRACTS.PERPETUALS,
    PERPETUALS_FUNCTIONS.GET_STATS,
    {}
  );

  return {
    totalPositions: output.totalPositions,
    totalValueLocked: output.totalValueLocked / 100000000,
    currentPrice: output.currentPrice / 100000000,
    activePositions: output.activePositions
  };
}

/**
 * Update ETH price (for demo purposes)
 * @param {number} newPrice - New ETH price in USDC
 */
export async function updatePrice(newPrice) {
  const scaledPrice = Math.floor(newPrice * 100000000);
  
  const input = {
    newPrice: scaledPrice
  };

  return await callProcedure(
    CONTRACTS.PERPETUALS,
    PERPETUALS_PROCEDURES.UPDATE_PRICE,
    input
  );
}

// ============================================================================
// BRIDGE FUNCTIONS
// ============================================================================

/**
 * Bridge assets to another chain
 * @param {number} amount - Amount to bridge
 * @param {number} toChain - Destination chain (0-4)
 * @param {string} recipientAddress - Recipient address (32 bytes)
 */
export async function bridgeOut(amount, toChain, recipientAddress) {
  const scaledAmount = Math.floor(amount * 100000000);
  
  // Convert address to bytes (simplified - real version would handle this properly)
  const addressBytes = new Array(32).fill(0);
  
  const input = {
    amount: scaledAmount,
    toChain,
    recipientAddress: addressBytes
  };

  return await callProcedure(
    CONTRACTS.BRIDGE,
    BRIDGE_PROCEDURES.BRIDGE_OUT,
    input
  );
}

/**
 * Get bridge transaction status
 * @param {number} transactionId - Bridge transaction ID
 */
export async function getBridgeTransaction(transactionId) {
  const input = {
    transactionId
  };

  const output = await callFunction(
    CONTRACTS.BRIDGE,
    BRIDGE_FUNCTIONS.GET_TRANSACTION,
    input
  );

  if (!output.exists) {
    return null;
  }

  return {
    amount: output.amount / 100000000,
    fromChain: output.fromChain,
    toChain: output.toChain,
    status: output.status, // 0 = pending, 1 = completed, 2 = failed
    timestamp: output.timestamp,
    fee: output.fee / 100, // Basis points to percentage
    estimatedCompletionTime: output.estimatedCompletionTime,
    exists: output.exists
  };
}

/**
 * Get bridge statistics
 */
export async function getBridgeStats() {
  const output = await callFunction(
    CONTRACTS.BRIDGE,
    BRIDGE_FUNCTIONS.GET_BRIDGE_STATS,
    {}
  );

  return {
    totalBridgedOut: output.totalBridgedOut / 100000000,
    totalBridgedIn: output.totalBridgedIn / 100000000,
    totalTransactions: output.totalTransactions,
    chains: output.chains.map(c => ({
      bridgedOut: c.bridgedOut / 100000000,
      bridgedIn: c.bridgedIn / 100000000,
      txCount: c.txCount,
      isSupported: c.isSupported
    })),
    baseFee: output.baseFee / 100,
    estimatedTime: output.estimatedTime
  };
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Get chain name from ID
 */
export function getChainName(chainId) {
  const chains = ['Ethereum', 'Arbitrum', 'Base', 'Polygon', 'Optimism'];
  return chains[chainId] || 'Unknown';
}

/**
 * Get strategy name from index
 */
export function getStrategyName(strategyIndex) {
  const strategies = ['Conservative', 'Moderate', 'Aggressive'];
  return strategies[strategyIndex] || 'Unknown';
}

/**
 * Format currency
 */
export function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Format percentage
 */
export function formatPercent(value) {
  return `${value.toFixed(2)}%`;
}

// ============================================================================
// MOCK DATA (for testing without deployed contracts)
// ============================================================================

export const MOCK_MODE = true; // Set to false when contracts are deployed

export function getMockVaultStats() {
  return {
    totalDeposits: 2500000,
    totalShares: 2500000,
    totalUsers: 147,
    totalProfits: 325000,
    strategies: [
      {
        leverage: 0,
        targetAPY: 12,
        tvl: 800000,
        isActive: 1
      },
      {
        leverage: 3,
        targetAPY: 30,
        tvl: 1200000,
        isActive: 1
      },
      {
        leverage: 5,
        targetAPY: 70,
        tvl: 500000,
        isActive: 1
      }
    ],
    yields: {
      qubic: 10,
      ethereum: 18,
      arbitrum: 15
    }
  };
}

export function getMockUserDeposit() {
  return {
    exists: true,
    originalAmount: 10000,
    currentValue: 15250,
    shares: 10000,
    profit: 5250,
    currentAPY: 70,
    strategyIndex: 2,
    leverage: 5,
    allocation: {
      qubic: 4000,
      ethereum: 3000,
      arbitrum: 3000
    },
    daysActive: 12
  };
}

// Export mock functions that can be used during development
export async function mockDeposit(amount, strategyIndex) {
  console.log('MOCK: Depositing', amount, 'to strategy', strategyIndex);
  return new Promise(resolve => {
    setTimeout(() => {
      resolve({
        success: 1,
        shares: amount,
        positionId: 0,
        expectedAPY: [12, 30, 70][strategyIndex]
      });
    }, 1000);
  });
}

export async function mockWithdraw(depositIndex) {
  console.log('MOCK: Withdrawing deposit', depositIndex);
  return new Promise(resolve => {
    setTimeout(() => {
      resolve({
        success: 1,
        returnAmount: 15250,
        profit: 5250,
        sharesRedeemed: 10000
      });
    }, 1000);
  });
}