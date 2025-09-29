import React from 'react';
import PrivacyValue from './PrivacyValue';

// Helper to format numbers into the compact "10k" or "1.2M" style
const formatCompact = (num: number): string => {
    const sign = num < 0 ? '-' : '';
    const absNum = Math.abs(num);
    if (absNum < 1000) return `${sign}${absNum.toFixed(0)}`;
    if (absNum < 1_000_000) return `${sign}${(absNum / 1000).toFixed(0)}k`;
    return `${sign}${(absNum / 1_000_000).toFixed(1)}M`;
};

// Helper to format numbers into the full "1,234.56" style
const formatFull = (num: number): string => {
    const isNegative = num < 0;
    const formatted = Math.abs(num).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
    return isNegative ? `(${formatted})` : formatted;
};

interface CurrencyDisplayProps {
    value: number;
    isPrivacyActive: boolean;
    format?: 'full' | 'compact';
    width?: 'full' | 'compact' | 'auto';
    className?: string;
}

export const CurrencyDisplay: React.FC<CurrencyDisplayProps> = ({
    value,
    isPrivacyActive,
    format = 'full',
    width = 'full',
    className = '',
}) => {
    const displayValue = format === 'full' ? formatFull(value) : formatCompact(value);
    
    const isNegativeForFull = value < 0 && format === 'full';
    const showDollarSign = format === 'compact' ? value >= 0 : !isNegativeForFull;

    const compactDisplayString = `${showDollarSign ? '$' : ''}${displayValue}`;
    
    // Set character width for alignment, allowing 'auto' for flexible width
    const widthClass = width === 'full' ? 'w-[14ch]' : width === 'compact' ? 'w-[8ch]' : '';
    const placeholderWidth = width === 'full' ? 15 : width === 'compact' ? 8 : 6;
    const placeholder = '*'.padStart(placeholderWidth, '*');

    return (
        <PrivacyValue isPrivacyActive={isPrivacyActive} placeholder={placeholder} className={className}>
            {format === 'full' ? (
                <div className={`flex tabular-nums ${widthClass}`}>
                    <span className="pr-1">{showDollarSign && '$'}</span>
                    <span className="flex-1 text-right">{displayValue}</span>
                </div>
            ) : (
                 <div className={`text-right tabular-nums ${widthClass}`}>
                    <span>{compactDisplayString}</span>
                </div>
            )}
        </PrivacyValue>
    );
};
