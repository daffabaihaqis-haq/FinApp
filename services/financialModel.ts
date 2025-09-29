import { FinancialProfile, NetWorthSummary, NetWorthCategory, NetWorthItem, DebtItem, Payable, SavingsAccount, RetirementAccount, Stock, CryptoAsset, CertificateOfDeposit, TBill, CreditCard, StudentLoan, PersonalLoan, Mortgage, AutoLoan } from '../types';
import { addMonths, format } from 'date-fns';

const DEBT_BALANCE_THRESHOLD = 0.01;

// FIX: Export `getIdentifier` for use in other components.
export function getIdentifier(item: any): string {
    return item.card || item.provider || item.name || item.item || item.source;
}

function getBalance(item: DebtItem): number {
    return 'principal_balance' in item ? item.principal_balance : item.balance;
}

function setBalance(item: DebtItem, newBalance: number): void {
    if ('principal_balance' in item) {
        item.principal_balance = newBalance;
    } else {
        item.balance = newBalance;
    }
}

// FIX: Export `getProjectedPayment` for use in other components.
export function getProjectedPayment(item: any): number {
    return item.monthly_payment || item.minimum_payment || item.amount || 0;
}

export function projectBalancesToMonth(profile: FinancialProfile, targetMonth: string): Record<string, number> {
    let runningBalances: Record<string, number> = {};
    profile.debt.items.forEach(item => {
        runningBalances[getIdentifier(item)] = getBalance(item);
    });

    const monthsToRewind = Object.keys(profile.monthly_data)
        .filter(m => m >= targetMonth)
        .sort()
        .reverse();

    for (const monthKey of monthsToRewind) {
        const monthData = profile.monthly_data[monthKey];
        if (monthData) {
            for (const expense of monthData.actual_expenses) {
                if (expense.category in runningBalances) {
                    runningBalances[expense.category] += expense.amount;
                }
            }
        }
    }
    return runningBalances;
}

export function getAdjustedProfileForView(profile: FinancialProfile, viewMonth: string): FinancialProfile {
    const displayProfile = JSON.parse(JSON.stringify(profile));
    const monthToViewData = profile.monthly_data[viewMonth];

    if (monthToViewData) {
        const startingBalances = projectBalancesToMonth(profile, viewMonth);
        displayProfile.debt.items.forEach((item: DebtItem) => {
            const identifier = getIdentifier(item);
            if (identifier in startingBalances) {
                setBalance(item, startingBalances[identifier]);
            }
        });

        const paymentsByCategory: Record<string, number> = {};
        for (const trans of monthToViewData.actual_expenses) {
            paymentsByCategory[trans.category] = (paymentsByCategory[trans.category] || 0) + trans.amount;
        }

        displayProfile.debt.items.forEach((item: DebtItem) => {
            const payment = paymentsByCategory[getIdentifier(item)] || 0;
            if (payment > 0) {
                setBalance(item, getBalance(item) - payment);
            }
        });
    }
    return displayProfile;
}

function calculateCurrentNetWorth(dataSource: FinancialProfile) {
    const openDebts = dataSource.debt.items.filter(d => d.status === 'open');
    
    const investments = dataSource.investments.items;
    
    const assets = {
        'Cash': dataSource.cash.on_hand,
        'Savings': investments.filter((i): i is SavingsAccount => i.investment_type === 'savings').reduce((sum, i) => sum + i.balance, 0),
        'Real Estate & Vehicles': openDebts.filter((i): i is Mortgage => i.debt_type === 'mortgage').reduce((sum, i) => sum + i.property_value, 0) + openDebts.filter((i): i is AutoLoan => i.debt_type === 'auto_loan').reduce((sum, i) => sum + i.vehicle_value, 0),
        'Other Valuable Assets': dataSource.physical_assets.reduce((sum, p) => sum + p.value, 0),
        'Investments': investments.filter((i): i is Stock | RetirementAccount => i.investment_type === 'stock' || i.investment_type === 'retirement').reduce((sum, i) => sum + i.value, 0) +
                     investments.filter((i): i is CryptoAsset => i.investment_type === 'crypto').reduce((sum, c) => sum + (c.quantity * c.last_price), 0) +
                     investments.filter((i): i is CertificateOfDeposit => i.investment_type === 'cd').reduce((sum, i) => sum + i.principal, 0) +
                     investments.filter((i): i is TBill => i.investment_type === 'tbill').reduce((sum, i) => sum + i.purchase_price, 0)
    };
    
    const liabilities = {
        'Mortgage & Auto Loans': openDebts.filter((i): i is Mortgage | AutoLoan => i.debt_type === 'mortgage' || i.debt_type === 'auto_loan').reduce((sum, i) => sum + getBalance(i), 0),
        'Credit Cards & Other': openDebts.filter((i): i is CreditCard | StudentLoan | PersonalLoan => ['credit_card', 'student_loan', 'personal_loan'].includes(i.debt_type)).reduce((sum, i) => sum + getBalance(i), 0)
    };

    const totalAssets = Object.values(assets).reduce((sum, val) => sum + val, 0);
    const totalLiabilities = Object.values(liabilities).reduce((sum, val) => sum + val, 0);
    const netWorth = totalAssets - totalLiabilities;
    
    return { assets, liabilities, netWorth, totalAssets, totalLiabilities };
}

function processNetWorthCategory(items: any[], valueAccessor: (item: any) => number, nameAccessor: (item: any) => string): [number, NetWorthItem[]] {
    const subItems: NetWorthItem[] = [];
    let totalValue = 0;
    for (const i of items) {
        const value = valueAccessor(i);
        if (value > 0) {
            totalValue += value;
            subItems.push({ name: nameAccessor(i), value: value });
        }
    }
    return [totalValue, subItems];
}

export function getNetWorthSummaryForMonth(profile: FinancialProfile, viewMonth: string): NetWorthSummary {
    const adjustedProfile = getAdjustedProfileForView(profile, viewMonth);
    const { netWorth, totalAssets, totalLiabilities } = calculateCurrentNetWorth(adjustedProfile);
    const startingBalances = projectBalancesToMonth(profile, viewMonth);

    const assetCategories: NetWorthCategory[] = [];
    const liabilityCategories: NetWorthCategory[] = [];

    const openDebtsWithProperty = adjustedProfile.debt.items.filter(
        (i): i is Mortgage | AutoLoan => 
        (i.debt_type === 'mortgage' || i.debt_type === 'auto_loan') && 
        i.status === 'open' &&
        (((i as Mortgage).property_value > 0) || ((i as AutoLoan).vehicle_value > 0))
    );
    
    const assetConfigs: [string, any[], (i: any) => number, (i: any) => string][] = [
        ["Cash", [adjustedProfile.cash], i => i.on_hand, () => "Cash on Hand"],
        ["Savings Accounts", adjustedProfile.investments.items.filter(i => i.investment_type === 'savings'), i => (i as SavingsAccount).balance, i => i.name],
        ["Retirement", adjustedProfile.investments.items.filter(i => i.investment_type === 'retirement'), i => (i as RetirementAccount).value, i => i.name],
        ["Brokerage", adjustedProfile.investments.items.filter(i => ['stock', 'crypto'].includes(i.investment_type)), i => i.investment_type === 'stock' ? (i as Stock).value : (i as CryptoAsset).quantity * (i as CryptoAsset).last_price, i => i.name],
        ["CDs & T-Bills", adjustedProfile.investments.items.filter(i => ['cd', 'tbill'].includes(i.investment_type)), i => i.investment_type === 'cd' ? (i as CertificateOfDeposit).principal : (i as TBill).purchase_price, i => i.name],
        ["Physical Assets", adjustedProfile.physical_assets, i => i.value, i => i.name],
        ["Real Estate & Vehicles", openDebtsWithProperty, i => (i.debt_type === 'mortgage' ? (i as Mortgage).property_value : (i as AutoLoan).vehicle_value), i => i.name],
    ];
    
    for (const [name, items, valAcc, nameAcc] of assetConfigs) {
        if (items.length > 0) {
            const [totalValue, subItems] = processNetWorthCategory(items, valAcc, nameAcc);
            if (totalValue > 0 || name === "Cash") {
                assetCategories.push({ name, value: totalValue, sub_items: subItems });
            }
        }
    }

    // FIX: Add explicit type annotation to liabilityConfigs to fix type inference issues.
    const liabilityConfigs: [string, DebtItem[], (item: any) => string][] = [
        ["Credit Cards", adjustedProfile.debt.items.filter((i): i is CreditCard => i.debt_type === 'credit_card'), (i: CreditCard) => i.card],
        ["Student & Personal Loans", adjustedProfile.debt.items.filter((i): i is StudentLoan | PersonalLoan => ['student_loan', 'personal_loan'].includes(i.debt_type)), (i: StudentLoan | PersonalLoan) => 'provider' in i ? i.provider : i.name],
        ["Mortgage & Auto Loans", adjustedProfile.debt.items.filter((i): i is Mortgage | AutoLoan => ['mortgage', 'auto_loan'].includes(i.debt_type)), (i: Mortgage | AutoLoan) => i.name],
    ];

    for (const [name, items, nameAcc] of liabilityConfigs) {
        const itemsToShow = items.filter(i => i.status === 'open' || (startingBalances[getIdentifier(i)] || 0) > DEBT_BALANCE_THRESHOLD);
        if (itemsToShow.length > 0) {
            const [totalValue, subItems] = processNetWorthCategory(itemsToShow, i => getBalance(i), nameAcc);
            if (subItems.length > 0) {
                liabilityCategories.push({ name, value: totalValue, sub_items: subItems });
            }
        }
    }
    
    return { total_assets: totalAssets, total_liabilities: totalLiabilities, net_worth: netWorth, asset_categories: assetCategories, liability_categories: liabilityCategories };
}

export function getMonthlyCashflowSummary(profile: FinancialProfile, viewMonth: string) {
    const totalIncome = profile.income.monthly_sources.reduce((sum, item) => sum + item.amount, 0);
    const monthData = profile.monthly_data[viewMonth] || { actual_expenses: [], paid_statuses: {}, is_closed: false };
    const startingBalances = projectBalancesToMonth(profile, viewMonth);

    const actualsByCategory: Record<string, number> = {};
    for (const expense of monthData.actual_expenses) {
        actualsByCategory[expense.category] = (actualsByCategory[expense.category] || 0) + expense.amount;
    }

    let totalMonthlyOutlay = actualsByCategory["Unplanned"] || 0;
    const allPayableItems: any[] = [...profile.expenses.projected_monthly, ...profile.debt.items];
    
    for (const item of allPayableItems) {
        const identifier = getIdentifier(item);
        const projectedAmount = getProjectedPayment(item);
        const isPaidManually = monthData.paid_statuses[identifier] || false;
        const isPaidBySpending = (projectedAmount - (actualsByCategory[identifier] || 0)) <= DEBT_BALANCE_THRESHOLD && projectedAmount > 0;

        if (isPaidManually || isPaidBySpending) {
            totalMonthlyOutlay += actualsByCategory[identifier] || 0;
        } else {
            let payment = getProjectedPayment(item);
            if ('debt_type' in item) { // It's a DebtItem
                payment = Math.min(payment, Math.max(0, startingBalances[identifier] || 0));
            }
            totalMonthlyOutlay += payment;
        }
    }

    return { total_income: totalIncome, effective_projected_expenses: totalMonthlyOutlay, net_cash_flow: totalIncome - totalMonthlyOutlay };
}

export function checkAndCloseDebts(profile: FinancialProfile): FinancialProfile {
    const newProfile = JSON.parse(JSON.stringify(profile));
    newProfile.debt.items.forEach((debtItem: DebtItem) => {
        if (debtItem.status === 'open' && getBalance(debtItem) <= DEBT_BALANCE_THRESHOLD) {
            debtItem.status = 'closed';
        }
    });
    return newProfile;
}

export function runDebtSimulation(dataSource: FinancialProfile, yearsToProject = 5, viewMonth: string): number[] {
    const simProfile = getAdjustedProfileForView(dataSource, viewMonth);
    const { settings } = simProfile;

    let simInvestmentValue = simProfile.investments.items.filter(i => ['stock', 'retirement', 'crypto'].includes(i.investment_type))
        .reduce((sum, i) => sum + (i.investment_type === 'crypto' ? (i as CryptoAsset).quantity * (i as CryptoAsset).last_price : (i as any).value), 0);
    
    let simSavingsBalances: Record<string, number> = {};
    simProfile.investments.items.filter((i): i is SavingsAccount => i.investment_type === 'savings').forEach(i => simSavingsBalances[i.name] = i.balance);

    const fixedAssetValue = simProfile.investments.items.filter(i => ['cd', 'tbill'].includes(i.investment_type))
      .reduce((sum, i) => sum + (i.investment_type === 'cd' ? (i as CertificateOfDeposit).principal : (i as TBill).purchase_price), 0)
      + simProfile.physical_assets.reduce((sum, p) => sum + p.value, 0)
      + simProfile.debt.items
        .filter((i): i is Mortgage | AutoLoan => (i.debt_type === 'mortgage' || i.debt_type === 'auto_loan') && i.status === 'open')
        .reduce((sum, i) => sum + (i.debt_type === 'mortgage' ? i.property_value : i.vehicle_value), 0);

    let simCashOnHand = simProfile.cash.on_hand;
    let openDebts = simProfile.debt.items.filter(d => d.status === 'open');
    let currentBalances: Record<string, number> = {};
    openDebts.forEach(d => currentBalances[getIdentifier(d)] = getBalance(d));

    const totalIncome = simProfile.income.monthly_sources.reduce((sum, s) => sum + s.amount, 0);
    const nonDebtExpenses = simProfile.expenses.projected_monthly.reduce((sum, e) => sum + e.amount, 0);

    const monthlyNetWorthProjection: number[] = [];
    let freedUpCashflow = 0.0;

    for (let monthNum = 0; monthNum < yearsToProject * 12; monthNum++) {
        const monthlyInvGrowth = (1 + settings.annual_investment_growth_rate / 100)**(1/12);
        simInvestmentValue *= monthlyInvGrowth;

        for (const acc of simProfile.investments.items.filter((i): i is SavingsAccount => i.investment_type === 'savings')) {
            const monthlyApyGrowth = (1 + acc.apy / 100)**(1/12);
            simSavingsBalances[acc.name] *= monthlyApyGrowth;
        }

        let netCashFlow = totalIncome - nonDebtExpenses + freedUpCashflow;

        for (const i of simProfile.investments.items) {
            if (i.investment_type === 'savings' && (i as SavingsAccount).monthly_contribution > 0) {
                simSavingsBalances[i.name] += (i as SavingsAccount).monthly_contribution;
                netCashFlow -= (i as SavingsAccount).monthly_contribution;
            } else if (i.investment_type === 'retirement' && (i as RetirementAccount).monthly_contribution > 0) {
                const retirementAccount = i as RetirementAccount;
                simInvestmentValue += retirementAccount.monthly_contribution + retirementAccount.employer_contribution;
                if (!retirementAccount.deducted_from_income) {
                    netCashFlow -= retirementAccount.monthly_contribution;
                }
            }
        }

        const activeDebtsThisMonth = openDebts.filter(d => currentBalances[getIdentifier(d)] > DEBT_BALANCE_THRESHOLD);
        
        for (const debt of activeDebtsThisMonth) {
            const monthlyRate = (debt as any).interest_rate / 100 / 12;
            const interestAccrued = currentBalances[getIdentifier(debt)] * monthlyRate;
            currentBalances[getIdentifier(debt)] += interestAccrued;
        }

        const minPaymentsTotal = activeDebtsThisMonth.reduce((sum, d) => sum + getProjectedPayment(d), 0);
        let extraPayment = settings.extra_debt_payment;
        if (settings.use_surplus_for_debt && settings.debt_strategy !== 'none') {
            extraPayment = Math.max(0, totalIncome - nonDebtExpenses - minPaymentsTotal);
        }

        let totalPaymentBudget = minPaymentsTotal + extraPayment;
        netCashFlow -= totalPaymentBudget;
        let paymentRemaining = totalPaymentBudget;

        for (const debt of activeDebtsThisMonth) {
            const paymentToMake = Math.min(getProjectedPayment(debt), currentBalances[getIdentifier(debt)], paymentRemaining);
            currentBalances[getIdentifier(debt)] -= paymentToMake;
            paymentRemaining -= paymentToMake;
        }

        if (paymentRemaining > 0 && settings.debt_strategy !== 'none') {
            let debtsForExtra = activeDebtsThisMonth.filter(d => currentBalances[getIdentifier(d)] > DEBT_BALANCE_THRESHOLD);
            if (settings.debt_strategy === 'avalanche') {
                debtsForExtra.sort((a, b) => (b as any).interest_rate - (a as any).interest_rate);
            } else if (settings.debt_strategy === 'snowball') {
                debtsForExtra.sort((a, b) => currentBalances[getIdentifier(a)] - currentBalances[getIdentifier(b)]);
            }

            for (const debt of debtsForExtra) {
                if (paymentRemaining <= 0) break;
                const paymentToMake = Math.min(paymentRemaining, currentBalances[getIdentifier(debt)]);
                currentBalances[getIdentifier(debt)] -= paymentToMake;
                paymentRemaining -= paymentToMake;
            }
        }

        simCashOnHand += netCashFlow;

        const paidOffThisMonth: DebtItem[] = [];
        for (const debt of activeDebtsThisMonth) {
            if (currentBalances[getIdentifier(debt)] <= DEBT_BALANCE_THRESHOLD) {
                freedUpCashflow += getProjectedPayment(debt);
                currentBalances[getIdentifier(debt)] = 0;
                paidOffThisMonth.push(debt);
            }
        }
        openDebts = openDebts.filter(d => !paidOffThisMonth.find(paid => getIdentifier(paid) === getIdentifier(d)));

        const currentTotalAssets = simInvestmentValue + Object.values(simSavingsBalances).reduce((a,b)=>a+b,0) + simCashOnHand + fixedAssetValue;
        const totalLiabilities = Object.values(currentBalances).reduce((a,b)=>a+b,0);
        monthlyNetWorthProjection.push(currentTotalAssets - totalLiabilities);
    }
    return monthlyNetWorthProjection;
}