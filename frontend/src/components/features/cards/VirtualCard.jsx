import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { Eye, EyeOff, Snowflake } from 'lucide-react';
import { Badge } from '@/components/ui';
import { maskCard } from '@/utils/format';
import cn from '@/utils/cn';

/**
 * Virtual card visual component
 */
export function VirtualCard({ card, onFreezeToggle }) {
  const [showDetails, setShowDetails] = useState(false);

  const getCardTypeColor = (type) => {
    return type === 'credit' 
      ? 'bg-gradient-to-r from-purple-900 to-brand-900'
      : 'bg-gradient-to-r from-brand-900 to-slate-900';
  };

  return (
    <div
      className={cn(
        'relative w-full max-w-[340px] aspect-[1.586/1] rounded-2xl overflow-hidden cursor-pointer transition-all duration-300 transform hover:scale-105 hover:shadow-xl',
        getCardTypeColor(card.type),
        card.frozen && 'grayscale opacity-75'
      )}
      onClick={() => setShowDetails(!showDetails)}
    >
      {/* Frozen Overlay */}
      {card.frozen && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50 z-10">
          <div className="bg-status-error/20 backdrop-blur-sm px-4 py-2 rounded-full flex items-center gap-2">
            <Snowflake size={20} className="text-status-error" />
            <span className="text-white font-medium">FROZEN</span>
          </div>
        </div>
      )}

      {/* Card Background Pattern */}
      <div className="absolute inset-0 opacity-10">
        <svg className="w-full h-full" viewBox="0 0 100 100">
          <circle cx="90" cy="10" r="20" fill="white" />
          <circle cx="10" cy="90" r="30" fill="white" />
          <circle cx="70" cy="70" r="15" fill="white" />
        </svg>
      </div>

      {/* Card Content */}
      <div className="relative z-20 h-full flex flex-col justify-between p-5">
        {/* Top Row */}
        <div className="flex justify-between items-start">
          <div>
            <p className="text-xs text-white/60 mb-1">NeoBank</p>
            <Badge variant={card.type === 'credit' ? 'info' : 'success'} size="sm">
              {card.type.toUpperCase()}
            </Badge>
          </div>
          {/* Chip */}
          <div className="w-10 h-8 bg-gradient-to-br from-yellow-300 to-yellow-600 rounded-md relative overflow-hidden">
            <div className="absolute inset-0 opacity-30">
              <svg viewBox="0 0 40 32" className="w-full h-full">
                <rect x="5" y="8" width="30" height="16" fill="none" stroke="white" strokeWidth="2" />
              </svg>
            </div>
          </div>
        </div>

        {/* Card Number */}
        <div className="space-y-2">
          <p className="font-mono text-xl text-white tracking-wider">
            {showDetails ? card.cardNumber : maskCard(card.cardNumber)}
          </p>
          <div className="flex justify-between items-center">
            <div className="flex gap-4">
              <div>
                <p className="text-xs text-white/60">VALID THRU</p>
                <p className="font-mono text-white">
                  {card.expiryMonth}/{card.expiryYear}
                </p>
              </div>
              {showDetails && (
                <div>
                  <p className="text-xs text-white/60">CVV</p>
                  <p className="font-mono text-white">{card.cvv}</p>
                </div>
              )}
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowDetails(!showDetails);
              }}
              className="text-white/60 hover:text-white transition-colors"
            >
              {showDetails ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        {/* Card Holder */}
        <div className="flex justify-between items-end">
          <div>
            <p className="text-xs text-white/60">CARD HOLDER</p>
            <p className="font-medium text-white uppercase">{card.cardholderName}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-white/60">LIMIT</p>
            <p className="font-mono text-sm text-white">
              ${card.dailyLimit}/day
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

VirtualCard.propTypes = {
  card: PropTypes.shape({
    id: PropTypes.string.isRequired,
    cardNumber: PropTypes.string.isRequired,
    cardholderName: PropTypes.string.isRequired,
    expiryMonth: PropTypes.string.isRequired,
    expiryYear: PropTypes.string.isRequired,
    cvv: PropTypes.string.isRequired,
    type: PropTypes.string.isRequired,
    frozen: PropTypes.bool.isRequired,
    dailyLimit: PropTypes.number.isRequired,
  }).isRequired,
  onFreezeToggle: PropTypes.func,
};