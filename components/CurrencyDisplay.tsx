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
    width?: 'full' | 'compact' | 'auto' | 'stretch';
    className?: string;
    dollarSignPaddingClass?: string;
}

export const CurrencyDisplay: React.FC<CurrencyDisplayProps> = ({
    value,
    isPrivacyActive,
    format = 'full',
    width = 'full',
    className = '',
    dollarSignPaddingClass = 'pr-1',
}) => {
    const displayValue = format === 'full' ? formatFull(value) : formatCompact(value);
    
    const isNegativeForFull = value < 0 && format === 'full';
    const showDollarSign = format === 'compact' ? value >= 0 : !isNegativeForFull;

    const compactDisplayString = `${showDollarSign ? '$' : ''}${displayValue}`;
    
    const isStretch = width === 'stretch';
    const displayStyle = isStretch ? 'flex' : 'inline-flex';

    const widthClass = 
        width === 'full' ? 'w-[14ch]' : 
        width === 'compact' ? 'w-[8ch]' : 
        isStretch ? 'w-full' : ''; // 'auto' has no class

    const placeholderWidth = width === 'full' || width === 'stretch' ? 12 : width === 'compact' ? 7 : 5;
    const placeholderValue = '*'.repeat(placeholderWidth);

    const placeholderFull = (
        <div className={`${displayStyle} tabular-nums ${widthClass}`}>
            <span className={dollarSignPaddingClass}>$</span>
            <span className="flex-1 text-right">{placeholderValue}</span>
        </div>
    );

    const placeholderCompact = (
        <div className={`text-right tabular-nums ${widthClass}`}>
            <span>{`$${placeholderValue}`}</span>
        </div>
    );

    const placeholder = format === 'full' ? placeholderFull : placeholderCompact;

    const valueDisplay = format === 'full' ? (
        <div className={`${displayStyle} tabular-nums ${widthClass}`}>
            <span className={dollarSignPaddingClass}>{showDollarSign && '$'}</span>
            <span className="flex-1 text-right">{displayValue}</span>
        </div>
    ) : (
         <div className={`text-right tabular-nums ${widthClass}`}>
            <span>{compactDisplayString}</span>
        </div>
    );

    return (
        <PrivacyValue isPrivacyActive={isPrivacyActive} placeholder={placeholder} className={className}>
            {valueDisplay}
        </PrivacyValue>
    );
};