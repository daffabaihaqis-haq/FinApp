import React from 'react';
import { NetWorthSummary, NetWorthCategory } from '../types';
import Card from './Card';
import PrivacyValue from './PrivacyValue';

interface NetWorthSummaryPanelProps {
    summary: NetWorthSummary;
    isPrivacyActive: boolean;
}

const formatCurrency = (value: number) => {
    const formatted = value.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
    return formatted.padStart(12, ' ');
};

const CategoryDetail: React.FC<{ category: NetWorthCategory; colorClass: string; isPrivacyActive: boolean; }> = ({ category, colorClass, isPrivacyActive }) => (
    <div>
        <div className={`flex justify-between items-baseline mb-0.5 font-bold ${colorClass}`}>
            <h4>{category.name}</h4>
            <PrivacyValue isPrivacyActive={isPrivacyActive} placeholder={' '.padStart(13, '*')}>
              <span>${formatCurrency(category.value)}</span>
            </PrivacyValue>
        </div>
        <ul className="pl-4 text-terminal-light-gray">
            {category.sub_items.map(item => (
                <li key={item.name} className="flex justify-between -my-0.5">
                    <span>- {item.name}</span>
                    <PrivacyValue isPrivacyActive={isPrivacyActive} placeholder={' '.padStart(13, '*')}>
                      <span>${formatCurrency(item.value)}</span>
                    </PrivacyValue>
                </li>
            ))}
        </ul>
    </div>
);

const NetWorthSummaryPanel: React.FC<NetWorthSummaryPanelProps> = ({ summary, isPrivacyActive }) => {
    return (
        <Card title="Net Worth">
            <div className="flex justify-between items-start mb-2">
                <h3 className="text-terminal-yellow">NET_WORTH_SUMMARY</h3>
                <div className="text-right">
                    <div>TOTAL NET WORTH</div>
                    <div className="font-bold text-terminal-cyan">
                        <PrivacyValue isPrivacyActive={isPrivacyActive}>
                          ${summary.net_worth.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </PrivacyValue>
                    </div>
                </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
                <div>
                    <div className="flex justify-between items-baseline text-terminal-green font-bold">
                        <h3>ASSETS</h3>
                         <PrivacyValue isPrivacyActive={isPrivacyActive}>
                          <span>${summary.total_assets.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                        </PrivacyValue>
                    </div>
                    <div className="w-full border-b-2 border-dashed border-terminal-green my-1"></div>
                    <div className="space-y-1 mt-1">
                        {summary.asset_categories.map(cat => (
                           <CategoryDetail key={cat.name} category={cat} colorClass="text-terminal-green" isPrivacyActive={isPrivacyActive} />
                        ))}
                    </div>
                </div>
                <div>
                    <div className="flex justify-between items-baseline text-terminal-red font-bold">
                        <h3>LIABILITIES</h3>
                        <PrivacyValue isPrivacyActive={isPrivacyActive}>
                          <span>${summary.total_liabilities.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                        </PrivacyValue>
                    </div>
                     <div className="w-full border-b-2 border-dashed border-terminal-red my-1"></div>
                    <div className="space-y-1 mt-1">
                        {summary.liability_categories.map(cat => (
                           <CategoryDetail key={cat.name} category={cat} colorClass="text-terminal-red" isPrivacyActive={isPrivacyActive} />
                        ))}
                    </div>
                </div>
            </div>
        </Card>
    );
};

export default NetWorthSummaryPanel;