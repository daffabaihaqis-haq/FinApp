import React from 'react';
import Card from './Card';
import { CurrencyDisplay } from './CurrencyDisplay';
import { CashflowSummary } from '../types';

interface MonthlyOverviewProps {
    summary: CashflowSummary | null;
    isPrivacyActive: boolean;
}

const MonthlyOverview: React.FC<MonthlyOverviewProps> = ({ summary, isPrivacyActive }) => {
    if (!summary) return null;

    const { income_breakdown, expense_breakdown } = summary;
    const totalProjectedExpenses = expense_breakdown.projected.reduce((sum, item) => sum + item.amount, 0);

    return (
        <Card title="Monthly_Cashflow">
            <div className="grid grid-cols-1 sm:grid-cols-2 sm:gap-x-4">
                {/* --- INCOME COLUMN --- */}
                <div>
                    {/* Summary */}
                    <div className="flex justify-between items-baseline bg-terminal-green text-terminal-bg font-bold px-1">
                        <h3>MONTHLY INCOME</h3>
                        <CurrencyDisplay value={summary.total_income} isPrivacyActive={isPrivacyActive} />
                    </div>
                    {/* Details */}
                    {income_breakdown.map(item => (
                        <div key={item.id} className="flex justify-between items-center text-terminal-gray pl-2 h-5">
                            <span>{item.source}</span>
                            <CurrencyDisplay value={item.amount} isPrivacyActive={isPrivacyActive} format="full" />
                        </div>
                    ))}
                </div>

                {/* --- EXPENSES COLUMN --- */}
                <div>
                    {/* Summary */}
                    <div className="flex justify-between items-baseline bg-terminal-red text-terminal-bg font-bold px-1">
                        <h3>MONTHLY EXPENSES</h3>
                        <CurrencyDisplay value={summary.effective_projected_expenses} isPrivacyActive={isPrivacyActive} />
                    </div>
                    {/* Details */}
                    {totalProjectedExpenses > 0 && (
                        <div className="flex justify-between items-center text-terminal-gray pl-2 h-5">
                            <span>Total Projected</span>
                            <CurrencyDisplay value={totalProjectedExpenses} isPrivacyActive={isPrivacyActive} format="full" />
                        </div>
                    )}
                    {expense_breakdown.loans.map(item => (
                        <div key={item.name} className="flex justify-between items-center text-terminal-gray pl-2 h-5">
                            <span>{item.name}</span>
                            <CurrencyDisplay value={item.amount} isPrivacyActive={isPrivacyActive} format="full" />
                        </div>
                    ))}
                    {expense_breakdown.unplanned > 0 && (
                        <div className="flex justify-between items-center text-terminal-gray pl-2 h-5">
                            <span>Total Unplanned</span>
                            <CurrencyDisplay value={expense_breakdown.unplanned} isPrivacyActive={isPrivacyActive} format="full" />
                        </div>
                    )}
                </div>
            </div>
            <div className="pt-2 mt-2">
                <div className="flex justify-between items-baseline bg-terminal-cyan text-terminal-bg font-bold px-1">
                    <h3>MONTHLY CASHFLOW</h3>
                    <CurrencyDisplay value={summary.net_cash_flow} isPrivacyActive={isPrivacyActive} />
                </div>
            </div>
        </Card>
    );
};

export default MonthlyOverview;