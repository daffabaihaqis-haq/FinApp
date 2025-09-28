import React from 'react';
import { FinancialProfile, DebtItem, ProjectedExpense } from '../types';
import * as financialModel from '../services/financialModel';
import Card from './Card';

interface SpendingTableProps {
    profile: FinancialProfile;
    viewMonth: string;
}

const formatCurrency = (value: number) => {
    const formatted = value.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
    return formatted.padStart(10, ' ');
};

const SpendingTable: React.FC<SpendingTableProps> = ({ profile, viewMonth }) => {
    const monthData = profile.monthly_data[viewMonth] || { actual_expenses: [], paid_statuses: {}, is_closed: false };
    const startingBalances = financialModel.projectBalancesToMonth(profile, viewMonth);

    const actualsByCategory = monthData.actual_expenses.reduce((acc, exp) => {
        acc[exp.category] = (acc[exp.category] || 0) + exp.amount;
        return acc;
    }, {} as Record<string, number>);
    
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

        return (
            <tr key={identifier} className={`${isPaidOverall ? 'text-terminal-gray' : 'text-terminal-light-gray'}`}>
                <td className="py-1 pr-4 text-left">{identifier} <span className="text-xs">{details}</span></td>
                <td className="py-1 px-2 text-right">${formatCurrency(projectedAmount)}</td>
                <td className="py-1 px-2 text-right">${formatCurrency(actualSpent)}</td>
                <td className={`py-1 px-2 text-right ${displayRemaining < 0 ? 'text-terminal-red' : 'text-terminal-green'}`}>{displayRemaining >= 0 ? ' ' : ''}${formatCurrency(displayRemaining)}</td>
                <td className="py-1 pl-4 text-center">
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
            <tr key="unplanned">
                <td className="py-1 pr-4 text-left">Unplanned Spending</td>
                <td className="py-1 px-2 text-right text-terminal-gray">N/A</td>
                <td className="py-1 px-2 text-right">${formatCurrency(unplannedTotal)}</td>
                <td className="py-1 px-2 text-right text-terminal-gray">N/A</td>
                <td className="py-1 pl-4 text-center"></td>
            </tr>
        );
    }
    
    return (
        <Card title="Expenses">
            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="text-terminal-yellow">
                            <th className="py-2 pr-4 text-left font-normal">ITEM/DETAILS</th>
                            <th className="py-2 px-2 text-right font-normal">PROJECTED</th>
                            <th className="py-2 px-2 text-right font-normal">ACTUAL</th>
                            <th className="py-2 px-2 text-right font-normal">REMAINING</th>
                            <th className="py-2 pl-4 text-center font-normal">STATUS</th>
                        </tr>
                        <tr><td colSpan={5} className="py-1"><div className="border-t-2 border-dashed border-terminal-gray"></div></td></tr>
                    </thead>
                    <tbody>
                       {tableRows}
                    </tbody>
                    <tfoot>
                        <tr><td colSpan={5} className="py-1"><div className="border-t-2 border-dashed border-terminal-gray"></div></td></tr>
                        <tr className="font-bold text-terminal-cyan">
                           <td className="py-2 pr-4 text-left">TOTALS</td>
                           <td className="py-2 px-2 text-right">${formatCurrency(totalProjected)}</td>
                           <td className="py-2 px-2 text-right">${formatCurrency(totalActual)}</td>
                           <td className="py-2 px-2 text-right">${formatCurrency(totalEffectiveRemaining)}</td>
                           <td className="py-2 pl-4 text-center">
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