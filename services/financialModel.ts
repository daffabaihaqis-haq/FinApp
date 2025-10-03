
import { FinancialProfile, NetWorthSummary, NetWorthCategory, NetWorthItem, DebtItem, Payable, SavingsAccount, RetirementAccount, Stock, CryptoAsset, CertificateOfDeposit, TBill, CreditCard, StudentLoan, PersonalLoan, Mortgage, AutoLoan, MonthlyData, InvestmentItem, CashflowSummary, ProjectedExpense, IncomeSource } from '../types';
import { addMonths, format, getMonth } from 'date-fns';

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

function getAdjustedProfileForActiveView(profile: FinancialProfile, viewMonth: string): FinancialProfile {
    const displayProfile = JSON.parse(JSON.stringify(profile));

    // --- Rewind debt balances to the START of viewMonth ---
    const startingBalances = projectBalancesToMonth(profile, viewMonth);
    displayProfile.debt.items.forEach((item: DebtItem) => {
        const identifier = getIdentifier(item);
        if (identifier in startingBalances) {
            setBalance(item, startingBalances[identifier]);
        }
    });

    // --- Rewind cash balance to the START of viewMonth ---
    let cashAtStartOfMonth = profile.cash.on_hand;
    const totalMonthlyIncome = profile.income.monthly_sources.reduce((sum, s) => sum + s.amount, 0);
    const monthsToRewind = Object.keys(profile.monthly_data)
        .filter(m => m >= viewMonth)
        .sort()
        .reverse();
    
    for (const monthKey of monthsToRewind) {
        const monthData = profile.monthly_data[monthKey];
        if (monthData) {
            const totalSpending = monthData.actual_expenses.reduce((sum, e) => sum + e.amount, 0);
            cashAtStartOfMonth = cashAtStartOfMonth - totalMonthlyIncome + totalSpending;
        }
    }
    
    // By default, the profile's cash is the start-of-month balance
    displayProfile.cash.on_hand = cashAtStartOfMonth;

    // --- Apply viewMonth's transactions to get the END of month state ---
    const monthToViewData = profile.monthly_data[viewMonth];
    if (monthToViewData) {
        const paymentsByCategory: Record<string, number> = {};
        monthToViewData.actual_expenses.forEach(trans => {
            paymentsByCategory[trans.category] = (paymentsByCategory[trans.category] || 0) + trans.amount;
        });

        // Adjust debt balances based on payments this month
        displayProfile.debt.items.forEach((item: DebtItem) => {
            const payment = paymentsByCategory[getIdentifier(item)] || 0;
            if (payment > 0) {
                const currentBalance = getBalance(item); // This is the starting balance
                setBalance(item, currentBalance - payment);
            }
        });

        // Adjust cash balance based on income/spending this month
        const totalSpendingThisMonth = monthToViewData.actual_expenses.reduce((sum, e) => sum + e.amount, 0);
        displayProfile.cash.on_hand = cashAtStartOfMonth + totalMonthlyIncome - totalSpendingThisMonth;
    }

    return displayProfile;
}

export function getProfileForMonthView(profile: FinancialProfile, viewMonth: string): FinancialProfile {
    const monthSnapshot = profile.monthly_data[viewMonth];
    if (monthSnapshot?.is_closed) {
        // VIEW mode for closed month: Reconstruct profile state from snapshot
        const displayProfile = JSON.parse(JSON.stringify(profile));
        displayProfile.cash.on_hand = monthSnapshot.ending_cash_on_hand || 0;
        
        const allItems: (DebtItem | InvestmentItem)[] = [
            ...displayProfile.debt.items,
            ...displayProfile.investments.items
        ];

        allItems.forEach(item => {
            const id = getIdentifier(item);
            if (monthSnapshot.ending_balances && id in monthSnapshot.ending_balances) {
                const balance = monthSnapshot.ending_balances[id];
                if ('balance' in item) item.balance = balance; // RevolvingDebt, SavingsAccount
                else if ('principal_balance' in item) item.principal_balance = balance; // InstallmentLoan
                else if (item.investment_type === 'stock' || item.investment_type === 'retirement') item.value = balance;
                else if (item.investment_type === 'crypto') {
                    // Stored balance is the total value. We back-calculate an effective price for display.
                    item.last_price = item.quantity > 0 ? balance / item.quantity : 0;
                }
                else if (item.investment_type === 'cd') item.principal = balance;
                else if (item.investment_type === 'tbill') item.purchase_price = balance;
            }
        });
        return displayProfile;
    } else {
        // ACTIVE mode for open month: use original rewind logic
        return getAdjustedProfileForActiveView(profile, viewMonth);
    }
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

function processNetWorthCategory(items: any[], valueAccessor: (item: any) => number, nameAccessor: (item: any) => string, interestRateAccessor?: (item: any) => number | undefined): [number, NetWorthItem[]] {
    const subItems: NetWorthItem[] = [];
    let totalValue = 0;
    for (const i of items) {
        const value = valueAccessor(i);
        const isCrypto = i.investment_type === 'crypto';
        const isCryptoPriceMissing = isCrypto && (i as CryptoAsset).last_price === 0 && (i as CryptoAsset).quantity > 0;

        // Condition to include item in the list
        if (value > 0 || (isCrypto && (i as CryptoAsset).quantity > 0)) {
            totalValue += value;
            const newItem: NetWorthItem = {
                name: nameAccessor(i), 
                value: value,
                isDataMissing: isCryptoPriceMissing,
            };

            if (interestRateAccessor) {
                const rate = interestRateAccessor(i);
                if (rate != null) {
                    newItem.interest_rate = rate;
                }
            }
            subItems.push(newItem);
        }
    }
    return [totalValue, subItems];
}

export function getNetWorthSummaryForMonth(profile: FinancialProfile, viewMonth: string): NetWorthSummary {
    const adjustedProfile = getProfileForMonthView(profile, viewMonth);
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
            if (totalValue > 0 || name === "Cash" || (name === "Brokerage" && subItems.some(si => si.isDataMissing))) {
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
            const [totalValue, subItems] = processNetWorthCategory(
                itemsToShow, 
                i => getBalance(i), 
                nameAcc, 
                i => 'interest_rate' in i ? i.interest_rate : undefined
            );
            if (subItems.length > 0) {
                liabilityCategories.push({ name, value: totalValue, sub_items: subItems });
            }
        }
    }
    
    return { total_assets: totalAssets, total_liabilities: totalLiabilities, net_worth: netWorth, asset_categories: assetCategories, liability_categories: liabilityCategories };
}

// FIX: Added missing function `checkAndCloseDebts`
export function checkAndCloseDebts(profile: FinancialProfile): FinancialProfile {
    const newProfile = JSON.parse(JSON.stringify(profile));
    newProfile.debt.items.forEach((item: DebtItem) => {
        if (getBalance(item) < DEBT_BALANCE_THRESHOLD) {
            item.status = 'closed';
        }
    });
    return newProfile;
}

// FIX: Added missing function `runDebtSimulation`
export function runDebtSimulation(profile: FinancialProfile, years: number, startMonth: string): number[] {
    let simProfile = JSON.parse(JSON.stringify(getProfileForMonthView(profile, startMonth)));
    simProfile.settings = profile.settings; // Ensure current settings are used.
    const projection: number[] = [];
    const totalMonths = years * 12;
    const startDate = new Date(`${startMonth}-02`);

    for (let i = 0; i < totalMonths; i++) {
        const currentDate = addMonths(startDate, i);

        // --- Apply interest to debts ---
        simProfile.debt.items.forEach((debt: DebtItem) => {
            if (debt.status === 'open' && 'interest_rate' in debt) {
                const balance = getBalance(debt);
                const monthlyRate = debt.interest_rate / 100 / 12;
                setBalance(debt, balance * (1 + monthlyRate));
            }
        });
        
        // --- Calculate income ---
        let monthlyIncome = simProfile.income.monthly_sources.reduce((sum: number, s: IncomeSource) => sum + s.amount, 0);

        // --- Adjust income for pre-tax contributions ---
        simProfile.investments.items.forEach((inv: InvestmentItem) => {
            if (inv.investment_type === 'retirement' && (inv as RetirementAccount).monthly_contribution > 0 && (inv as RetirementAccount).deducted_from_income) {
                monthlyIncome -= (inv as RetirementAccount).monthly_contribution;
            }
        });

        // --- Calculate baseline expenses ---
        const projectedExpenses = simProfile.expenses.projected_monthly.reduce((sum: number, e: ProjectedExpense) => sum + e.amount, 0);
        
        // --- Minimum Debt Payments ---
        let openDebts = simProfile.debt.items.filter((d: DebtItem) => d.status === 'open' && getBalance(d) > DEBT_BALANCE_THRESHOLD);
        let totalMinimumDebtPayments = 0;
        openDebts.forEach((debt: DebtItem) => {
            const payment = getProjectedPayment(debt);
            const balance = getBalance(debt);
            const actualPayment = Math.min(payment, balance);
            setBalance(debt, balance - actualPayment);
            totalMinimumDebtPayments += actualPayment;
        });

        // --- Strategic Allocation ---
        let surplus = 0;
        let extraPayment = simProfile.settings.extra_debt_payment;
        let makeInvestmentContributions = true;
        
        if (simProfile.settings.use_surplus_for_debt) {
            // AGGRESSIVE DEBT PAYDOWN: Apply all net cashflow to debt.
            makeInvestmentContributions = false;
            const netCashflow = monthlyIncome - projectedExpenses - totalMinimumDebtPayments;
            if (netCashflow > 0) {
                extraPayment += netCashflow;
            } else {
                // If expenses are higher than income, we generate a negative surplus (add to cash).
                surplus = netCashflow;
            }
        } else {
            // BALANCED GROWTH: Make scheduled contributions, then apply extra payment.
            makeInvestmentContributions = true;
            const totalPostTaxContributions = simProfile.investments.items.reduce((sum: number, inv: InvestmentItem) => {
                if ('monthly_contribution' in inv && inv.monthly_contribution > 0 && !(inv.investment_type === 'retirement' && inv.deducted_from_income)) {
                    return sum + inv.monthly_contribution;
                }
                return sum;
            }, 0);
            
            const cashAfterOutflows = monthlyIncome - projectedExpenses - totalMinimumDebtPayments - totalPostTaxContributions;
            surplus = cashAfterOutflows - extraPayment;
        }

        // --- Apply Extra Debt Payments ---
        if (extraPayment > 0) {
            // Re-filter to apply extra payments to debts that just received minimums
            let debtsForExtraPayment = simProfile.debt.items.filter((d: DebtItem) => d.status === 'open' && getBalance(d) > DEBT_BALANCE_THRESHOLD);

            if (simProfile.settings.debt_strategy === 'avalanche') {
                debtsForExtraPayment.sort((a: any, b: any) => (b.interest_rate || 0) - (a.interest_rate || 0));
            } else if (simProfile.settings.debt_strategy === 'snowball') {
                debtsForExtraPayment.sort((a: DebtItem, b: DebtItem) => getBalance(a) - getBalance(b));
            }
            
            for (const debt of debtsForExtraPayment) {
                if (extraPayment <= 0) break;
                const balance = getBalance(debt);
                const payment = Math.min(extraPayment, balance);
                setBalance(debt, balance - payment);
                extraPayment -= payment;
            }
        }
        
        simProfile.debt.items.forEach((debt: DebtItem) => {
             if (getBalance(debt) < DEBT_BALANCE_THRESHOLD) {
                debt.status = 'closed';
            }
        });

        // --- Grow investments ---
        const monthlyGrowthRate = (simProfile.settings.annual_investment_growth_rate / 100) / 12;
        simProfile.investments.items.forEach((inv: InvestmentItem) => {
            if (inv.investment_type === 'stock' || inv.investment_type === 'retirement') {
                (inv as Stock | RetirementAccount).value *= (1 + monthlyGrowthRate);
                if (inv.investment_type === 'retirement') {
                    if (makeInvestmentContributions) {
                        (inv as RetirementAccount).value += (inv as RetirementAccount).monthly_contribution;
                    }
                    (inv as RetirementAccount).value += (inv as RetirementAccount).employer_contribution;
                }
            } else if (inv.investment_type === 'savings') {
                const monthlyApy = (inv as SavingsAccount).apy / 100 / 12;
                (inv as SavingsAccount).balance *= (1 + monthlyApy);
                if (makeInvestmentContributions) {
                    (inv as SavingsAccount).balance += (inv as SavingsAccount).monthly_contribution;
                }
            }
        });
        
        // --- Adjust cash ---
        simProfile.cash.on_hand += surplus;
        // If extra payment wasn't fully used (all debts paid off), add it back to cash.
        if (extraPayment > 0) {
            simProfile.cash.on_hand += extraPayment;
        }

        // --- Record net worth ---
        const { netWorth } = calculateCurrentNetWorth(simProfile);
        projection.push(netWorth);
        
        // --- Annual salary increase ---
        if (getMonth(currentDate) === 0 && i > 0) { // Apply on January after first year
             simProfile.income.monthly_sources.forEach((s: IncomeSource) => {
                s.amount *= (1 + simProfile.settings.annual_salary_increase_rate / 100);
            });
        }
    }

    return projection;
}

// FIX: Added missing function `closeMonth`
export function closeMonth(profile: FinancialProfile, monthToClose: string): { newProfile: FinancialProfile, nextMonth: string } {
    let newProfile = JSON.parse(JSON.stringify(profile));

    // Get the profile state as of the END of the month being closed.
    const endOfMonthProfile = getProfileForMonthView(newProfile, monthToClose);

    const monthData = newProfile.monthly_data[monthToClose] || {
        actual_expenses: [],
        paid_statuses: {},
        is_closed: false
    };

    // --- Create the snapshot ---
    const ending_balances: Record<string, number> = {};
    const allItems: (DebtItem | InvestmentItem)[] = [
        ...endOfMonthProfile.debt.items,
        ...endOfMonthProfile.investments.items
    ];
    allItems.forEach(item => {
        const id = getIdentifier(item);
        if ('balance' in item) ending_balances[id] = item.balance;
        else if ('principal_balance' in item) ending_balances[id] = item.principal_balance;
        else if (item.investment_type === 'stock' || item.investment_type === 'retirement') ending_balances[id] = item.value;
        else if (item.investment_type === 'crypto') ending_balances[id] = item.quantity * item.last_price;
        else if (item.investment_type === 'cd') ending_balances[id] = item.principal;
        else if (item.investment_type === 'tbill') ending_balances[id] = item.purchase_price;
    });

    monthData.ending_balances = ending_balances;
    monthData.ending_cash_on_hand = endOfMonthProfile.cash.on_hand;
    monthData.is_closed = true;

    newProfile.monthly_data[monthToClose] = monthData;
    
    // --- Update the master profile state to reflect the end of the closed month ---
    newProfile.cash.on_hand = endOfMonthProfile.cash.on_hand;
    newProfile.debt.items = endOfMonthProfile.debt.items;
    
    // Check for and close any newly paid-off debts
    newProfile = checkAndCloseDebts(newProfile);

    // --- Prepare the next month ---
    const nextMonthDate = addMonths(new Date(`${monthToClose}-02`), 1);
    const nextMonth = format(nextMonthDate, 'yyyy-MM');
    if (!newProfile.monthly_data[nextMonth]) {
        newProfile.monthly_data[nextMonth] = {
            actual_expenses: [],
            paid_statuses: {},
            is_closed: false
        };
    }

    return { newProfile, nextMonth };
}

// FIX: Corrected incomplete function and added missing return statement.
export function getMonthlyCashflowSummary(profile: FinancialProfile, viewMonth: string): CashflowSummary {
    const totalIncome = profile.income.monthly_sources.reduce((sum, item) => sum + item.amount, 0);
    const income_breakdown = profile.income.monthly_sources;
    
    const monthData = profile.monthly_data[viewMonth] || { actual_expenses: [], paid_statuses: {}, is_closed: false };
    const startingBalances = projectBalancesToMonth(profile, viewMonth);

    const actualsByCategory: Record<string, number> = {};
    for (const expense of monthData.actual_expenses) {
        actualsByCategory[expense.category] = (actualsByCategory[expense.category] || 0) + expense.amount;
    }

    const debtsForCashflow = profile.debt.items.filter(item => {
        const id = getIdentifier(item);
        const startBal = startingBalances[id] || 0;
        return item.status === 'open' || startBal > DEBT_BALANCE_THRESHOLD || (actualsByCategory[id] || 0) > 0;
    });
    
    const expense_breakdown = {
        projected: [] as { name: string; amount: number }[],
        loans: [] as { name: string; amount: number }[],
        unplanned: actualsByCategory["Unplanned"] || 0
    };

    let effectiveProjectedExpenses = 0;

    // Projected expenses
    for(const item of profile.expenses.projected_monthly) {
        const identifier = getIdentifier(item);
        const actualSpent = actualsByCategory[identifier] || 0;
        const amount = actualSpent > 0 ? actualSpent : item.amount;
        if(amount > 0) {
            expense_breakdown.projected.push({ name: identifier, amount });
            effectiveProjectedExpenses += amount;
        }
    }

    // Debt payments
    for (const item of debtsForCashflow) {
        const identifier = getIdentifier(item);
        const actualSpent = actualsByCategory[identifier] || 0;
        
        if (actualSpent > 0) {
            expense_breakdown.loans.push({ name: identifier, amount: actualSpent });
            effectiveProjectedExpenses += actualSpent;
        } else if (item.status === 'open') {
            const startBal = startingBalances[identifier] || 0;
            const projectedPayment = getProjectedPayment(item);
            const payment = Math.min(projectedPayment, Math.max(0, startBal));
            if (payment > 0) {
                expense_breakdown.loans.push({ name: identifier, amount: payment });
                effectiveProjectedExpenses += payment;
            }
        }
    }
    
    effectiveProjectedExpenses += expense_breakdown.unplanned;
    const netCashFlow = totalIncome - effectiveProjectedExpenses;

    return {
        total_income: totalIncome,
        effective_projected_expenses: effectiveProjectedExpenses,
        net_cash_flow: netCashFlow,
        income_breakdown: income_breakdown,
        expense_breakdown: expense_breakdown,
    };
}