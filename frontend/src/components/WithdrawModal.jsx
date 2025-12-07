// src/components/WithdrawModal.jsx
import React, { useState } from 'react';
import { X, AlertCircle, CheckCircle, TrendingDown, ArrowRight } from 'lucide-react';

export default function WithdrawModal({ position, onClose, onWithdraw }) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('full'); // 'full' or 'partial'
  const [partialAmount, setPartialAmount] = useState('');

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const handleWithdraw = async () => {
    setIsProcessing(true);
    
    // Simulate withdrawal process
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    setIsProcessing(false);
    setShowConfirmation(true);
    
    // Close modal and trigger callback after showing success
    setTimeout(() => {
      onWithdraw(position);
      onClose();
    }, 2000);
  };

  const profitPercent = ((position.profit / position.originalAmount) * 100).toFixed(1);
  const isProfitable = position.profit > 0;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-slate-900 rounded-2xl p-6 max-w-lg w-full border border-white/10 relative">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
        >
          <X className="w-6 h-6" />
        </button>

        {!showConfirmation ? (
          <>
            <h2 className="text-2xl font-bold mb-6">Withdraw Position</h2>

            {/* Position Summary */}
            <div className="bg-white/5 rounded-xl p-4 mb-6 border border-white/10">
              <div className="flex items-center justify-between mb-3">
                <span className="text-gray-400">Strategy</span>
                <span className="font-bold">{position.strategy}</span>
              </div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-gray-400">Original Deposit</span>
                <span className="font-semibold">{formatCurrency(position.originalAmount)}</span>
              </div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-gray-400">Current Value</span>
                <span className="font-semibold text-green-400">{formatCurrency(position.currentValue)}</span>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-white/10">
                <span className="text-gray-400">Total Profit/Loss</span>
                <div className="text-right">
                  <p className={`font-bold text-lg ${isProfitable ? 'text-green-400' : 'text-red-400'}`}>
                    {formatCurrency(Math.abs(position.profit))}
                  </p>
                  <p className={`text-sm ${isProfitable ? 'text-green-400' : 'text-red-400'}`}>
                    {isProfitable ? '+' : ''}{profitPercent}%
                  </p>
                </div>
              </div>
            </div>

            {/* Withdrawal Options */}
            <div className="mb-6">
              <label className="block text-sm text-gray-400 mb-3">Withdrawal Amount</label>
              <div className="space-y-2">
                <button
                  onClick={() => setWithdrawAmount('full')}
                  className={`w-full p-4 rounded-lg border transition-all ${
                    withdrawAmount === 'full'
                      ? 'border-purple-500 bg-purple-500/10'
                      : 'border-white/10 bg-white/5 hover:bg-white/10'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span className="font-semibold">Full Withdrawal</span>
                    <span className="text-green-400 font-bold">{formatCurrency(position.currentValue)}</span>
                  </div>
                  <p className="text-sm text-gray-400 text-left mt-1">
                    Close position and withdraw everything
                  </p>
                </button>

                <button
                  onClick={() => setWithdrawAmount('partial')}
                  className={`w-full p-4 rounded-lg border transition-all ${
                    withdrawAmount === 'partial'
                      ? 'border-purple-500 bg-purple-500/10'
                      : 'border-white/10 bg-white/5 hover:bg-white/10'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span className="font-semibold">Partial Withdrawal</span>
                    <span className="text-blue-400">Custom Amount</span>
                  </div>
                  <p className="text-sm text-gray-400 text-left mt-1">
                    Withdraw a portion, keep position active
                  </p>
                </button>
              </div>

              {withdrawAmount === 'partial' && (
                <div className="mt-3">
                  <input
                    type="number"
                    placeholder="Enter amount"
                    value={partialAmount}
                    onChange={(e) => setPartialAmount(e.target.value)}
                    max={position.currentValue}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
                  />
                  <p className="text-xs text-gray-400 mt-1">
                    Maximum: {formatCurrency(position.currentValue)}
                  </p>
                </div>
              )}
            </div>

            {/* Warning */}
            <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4 mb-6 flex gap-3">
              <AlertCircle className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="text-yellow-500 font-semibold mb-1">Important</p>
                <p className="text-gray-300">
                  Withdrawing will close your leveraged position and bridge funds back from other chains. 
                  This may take 10-30 minutes to complete.
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <button
                onClick={onClose}
                disabled={isProcessing}
                className="flex-1 py-3 bg-white/10 hover:bg-white/20 rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                onClick={handleWithdraw}
                disabled={isProcessing || (withdrawAmount === 'partial' && !partialAmount)}
                className="flex-1 py-3 bg-purple-600 hover:bg-purple-700 rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isProcessing ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    <span>Confirm Withdrawal</span>
                    <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </button>
            </div>
          </>
        ) : (
          /* Success State */
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-10 h-10 text-green-500" />
            </div>
            <h3 className="text-2xl font-bold mb-2">Withdrawal Successful!</h3>
            <p className="text-gray-400 mb-6">
              Your funds are being processed and will arrive shortly.
            </p>
            <div className="bg-white/5 rounded-lg p-4 mb-6">
              <div className="flex justify-between items-center mb-2">
                <span className="text-gray-400">Withdrawn Amount</span>
                <span className="font-bold text-green-400 text-xl">
                  {formatCurrency(position.currentValue)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-400">Total Profit</span>
                <span className="font-bold text-green-400">
                  {formatCurrency(position.profit)}
                </span>
              </div>
            </div>
            <p className="text-sm text-gray-400">
              Check your transaction history for details
            </p>
          </div>
        )}
      </div>
    </div>
  );
}