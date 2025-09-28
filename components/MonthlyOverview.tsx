import React from 'react';
import Card from './Card';

interface MonthlyOverviewProps {
    summary: {
        total_income: number;
        effective_projected_expenses: number;
        net_cash_flow: number;
    } | null;
}

const formatCurrency = (value: number) => {
    return value.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
};

const MonthlyOverview: React.FC<MonthlyOverviewProps> = ({ summary }) => {
    if (!summary) return null;

    const netFlowColor = summary.net_cash_flow >= 0 ? 'text-terminal-green' : 'text-terminal-red';
    const netFlowSign = summary.net_cash_flow >= 0 ? '+' : '';

    return (
        <Card title="Cashflow">
            <div className="flex flex-wrap justify-between items-center text-center text-sm sm:text-base">
                <span className="text-terminal-light-gray">
                    INCOME: <span className="font-bold text-terminal-green">{formatCurrency(summary.total_income)}</span>
                </span>
                <span className="text-terminal-gray">|</span>
                <span className="text-terminal-light-gray">
                    OUTLAY: <span className="font-bold text-terminal-red">{formatCurrency(summary.effective_projected_expenses)}</span>
                </span>
                 <span className="text-terminal-gray">|</span>
                <span className="text-terminal-light-gray">
                    NET: <span className={`font-bold ${netFlowColor}`}>{netFlowSign}{formatCurrency(summary.net_cash_flow)}</span>
                </span>
            </div>
        </Card>
    );
};

export default MonthlyOverview;