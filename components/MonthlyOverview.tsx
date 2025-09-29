import React from 'react';
import Card from './Card';
import { CurrencyDisplay } from './CurrencyDisplay';

interface MonthlyOverviewProps {
    summary: {
        total_income: number;
        effective_projected_expenses: number;
        net_cash_flow: number;
    } | null;
    isPrivacyActive: boolean;
}

const MonthlyOverview: React.FC<MonthlyOverviewProps> = ({ summary, isPrivacyActive }) => {
    if (!summary) return null;

    const netFlowColor = summary.net_cash_flow >= 0 ? 'text-terminal-green' : 'text-terminal-red';

    return (
        <Card title="Cashflow">
            <div className="flex flex-wrap justify-between items-center">
                <div className="flex items-center space-x-2">
                    <span className="text-terminal-light-gray">INCOME:</span>
                    <span className="font-bold text-terminal-green">
                        <CurrencyDisplay value={summary.total_income} isPrivacyActive={isPrivacyActive} width="full" />
                    </span>
                </div>
                <span className="text-terminal-gray hidden sm:inline">|</span>
                <div className="flex items-center space-x-2">
                    <span className="text-terminal-light-gray">OUTLAY:</span>
                    <span className="font-bold text-terminal-red">
                         <CurrencyDisplay value={summary.effective_projected_expenses} isPrivacyActive={isPrivacyActive} width="full" />
                    </span>
                </div>
                 <span className="text-terminal-gray hidden sm:inline">|</span>
                <div className="flex items-center space-x-2">
                    <span className="text-terminal-light-gray">NET:</span>
                    <span className={`font-bold ${netFlowColor}`}>
                        <CurrencyDisplay value={summary.net_cash_flow} isPrivacyActive={isPrivacyActive} width="full" />
                    </span>
                </div>
            </div>
        </Card>
    );
};

export default MonthlyOverview;