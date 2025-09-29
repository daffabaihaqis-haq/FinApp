import React from 'react';
import Card from './Card';
import PrivacyValue from './PrivacyValue';

interface MonthlyOverviewProps {
    summary: {
        total_income: number;
        effective_projected_expenses: number;
        net_cash_flow: number;
    } | null;
    isPrivacyActive: boolean;
}

const formatCurrency = (value: number) => {
    return value.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
};

const MonthlyOverview: React.FC<MonthlyOverviewProps> = ({ summary, isPrivacyActive }) => {
    if (!summary) return null;

    const netFlowColor = summary.net_cash_flow >= 0 ? 'text-terminal-green' : 'text-terminal-red';
    const netFlowSign = summary.net_cash_flow >= 0 ? '+' : '';

    return (
        <Card title="Cashflow">
            <div className="flex flex-wrap justify-between items-center text-center">
                <span className="text-terminal-light-gray">
                    INCOME: <span className="font-bold text-terminal-green">
                        <PrivacyValue isPrivacyActive={isPrivacyActive}>
                            {formatCurrency(summary.total_income)}
                        </PrivacyValue>
                    </span>
                </span>
                <span className="text-terminal-gray">|</span>
                <span className="text-terminal-light-gray">
                    OUTLAY: <span className="font-bold text-terminal-red">
                        <PrivacyValue isPrivacyActive={isPrivacyActive}>
                            {formatCurrency(summary.effective_projected_expenses)}
                        </PrivacyValue>
                    </span>
                </span>
                 <span className="text-terminal-gray">|</span>
                <span className="text-terminal-light-gray">
                    NET: <span className={`font-bold ${netFlowColor}`}>
                        {netFlowSign}
                        <PrivacyValue isPrivacyActive={isPrivacyActive}>
                            {formatCurrency(summary.net_cash_flow)}
                        </PrivacyValue>
                    </span>
                </span>
            </div>
        </Card>
    );
};

export default MonthlyOverview;