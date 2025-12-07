// src/components/Charts.jsx
import React, { useState } from 'react';
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { TrendingUp, DollarSign, Percent } from 'lucide-react';

export default function Charts() {
  const [activeChart, setActiveChart] = useState('tvl'); // tvl, apy, performance

  // Mock data for TVL over time
  const tvlData = [
    { date: 'Nov 25', value: 850000 },
    { date: 'Nov 26', value: 920000 },
    { date: 'Nov 27', value: 1050000 },
    { date: 'Nov 28', value: 1180000 },
    { date: 'Nov 29', value: 1320000 },
    { date: 'Nov 30', value: 1550000 },
    { date: 'Dec 1', value: 1680000 },
    { date: 'Dec 2', value: 1850000 },
    { date: 'Dec 3', value: 2020000 },
    { date: 'Dec 4', value: 2180000 },
    { date: 'Dec 5', value: 2350000 },
    { date: 'Dec 6', value: 2500000 },
  ];

  // Mock data for APY trends
  const apyData = [
    { date: 'Nov 25', conservative: 10, moderate: 28, aggressive: 65 },
    { date: 'Nov 26', conservative: 10.5, moderate: 29, aggressive: 67 },
    { date: 'Nov 27', conservative: 11, moderate: 29.5, aggressive: 68 },
    { date: 'Nov 28', conservative: 11.2, moderate: 30, aggressive: 69 },
    { date: 'Nov 29', conservative: 11.5, moderate: 30.5, aggressive: 70 },
    { date: 'Nov 30', conservative: 11.8, moderate: 30.2, aggressive: 71 },
    { date: 'Dec 1', conservative: 12, moderate: 30, aggressive: 70.5 },
    { date: 'Dec 2', conservative: 12.2, moderate: 29.8, aggressive: 70 },
    { date: 'Dec 3', conservative: 12, moderate: 30, aggressive: 70 },
    { date: 'Dec 4', conservative: 12, moderate: 30.2, aggressive: 70 },
    { date: 'Dec 5', conservative: 12, moderate: 30, aggressive: 70 },
    { date: 'Dec 6', conservative: 12, moderate: 30, aggressive: 70 },
  ];

  // Mock data for user performance
  const performanceData = [
    { date: 'Nov 25', value: 10000, invested: 10000 },
    { date: 'Nov 26', value: 10150, invested: 10000 },
    { date: 'Nov 27', value: 10380, invested: 10000 },
    { date: 'Nov 28', value: 10620, invested: 10000 },
    { date: 'Nov 29', value: 10950, invested: 10000 },
    { date: 'Nov 30', value: 11280, invested: 10000 },
    { date: 'Dec 1', value: 11650, invested: 10000 },
    { date: 'Dec 2', value: 12100, invested: 10000 },
    { date: 'Dec 3', value: 12580, invested: 10000 },
    { date: 'Dec 4', value: 13150, invested: 10000 },
    { date: 'Dec 5', value: 14250, invested: 10000 },
    { date: 'Dec 6', value: 15250, invested: 10000 },
  ];

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const formatPercent = (value) => {
    return `${value.toFixed(1)}%`;
  };

  const CustomTooltip = ({ active, payload, label, type }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-800 border border-white/20 rounded-lg p-3 shadow-xl">
          <p className="text-gray-400 text-sm mb-2">{label}</p>
          {payload.map((entry, index) => (
            <p key={index} className="font-semibold" style={{ color: entry.color }}>
              {entry.name}: {type === 'currency' ? formatCurrency(entry.value) : formatPercent(entry.value)}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-white/5 backdrop-blur-lg rounded-xl p-6 border border-white/10">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">Performance Analytics</h2>
        
        {/* Chart Type Selector */}
        <div className="flex gap-2">
          <button
            onClick={() => setActiveChart('tvl')}
            className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all flex items-center gap-2 ${
              activeChart === 'tvl'
                ? 'bg-purple-600 text-white'
                : 'bg-white/5 text-gray-400 hover:bg-white/10'
            }`}
          >
            <DollarSign className="w-4 h-4" />
            <span className="hidden sm:inline">TVL</span>
          </button>
          <button
            onClick={() => setActiveChart('apy')}
            className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all flex items-center gap-2 ${
              activeChart === 'apy'
                ? 'bg-purple-600 text-white'
                : 'bg-white/5 text-gray-400 hover:bg-white/10'
            }`}
          >
            <Percent className="w-4 h-4" />
            <span className="hidden sm:inline">APY</span>
          </button>
          <button
            onClick={() => setActiveChart('performance')}
            className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all flex items-center gap-2 ${
              activeChart === 'performance'
                ? 'bg-purple-600 text-white'
                : 'bg-white/5 text-gray-400 hover:bg-white/10'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span className="hidden sm:inline">Your Performance</span>
          </button>
        </div>
      </div>

      {/* TVL Chart */}
      {activeChart === 'tvl' && (
        <div>
          <div className="mb-4">
            <p className="text-gray-400 text-sm mb-1">Total Value Locked</p>
            <p className="text-3xl font-bold">{formatCurrency(tvlData[tvlData.length - 1].value)}</p>
            <p className="text-sm text-green-400 mt-1">
              +{formatPercent(((tvlData[tvlData.length - 1].value - tvlData[0].value) / tvlData[0].value) * 100)} (12 days)
            </p>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={tvlData}>
              <defs>
                <linearGradient id="colorTvl" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#a855f7" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#a855f7" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
              <XAxis 
                dataKey="date" 
                stroke="#888" 
                style={{ fontSize: '12px' }}
              />
              <YAxis 
                stroke="#888" 
                style={{ fontSize: '12px' }}
                tickFormatter={(value) => `$${(value / 1000000).toFixed(1)}M`}
              />
              <Tooltip content={<CustomTooltip type="currency" />} />
              <Area 
                type="monotone" 
                dataKey="value" 
                stroke="#a855f7" 
                strokeWidth={3}
                fillOpacity={1} 
                fill="url(#colorTvl)" 
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* APY Chart */}
      {activeChart === 'apy' && (
        <div>
          <div className="mb-4">
            <p className="text-gray-400 text-sm mb-2">Strategy APY Trends</p>
            <div className="flex gap-4">
              <div>
                <p className="text-sm text-green-400">Conservative</p>
                <p className="text-xl font-bold">{formatPercent(apyData[apyData.length - 1].conservative)}</p>
              </div>
              <div>
                <p className="text-sm text-blue-400">Moderate</p>
                <p className="text-xl font-bold">{formatPercent(apyData[apyData.length - 1].moderate)}</p>
              </div>
              <div>
                <p className="text-sm text-purple-400">Aggressive</p>
                <p className="text-xl font-bold">{formatPercent(apyData[apyData.length - 1].aggressive)}</p>
              </div>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={apyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
              <XAxis 
                dataKey="date" 
                stroke="#888" 
                style={{ fontSize: '12px' }}
              />
              <YAxis 
                stroke="#888" 
                style={{ fontSize: '12px' }}
                tickFormatter={(value) => `${value}%`}
              />
              <Tooltip content={<CustomTooltip type="percent" />} />
              <Legend 
                wrapperStyle={{ fontSize: '14px' }}
                iconType="line"
              />
              <Line 
                type="monotone" 
                dataKey="conservative" 
                stroke="#10b981" 
                strokeWidth={2}
                dot={false}
                name="Conservative"
              />
              <Line 
                type="monotone" 
                dataKey="moderate" 
                stroke="#3b82f6" 
                strokeWidth={2}
                dot={false}
                name="Moderate"
              />
              <Line 
                type="monotone" 
                dataKey="aggressive" 
                stroke="#a855f7" 
                strokeWidth={3}
                dot={false}
                name="Aggressive"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Performance Chart */}
      {activeChart === 'performance' && (
        <div>
          <div className="mb-4">
            <p className="text-gray-400 text-sm mb-1">Your Portfolio Value</p>
            <p className="text-3xl font-bold">{formatCurrency(performanceData[performanceData.length - 1].value)}</p>
            <p className="text-sm text-green-400 mt-1">
              +{formatCurrency(performanceData[performanceData.length - 1].value - performanceData[0].invested)} 
              ({formatPercent(((performanceData[performanceData.length - 1].value - performanceData[0].invested) / performanceData[0].invested) * 100)})
            </p>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={performanceData}>
              <defs>
                <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
              <XAxis 
                dataKey="date" 
                stroke="#888" 
                style={{ fontSize: '12px' }}
              />
              <YAxis 
                stroke="#888" 
                style={{ fontSize: '12px' }}
                tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
              />
              <Tooltip content={<CustomTooltip type="currency" />} />
              <Legend 
                wrapperStyle={{ fontSize: '14px' }}
                iconType="line"
              />
              <Line 
                type="monotone" 
                dataKey="invested" 
                stroke="#6b7280" 
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={false}
                name="Initial Investment"
              />
              <Area 
                type="monotone" 
                dataKey="value" 
                stroke="#10b981" 
                strokeWidth={3}
                fillOpacity={1} 
                fill="url(#colorValue)"
                name="Current Value"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}