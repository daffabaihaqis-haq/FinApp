import React from 'react';
import { NetWorthSummary, NetWorthCategory } from '../types';
import Card from './Card';

interface NetWorthSummaryPanelProps {
    summary: NetWorthSummary;
}

const formatCurrency = (value: number) => {
    const formatted = value.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
    return formatted.padStart(12, ' ');
};

const CategoryDetail: React.FC<{ category: NetWorthCategory; colorClass: string }> = ({ category, colorClass }) => (
    <div>
        <div className={`flex justify-between items-baseline mb-1 font-bold ${colorClass}`}>
            <h4>{category.name}</h4>
            <span>${formatCurrency(category.value)}</span>
        </div>
        <ul className="pl-4 text-sm text-terminal-light-gray">
            {category.sub_items.map(item => (
                <li key={item.name} className="flex justify-between">
                    <span>- {item.name}</span>
                    <span>${formatCurrency(item.value)}</span>
                </li>
            ))}
        </ul>
    </div>
);

const NetWorthSummaryPanel: React.FC<NetWorthSummaryPanelProps> = ({ summary }) => {
    const separator = '----------------------------------------------------------';
    return (
        <Card title="Net Worth">
            <div className="flex justify-between items-start mb-4">
                <h3 className="text-lg text-terminal-yellow">NET_WORTH_SUMMARY</h3>
                <div className="text-right">
                    <div className="text-sm">TOTAL NET WORTH</div>
                    <div className="text-2xl font-bold text-terminal-cyan">${summary.net_worth.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
                </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6">
                <div>
                    <div className="flex justify-between items-baseline text-terminal-green font-bold text-lg">
                        <h3>ASSETS</h3>
                        <span>${summary.total_assets.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                    </div>
                    <div className="text-terminal-green">{separator}</div>
                    <div className="space-y-3 mt-2">
                        {summary.asset_categories.map(cat => (
                           <CategoryDetail key={cat.name} category={cat} colorClass="text-terminal-green" />
                        ))}
                    </div>
                </div>
                <div>
                    <div className="flex justify-between items-baseline text-terminal-red font-bold text-lg">
                        <h3>LIABILITIES</h3>
                        <span>${summary.total_liabilities.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                    </div>
                     <div className="text-terminal-red">{separator}</div>
                    <div className="space-y-3 mt-2">
                        {summary.liability_categories.map(cat => (
                           <CategoryDetail key={cat.name} category={cat} colorClass="text-terminal-red" />
                        ))}
                    </div>
                </div>
            </div>
        </Card>
    );
};

export default NetWorthSummaryPanel;