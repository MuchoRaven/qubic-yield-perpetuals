import React, { useState, useEffect } from 'react';
import { TrendingUp, Wallet, Activity, DollarSign, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import WithdrawModal from './WithdrawModal';
import TransactionHistory from './TransactionHistory';
import Charts from './Charts';

export default function Dashboard() {
  // Mock data - will replace with real contract calls
  const [userDeposit, setUserDeposit] = useState(null);
  const [vaultStats, setVaultStats] = useState({
    totalDeposits: 2500000,
    totalUsers: 147,
    strategies: [
      { name: 'Conservative', leverage: '0x', apy: 12, tvl: 800000, color: 'bg-green-500' },
      { name: 'Moderate', leverage: '3x', apy: 30, tvl: 1200000, color: 'bg-blue-500' },
      { name: 'Aggressive', leverage: '5x', apy: 70, tvl: 500000, color: 'bg-purple-500' }
    ]
  });
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);

  // Mock user position
  const mockPosition = {
    originalAmount: 10000,
    currentValue: 15250,
    profit: 5250,
    strategy: 'Aggressive',
    leverage: '5x',
    apy: 70,
    allocation: {
      qubic: 40,
      ethereum: 30,
      arbitrum: 30
    },
    daysActive: 12
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const handleDeposit = (amount, strategyIndex) => {
    // Will implement real contract call
    console.log('Deposit:', amount, strategyIndex);
    setUserDeposit(mockPosition);
    setShowDepositModal(false);
  };

  const handleWithdraw = (position) => {
    console.log('Withdraw:', position);
    setUserDeposit(null);
    setShowWithdrawModal(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white">
      {/* Header */}
      <header className="border-b border-white/10 backdrop-blur-lg bg-white/5">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Qubic Yield Optimizer</h1>
              <p className="text-sm text-gray-400">Cross-Chain Leveraged Strategies</p>
            </div>
          </div>
          
          <button className="px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg flex items-center gap-2 transition-colors">
            <Wallet className="w-4 h-4" />
            <span>Connect Wallet</span>
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white/5 backdrop-blur-lg rounded-xl p-6 border border-white/10">
            <div className="flex items-center justify-between mb-2">
              <span className="text-gray-400">Total Value Locked</span>
              <DollarSign className="w-5 h-5 text-green-400" />
            </div>
            <p className="text-3xl font-bold">{formatCurrency(vaultStats.totalDeposits)}</p>
            <p className="text-sm text-green-400 mt-2">+12.5% this month</p>
          </div>

          <div className="bg-white/5 backdrop-blur-lg rounded-xl p-6 border border-white/10">
            <div className="flex items-center justify-between mb-2">
              <span className="text-gray-400">Total Users</span>
              <Activity className="w-5 h-5 text-blue-400" />
            </div>
            <p className="text-3xl font-bold">{vaultStats.totalUsers}</p>
            <p className="text-sm text-blue-400 mt-2">+23 this week</p>
          </div>

          <div className="bg-white/5 backdrop-blur-lg rounded-xl p-6 border border-white/10">
            <div className="flex items-center justify-between mb-2">
              <span className="text-gray-400">Avg APY</span>
              <TrendingUp className="w-5 h-5 text-purple-400" />
            </div>
            <p className="text-3xl font-bold">37.3%</p>
            <p className="text-sm text-purple-400 mt-2">Across all strategies</p>
          </div>
        </div>

        {/* Strategy Cards */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold mb-4">Available Strategies</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {vaultStats.strategies.map((strategy, idx) => (
              <div key={idx} className="bg-white/5 backdrop-blur-lg rounded-xl p-6 border border-white/10 hover:border-white/30 transition-all cursor-pointer group">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-xl font-bold">{strategy.name}</h3>
                    <p className="text-sm text-gray-400">Leverage: {strategy.leverage}</p>
                  </div>
                  <div className={`w-12 h-12 ${strategy.color} rounded-lg flex items-center justify-center opacity-80 group-hover:opacity-100 transition-opacity`}>
                    <TrendingUp className="w-6 h-6" />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Target APY</span>
                    <span className="font-bold text-green-400">{strategy.apy}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">TVL</span>
                    <span className="font-semibold">{formatCurrency(strategy.tvl)}</span>
                  </div>
                </div>

                <button 
                  onClick={() => setShowDepositModal(true)}
                  className="w-full mt-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
                >
                  Deposit
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* User Position (if exists) */}
        {userDeposit && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold mb-4">Your Position</h2>
            <div className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 backdrop-blur-lg rounded-xl p-6 border border-purple-500/30">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
                <div>
                  <p className="text-gray-300 text-sm mb-1">Original Deposit</p>
                  <p className="text-2xl font-bold">{formatCurrency(userDeposit.originalAmount)}</p>
                </div>
                <div>
                  <p className="text-gray-300 text-sm mb-1">Current Value</p>
                  <p className="text-2xl font-bold text-green-400">{formatCurrency(userDeposit.currentValue)}</p>
                </div>
                <div>
                  <p className="text-gray-300 text-sm mb-1">Total Profit</p>
                  <div className="flex items-center gap-2">
                    <p className="text-2xl font-bold text-green-400">{formatCurrency(userDeposit.profit)}</p>
                    <ArrowUpRight className="w-5 h-5 text-green-400" />
                  </div>
                  <p className="text-sm text-green-400">+{((userDeposit.profit / userDeposit.originalAmount) * 100).toFixed(1)}%</p>
                </div>
                <div>
                  <p className="text-gray-300 text-sm mb-1">Strategy</p>
                  <p className="text-xl font-bold">{userDeposit.strategy}</p>
                  <p className="text-sm text-gray-400">{userDeposit.leverage} Leverage • {userDeposit.apy}% APY</p>
                </div>
              </div>

              {/* Allocation */}
              <div className="mb-6">
                <p className="text-sm text-gray-300 mb-3">Cross-Chain Allocation</p>
                <div className="flex gap-2 h-8 rounded-lg overflow-hidden">
                  <div 
                    className="bg-blue-500 flex items-center justify-center text-sm font-semibold"
                    style={{width: `${userDeposit.allocation.qubic}%`}}
                  >
                    Qubic {userDeposit.allocation.qubic}%
                  </div>
                  <div 
                    className="bg-purple-500 flex items-center justify-center text-sm font-semibold"
                    style={{width: `${userDeposit.allocation.ethereum}%`}}
                  >
                    Ethereum {userDeposit.allocation.ethereum}%
                  </div>
                  <div 
                    className="bg-pink-500 flex items-center justify-center text-sm font-semibold"
                    style={{width: `${userDeposit.allocation.arbitrum}%`}}
                  >
                    Arbitrum {userDeposit.allocation.arbitrum}%
                  </div>
                </div>
              </div>

              <div className="flex gap-4">
                <button 
                  onClick={() => setShowDepositModal(true)}
                  className="flex-1 py-3 bg-purple-600 hover:bg-purple-700 rounded-lg font-semibold transition-colors"
                >
                  Add More
                </button>
                <button 
                  onClick={() => setShowWithdrawModal(true)}
                  className="flex-1 py-3 bg-white/10 hover:bg-white/20 rounded-lg font-semibold transition-colors"
                >
                  Withdraw
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Charts */}
        <div className="mb-8">
          <Charts />
        </div>

        {/* Transaction History */}
        <div className="mb-8">
          <TransactionHistory />
        </div>

        {/* How It Works */}
        <div className="bg-white/5 backdrop-blur-lg rounded-xl p-6 border border-white/10">
          <h2 className="text-2xl font-bold mb-4">How It Works</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="w-16 h-16 bg-purple-500/20 rounded-full flex items-center justify-center mx-auto mb-3">
                <span className="text-2xl font-bold">1</span>
              </div>
              <h3 className="font-bold mb-2">Deposit USDC</h3>
              <p className="text-sm text-gray-400">Choose your risk level: Conservative, Moderate, or Aggressive</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-3">
                <span className="text-2xl font-bold">2</span>
              </div>
              <h3 className="font-bold mb-2">Automatic Optimization</h3>
              <p className="text-sm text-gray-400">We leverage positions and deploy across chains for maximum yield</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-3">
                <span className="text-2xl font-bold">3</span>
              </div>
              <h3 className="font-bold mb-2">Earn & Withdraw</h3>
              <p className="text-sm text-gray-400">Watch your yields compound, withdraw anytime</p>
            </div>
          </div>
        </div>
      </div>

      {/* Deposit Modal */}
      {showDepositModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 rounded-2xl p-6 max-w-md w-full border border-white/10">
            <h2 className="text-2xl font-bold mb-4">Deposit USDC</h2>
            
            <div className="mb-4">
              <label className="block text-sm text-gray-400 mb-2">Amount (USDC)</label>
              <input 
                type="number" 
                placeholder="10000"
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div className="mb-6">
              <label className="block text-sm text-gray-400 mb-2">Select Strategy</label>
              <div className="space-y-2">
                {vaultStats.strategies.map((strategy, idx) => (
                  <button
                    key={idx}
                    className="w-full p-4 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-purple-500 rounded-lg text-left transition-all"
                  >
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="font-bold">{strategy.name}</p>
                        <p className="text-sm text-gray-400">{strategy.leverage} Leverage</p>
                      </div>
                      <p className="text-xl font-bold text-green-400">{strategy.apy}%</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-3">
              <button 
                onClick={() => setShowDepositModal(false)}
                className="flex-1 py-3 bg-white/10 hover:bg-white/20 rounded-lg font-semibold transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={() => handleDeposit(10000, 2)}
                className="flex-1 py-3 bg-purple-600 hover:bg-purple-700 rounded-lg font-semibold transition-colors"
              >
                Deposit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Withdraw Modal */}
      {showWithdrawModal && userDeposit && (
        <WithdrawModal
          position={userDeposit}
          onClose={() => setShowWithdrawModal(false)}
          onWithdraw={handleWithdraw}
        />
      )}
    </div>
  );
}