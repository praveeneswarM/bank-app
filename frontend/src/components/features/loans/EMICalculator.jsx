import React, { useState, useMemo } from 'react';
import PropTypes from 'prop-types';
import { Calculator, DollarSign, Percent, Calendar } from 'lucide-react';
import { Card, Input } from '@/components/ui';
import { formatCurrency } from '@/utils/format';

/**
 * EMI calculator component
 */
export function EMICalculator({ className }) {
  const [principal, setPrincipal] = useState(10000);
  const [rate, setRate] = useState(10.5);
  const [tenure, setTenure] = useState(12);

  // Calculate EMI using formula: P × r × (1+r)^n / ((1+r)^n - 1)
  const calculateEMI = useMemo(() => {
    const monthlyRate = rate / 12 / 100;
    const emi =
      (principal * monthlyRate * Math.pow(1 + monthlyRate, tenure)) /
      (Math.pow(1 + monthlyRate, tenure) - 1);
    
    const totalPayment = emi * tenure;
    const totalInterest = totalPayment - principal;

    return {
      emi: isNaN(emi) ? 0 : emi,
      totalInterest: isNaN(totalInterest) ? 0 : totalInterest,
      totalPayment: isNaN(totalPayment) ? 0 : totalPayment,
    };
  }, [principal, rate, tenure]);

  return (
    <Card className={`p-5 ${className}`}>
      <h3 className="text-lg font-semibold text-ink-primary mb-4 flex items-center gap-2">
        <Calculator size={20} className="text-brand-500" />
        EMI Calculator
      </h3>

      <div className="space-y-4">
        <div>
          <label className="block text-sm text-ink-secondary mb-2 flex items-center gap-1">
            <DollarSign size={14} />
            Loan Amount: {formatCurrency(principal)}
          </label>
          <input
            type="range"
            min="1000"
            max="50000"
            step="1000"
            value={principal}
            onChange={(e) => setPrincipal(Number(e.target.value))}
            className="w-full accent-brand-500"
          />
          <div className="flex justify-between text-xs text-ink-tertiary mt-1">
            <span>$1k</span>
            <span>$50k</span>
          </div>
        </div>

        <div>
          <label className="block text-sm text-ink-secondary mb-2 flex items-center gap-1">
            <Percent size={14} />
            Interest Rate: {rate}%
          </label>
          <input
            type="range"
            min="5"
            max="24"
            step="0.5"
            value={rate}
            onChange={(e) => setRate(Number(e.target.value))}
            className="w-full accent-brand-500"
          />
          <div className="flex justify-between text-xs text-ink-tertiary mt-1">
            <span>5%</span>
            <span>24%</span>
          </div>
        </div>

        <div>
          <label className="block text-sm text-ink-secondary mb-2 flex items-center gap-1">
            <Calendar size={14} />
            Tenure: {tenure} months
          </label>
          <input
            type="range"
            min="6"
            max="60"
            step="6"
            value={tenure}
            onChange={(e) => setTenure(Number(e.target.value))}
            className="w-full accent-brand-500"
          />
          <div className="flex justify-between text-xs text-ink-tertiary mt-1">
            <span>6m</span>
            <span>60m</span>
          </div>
        </div>

        <div className="mt-6 p-4 bg-surface-elevated rounded-lg space-y-3">
          <div className="flex justify-between">
            <span className="text-ink-secondary">Monthly EMI</span>
            <span className="font-mono text-xl font-semibold text-ink-primary">
              {formatCurrency(calculateEMI.emi)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-ink-secondary">Total Interest</span>
            <span className="font-mono text-ink-primary">
              {formatCurrency(calculateEMI.totalInterest)}
            </span>
          </div>
          <div className="flex justify-between pt-2 border-t border-surface-border">
            <span className="text-ink-secondary">Total Payment</span>
            <span className="font-mono font-semibold text-ink-primary">
              {formatCurrency(calculateEMI.totalPayment)}
            </span>
          </div>
        </div>
      </div>
    </Card>
  );
}

EMICalculator.propTypes = {
  className: PropTypes.string,
};