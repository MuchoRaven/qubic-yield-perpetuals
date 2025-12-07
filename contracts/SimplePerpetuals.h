// SimplePerpetuals.h
// Simplified Perpetuals DEX for Qubic Hackathon
// This is a learning template - not production ready

#pragma once

// State structure - persists across all contract calls
struct STATE {
    // Total positions created
    uint64 totalPositions;
    
    // Total value locked in positions
    uint64 totalValueLocked;
    
    // Current mock ETH price (in USDC, scaled by 1e8)
    // Example: 300000000000 = $3000.00
    uint64 currentPrice;
    
    // Last update tick
    uint32 lastUpdateTick;
    
    // Position data (simplified - real version would use mapping)
    // For hackathon, we'll store a few positions inline
    struct Position {
        uint8 owner[32];        // Public key of owner (32 bytes)
        uint64 collateral;      // USDC collateral deposited
        uint64 size;            // Leveraged position size
        uint8 leverage;         // Leverage multiplier (2, 5, or 10)
        uint64 entryPrice;      // Price when position opened
        uint8 isLong;          // 1 = long, 0 = short
        uint8 isActive;        // 1 = active, 0 = closed
        uint32 openTick;       // Tick when opened
    } positions[100];          // Support up to 100 positions (simplification)
};

// ============================================================================
// PROCEDURE 1: Open Position
// ============================================================================

struct OpenPositionInput {
    uint64 collateral;     // Amount of USDC to use as collateral
    uint8 leverage;        // Leverage: 2, 5, or 10
    uint8 isLong;         // 1 = long (bet price goes up), 0 = short
};

struct OpenPositionOutput {
    uint64 positionId;     // ID of created position
    uint64 size;          // Total position size (collateral * leverage)
    uint64 entryPrice;    // Price position was opened at
    uint8 success;        // 1 = success, 0 = failure
    uint8 errorCode;      // 0 = no error, 1 = invalid leverage, 2 = full
};

PROCEDURE(OpenPosition, OpenPositionInput, OpenPositionOutput) {
    // Initialize output
    output.success = 0;
    output.errorCode = 0;
    
    // Validate leverage (must be 2, 5, or 10)
    if (input.leverage != 2 && input.leverage != 5 && input.leverage != 10) {
        output.errorCode = 1;  // Invalid leverage
        return;
    }
    
    // Find empty position slot
    uint64 positionId = 0;
    uint8 found = 0;
    for (uint64 i = 0; i < 100; i++) {
        if (state.positions[i].isActive == 0) {
            positionId = i;
            found = 1;
            break;
        }
    }
    
    if (!found) {
        output.errorCode = 2;  // No available slots
        return;
    }
    
    // Calculate position size
    uint64 size = input.collateral * input.leverage;
    
    // Get current price (in real contract, this would come from oracle)
    uint64 currentPrice = state.currentPrice;
    
    // Get caller's public key
    uint8 caller[32];
    invocator(caller);  // QPI function to get caller address
    
    // Create position
    STATE::Position* pos = &state.positions[positionId];
    
    // Copy owner address
    for (int i = 0; i < 32; i++) {
        pos->owner[i] = caller[i];
    }
    
    pos->collateral = input.collateral;
    pos->size = size;
    pos->leverage = input.leverage;
    pos->entryPrice = currentPrice;
    pos->isLong = input.isLong;
    pos->isActive = 1;
    pos->openTick = currentTick();  // QPI function
    
    // Update global state
    state.totalPositions++;
    state.totalValueLocked += input.collateral;
    
    // Set output
    output.positionId = positionId;
    output.size = size;
    output.entryPrice = currentPrice;
    output.success = 1;
}

// ============================================================================
// PROCEDURE 2: Close Position
// ============================================================================

struct ClosePositionInput {
    uint64 positionId;     // ID of position to close
};

struct ClosePositionOutput {
    uint64 pnl;           // Profit/loss (scaled by 1e8)
    uint64 returnAmount;  // Amount returned to user
    uint8 success;
    uint8 errorCode;      // 0 = none, 1 = not found, 2 = not owner, 3 = liquidated
};

PROCEDURE(ClosePosition, ClosePositionInput, ClosePositionOutput) {
    output.success = 0;
    output.errorCode = 0;
    
    // Validate position ID
    if (input.positionId >= 100) {
        output.errorCode = 1;
        return;
    }
    
    STATE::Position* pos = &state.positions[input.positionId];
    
    // Check if position exists and is active
    if (pos->isActive == 0) {
        output.errorCode = 1;  // Position not found or already closed
        return;
    }
    
    // Verify caller is owner
    uint8 caller[32];
    invocator(caller);
    
    uint8 isOwner = 1;
    for (int i = 0; i < 32; i++) {
        if (pos->owner[i] != caller[i]) {
            isOwner = 0;
            break;
        }
    }
    
    if (!isOwner) {
        output.errorCode = 2;  // Not position owner
        return;
    }
    
    // Calculate P&L
    uint64 currentPrice = state.currentPrice;
    uint64 entryPrice = pos->entryPrice;
    
    // Price change calculation (simplified)
    int64 priceChange;
    if (currentPrice > entryPrice) {
        priceChange = currentPrice - entryPrice;
    } else {
        priceChange = -(entryPrice - currentPrice);
    }
    
    // Apply leverage and direction
    int64 pnl;
    if (pos->isLong) {
        // Long position: profit if price goes up
        pnl = (priceChange * pos->collateral * pos->leverage) / entryPrice;
    } else {
        // Short position: profit if price goes down
        pnl = -(priceChange * pos->collateral * pos->leverage) / entryPrice;
    }
    
    // Calculate return amount
    int64 returnAmount = pos->collateral + pnl;
    
    // Handle liquidation case
    if (returnAmount <= 0) {
        output.errorCode = 3;  // Position liquidated
        returnAmount = 0;
    }
    
    // Close position
    pos->isActive = 0;
    state.totalValueLocked -= pos->collateral;
    
    // Set output
    output.pnl = pnl;
    output.returnAmount = returnAmount;
    output.success = 1;
}

// ============================================================================
// FUNCTION 1: Get Position Value
// ============================================================================

struct GetPositionInput {
    uint64 positionId;
};

struct GetPositionOutput {
    uint64 currentValue;      // Current position value
    uint64 pnl;              // Unrealized P&L
    uint64 liquidationPrice; // Price at which position liquidates
    uint8 healthPercent;     // Position health (0-100)
    uint8 exists;
};

FUNCTION(GetPositionValue, GetPositionInput, GetPositionOutput) {
    output.exists = 0;
    
    // Validate position ID
    if (input.positionId >= 100) {
        return;
    }
    
    STATE::Position* pos = &state.positions[input.positionId];
    
    if (pos->isActive == 0) {
        return;  // Position doesn't exist
    }
    
    output.exists = 1;
    
    // Calculate current value (similar to close logic)
    uint64 currentPrice = state.currentPrice;
    uint64 entryPrice = pos->entryPrice;
    
    int64 priceChange;
    if (currentPrice > entryPrice) {
        priceChange = currentPrice - entryPrice;
    } else {
        priceChange = -(entryPrice - currentPrice);
    }
    
    int64 pnl;
    if (pos->isLong) {
        pnl = (priceChange * pos->collateral * pos->leverage) / entryPrice;
    } else {
        pnl = -(priceChange * pos->collateral * pos->leverage) / entryPrice;
    }
    
    output.currentValue = pos->collateral + pnl;
    output.pnl = pnl;
    
    // Calculate liquidation price
    // For long: price drops X%, for short: price rises X%
    // Liquidation happens when loss >= collateral
    uint64 liquidationMove = entryPrice / pos->leverage;
    
    if (pos->isLong) {
        output.liquidationPrice = entryPrice - liquidationMove;
    } else {
        output.liquidationPrice = entryPrice + liquidationMove;
    }
    
    // Calculate health (distance to liquidation as %)
    uint64 distanceToLiquidation;
    if (pos->isLong) {
        if (currentPrice > output.liquidationPrice) {
            distanceToLiquidation = currentPrice - output.liquidationPrice;
        } else {
            distanceToLiquidation = 0;
        }
    } else {
        if (currentPrice < output.liquidationPrice) {
            distanceToLiquidation = output.liquidationPrice - currentPrice;
        } else {
            distanceToLiquidation = 0;
        }
    }
    
    // Health as percentage (0-100)
    output.healthPercent = (distanceToLiquidation * 100) / liquidationMove;
    if (output.healthPercent > 100) output.healthPercent = 100;
}

// ============================================================================
// FUNCTION 2: Get Global Stats
// ============================================================================

struct GetStatsInput {
    // Empty - no input needed
};

struct GetStatsOutput {
    uint64 totalPositions;
    uint64 totalValueLocked;
    uint64 currentPrice;
    uint32 activePositions;
};

FUNCTION(GetStats, GetStatsInput, GetStatsOutput) {
    output.totalPositions = state.totalPositions;
    output.totalValueLocked = state.totalValueLocked;
    output.currentPrice = state.currentPrice;
    
    // Count active positions
    uint32 active = 0;
    for (uint64 i = 0; i < 100; i++) {
        if (state.positions[i].isActive) {
            active++;
        }
    }
    output.activePositions = active;
}

// ============================================================================
// PROCEDURE 3: Update Price (Admin only - for demo)
// ============================================================================

struct UpdatePriceInput {
    uint64 newPrice;  // New ETH price in USDC (scaled by 1e8)
};

struct UpdatePriceOutput {
    uint8 success;
};

PROCEDURE(UpdatePrice, UpdatePriceInput, UpdatePriceOutput) {
    // In production, this would verify oracle signature
    // For hackathon demo, we'll allow manual updates
    
    state.currentPrice = input.newPrice;
    state.lastUpdateTick = currentTick();
    
    output.success = 1;
}

// ============================================================================
// NOTES FOR LEARNING:
// ============================================================================
// 
// 1. STATE persists between calls - it's your database
// 2. PROCEDURE = write operation (changes state)
// 3. FUNCTION = read operation (no state changes)
// 4. Input/Output structs define your API
// 5. QPI functions like invocator(), currentTick() are provided by Qubic
// 6. No dynamic memory - everything is fixed size
// 7. Simple types only - uint8, uint16, uint32, uint64
// 
// SIMPLIFICATIONS FOR HACKATHON:
// - Fixed array of 100 positions (real version would use better storage)
// - Manual price updates (real version would use oracle)
// - No funding rates (mention in "future features")
// - Basic liquidation logic (real version needs keeper network)
// - No fees (add in later versions)
//
// WHAT TO BUILD NEXT:
// - YieldVault.h contract that calls this one
// - Frontend to interact with these procedures
// - Mock bridge contract
//
// ============================================================================