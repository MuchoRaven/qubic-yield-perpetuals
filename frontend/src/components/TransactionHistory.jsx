// src/components/TransactionHistory.jsx
import React, { useState } from 'react';
import { ArrowUpRight, ArrowDownLeft, RefreshCw, ExternalLink, Clock } from 'lucide-react';

export default function TransactionHistory() {
  // Mock transaction data
  const [transactions] = useState([
    {
      id: 1,
      type: 'deposit',
      amount: 10000,
      strategy: 'Aggressive',
      timestamp: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000), // 12 days ago
      status: 'completed',
      txHash: '0x1a2b3c...4d5e6f'
    },
    {
      id: 2,
      type: 'bridge',
      amount: 3000,
      fromChain: 'Qubic',
      toChain: 'Ethereum',
      timestamp: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000),
      status: 'completed',
      txHash: '0x7g8h9i...0j1k2l'
    },
    {
      id: 3,
      type: 'bridge',
      amount: 3000,
      fromChain: 'Qubic',
      toChain: 'Arbitrum',
      timestamp: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000),
      status: 'completed',
      txHash: '0xm3n4o5...p6q7r8'
    },
    {
      id: 4,
      type: 'compound',
      amount: 1250,
      timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
      status: 'completed',
      txHash: '0xs9t0u1...v2w3x4'
    },
    {
      id: 5,
      type: 'rebalance',
      timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
      status: 'completed',
      txHash: '0xy5z6a7...b8c9d0'
    },
  ]);

  const [filter, setFilter] = useState('all'); // all, deposits, withdrawals, bridges

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (date) => {
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getTransactionIcon = (type) => {
    switch (type) {
      case 'deposit':
        return <ArrowDownLeft className="w-5 h-5 text-green-400" />;
      case 'withdrawal':
        return <ArrowUpRight className="w-5 h-5 text-red-400" />;
      case 'bridge':
        return <RefreshCw className="w-5 h-5 text-blue-400" />;
      case 'compound':
        return <RefreshCw className="w-5 h-5 text-purple-400" />;
      case 'rebalance':
        return <RefreshCw className="w-5 h-5 text-yellow-400" />;
      default:
        return <Clock className="w-5 h-5 text-gray-400" />;
    }
  };

  const getTransactionTitle = (tx) => {
    switch (tx.type) {
      case 'deposit':
        return `Deposited to ${tx.strategy} Strategy`;
      case 'withdrawal':
        return 'Withdrew from Position';
      case 'bridge':
        return `Bridged to ${tx.toChain}`;
      case 'compound':
        return 'Auto-Compounded Rewards';
      case 'rebalance':
        return 'Position Rebalanced';
      default:
        return 'Transaction';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return 'text-green-400 bg-green-400/10';
      case 'pending':
        return 'text-yellow-400 bg-yellow-400/10';
      case 'failed':
        return 'text-red-400 bg-red-400/10';
      default:
        return 'text-gray-400 bg-gray-400/10';
    }
  };

  const filteredTransactions = transactions.filter(tx => {
    if (filter === 'all') return true;
    if (filter === 'deposits') return tx.type === 'deposit';
    if (filter === 'withdrawals') return tx.type === 'withdrawal';
    if (filter === 'bridges') return tx.type === 'bridge';
    return true;
  });

  return (
    <div className="bg-white/5 backdrop-blur-lg rounded-xl p-6 border border-white/10">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">Transaction History</h2>
        <button className="text-sm text-purple-400 hover:text-purple-300 transition-colors">
          View All
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto">
        {['all', 'deposits', 'withdrawals', 'bridges'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-lg font-semibold text-sm whitespace-nowrap transition-all ${
              filter === f
                ? 'bg-purple-600 text-white'
                : 'bg-white/5 text-gray-400 hover:bg-white/10'
            }`}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {/* Transactions List */}
      <div className="space-y-3">
        {filteredTransactions.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            <Clock className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>No transactions found</p>
          </div>
        ) : (
          filteredTransactions.map((tx) => (
            <div
              key={tx.id}
              className="bg-white/5 rounded-lg p-4 hover:bg-white/10 transition-all border border-white/5 hover:border-white/20 group"
            >
              <div className="flex items-start gap-4">
                {/* Icon */}
                <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center flex-shrink-0">
                  {getTransactionIcon(tx.type)}
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h3 className="font-semibold truncate">{getTransactionTitle(tx)}</h3>
                    {tx.amount && (
                      <span className="font-bold text-white flex-shrink-0">
                        {formatCurrency(tx.amount)}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3 text-sm text-gray-400 mb-2">
                    <span>{formatDate(tx.timestamp)}</span>
                    <span>•</span>
                    <span className={`px-2 py-0.5 rounded ${getStatusColor(tx.status)} text-xs font-semibold`}>
                      {tx.status}
                    </span>
                  </div>

                  {/* Bridge Details */}
                  {tx.type === 'bridge' && (
                    <div className="flex items-center gap-2 text-sm text-gray-400 mb-2">
                      <span>{tx.fromChain}</span>
                      <ArrowUpRight className="w-3 h-3" />
                      <span>{tx.toChain}</span>
                    </div>
                  )}

                  {/* Transaction Hash */}
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-gray-500 font-mono">{tx.txHash}</span>
                    <button className="text-purple-400 hover:text-purple-300 opacity-0 group-hover:opacity-100 transition-opacity">
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Load More */}
      {filteredTransactions.length > 0 && (
        <button className="w-full mt-4 py-3 bg-white/5 hover:bg-white/10 rounded-lg text-sm font-semibold transition-colors">
          Load More Transactions
        </button>
      )}
    </div>
  );
}