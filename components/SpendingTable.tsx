import React from 'react';
import { FinancialProfile, DebtItem, ProjectedExpense } from '../types';
import * as financialModel from '../services/financialModel';
import Card from './Card';
import { CurrencyDisplay } from './CurrencyDisplay';

interface SpendingTableProps {
    profile: FinancialProfile;
    viewMonth: string;
    isPrivacyActive: boolean;
}

const SpendingTable: React.FC<SpendingTableProps> = ({ profile, viewMonth, isPrivacyActive }) => {
    const monthData = profile.monthly_data[viewMonth] || { actual_expenses: [], paid_statuses: {}, is_closed: false };
    const startingBalances = financialModel.projectBalancesToMonth(profile, viewMonth);

    // FIX: Provide a type argument to `reduce` to ensure `actualsByCategory` is correctly typed as `Record<string, number>`,
    // which resolves downstream errors where `totalActual` was inferred as `unknown`.
    const actualsByCategory = monthData.actual_expenses.reduce<Record<string, number>>((acc, exp) => {
        acc[exp.category] = (acc[exp.category] || 0) + exp.amount;
        return acc;
    }, {});
    
    const debtsToShow = profile.debt.items.filter(item => item.status === 'open' || (financialModel.getIdentifier(item) in startingBalances && startingBalances[financialModel.getIdentifier(item)] > 0.01));

    const allExpenseItems: (ProjectedExpense | DebtItem)[] = [...profile.expenses.projected_monthly, ...debtsToShow];

    let totalProjected = 0;
    const totalActual = Object.values(actualsByCategory).reduce((sum, amount) => sum + amount, 0);
    let totalEffectiveRemaining = 0;

    const tableRows = allExpenseItems.map(item => {
        const identifier = financialModel.getIdentifier(item);
        let projectedAmount = financialModel.getProjectedPayment(item);
        
        if ('debt_type' in item) {
            const startBal = startingBalances[identifier] || 0;
            if(startBal <= 0.01 && (actualsByCategory[identifier] || 0) === 0) return null;
            projectedAmount = Math.min(projectedAmount, Math.max(0, startBal));
        }

        const actualSpent = actualsByCategory[identifier] || 0.0;
        const remaining = projectedAmount - actualSpent;
        const isPaidManually = monthData.paid_statuses[identifier] || false;
        const isPaidAutomatically = remaining <= 0.01 && projectedAmount > 0;
        const isPaidOverall = isPaidManually || isPaidAutomatically;
        const displayRemaining = isPaidManually ? 0.0 : remaining;

        totalProjected += projectedAmount;
        totalEffectiveRemaining += displayRemaining;
        
        const details = 'interest_rate' in item && item.interest_rate > 0 ? `(${item.interest_rate}% APR)` : '';
        const remainingColor = displayRemaining < 0 ? 'text-terminal-red' : 'text-terminal-green';

        return (
            <tr key={identifier} className={`h-6 ${isPaidOverall ? 'text-terminal-gray' : 'text-terminal-light-gray'}`}>
                <td className="px-2 align-middle text-left">{identifier} <span>{details}</span></td>
                <td className="px-2 align-middle">
                    <CurrencyDisplay value={projectedAmount} isPrivacyActive={isPrivacyActive} />
                </td>
                <td className="px-2 align-middle">
                    <CurrencyDisplay value={actualSpent} isPrivacyActive={isPrivacyActive} />
                </td>
                <td className="px-2 align-middle">
                    <CurrencyDisplay value={displayRemaining} isPrivacyActive={isPrivacyActive} className={remainingColor} />
                </td>
                <td className="px-2 align-middle text-center">
                  {isPaidOverall ? (
                     <span className="text-terminal-green font-bold">[PAID]</span>
                  ) : (
                     <span className="text-terminal-red font-bold">[UNPAID]</span>
                  )}
                </td>
            </tr>
        );
    }).filter(Boolean);

    const unplannedTotal = actualsByCategory['Unplanned'] || 0;
    if (unplannedTotal > 0) {
        tableRows.push(
            <tr key="unplanned" className="h-6">
                <td className="px-2 align-middle text-left">Unplanned Spending</td>
                <td className="px-2 align-middle text-right text-terminal-gray">N/A</td>
                <td className="px-2 align-middle">
                    <CurrencyDisplay value={unplannedTotal} isPrivacyActive={isPrivacyActive} />
                </td>
                <td className="px-2 align-middle text-right text-terminal-gray">N/A</td>
                <td className="px-2 align-middle text-center"></td>
            </tr>
        );
    }
    
    return (
        <Card title="Monthly_Expenses">
            <div className="overflow-x-auto">
                <table className="w-full">
                    <thead>
                        <tr className="text-terminal-yellow h-6">
                            <th className="px-2 align-middle text-left font-normal">ITEM/DETAILS</th>
                            <th className="px-2 align-middle text-right font-normal">PROJECTED</th>
                            <th className="px-2 align-middle text-right font-normal">ACTUAL</th>
                            <th className="px-2 align-middle text-right font-normal">REMAINING</th>
                            <th className="px-2 align-middle text-center font-normal">STATUS</th>
                        </tr>
                        <tr><td colSpan={5} className="py-0"><div className="border-t-2 border-dashed border-terminal-gray"></div></td></tr>
                    </thead>
                    <tbody>
                       {tableRows}
                    </tbody>
                    <tfoot>
                        <tr><td colSpan={5} className="py-0"><div className="border-t-2 border-dashed border-terminal-gray"></div></td></tr>
                        <tr className="font-bold text-terminal-cyan h-6">
                           <td className="px-2 align-middle text-left">TOTALS</td>
                           <td className="px-2 align-middle">
                               <CurrencyDisplay value={totalProjected} isPrivacyActive={isPrivacyActive} />
                           </td>
                           <td className="px-2 align-middle">
                               <CurrencyDisplay value={totalActual} isPrivacyActive={isPrivacyActive} />
                           </td>
                           <td className="px-2 align-middle">
                               <CurrencyDisplay value={totalEffectiveRemaining} isPrivacyActive={isPrivacyActive} />
                           </td>
                           <td className="px-2 align-middle text-center">
                                {totalProjected > 0 ? `${((totalActual / totalProjected) * 100).toFixed(1)}%` : '0.0%'}
                           </td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        </Card>
    );
};

export default SpendingTable;