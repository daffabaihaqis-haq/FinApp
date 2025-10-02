
import React from 'react';
import { NetWorthSummary, NetWorthCategory, NetWorthItem } from '../types';
import Card from './Card';
import { CurrencyDisplay } from './CurrencyDisplay';
import PrivacyValue from './PrivacyValue';

const CategoryDetail: React.FC<{ category: NetWorthCategory; colorClass: string; isPrivacyActive: boolean; }> = ({ category, colorClass, isPrivacyActive }) => (
    <div>
        <div className={`flex justify-between items-center font-bold h-5 ${colorClass}`}>
            <h4>{category.name}</h4>
            <CurrencyDisplay value={category.value} isPrivacyActive={isPrivacyActive} />
        </div>
        <ul className="pl-4 text-terminal-light-gray">
            {category.sub_items.map(item => (
                <li key={item.name} className="flex justify-between items-center h-5">
                    <span>
                        {item.name}
                        {item.interest_rate != null && (
                            <PrivacyValue isPrivacyActive={isPrivacyActive} placeholder={<span className="text-terminal-gray ml-2">(**.**%)</span>}>
                                <span className="text-terminal-gray ml-2">({item.interest_rate.toFixed(2)}%)</span>
                            </PrivacyValue>
                        )}
                    </span>
                    {item.isDataMissing ? (
                        <span className="text-terminal-gray">PRICE N/A</span>
                    ) : (
                        <CurrencyDisplay value={item.value} isPrivacyActive={isPrivacyActive} />
                    )}
                </li>
            ))}
        </ul>
    </div>
);

const NetWorthSummaryPanel: React.FC<{ summary: NetWorthSummary; isPrivacyActive: boolean }> = ({ summary, isPrivacyActive }) => {
    return (
        <Card title="NET_WORTH_SUMMARY">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
                <div>
                    <div className="flex justify-between items-baseline bg-terminal-green text-terminal-bg font-bold px-1">
                        <h3>ASSETS</h3>
                        <CurrencyDisplay value={summary.total_assets} isPrivacyActive={isPrivacyActive} />
                    </div>
                    <div className="mt-1">
                        {summary.asset_categories.map(cat => (
                           <CategoryDetail key={cat.name} category={cat} colorClass="text-terminal-green" isPrivacyActive={isPrivacyActive} />
                        ))}
                    </div>
                </div>
                <div>
                    <div className="flex justify-between items-baseline bg-terminal-red text-terminal-bg font-bold px-1">
                        <h3>LIABILITIES</h3>
                        <CurrencyDisplay value={summary.total_liabilities} isPrivacyActive={isPrivacyActive} />
                    </div>
                    <div className="mt-1">
                        {summary.liability_categories.map(cat => (
                           <CategoryDetail key={cat.name} category={cat} colorClass="text-terminal-red" isPrivacyActive={isPrivacyActive} />
                        ))}
                    </div>
                </div>
            </div>

            <div className="pt-2 mt-2">
                <div className="flex justify-between items-baseline bg-terminal-cyan text-terminal-bg font-bold px-1">
                    <h3>TOTAL NET WORTH</h3>
                    <CurrencyDisplay value={summary.net_worth} isPrivacyActive={isPrivacyActive} />
                </div>
            </div>
        </Card>
    );
};

export default NetWorthSummaryPanel;