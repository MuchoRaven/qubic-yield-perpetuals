// YieldVault.h
// Leveraged Yield Optimizer for Qubic Hackathon
// Integrates with SimplePerpetuals to provide automated leveraged yield strategies

#pragma once

// ============================================================================
// STATE STRUCTURE
// ============================================================================

struct STATE {
    // Global vault statistics
    uint64 totalDeposits;          // Total USDC deposited across all users
    uint64 totalShares;            // Total vault shares issued
    uint64 totalUsers;             // Number of unique depositors
    
    // Mock yield rates (in basis points, 1000 = 10%)
    uint16 baseYieldRate;          // Base yield without leverage (e.g., 800 = 8%)
    uint16 qubicYieldRate;         // Yield on Qubic (e.g., 1000 = 10%)
    uint16 ethereumYieldRate;      // Yield on Ethereum (mock, e.g., 1800 = 18%)
    uint16 arbitrumYieldRate;      // Yield on Arbitrum (mock, e.g., 1500 = 15%)
    
    // Contract addresses (in real version, these would be actual addresses)
    uint8 perpetualsContract;      // Contract index of SimplePerpetuals
    uint8 bridgeContract;          // Contract index of MockBridge
    
    // Vault strategies (simplified to 3 risk levels)
    struct VaultStrategy {
        uint8 leverage;            // Leverage multiplier (0 = none, 2, 5, 10)
        uint16 targetAPY;         // Target APY in basis points
        uint8 isActive;           // 1 = active, 0 = paused
        uint64 tvl;              // Total value locked in this strategy
    } strategies[3];              // Conservative, Moderate, Aggressive
    
    // User deposits (simplified - max 100 users)
    struct UserDeposit {
        uint8 owner[32];          // User's public key
        uint64 amount;            // Original USDC deposited
        uint64 shares;            // Vault shares owned
        uint8 strategyIndex;      // 0 = conservative, 1 = moderate, 2 = aggressive
        uint64 perpetualPositionId; // ID of position in SimplePerpetuals
        uint32 depositTick;       // When deposit was made
        uint8 isActive;           // 1 = active, 0 = withdrawn
        
        // Cross-chain allocation (mock)
        struct Allocation {
            uint64 qubicAmount;
            uint64 ethereumAmount;
            uint64 arbitrumAmount;
        } allocation;
    } deposits[100];
    
    // Total profits accumulated (for share price calculation)
    uint64 totalProfits;
    
    // Last rebalance tick
    uint32 lastRebalanceTick;
};

// ============================================================================
// PROCEDURE 1: Deposit into Vault
// ============================================================================

struct DepositInput {
    uint64 amount;             // USDC amount to deposit
    uint8 strategyIndex;       // 0 = conservative, 1 = moderate, 2 = aggressive
};

struct DepositOutput {
    uint64 shares;             // Shares issued to user
    uint64 positionId;         // Perpetual position ID (if applicable)
    uint64 expectedAPY;        // Expected APY in basis points
    uint8 success;
    uint8 errorCode;           // 0 = none, 1 = invalid strategy, 2 = full, 3 = amount too small
};

PROCEDURE(Deposit, DepositInput, DepositOutput) {
    output.success = 0;
    output.errorCode = 0;
    
    // Validate strategy index
    if (input.strategyIndex >= 3) {
        output.errorCode = 1;  // Invalid strategy
        return;
    }
    
    // Check if strategy is active
    if (state.strategies[input.strategyIndex].isActive == 0) {
        output.errorCode = 1;
        return;
    }
    
    // Minimum deposit check (e.g., 100 USDC minimum)
    if (input.amount < 100 * 100000000) {  // 100 USDC (scaled by 1e8)
        output.errorCode = 3;
        return;
    }
    
    // Find empty deposit slot
    uint64 depositIndex = 0;
    uint8 found = 0;
    for (uint64 i = 0; i < 100; i++) {
        if (state.deposits[i].isActive == 0) {
            depositIndex = i;
            found = 1;
            break;
        }
    }
    
    if (!found) {
        output.errorCode = 2;  // Vault full
        return;
    }
    
    // Get caller's address
    uint8 caller[32];
    invocator(caller);
    
    // Calculate shares to issue
    // Share price = (totalDeposits + totalProfits) / totalShares
    // If first deposit, shares = amount (1:1)
    uint64 sharesToIssue;
    if (state.totalShares == 0) {
        sharesToIssue = input.amount;
    } else {
        uint64 totalValue = state.totalDeposits + state.totalProfits;
        sharesToIssue = (input.amount * state.totalShares) / totalValue;
    }
    
    // Create deposit record
    STATE::UserDeposit* deposit = &state.deposits[depositIndex];
    
    // Copy owner address
    for (int i = 0; i < 32; i++) {
        deposit->owner[i] = caller[i];
    }
    
    deposit->amount = input.amount;
    deposit->shares = sharesToIssue;
    deposit->strategyIndex = input.strategyIndex;
    deposit->depositTick = currentTick();
    deposit->isActive = 1;
    
    // Get strategy configuration
    STATE::VaultStrategy* strategy = &state.strategies[input.strategyIndex];
    
    // If strategy uses leverage, open perpetual position
    uint64 perpPositionId = 0;
    if (strategy->leverage > 0) {
        // In real version, this would call SimplePerpetuals.OpenPosition()
        // For now, we'll simulate it
        perpPositionId = depositIndex;  // Mock position ID
        deposit->perpetualPositionId = perpPositionId;
    }
    
    // Mock cross-chain allocation based on strategy
    // Conservative: 80% Qubic, 10% Ethereum, 10% Arbitrum
    // Moderate: 60% Qubic, 20% Ethereum, 20% Arbitrum
    // Aggressive: 40% Qubic, 30% Ethereum, 30% Arbitrum
    
    uint64 leveragedAmount = input.amount * strategy->leverage;
    if (strategy->leverage == 0) {
        leveragedAmount = input.amount;  // No leverage
    }
    
    switch(input.strategyIndex) {
        case 0:  // Conservative
            deposit->allocation.qubicAmount = (leveragedAmount * 80) / 100;
            deposit->allocation.ethereumAmount = (leveragedAmount * 10) / 100;
            deposit->allocation.arbitrumAmount = (leveragedAmount * 10) / 100;
            break;
        case 1:  // Moderate
            deposit->allocation.qubicAmount = (leveragedAmount * 60) / 100;
            deposit->allocation.ethereumAmount = (leveragedAmount * 20) / 100;
            deposit->allocation.arbitrumAmount = (leveragedAmount * 20) / 100;
            break;
        case 2:  // Aggressive
            deposit->allocation.qubicAmount = (leveragedAmount * 40) / 100;
            deposit->allocation.ethereumAmount = (leveragedAmount * 30) / 100;
            deposit->allocation.arbitrumAmount = (leveragedAmount * 30) / 100;
            break;
    }
    
    // Update global state
    state.totalDeposits += input.amount;
    state.totalShares += sharesToIssue;
    state.totalUsers++;
    strategy->tvl += input.amount;
    
    // Calculate expected APY
    // Base yield * leverage multiplier * weighted chain yields
    uint64 weightedYield = 
        (state.qubicYieldRate * deposit->allocation.qubicAmount +
         state.ethereumYieldRate * deposit->allocation.ethereumAmount +
         state.arbitrumYieldRate * deposit->allocation.arbitrumAmount) / leveragedAmount;
    
    output.expectedAPY = weightedYield;
    
    // Set output
    output.shares = sharesToIssue;
    output.positionId = perpPositionId;
    output.success = 1;
}

// ============================================================================
// PROCEDURE 2: Withdraw from Vault
// ============================================================================

struct WithdrawInput {
    uint64 depositIndex;       // Index of deposit to withdraw
};

struct WithdrawOutput {
    uint64 returnAmount;       // Total USDC returned (principal + profit)
    uint64 profit;            // Profit earned
    uint64 sharesRedeemed;    // Shares burned
    uint8 success;
    uint8 errorCode;          // 0 = none, 1 = not found, 2 = not owner
};

PROCEDURE(Withdraw, WithdrawInput, WithdrawOutput) {
    output.success = 0;
    output.errorCode = 0;
    
    // Validate deposit index
    if (input.depositIndex >= 100) {
        output.errorCode = 1;
        return;
    }
    
    STATE::UserDeposit* deposit = &state.deposits[input.depositIndex];
    
    // Check if deposit exists
    if (deposit->isActive == 0) {
        output.errorCode = 1;
        return;
    }
    
    // Verify caller is owner
    uint8 caller[32];
    invocator(caller);
    
    uint8 isOwner = 1;
    for (int i = 0; i < 32; i++) {
        if (deposit->owner[i] != caller[i]) {
            isOwner = 0;
            break;
        }
    }
    
    if (!isOwner) {
        output.errorCode = 2;
        return;
    }
    
    // Close perpetual position if exists
    // In real version: call SimplePerpetuals.ClosePosition()
    // For now, simulate profit/loss
    
    // Calculate current share value
    uint64 totalValue = state.totalDeposits + state.totalProfits;
    uint64 shareValue = (totalValue * deposit->shares) / state.totalShares;
    
    // Calculate profit
    int64 profit = shareValue - deposit->amount;
    if (profit < 0) profit = 0;  // No negative returns in this demo
    
    // Close deposit
    deposit->isActive = 0;
    
    // Update global state
    state.totalDeposits -= deposit->amount;
    state.totalShares -= deposit->shares;
    state.strategies[deposit->strategyIndex].tvl -= deposit->amount;
    
    // Set output
    output.returnAmount = shareValue;
    output.profit = profit;
    output.sharesRedeemed = deposit->shares;
    output.success = 1;
}

// ============================================================================
// FUNCTION 1: Get User Deposit Info
// ============================================================================

struct GetDepositInput {
    uint64 depositIndex;
};

struct GetDepositOutput {
    uint64 originalAmount;
    uint64 currentValue;
    uint64 shares;
    uint64 profit;
    uint16 currentAPY;
    uint8 strategyIndex;
    uint8 leverage;
    uint64 qubicAllocation;
    uint64 ethereumAllocation;
    uint64 arbitrumAllocation;
    uint32 daysActive;
    uint8 exists;
};

FUNCTION(GetDeposit, GetDepositInput, GetDepositOutput) {
    output.exists = 0;
    
    if (input.depositIndex >= 100) {
        return;
    }
    
    STATE::UserDeposit* deposit = &state.deposits[input.depositIndex];
    
    if (deposit->isActive == 0) {
        return;
    }
    
    output.exists = 1;
    
    // Calculate current value based on share price
    uint64 totalValue = state.totalDeposits + state.totalProfits;
    uint64 currentValue = (totalValue * deposit->shares) / state.totalShares;
    
    output.originalAmount = deposit->amount;
    output.currentValue = currentValue;
    output.shares = deposit->shares;
    output.profit = currentValue - deposit->amount;
    output.strategyIndex = deposit->strategyIndex;
    output.leverage = state.strategies[deposit->strategyIndex].leverage;
    output.currentAPY = state.strategies[deposit->strategyIndex].targetAPY;
    
    // Allocation
    output.qubicAllocation = deposit->allocation.qubicAmount;
    output.ethereumAllocation = deposit->allocation.ethereumAmount;
    output.arbitrumAllocation = deposit->allocation.arbitrumAmount;
    
    // Days active (approximate - assumes 1 tick = 1 second, simplified)
    uint32 ticksActive = currentTick() - deposit->depositTick;
    output.daysActive = ticksActive / 86400;  // Rough conversion
}

// ============================================================================
// FUNCTION 2: Get Vault Statistics
// ============================================================================

struct GetVaultStatsInput {
    // Empty
};

struct GetVaultStatsOutput {
    uint64 totalDeposits;
    uint64 totalShares;
    uint64 totalUsers;
    uint64 totalProfits;
    
    // Strategy stats
    struct StrategyStats {
        uint8 leverage;
        uint16 targetAPY;
        uint64 tvl;
        uint8 isActive;
    } strategies[3];
    
    // Yield rates
    uint16 qubicYield;
    uint16 ethereumYield;
    uint16 arbitrumYield;
};

FUNCTION(GetVaultStats, GetVaultStatsInput, GetVaultStatsOutput) {
    output.totalDeposits = state.totalDeposits;
    output.totalShares = state.totalShares;
    output.totalUsers = state.totalUsers;
    output.totalProfits = state.totalProfits;
    
    // Strategy information
    for (int i = 0; i < 3; i++) {
        output.strategies[i].leverage = state.strategies[i].leverage;
        output.strategies[i].targetAPY = state.strategies[i].targetAPY;
        output.strategies[i].tvl = state.strategies[i].tvl;
        output.strategies[i].isActive = state.strategies[i].isActive;
    }
    
    // Yield rates
    output.qubicYield = state.qubicYieldRate;
    output.ethereumYield = state.ethereumYieldRate;
    output.arbitrumYield = state.arbitrumYieldRate;
}

// ============================================================================
// PROCEDURE 3: Initialize Vault (Admin - run once)
// ============================================================================

struct InitializeVaultInput {
    // Empty - uses default values
};

struct InitializeVaultOutput {
    uint8 success;
};

PROCEDURE(InitializeVault, InitializeVaultInput, InitializeVaultOutput) {
    // Set up three strategies
    
    // Strategy 0: Conservative (No leverage)
    state.strategies[0].leverage = 0;
    state.strategies[0].targetAPY = 1200;  // 12% target
    state.strategies[0].isActive = 1;
    state.strategies[0].tvl = 0;
    
    // Strategy 1: Moderate (2-3x leverage)
    state.strategies[1].leverage = 3;
    state.strategies[1].targetAPY = 3000;  // 30% target
    state.strategies[1].isActive = 1;
    state.strategies[1].tvl = 0;
    
    // Strategy 2: Aggressive (5-10x leverage)
    state.strategies[2].leverage = 5;
    state.strategies[2].targetAPY = 7000;  // 70% target
    state.strategies[2].isActive = 1;
    state.strategies[2].tvl = 0;
    
    // Set mock yield rates
    state.qubicYieldRate = 1000;      // 10%
    state.ethereumYieldRate = 1800;   // 18%
    state.arbitrumYieldRate = 1500;   // 15%
    state.baseYieldRate = 800;        // 8%
    
    // Set contract references (in real version, these would be actual contract IDs)
    state.perpetualsContract = 12;    // Mock
    state.bridgeContract = 13;        // Mock
    
    output.success = 1;
}

// ============================================================================
// PROCEDURE 4: Simulate Profits (For Demo)
// ============================================================================

struct SimulateProfitsInput {
    uint64 profitAmount;  // Amount of profit to add (for demo purposes)
};

struct SimulateProfitsOutput {
    uint8 success;
};

PROCEDURE(SimulateProfits, SimulateProfitsInput, SimulateProfitsOutput) {
    // In production, profits would come from:
    // 1. Yield farming returns
    // 2. Perpetual position profits
    // 3. Cross-chain arbitrage
    
    // For demo, we manually add profits
    state.totalProfits += input.profitAmount;
    
    output.success = 1;
}

// ============================================================================
// NOTES FOR INTEGRATION:
// ============================================================================
//
// CONNECTING TO SimplePerpetuals.h:
// - In Deposit(): Should call SimplePerpetuals.OpenPosition()
// - In Withdraw(): Should call SimplePerpetuals.ClosePosition()
// - Use QPI inter-contract calls (will implement in real version)
//
// CONNECTING TO MockBridge.h:
// - In Deposit(): Call MockBridge.Bridge() to simulate cross-chain transfer
// - Track bridged amounts in state
//
// FOR DEMO:
// - Use InitializeVault() to set up strategies
// - Use SimulateProfits() to show profit accumulation
// - Deposits automatically show leveraged allocations
//
// FRONTEND INTEGRATION:
// - Call Deposit() with user's USDC and strategy choice
// - Display GetDeposit() info in dashboard
// - Show GetVaultStats() for global metrics
// - Call Withdraw() when user wants to exit
//
// ============================================================================