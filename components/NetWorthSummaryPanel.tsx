import React from 'react';
import { NetWorthSummary, NetWorthCategory } from '../types';
import Card from './Card';
import { CurrencyDisplay } from './CurrencyDisplay';

const CategoryDetail: React.FC<{ category: NetWorthCategory; colorClass: string; isPrivacyActive: boolean; }> = ({ category, colorClass, isPrivacyActive }) => (
    <div>
        <div className={`flex justify-between items-center font-bold h-6 ${colorClass}`}>
            <h4>{category.name}</h4>
            <CurrencyDisplay value={category.value} isPrivacyActive={isPrivacyActive} />
        </div>
        <ul className="pl-4 text-terminal-light-gray">
            {category.sub_items.map(item => (
                <li key={item.name} className="flex justify-between items-center h-6">
                    <span>- {item.name}</span>
                    <CurrencyDisplay value={item.value} isPrivacyActive={isPrivacyActive} />
                </li>
            ))}
        </ul>
    </div>
);

const NetWorthSummaryPanel: React.FC<{ summary: NetWorthSummary; isPrivacyActive: boolean }> = ({ summary, isPrivacyActive }) => {
    return (
        <Card title="Net Worth">
            <div className="flex justify-between items-baseline pb-1 border-b-2 border-dashed border-terminal-gray">
                <h3 className="text-terminal-yellow font-bold">NET_WORTH_SUMMARY</h3>
                <div className="text-right">
                    <div>TOTAL NET WORTH</div>
                    <div className="font-bold text-terminal-cyan">
                        <CurrencyDisplay value={summary.net_worth} isPrivacyActive={isPrivacyActive} />
                    </div>
                </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 pt-1">
                <div>
                    <div className="flex justify-between items-baseline text-terminal-green font-bold">
                        <h3>ASSETS</h3>
                        <CurrencyDisplay value={summary.total_assets} isPrivacyActive={isPrivacyActive} />
                    </div>
                    <div className="w-full border-b-2 border-dashed border-terminal-green my-0.5"></div>
                    <div>
                        {summary.asset_categories.map(cat => (
                           <CategoryDetail key={cat.name} category={cat} colorClass="text-terminal-green" isPrivacyActive={isPrivacyActive} />
                        ))}
                    </div>
                </div>
                <div>
                    <div className="flex justify-between items-baseline text-terminal-red font-bold">
                        <h3>LIABILITIES</h3>
                        <CurrencyDisplay value={summary.total_liabilities} isPrivacyActive={isPrivacyActive} />
                    </div>
                     <div className="w-full border-b-2 border-dashed border-terminal-red my-0.5"></div>
                    <div>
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