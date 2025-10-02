import { FinancialProfile } from '../types';

export const BLANK_DATA: FinancialProfile = {
  monthly_data: {},
  cash: { on_hand: 0 },
  income: { monthly_sources: [] },
  expenses: { projected_monthly: [] },
  debt: { items: [] },
  investments: { items: [] },
  physical_assets: [],
  settings: {
    annual_investment_growth_rate: 7.0,
    annual_salary_increase_rate: 3.0,
    debt_strategy: "none",
    extra_debt_payment: 0.0,
    use_surplus_for_debt: false
  }
};

export const SAMPLE_DATA: FinancialProfile = {
  monthly_data: {
    "2024-07": {
      actual_expenses: [
        { id: "exp1", item: "Groceries", amount: 450.75, category: "Groceries", date: "2024-07-15" },
        { id: "exp2", item: "Electric Bill", amount: 120.50, category: "Utilities", date: "2024-07-10" },
        { id: "exp3", item: "Mortgage Payment", amount: 2200.00, category: "Primary Residence", date: "2024-07-01" },
        { id: "exp4", item: "Car Payment", amount: 450.00, category: "Honda Civic", date: "2024-07-05" },
        { id: "exp5", item: "Dinner Out", amount: 85.00, category: "Dining Out", date: "2024-07-12" },
        { id: "exp6", item: "Gas for Car", amount: 60.00, category: "Gas & Auto", date: "2024-07-18" },
        { id: "exp7", item: "Netflix Subscription", amount: 15.49, category: "Subscriptions", date: "2024-07-20" },
        { id: "exp8", item: "Unplanned - Concert Tickets", amount: 250.00, category: "Unplanned", date: "2024-07-08" },
      ],
      paid_statuses: { "Primary Residence": true, "Honda Civic": true },
      is_closed: false
    }
  },
  cash: { on_hand: 5500.00 },
  income: {
    monthly_sources: [
      { id: "inc1", source: "Primary Job", amount: 6000.00 },
      { id: "inc2", source: "Freelance Work", amount: 800.00 }
    ]
  },
  expenses: {
    projected_monthly: [
      { id: "proj_exp1", item: "Groceries", amount: 500.00 },
      { id: "proj_exp2", item: "Utilities", amount: 150.00 },
      { id: "proj_exp3", item: "Gas & Auto", amount: 120.00 },
      { id: "proj_exp4", item: "Dining Out", amount: 200.00 },
      { id: "proj_exp5", item: "Subscriptions", amount: 50.00 }
    ]
  },
  debt: {
    items: [
      { id: "debt1", debt_type: "mortgage", name: "Primary Residence", property_value: 450000, principal_balance: 320000, interest_rate: 3.75, monthly_payment: 2200, status: "open" },
      { id: "debt2", debt_type: "auto_loan", name: "Honda Civic", vehicle_value: 22000, principal_balance: 15000, interest_rate: 4.5, monthly_payment: 450, status: "open" },
      { id: "debt3", debt_type: "credit_card", card: "Chase Sapphire", balance: 4500, interest_rate: 21.99, minimum_payment: 150, status: "open" },
      { id: "debt4", debt_type: "student_loan", provider: "FedLoan", balance: 25000, interest_rate: 5.8, minimum_payment: 250, status: "open" }
    ]
  },
  investments: {
    items: [
      { id: "inv1", investment_type: "retirement", name: "401k", value: 125000, monthly_contribution: 500, employer_contribution: 500, deducted_from_income: true },
      { id: "inv2", investment_type: "stock", name: "Vanguard VTSAX", value: 75000 },
      { id: "inv3", investment_type: "crypto", name: "Bitcoin", api_id: "bitcoin", quantity: 0.5, last_price: 0 },
      { id: "inv4", investment_type: "crypto", name: "Ethereum", api_id: "ethereum", quantity: 10, last_price: 0 },
      { id: "inv5", investment_type: "savings", name: "High-Yield Savings", balance: 25000, apy: 4.75, monthly_contribution: 200 }
    ]
  },
  physical_assets: [
    { id: "pa1", name: "Gold Coins", value: 5000, category: "Precious Metals" },
    { id: "pa2", name: "Vintage Watch", value: 2500, category: "Collectibles" }
  ],
  settings: {
    annual_investment_growth_rate: 7.0,
    annual_salary_increase_rate: 3.0,
    debt_strategy: "avalanche",
    extra_debt_payment: 200.0,
    use_surplus_for_debt: false
  }
};