export interface Identifiable {
    id: string;
}

export interface Payable {
    paid?: boolean;
}

export interface NamedItem {
    name: string;
}

export interface ActualExpense extends Identifiable {
    item: string;
    amount: number;
    category: string;
    date: string; // Using string for date in YYYY-MM-DD format
}

export interface MonthlyData {
    actual_expenses: ActualExpense[];
    paid_statuses: Record<string, boolean>;
    is_closed: boolean;

    // --- NEW SNAPSHOT FIELDS ---
    // Record of all account balances at the end of this month
    ending_balances?: Record<string, number>; // Maps item ID to its final balance

    // Final cash-on-hand for this month
    ending_cash_on_hand?: number;
}

export interface IncomeSource extends Identifiable {
    source: string;
    amount: number;
}

export interface Cash {
    on_hand: number;
}

export interface ProjectedExpense extends Payable, Identifiable {
    item: string;
    amount: number;
}

export interface PhysicalAsset extends NamedItem, Identifiable {
    value: number;
    category: "Precious Metals" | "Collectibles" | "Hardware" | "Other";
}

// --- Debt Models ---

export interface DebtItemBase extends Payable {
    debt_type: string;
    status: "open" | "closed";
}

export interface RevolvingDebt extends DebtItemBase {
    balance: number;
    interest_rate: number;
    minimum_payment: number;
}

export interface InstallmentLoan extends DebtItemBase {
    principal_balance: number;
    interest_rate: number;
    monthly_payment: number;
}

export interface CreditCard extends RevolvingDebt, Identifiable {
    debt_type: "credit_card";
    card: string;
}

export interface StudentLoan extends RevolvingDebt, Identifiable {
    debt_type: "student_loan";
    provider: string;
}

export interface PersonalLoan extends InstallmentLoan, NamedItem, Identifiable {
    debt_type: "personal_loan";
}

export interface Mortgage extends InstallmentLoan, NamedItem, Identifiable {
    debt_type: "mortgage";
    property_value: number;
}

export interface AutoLoan extends InstallmentLoan, NamedItem, Identifiable {
    debt_type: "auto_loan";
    vehicle_value: number;
}

export type DebtItem = CreditCard | StudentLoan | PersonalLoan | Mortgage | AutoLoan;

export interface Debt {
    items: DebtItem[];
}

// --- Investment Models ---

export interface InvestmentItemBase {
    investment_type: string;
}

export interface Stock extends NamedItem, InvestmentItemBase, Identifiable {
    investment_type: "stock";
    value: number;
}

export interface CryptoAsset extends NamedItem, InvestmentItemBase, Identifiable {
    investment_type: "crypto";
    api_id: string;
    quantity: number;
    last_price: number;
}

export interface RetirementAccount extends NamedItem, InvestmentItemBase, Identifiable {
    investment_type: "retirement";
    value: number;
    monthly_contribution: number;
    employer_contribution: number;
    deducted_from_income: boolean;
}

export interface SavingsAccount extends NamedItem, InvestmentItemBase, Identifiable {
    investment_type: "savings";
    balance: number;
    apy: number;
    monthly_contribution: number;
}

export interface CertificateOfDeposit extends NamedItem, InvestmentItemBase, Identifiable {
    investment_type: "cd";
    principal: number;
    apy: number;
    maturity_date: string; // YYY-MM-DD
}

export interface TBill extends NamedItem, InvestmentItemBase, Identifiable {
    investment_type: "tbill";
    face_value: number;
    purchase_price: number;
    maturity_date: string; // YYY-MM-DD
}

export type InvestmentItem = Stock | CryptoAsset | RetirementAccount | SavingsAccount | CertificateOfDeposit | TBill;

export interface Investments {
    items: InvestmentItem[];
}

// --- Top Level Models ---

export interface Settings {
    annual_investment_growth_rate: number;
    annual_salary_increase_rate: number;
    debt_strategy: "none" | "avalanche" | "snowball";
    extra_debt_payment: number;
    use_surplus_for_debt: boolean;
}

export interface Expenses {
    projected_monthly: ProjectedExpense[];
}

export interface Income {
    monthly_sources: IncomeSource[];
}

export interface FinancialProfile {
    monthly_data: Record<string, MonthlyData>;
    cash: Cash;
    income: Income;
    expenses: Expenses;
    debt: Debt;
    investments: Investments;
    physical_assets: PhysicalAsset[];
    settings: Settings;
}

// --- Multi-Profile Support ---
export interface StoredProfile {
    id: string;
    name: string;
    profile: FinancialProfile;
}


// --- ViewModel TypedDicts ---
export interface NetWorthItem {
    name: string;
    value: number;
    isDataMissing?: boolean;
    interest_rate?: number;
}

export interface NetWorthCategory {
    name: string;
    value: number;
    sub_items: NetWorthItem[];
}

export interface NetWorthSummary {
    total_assets: number;
    total_liabilities: number;
    net_worth: number;
    asset_categories: NetWorthCategory[];
    liability_categories: NetWorthCategory[];
}

export interface CashflowSummary {
    total_income: number;
    effective_projected_expenses: number;
    net_cash_flow: number;
    income_breakdown: IncomeSource[];
    expense_breakdown: {
        projected: { name: string; amount: number }[];
        loans: { name: string; amount: number }[];
        unplanned: number;
    };
}