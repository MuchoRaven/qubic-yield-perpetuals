// MockBridge.h
// Mock Cross-Chain Bridge for Qubic Hackathon
// Simulates bridging assets between Qubic and other chains

#pragma once

// ============================================================================
// STATE STRUCTURE
// ============================================================================

struct STATE {
    // Bridge statistics
    uint64 totalBridgedOut;        // Total assets bridged from Qubic
    uint64 totalBridgedIn;         // Total assets bridged to Qubic
    uint64 totalTransactions;      // Total bridge transactions
    
    // Supported chains (for demo)
    enum Chain {
        ETHEREUM = 0,
        ARBITRUM = 1,
        BASE = 2,
        POLYGON = 3,
        OPTIMISM = 4
    };
    
    // Bridge transactions (simplified - max 200 transactions)
    struct BridgeTransaction {
        uint8 sender[32];          // Sender's public key
        uint64 amount;             // Amount bridged
        uint8 fromChain;          // Source chain (0 = Qubic)
        uint8 toChain;            // Destination chain
        uint32 timestamp;         // When transaction occurred
        uint8 status;             // 0 = pending, 1 = completed, 2 = failed
        uint64 destinationTxHash[4]; // Mock tx hash (32 bytes as 4 uint64s)
        uint16 bridgeFee;         // Fee in basis points (100 = 1%)
        uint8 isActive;           // 1 = exists, 0 = empty slot
    } transactions[200];
    
    // Per-chain statistics
    struct ChainStats {
        uint64 totalBridgedOut;
        uint64 totalBridgedIn;
        uint32 transactionCount;
        uint16 averageFee;        // Average bridge fee in basis points
        uint8 isSupported;        // 1 = supported, 0 = not supported
    } chainStats[5];              // Stats for each supported chain
    
    // Mock liquidity pools (to simulate bridge liquidity)
    struct LiquidityPool {
        uint64 qubicReserve;
        uint64 otherChainReserve;
        uint8 chainId;
    } liquidityPools[5];
    
    // Bridge configuration
    uint16 baseFee;               // Base fee in basis points (e.g., 50 = 0.5%)
    uint16 minBridgeAmount;       // Minimum amount to bridge
    uint32 estimatedTime;         // Estimated bridge time in seconds
};

// ============================================================================
// PROCEDURE 1: Bridge Assets Out (Qubic -> Other Chain)
// ============================================================================

struct BridgeOutInput {
    uint64 amount;                // Amount to bridge
    uint8 toChain;               // Destination chain (0-4)
    uint8 recipientAddress[32];  // Recipient address on destination chain
};

struct BridgeOutOutput {
    uint64 transactionId;        // Bridge transaction ID
    uint64 amountAfterFee;       // Amount after bridge fee
    uint16 fee;                  // Fee charged (basis points)
    uint32 estimatedTime;        // Estimated completion time
    uint8 success;
    uint8 errorCode;             // 0 = none, 1 = invalid chain, 2 = amount too small, 3 = insufficient liquidity
};

PROCEDURE(BridgeOut, BridgeOutInput, BridgeOutOutput) {
    output.success = 0;
    output.errorCode = 0;
    
    // Validate destination chain
    if (input.toChain >= 5) {
        output.errorCode = 1;  // Invalid chain
        return;
    }
    
    // Check if chain is supported
    if (state.chainStats[input.toChain].isSupported == 0) {
        output.errorCode = 1;
        return;
    }
    
    // Check minimum amount
    if (input.amount < state.minBridgeAmount) {
        output.errorCode = 2;  // Amount too small
        return;
    }
    
    // Check liquidity on destination chain (mock check)
    if (state.liquidityPools[input.toChain].otherChainReserve < input.amount) {
        output.errorCode = 3;  // Insufficient liquidity
        return;
    }
    
    // Find empty transaction slot
    uint64 txIndex = 0;
    uint8 found = 0;
    for (uint64 i = 0; i < 200; i++) {
        if (state.transactions[i].isActive == 0) {
            txIndex = i;
            found = 1;
            break;
        }
    }
    
    if (!found) {
        output.errorCode = 3;  // No available slots
        return;
    }
    
    // Calculate fee (base fee + chain-specific adjustment)
    uint16 fee = state.baseFee;
    
    // Higher fees for smaller amounts (percentage-based)
    if (input.amount < 1000 * 100000000) {  // Less than 1000 USDC
        fee += 50;  // Additional 0.5%
    }
    
    uint64 feeAmount = (input.amount * fee) / 10000;
    uint64 amountAfterFee = input.amount - feeAmount;
    
    // Get caller's address
    uint8 caller[32];
    invocator(caller);
    
    // Create bridge transaction
    STATE::BridgeTransaction* tx = &state.transactions[txIndex];
    
    // Copy sender address
    for (int i = 0; i < 32; i++) {
        tx->sender[i] = caller[i];
    }
    
    tx->amount = input.amount;
    tx->fromChain = 0;  // Qubic = 0
    tx->toChain = input.toChain;
    tx->timestamp = currentTick();
    tx->status = 0;  // Pending (in real bridge, would be 0 -> 1 after confirmation)
    tx->bridgeFee = fee;
    tx->isActive = 1;
    
    // Generate mock destination transaction hash
    // In real bridge, this would be the actual tx hash on destination chain
    tx->destinationTxHash[0] = currentTick();
    tx->destinationTxHash[1] = txIndex;
    tx->destinationTxHash[2] = input.amount;
    tx->destinationTxHash[3] = input.toChain;
    
    // Update liquidity pools (mock)
    state.liquidityPools[input.toChain].qubicReserve += input.amount;
    state.liquidityPools[input.toChain].otherChainReserve -= amountAfterFee;
    
    // Update statistics
    state.totalBridgedOut += input.amount;
    state.totalTransactions++;
    state.chainStats[input.toChain].totalBridgedOut += input.amount;
    state.chainStats[input.toChain].transactionCount++;
    
    // Simulate instant completion for demo (real bridge would take time)
    tx->status = 1;  // Completed
    
    // Set output
    output.transactionId = txIndex;
    output.amountAfterFee = amountAfterFee;
    output.fee = fee;
    output.estimatedTime = state.estimatedTime;
    output.success = 1;
}

// ============================================================================
// PROCEDURE 2: Bridge Assets In (Other Chain -> Qubic)
// ============================================================================

struct BridgeInInput {
    uint64 amount;               // Amount bridged in
    uint8 fromChain;            // Source chain
    uint8 sourceTxHash[32];     // Transaction hash from source chain
};

struct BridgeInOutput {
    uint64 transactionId;
    uint64 amountReceived;
    uint8 success;
    uint8 errorCode;
};

PROCEDURE(BridgeIn, BridgeInInput, BridgeInOutput) {
    output.success = 0;
    output.errorCode = 0;
    
    // Validate source chain
    if (input.fromChain >= 5) {
        output.errorCode = 1;
        return;
    }
    
    // Find empty transaction slot
    uint64 txIndex = 0;
    uint8 found = 0;
    for (uint64 i = 0; i < 200; i++) {
        if (state.transactions[i].isActive == 0) {
            txIndex = i;
            found = 1;
            break;
        }
    }
    
    if (!found) {
        output.errorCode = 2;
        return;
    }
    
    // Get caller
    uint8 caller[32];
    invocator(caller);
    
    // Create bridge transaction
    STATE::BridgeTransaction* tx = &state.transactions[txIndex];
    
    for (int i = 0; i < 32; i++) {
        tx->sender[i] = caller[i];
    }
    
    tx->amount = input.amount;
    tx->fromChain = input.fromChain;
    tx->toChain = 0;  // To Qubic
    tx->timestamp = currentTick();
    tx->status = 1;  // Completed immediately for demo
    tx->bridgeFee = state.baseFee;
    tx->isActive = 1;
    
    // Calculate amount after fee
    uint64 feeAmount = (input.amount * state.baseFee) / 10000;
    uint64 amountReceived = input.amount - feeAmount;
    
    // Update liquidity pools
    state.liquidityPools[input.fromChain].qubicReserve -= amountReceived;
    state.liquidityPools[input.fromChain].otherChainReserve += input.amount;
    
    // Update statistics
    state.totalBridgedIn += input.amount;
    state.totalTransactions++;
    state.chainStats[input.fromChain].totalBridgedIn += input.amount;
    state.chainStats[input.fromChain].transactionCount++;
    
    output.transactionId = txIndex;
    output.amountReceived = amountReceived;
    output.success = 1;
}

// ============================================================================
// FUNCTION 1: Get Bridge Transaction Status
// ============================================================================

struct GetTransactionInput {
    uint64 transactionId;
};

struct GetTransactionOutput {
    uint64 amount;
    uint8 fromChain;
    uint8 toChain;
    uint8 status;                // 0 = pending, 1 = completed, 2 = failed
    uint32 timestamp;
    uint16 fee;
    uint32 estimatedCompletionTime;
    uint8 exists;
};

FUNCTION(GetTransaction, GetTransactionInput, GetTransactionOutput) {
    output.exists = 0;
    
    if (input.transactionId >= 200) {
        return;
    }
    
    STATE::BridgeTransaction* tx = &state.transactions[input.transactionId];
    
    if (tx->isActive == 0) {
        return;
    }
    
    output.exists = 1;
    output.amount = tx->amount;
    output.fromChain = tx->fromChain;
    output.toChain = tx->toChain;
    output.status = tx->status;
    output.timestamp = tx->timestamp;
    output.fee = tx->bridgeFee;
    
    // Calculate estimated completion
    if (tx->status == 0) {  // Still pending
        uint32 elapsed = currentTick() - tx->timestamp;
        if (elapsed < state.estimatedTime) {
            output.estimatedCompletionTime = state.estimatedTime - elapsed;
        } else {
            output.estimatedCompletionTime = 0;
        }
    } else {
        output.estimatedCompletionTime = 0;  // Already completed
    }
}

// ============================================================================
// FUNCTION 2: Get Bridge Statistics
// ============================================================================

struct GetBridgeStatsInput {
    // Empty
};

struct GetBridgeStatsOutput {
    uint64 totalBridgedOut;
    uint64 totalBridgedIn;
    uint64 totalTransactions;
    
    struct ChainInfo {
        uint64 bridgedOut;
        uint64 bridgedIn;
        uint32 txCount;
        uint8 isSupported;
    } chains[5];
    
    uint16 baseFee;
    uint32 estimatedTime;
};

FUNCTION(GetBridgeStats, GetBridgeStatsInput, GetBridgeStatsOutput) {
    output.totalBridgedOut = state.totalBridgedOut;
    output.totalBridgedIn = state.totalBridgedIn;
    output.totalTransactions = state.totalTransactions;
    output.baseFee = state.baseFee;
    output.estimatedTime = state.estimatedTime;
    
    // Chain information
    for (int i = 0; i < 5; i++) {
        output.chains[i].bridgedOut = state.chainStats[i].totalBridgedOut;
        output.chains[i].bridgedIn = state.chainStats[i].totalBridgedIn;
        output.chains[i].txCount = state.chainStats[i].transactionCount;
        output.chains[i].isSupported = state.chainStats[i].isSupported;
    }
}

// ============================================================================
// FUNCTION 3: Get Chain Liquidity
// ============================================================================

struct GetLiquidityInput {
    uint8 chainId;
};

struct GetLiquidityOutput {
    uint64 qubicReserve;
    uint64 otherChainReserve;
    uint64 totalLiquidity;
    uint8 exists;
};

FUNCTION(GetLiquidity, GetLiquidityInput, GetLiquidityOutput) {
    output.exists = 0;
    
    if (input.chainId >= 5) {
        return;
    }
    
    output.exists = 1;
    output.qubicReserve = state.liquidityPools[input.chainId].qubicReserve;
    output.otherChainReserve = state.liquidityPools[input.chainId].otherChainReserve;
    output.totalLiquidity = output.qubicReserve + output.otherChainReserve;
}

// ============================================================================
// PROCEDURE 3: Initialize Bridge (Admin - run once)
// ============================================================================

struct InitializeBridgeInput {
    // Empty
};

struct InitializeBridgeOutput {
    uint8 success;
};

PROCEDURE(InitializeBridge, InitializeBridgeInput, InitializeBridgeOutput) {
    // Set bridge parameters
    state.baseFee = 50;                    // 0.5% base fee
    state.minBridgeAmount = 10 * 100000000; // 10 USDC minimum
    state.estimatedTime = 600;             // 10 minutes (mock)
    
    // Initialize supported chains
    const char* chainNames[5] = {"Ethereum", "Arbitrum", "Base", "Polygon", "Optimism"};
    
    for (int i = 0; i < 5; i++) {
        state.chainStats[i].isSupported = 1;
        state.chainStats[i].totalBridgedOut = 0;
        state.chainStats[i].totalBridgedIn = 0;
        state.chainStats[i].transactionCount = 0;
        state.chainStats[i].averageFee = state.baseFee;
        
        // Initialize mock liquidity pools
        // In real bridge, this would be actual locked liquidity
        state.liquidityPools[i].chainId = i;
        state.liquidityPools[i].qubicReserve = 1000000 * 100000000;  // 1M USDC
        state.liquidityPools[i].otherChainReserve = 1000000 * 100000000;
    }
    
    output.success = 1;
}

// ============================================================================
// NOTES FOR INTEGRATION:
// ============================================================================
//
// HOW THIS WORKS WITH YIELDVAULT:
// 1. YieldVault.Deposit() calls MockBridge.BridgeOut() to move funds
// 2. Funds "arrive" on destination chain (simulated)
// 3. YieldVault tracks allocation across chains
// 4. On withdrawal, MockBridge.BridgeIn() brings funds back
//
// FOR DEMO PURPOSES:
// - Bridges complete instantly (status immediately = 1)
// - In real bridge, would have pending state and confirmation time
// - Mock liquidity pools simulate available liquidity
//
// FRONTEND INTEGRATION:
// - Show "Bridging..." animation
// - Display GetTransaction() status
// - Show fees clearly before bridging
// - Display chain options with liquidity info
//
// CHAIN IDs:
// 0 = Ethereum
// 1 = Arbitrum
// 2 = Base
// 3 = Polygon
// 4 = Optimism
//
// REALISTIC FEATURES FOR PITCH:
// - Multi-signature validation (Phase 2)
// - Oracle price feeds (Phase 2)
// - Fraud proofs (Phase 2)
// - Real bridge partners (LayerZero, Wormhole)
//
// ============================================================================