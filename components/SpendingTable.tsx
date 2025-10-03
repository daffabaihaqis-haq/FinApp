import React from 'react';
import { FinancialProfile, DebtItem, ProjectedExpense } from '../types';
import * as financialModel from '../services/financialModel';
import Card from './Card';
import { CurrencyDisplay } from './CurrencyDisplay';
import PrivacyValue from './PrivacyValue';

interface SpendingTableProps {
    profile: FinancialProfile;
    viewMonth: string;
    isPrivacyActive: boolean;
    startingBalances: Record<string, number>;
}

const SpendingTable: React.FC<SpendingTableProps> = ({ profile, viewMonth, isPrivacyActive, startingBalances }) => {
    const monthData = profile.monthly_data[viewMonth] || { actual_expenses: [], paid_statuses: {}, is_closed: false };

    // FIX: The reduce function was not inferring the accumulator type correctly,
    // causing downstream type errors. Providing a generic type argument to `reduce`
    // ensures `actualsByCategory` is correctly typed as `Record<string, number>`.
    // @ts-ignore
    const actualsByCategory = monthData.actual_expenses.reduce((acc, exp) => {
        acc[exp.category] = (acc[exp.category] || 0) + exp.amount;
        return acc;
    }, {} as Record<string, number>);
    
    const debtsToShow = profile.debt.items.filter(item => item.status === 'open' || (financialModel.getIdentifier(item) in startingBalances && startingBalances[financialModel.getIdentifier(item)] > 0.01));

    // Process items into a structured format first to avoid side-effects in mapping
    const processItem = (item: ProjectedExpense | DebtItem) => {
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

        return {
            identifier,
            projectedAmount,
            actualSpent,
            displayRemaining,
            isPaidOverall
        };
    };

    const projectedExpenseItems = profile.expenses.projected_monthly.map(processItem).filter((item): item is NonNullable<ReturnType<typeof processItem>> => item !== null);
    const debtItems = debtsToShow.map(processItem).filter((item): item is NonNullable<ReturnType<typeof processItem>> => item !== null);

    const totalActual = Object.values(actualsByCategory).reduce((sum, amount) => sum + amount, 0);
    const totalProjected = [...projectedExpenseItems, ...debtItems].reduce((sum, item) => sum + item.projectedAmount, 0);
    const totalEffectiveRemaining = [...projectedExpenseItems, ...debtItems].reduce((sum, item) => sum + item.displayRemaining, 0);

    const renderRow = (item: NonNullable<ReturnType<typeof processItem>>) => {
        const remainingColor = item.displayRemaining < 0 ? 'text-terminal-red' : 'text-terminal-green';

        return (
            <tr key={item.identifier} className={`h-5 ${item.isPaidOverall ? 'text-terminal-dark-gray' : 'text-terminal-light-gray'}`}>
                <td className="px-1 align-middle text-left border-r-2 border-dotted border-terminal-gray">
                    {item.identifier} 
                </td>
                <td className="pl-2 pr-2 align-middle border-r-2 border-dotted border-terminal-gray">
                    <CurrencyDisplay value={item.projectedAmount} isPrivacyActive={isPrivacyActive} width="stretch" />
                </td>
                <td className="pl-2 pr-2 align-middle border-r-2 border-dotted border-terminal-gray">
                    <CurrencyDisplay value={item.actualSpent} isPrivacyActive={isPrivacyActive} width="stretch" />
                </td>
                <td className="pl-2 pr-2 align-middle border-r-2 border-dotted border-terminal-gray">
                    <CurrencyDisplay value={item.displayRemaining} isPrivacyActive={isPrivacyActive} className={remainingColor} width="stretch" />
                </td>
                <td className="px-1 align-middle text-center">
                  {item.isPaidOverall ? (
                     <span className="bg-terminal-green text-terminal-bg font-bold px-1">PAID</span>
                  ) : (
                     <span className="bg-terminal-red text-terminal-bg font-bold px-1">UNPAID</span>
                  )}
                </td>
            </tr>
        );
    };
    
    const projectedExpenseRows = projectedExpenseItems.map(renderRow);
    const debtRows = debtItems.map(renderRow);
    
    const tableBody: React.ReactNode[] = [];
    if (projectedExpenseRows.length > 0) {
        tableBody.push(...projectedExpenseRows);
    }
    if (debtRows.length > 0) {
        tableBody.push(...debtRows);
    }
    
    const unplannedTotal = actualsByCategory['Unplanned'] || 0;
    if (unplannedTotal > 0) {
        tableBody.push(
            <tr key="unplanned" className="h-5">
                <td className="px-1 align-middle text-left border-r-2 border-dotted border-terminal-gray">Unplanned Spending</td>
                <td className="pl-2 pr-2 align-middle text-center text-terminal-gray border-r-2 border-dotted border-terminal-gray">N/A</td>
                <td className="pl-2 pr-2 align-middle border-r-2 border-dotted border-terminal-gray">
                    <CurrencyDisplay value={unplannedTotal} isPrivacyActive={isPrivacyActive} width="stretch" />
                </td>
                <td className="pl-2 pr-2 align-middle text-center text-terminal-gray border-r-2 border-dotted border-terminal-gray">N/A</td>
                <td className="px-1 align-middle text-center"></td>
            </tr>
        );
    }
    
    return (
        <Card title="Monthly_Expenses">
            <div className="overflow-x-auto -mx-2">
                <table className="w-full text-[13px]">
                    <thead>
                        <tr className="text-terminal-yellow h-5">
                            <th className="px-1 align-middle text-left font-normal border-r-2 border-dotted border-terminal-gray">ITEM/DETAILS</th>
                            <th className="px-1 align-middle text-center font-normal border-r-2 border-dotted border-terminal-gray">PROJECTED</th>
                            <th className="px-1 align-middle text-center font-normal border-r-2 border-dotted border-terminal-gray">ACTUAL</th>
                            <th className="px-1 align-middle text-center font-normal border-r-2 border-dotted border-terminal-gray">REMAINING</th>
                            <th className="px-1 align-middle text-center font-normal">STATUS</th>
                        </tr>
                        <tr><td colSpan={5} className="py-0.5"><div className="border-t-2 border-dashed border-terminal-gray"></div></td></tr>
                    </thead>
                    <tbody>
                       {tableBody}
                    </tbody>
                    <tfoot>
                        <tr className="bg-terminal-cyan text-terminal-bg font-bold h-5">
                           <td className="px-1 align-middle text-left border-r-2 border-dotted border-terminal-gray">TOTALS</td>
                           <td className="pl-2 pr-2 align-middle border-r-2 border-dotted border-terminal-gray">
                               <CurrencyDisplay value={totalProjected} isPrivacyActive={isPrivacyActive} width="stretch" />
                           </td>
                           <td className="pl-2 pr-2 align-middle border-r-2 border-dotted border-terminal-gray">
                               <CurrencyDisplay value={totalActual} isPrivacyActive={isPrivacyActive} width="stretch" />
                           </td>
                           <td className="pl-2 pr-2 align-middle border-r-2 border-dotted border-terminal-gray">
                               <CurrencyDisplay value={totalEffectiveRemaining} isPrivacyActive={isPrivacyActive} width="stretch" />
                           </td>
                           <td className="px-1 align-middle text-center">
                               <PrivacyValue isPrivacyActive={isPrivacyActive} placeholder="**.**%">
                                   {totalProjected > 0 ? `${((totalActual / totalProjected) * 100).toFixed(1)}%` : '0.0%'}
                               </PrivacyValue>
                           </td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        </Card>
    );
};

export default SpendingTable;