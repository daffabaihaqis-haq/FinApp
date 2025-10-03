
import React, { useState, Fragment, useEffect } from 'react';
import { FinancialProfile, Cash, IncomeSource, ProjectedExpense, PhysicalAsset, DebtItem, InvestmentItem, CreditCard, StudentLoan, PersonalLoan, Mortgage, AutoLoan, SavingsAccount, Stock, CertificateOfDeposit, TBill, CryptoAsset, RetirementAccount, Settings, ActualExpense } from '../../types';
import { useProfileManager } from '../../hooks/useProfileManager';
import * as financialModel from '../../services/financialModel';
import { PlusIcon, PencilIcon, TrashIcon, ChevronDownIcon, ChevronUpIcon } from '@heroicons/react/24/solid';
import { CurrencyDisplay } from '../CurrencyDisplay';

// FIX: Corrected the `ProfileManager` type by adding `profileInfo`, `profiles`, and `closeMonth` to the `Omit` clause.
// This ensures type consistency with the `profileManager` object passed down from `App.tsx`.
type ProfileManager = Omit<ReturnType<typeof useProfileManager>, 'profile' | 'profileInfo' | 'profiles' | 'setProfile' | 'closeMonth'>;

// Generic components
export const FormField: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
    <div>
        <label className="block text-terminal-light-gray mb-1">{label}:</label>
        {children}
    </div>
);

export const Input = (props: React.ComponentProps<'input'>) => (
    <input {...props} className={`w-full bg-terminal-bg border border-terminal-gray rounded-none px-2 py-1 text-terminal-green focus:ring-1 focus:ring-terminal-green focus:border-terminal-green ${props.className}`} />
);

export const Select = (props: React.ComponentProps<'select'>) => (
    <select {...props} className={`w-full bg-terminal-bg border border-terminal-gray rounded-none px-2 py-1 text-terminal-green focus:ring-1 focus:ring-terminal-green focus:border-terminal-green ${props.className}`} />
);

export const Textarea = (props: React.ComponentProps<'textarea'>) => (
    <textarea {...props} className={`w-full bg-terminal-bg border border-terminal-gray rounded-none px-2 py-1 text-terminal-green focus:ring-1 focus:ring-terminal-green focus:border-terminal-green ${props.className}`} />
);

export const Checkbox: React.FC<{ label: string; checked: boolean; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; name: string; }> = ({ label, ...props }) => (
    <label className="flex items-center space-x-2 text-terminal-light-gray">
        <Input {...props} type="checkbox" className="!w-4 !h-4" />
        <span>{label}</span>
    </label>
);


export const Button: React.FC<{ onClick?: () => void; type?: 'button' | 'submit' | 'reset'; children: React.ReactNode; variant?: 'primary' | 'secondary' | 'danger'; className?: string, disabled?: boolean }> = ({ children, variant = 'primary', ...props }) => {
    const baseClasses = "px-2 py-1 font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed";
    const variantClasses = {
        primary: "bg-terminal-green-dark text-terminal-bg hover:bg-terminal-green",
        secondary: "bg-terminal-gray text-terminal-bg hover:bg-terminal-light-gray",
        danger: "bg-terminal-red text-white hover:bg-opacity-75"
    };
    return <button {...props} className={`${baseClasses} ${variantClasses[variant]} ${props.className}`}>{children}</button>
}

// Generic List Manager
interface ManageListProps<T extends { id: string }> {
    items: T[];
    renderItem: (item: T, onEdit: (item: T) => void, onDelete: (id: string) => void) => React.ReactNode;
    FormComponent: React.FC<{ itemToEdit: T | null; onSave: (item: T) => void; onCancel: () => void; }>;
    noun: string;
    onSave: (item: T) => void;
    onDelete: (id: string) => void;
}
function ManageList<T extends { id: string }>({ items, renderItem, FormComponent, noun, onSave, onDelete }: ManageListProps<T>) {
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [itemToEdit, setItemToEdit] = useState<T | null>(null);

    const handleEdit = (item: T) => {
        setItemToEdit(item);
        setIsFormOpen(true);
    };
    
    const handleAddNew = () => {
        setItemToEdit(null);
        setIsFormOpen(true);
    };
    
    const handleSave = (item: T) => {
        onSave(item);
        setIsFormOpen(false);
        setItemToEdit(null);
    };

    const handleCancel = () => {
        setIsFormOpen(false);
        setItemToEdit(null);
    };

    return (
        <div>
            {isFormOpen ? (
                <FormComponent itemToEdit={itemToEdit} onSave={handleSave} onCancel={handleCancel} />
            ) : (
                <>
                    <div className="flex justify-end mb-2">
                        <Button onClick={handleAddNew} className="flex items-center gap-2">
                           <PlusIcon className="h-4 w-4" /> ADD {noun.toUpperCase()}
                        </Button>
                    </div>
                    <div className="space-y-1">
                        {items.length > 0 ? items.map(item => renderItem(item, handleEdit, onDelete)) : <p className="text-terminal-gray italic">No {noun.toLowerCase()}s found. Use ADD to create one.</p>}
                    </div>
                </>
            )}
        </div>
    );
}

// --- Specific Forms and Lists ---

// CASH
const CashForm: React.FC<{ profile: FinancialProfile, manager: ProfileManager, onClose: () => void }> = ({ profile, manager, onClose }) => {
    const [amount, setAmount] = useState(profile.cash.on_hand);
    
    const handleSave = () => {
        manager.updateCash(amount);
        onClose();
    };

    return (
        <div className="space-y-2">
            <FormField label="CASH_ON_HAND">
                <Input type="number" value={amount} onChange={e => setAmount(parseFloat(e.target.value))} />
            </FormField>
            <div className="flex justify-end gap-2">
                <Button onClick={onClose} variant="secondary">CANCEL</Button>
                <Button onClick={handleSave}>SAVE</Button>
            </div>
        </div>
    );
};

// INCOME
const IncomeForm: React.FC<{ itemToEdit: IncomeSource | null, onSave: (item: IncomeSource) => void, onCancel: () => void }> = ({ itemToEdit, onSave, onCancel }) => {
    const [source, setSource] = useState(itemToEdit?.source || '');
    const [amount, setAmount] = useState(itemToEdit?.amount || 0);
    
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave({ id: itemToEdit?.id || crypto.randomUUID(), source, amount });
    };

    return (
        <form onSubmit={handleSubmit} className="p-2 border border-terminal-gray space-y-2">
            <FormField label="SOURCE"><Input type="text" value={source} onChange={e => setSource(e.target.value)} required /></FormField>
            <FormField label="AMOUNT"><Input type="number" value={amount} onChange={e => setAmount(parseFloat(e.target.value))} required /></FormField>
            <div className="flex justify-end gap-2">
                <Button type="button" onClick={onCancel} variant="secondary">CANCEL</Button>
                <Button type="submit">SAVE</Button>
            </div>
        </form>
    );
};

const IncomeList: React.FC<{ profile: FinancialProfile, manager: ProfileManager, isPrivacyActive: boolean }> = ({ profile, manager, isPrivacyActive }) => {
    const renderIncomeItem = (item: IncomeSource, onEdit: (item: IncomeSource) => void, onDelete: (id: string) => void) => (
        <div key={item.id} className="p-2 border border-terminal-gray flex justify-between items-center">
            <div>
                <p className="font-bold">{item.source}</p>
                 <div className="text-terminal-green flex items-center">
                   <CurrencyDisplay value={item.amount} isPrivacyActive={isPrivacyActive} format="full" width="auto" />
                   <span className="ml-1">/mo</span>
                </div>
            </div>
            <div className="flex gap-2">
                <Button onClick={() => onEdit(item)} variant="secondary" className="!p-1"><PencilIcon className="h-4 w-4" /></Button>
                <Button onClick={() => onDelete(item.id)} variant="danger" className="!p-1"><TrashIcon className="h-4 w-4" /></Button>
            </div>
        </div>
    );

    return <ManageList items={profile.income.monthly_sources} renderItem={renderIncomeItem} FormComponent={IncomeForm} noun="Income Source" onSave={manager.saveIncomeSource} onDelete={manager.deleteIncomeSource} />;
}

// PROJECTED EXPENSES
const ProjectedExpenseForm: React.FC<{ itemToEdit: ProjectedExpense | null, onSave: (item: ProjectedExpense) => void, onCancel: () => void }> = ({ itemToEdit, onSave, onCancel }) => {
    const [item, setItem] = useState(itemToEdit?.item || '');
    const [amount, setAmount] = useState(itemToEdit?.amount || 0);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave({ id: itemToEdit?.id || crypto.randomUUID(), item, amount });
    };

    return (
        <form onSubmit={handleSubmit} className="p-2 border border-terminal-gray space-y-2">
            <FormField label="EXPENSE_ITEM"><Input type="text" value={item} onChange={e => setItem(e.target.value)} required /></FormField>
            <FormField label="AMOUNT"><Input type="number" value={amount} onChange={e => setAmount(parseFloat(e.target.value))} required /></FormField>
            <div className="flex justify-end gap-2">
                <Button type="button" onClick={onCancel} variant="secondary">CANCEL</Button>
                <Button type="submit">SAVE</Button>
            </div>
        </form>
    );
};

const ProjectedExpenseList: React.FC<{ profile: FinancialProfile, manager: ProfileManager, isPrivacyActive: boolean }> = ({ profile, manager, isPrivacyActive }) => {
    const renderItem = (item: ProjectedExpense, onEdit: (item: ProjectedExpense) => void, onDelete: (id: string) => void) => (
         <div key={item.id} className="p-2 border border-terminal-gray flex justify-between items-center">
            <div>
                <p className="font-bold">{item.item}</p>
                <div className="text-terminal-red flex items-center">
                   <CurrencyDisplay value={item.amount} isPrivacyActive={isPrivacyActive} format="full" width="auto" />
                   <span className="ml-1">/mo</span>
                </div>
            </div>
            <div className="flex gap-2">
                <Button onClick={() => onEdit(item)} variant="secondary" className="!p-1"><PencilIcon className="h-4 w-4" /></Button>
                <Button onClick={() => onDelete(item.id)} variant="danger" className="!p-1"><TrashIcon className="h-4 w-4" /></Button>
            </div>
        </div>
    );

    return <ManageList items={profile.expenses.projected_monthly} renderItem={renderItem} FormComponent={ProjectedExpenseForm} noun="Projected Expense" onSave={manager.saveProjectedExpense} onDelete={manager.deleteProjectedExpense} />;
}

// ACTUAL EXPENSES (SPENDING REPORT)
const ActualExpenseForm: React.FC<{ 
    itemToEdit: ActualExpense | null, 
    onSave: (item: ActualExpense) => void, 
    onCancel: () => void,
    profile: FinancialProfile
}> = ({ itemToEdit, onSave, onCancel, profile }) => {
    const [item, setItem] = useState(itemToEdit?.item || '');
    const [amount, setAmount] = useState(itemToEdit?.amount || 0);
    const [date, setDate] = useState(itemToEdit?.date || new Date().toISOString().split('T')[0]);
    const [category, setCategory] = useState(itemToEdit?.category || 'Unplanned');

    const categories = [
        ...profile.expenses.projected_monthly.map(e => e.item),
        ...profile.debt.items.map(d => financialModel.getIdentifier(d)),
        'Unplanned'
    ].filter((v, i, a) => a.indexOf(v) === i);
    
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave({ id: itemToEdit?.id || crypto.randomUUID(), item, amount, date, category });
    };

    return (
        <form onSubmit={handleSubmit} className="p-2 border border-terminal-gray space-y-2">
            <FormField label="DESCRIPTION"><Input type="text" value={item} onChange={e => setItem(e.target.value)} required /></FormField>
            <FormField label="AMOUNT"><Input type="number" step="0.01" value={amount} onChange={e => setAmount(parseFloat(e.target.value))} required /></FormField>
            <FormField label="DATE"><Input type="date" value={date} onChange={e => setDate(e.target.value)} required /></FormField>
            <FormField label="CATEGORY">
                <Select value={category} onChange={e => setCategory(e.target.value)}>
                    {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                </Select>
            </FormField>
            <div className="flex justify-end gap-2">
                <Button type="button" onClick={onCancel} variant="secondary">CANCEL</Button>
                <Button type="submit">SAVE</Button>
            </div>
        </form>
    );
};

const ActualExpenseList: React.FC<{ profile: FinancialProfile, manager: ProfileManager, viewMonth: string, isPrivacyActive: boolean }> = ({ profile, manager, viewMonth, isPrivacyActive }) => {
    const monthData = profile.monthly_data[viewMonth] || { actual_expenses: [] };
    
    const FormComponent = (props: { itemToEdit: ActualExpense | null, onSave: (item: ActualExpense) => void, onCancel: () => void }) => (
        <ActualExpenseForm {...props} profile={profile} />
    );

    const renderItem = (item: ActualExpense, onEdit: (item: ActualExpense) => void, onDelete: (id: string) => void) => (
         <div key={item.id} className="p-2 border border-terminal-gray flex justify-between items-center">
            <div>
                <p className="font-bold">{item.item} <span className="text-terminal-gray">({item.date})</span></p>
                <div className="text-terminal-red flex items-center">
                    <CurrencyDisplay value={item.amount} isPrivacyActive={isPrivacyActive} format="full" width="auto" />
                    <span className="ml-2">[{item.category}]</span>
                </div>
            </div>
            <div className="flex gap-2">
                <Button onClick={() => onEdit(item)} variant="secondary" className="!p-1"><PencilIcon className="h-4 w-4" /></Button>
                <Button onClick={() => onDelete(item.id)} variant="danger" className="!p-1"><TrashIcon className="h-4 w-4" /></Button>
            </div>
        </div>
    );

    return <ManageList 
        items={[...monthData.actual_expenses].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())}
        renderItem={renderItem} 
        FormComponent={FormComponent} 
        noun="Transaction" 
        onSave={(item) => manager.saveActualExpense(viewMonth, item)} 
        onDelete={(id) => manager.deleteActualExpense(viewMonth, id)} 
    />;
}


// PHYSICAL ASSETS
const PhysicalAssetForm: React.FC<{ itemToEdit: PhysicalAsset | null, onSave: (item: PhysicalAsset) => void, onCancel: () => void }> = ({ itemToEdit, onSave, onCancel }) => {
    const [name, setName] = useState(itemToEdit?.name || '');
    const [value, setValue] = useState(itemToEdit?.value || 0);
    const [category, setCategory] = useState<PhysicalAsset['category']>(itemToEdit?.category || 'Other');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave({ id: itemToEdit?.id || crypto.randomUUID(), name, value, category: category as PhysicalAsset['category'] });
    };

    return (
        <form onSubmit={handleSubmit} className="p-2 border border-terminal-gray space-y-2">
            <FormField label="ASSET_NAME"><Input type="text" value={name} onChange={e => setName(e.target.value)} required /></FormField>
            <FormField label="VALUE"><Input type="number" value={value} onChange={e => setValue(parseFloat(e.target.value))} required /></FormField>
            <FormField label="CATEGORY">
                <Select value={category} onChange={e => setCategory(e.target.value as PhysicalAsset['category'])}>
                    <option>Precious Metals</option><option>Collectibles</option><option>Hardware</option><option>Other</option>
                </Select>
            </FormField>
            <div className="flex justify-end gap-2">
                <Button type="button" onClick={onCancel} variant="secondary">CANCEL</Button>
                <Button type="submit">SAVE</Button>
            </div>
        </form>
    );
};

const PhysicalAssetList: React.FC<{ profile: FinancialProfile, manager: ProfileManager, isPrivacyActive: boolean }> = ({ profile, manager, isPrivacyActive }) => {
    const renderItem = (item: PhysicalAsset, onEdit: (item: PhysicalAsset) => void, onDelete: (id: string) => void) => (
        <div key={item.id} className="p-2 border border-terminal-gray flex justify-between items-center">
            <div>
                <p className="font-bold">{item.name} <span className="text-terminal-gray">({item.category})</span></p>
                <div className="text-terminal-yellow">
                    <CurrencyDisplay value={item.value} isPrivacyActive={isPrivacyActive} format="full" width="auto" />
                </div>
            </div>
            <div className="flex gap-2">
                <Button onClick={() => onEdit(item)} variant="secondary" className="!p-1"><PencilIcon className="h-4 w-4" /></Button>
                <Button onClick={() => onDelete(item.id)} variant="danger" className="!p-1"><TrashIcon className="h-4 w-4" /></Button>
            </div>
        </div>
    );
    return <ManageList items={profile.physical_assets} renderItem={renderItem} FormComponent={PhysicalAssetForm} noun="Physical Asset" onSave={manager.savePhysicalAsset} onDelete={manager.deletePhysicalAsset} />;
}


// --- DEBT ---
const DEBT_TYPES: { key: DebtItem['debt_type']; label: string; default: () => Omit<DebtItem, 'id'> }[] = [
    { key: 'credit_card', label: 'Credit Card', default: () => ({ debt_type: 'credit_card', card: '', balance: 0, interest_rate: 0, minimum_payment: 0, status: 'open' })},
    { key: 'student_loan', label: 'Student Loan', default: () => ({ debt_type: 'student_loan', provider: '', balance: 0, interest_rate: 0, minimum_payment: 0, status: 'open' })},
    { key: 'personal_loan', label: 'Personal Loan', default: () => ({ debt_type: 'personal_loan', name: '', principal_balance: 0, interest_rate: 0, monthly_payment: 0, status: 'open' })},
    { key: 'mortgage', label: 'Mortgage', default: () => ({ debt_type: 'mortgage', name: '', property_value: 0, principal_balance: 0, interest_rate: 0, monthly_payment: 0, status: 'open' })},
    { key: 'auto_loan', label: 'Auto Loan', default: () => ({ debt_type: 'auto_loan', name: '', vehicle_value: 0, principal_balance: 0, interest_rate: 0, monthly_payment: 0, status: 'open' })},
];

const DebtFormFields: React.FC<{ formState: any, handleChange: (e: any) => void }> = ({ formState, handleChange }) => {
    switch (formState.debt_type) {
        case 'credit_card': return <>
            <FormField label="CARD_NAME"><Input name="card" value={formState.card || ''} onChange={handleChange} required /></FormField>
            <FormField label="BALANCE"><Input name="balance" type="number" value={formState.balance || 0} onChange={handleChange} required /></FormField>
            <FormField label="INTEREST_RATE_PCT"><Input name="interest_rate" type="number" value={formState.interest_rate || 0} onChange={handleChange} required /></FormField>
            <FormField label="MINIMUM_PAYMENT"><Input name="minimum_payment" type="number" value={formState.minimum_payment || 0} onChange={handleChange} required /></FormField>
        </>;
        case 'student_loan': return <>
            <FormField label="PROVIDER"><Input name="provider" value={formState.provider || ''} onChange={handleChange} required /></FormField>
            <FormField label="BALANCE"><Input name="balance" type="number" value={formState.balance || 0} onChange={handleChange} required /></FormField>
            <FormField label="INTEREST_RATE_PCT"><Input name="interest_rate" type="number" value={formState.interest_rate || 0} onChange={handleChange} required /></FormField>
            <FormField label="MINIMUM_PAYMENT"><Input name="minimum_payment" type="number" value={formState.minimum_payment || 0} onChange={handleChange} required /></FormField>
        </>;
        case 'personal_loan': return <>
            <FormField label="LOAN_NAME"><Input name="name" value={formState.name || ''} onChange={handleChange} required /></FormField>
            <FormField label="PRINCIPAL_BALANCE"><Input name="principal_balance" type="number" value={formState.principal_balance || 0} onChange={handleChange} required /></FormField>
            <FormField label="INTEREST_RATE_PCT"><Input name="interest_rate" type="number" value={formState.interest_rate || 0} onChange={handleChange} required /></FormField>
            <FormField label="MONTHLY_PAYMENT"><Input name="monthly_payment" type="number" value={formState.monthly_payment || 0} onChange={handleChange} required /></FormField>
        </>;
        case 'mortgage': return <>
            <FormField label="PROPERTY_NAME"><Input name="name" value={formState.name || ''} onChange={handleChange} required /></FormField>
            <FormField label="PROPERTY_VALUE"><Input name="property_value" type="number" value={formState.property_value || 0} onChange={handleChange} required /></FormField>
            <FormField label="PRINCIPAL_BALANCE"><Input name="principal_balance" type="number" value={formState.principal_balance || 0} onChange={handleChange} required /></FormField>
            <FormField label="INTEREST_RATE_PCT"><Input name="interest_rate" type="number" value={formState.interest_rate || 0} onChange={handleChange} required /></FormField>
            <FormField label="MONTHLY_PAYMENT"><Input name="monthly_payment" type="number" value={formState.monthly_payment || 0} onChange={handleChange} required /></FormField>
        </>;
        case 'auto_loan': return <>
            <FormField label="VEHICLE_NAME"><Input name="name" value={formState.name || ''} onChange={handleChange} required /></FormField>
            <FormField label="VEHICLE_VALUE"><Input name="vehicle_value" type="number" value={formState.vehicle_value || 0} onChange={handleChange} required /></FormField>
            <FormField label="PRINCIPAL_BALANCE"><Input name="principal_balance" type="number" value={formState.principal_balance || 0} onChange={handleChange} required /></FormField>
            <FormField label="INTEREST_RATE_PCT"><Input name="interest_rate" type="number" value={formState.interest_rate || 0} onChange={handleChange} required /></FormField>
            <FormField label="MONTHLY_PAYMENT"><Input name="monthly_payment" type="number" value={formState.monthly_payment || 0} onChange={handleChange} required /></FormField>
        </>;
        default: return <p>Unknown debt type</p>
    }
}

const DebtForm: React.FC<{ itemToEdit: DebtItem | null, onSave: (item: DebtItem) => void, onCancel: () => void }> = ({ itemToEdit, onSave, onCancel }) => {
    const [formState, setFormState] = useState<any>(itemToEdit || DEBT_TYPES[0].default());
    
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        const finalValue = type === 'number' ? parseFloat(value) : value;
        
        if (name === 'debt_type') {
            const newDefault = DEBT_TYPES.find(d => d.key === value)?.default();
            setFormState(newDefault);
        } else {
            setFormState({ ...formState, [name]: finalValue });
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave({ id: itemToEdit?.id || crypto.randomUUID(), ...formState });
    };
    
    const currentType = DEBT_TYPES.find(d => d.key === formState.debt_type)?.label || 'Debt';
    
    return (
         <form onSubmit={handleSubmit} className="p-2 border border-terminal-gray space-y-2">
            <h4 className="font-bold text-terminal-light-gray">{(itemToEdit ? `EDIT ${currentType}` : 'ADD DEBT')}</h4>
            <FormField label="DEBT_TYPE">
                <Select name="debt_type" value={formState.debt_type} onChange={handleChange} disabled={!!itemToEdit}>
                    {DEBT_TYPES.map(d => <option key={d.key} value={d.key}>{d.label}</option>)}
                </Select>
            </FormField>
            <DebtFormFields formState={formState} handleChange={handleChange} />
            <FormField label="STATUS">
                <Select name="status" value={formState.status || 'open'} onChange={handleChange}>
                    <option value="open">Open</option>
                    <option value="closed">Closed</option>
                </Select>
            </FormField>
            <div className="flex justify-end gap-2">
                <Button type="button" onClick={onCancel} variant="secondary">CANCEL</Button>
                <Button type="submit">SAVE</Button>
            </div>
        </form>
    )
}

const DebtList: React.FC<{ profile: FinancialProfile, manager: ProfileManager, isPrivacyActive: boolean }> = ({ profile, manager, isPrivacyActive }) => {
    const renderItem = (item: DebtItem, onEdit: (item: DebtItem) => void, onDelete: (id: string) => void) => {
        const displayName =
            item.debt_type === 'credit_card' ? item.card :
            item.debt_type === 'student_loan' ? item.provider :
            item.name;

        return (
            <div key={item.id} className="p-2 border border-terminal-gray flex justify-between items-center">
                <div>
                    <p className="font-bold">{displayName} <span className="text-terminal-gray">({item.status})</span></p>
                    <div className="text-terminal-red flex items-center">
                        <span className="mr-1">BALANCE:</span>
                        <CurrencyDisplay value={'balance' in item ? item.balance : item.principal_balance} isPrivacyActive={isPrivacyActive} format="full" width="auto" />
                    </div>
                </div>
                <div className="flex gap-2">
                    <Button onClick={() => onEdit(item)} variant="secondary" className="!p-1"><PencilIcon className="h-4 w-4" /></Button>
                    <Button onClick={() => onDelete(item.id)} variant="danger" className="!p-1"><TrashIcon className="h-4 w-4" /></Button>
                </div>
            </div>
        );
    };
    return <ManageList items={profile.debt.items} renderItem={renderItem} FormComponent={DebtForm} noun="Debt Item" onSave={manager.saveDebtItem} onDelete={manager.deleteDebtItem} />;
}

// --- INVESTMENTS ---
const INVESTMENT_TYPES: { key: InvestmentItem['investment_type']; label: string; default: () => Omit<InvestmentItem, 'id'> }[] = [
    { key: 'savings', label: 'Savings Account', default: () => ({ investment_type: 'savings', name: '', balance: 0, apy: 0, monthly_contribution: 0 })},
    { key: 'stock', label: 'Stock', default: () => ({ investment_type: 'stock', name: '', value: 0 })},
    { key: 'crypto', label: 'Crypto Asset', default: () => ({ investment_type: 'crypto', name: '', api_id: '', quantity: 0, last_price: 0 })},
    { key: 'retirement', label: 'Retirement Account', default: () => ({ investment_type: 'retirement', name: '', value: 0, monthly_contribution: 0, employer_contribution: 0, deducted_from_income: false })},
    { key: 'cd', label: 'Certificate of Deposit (CD)', default: () => ({ investment_type: 'cd', name: '', principal: 0, apy: 0, maturity_date: new Date().toISOString().split('T')[0] })},
    { key: 'tbill', label: 'T-Bill', default: () => ({ investment_type: 'tbill', name: '', face_value: 0, purchase_price: 0, maturity_date: new Date().toISOString().split('T')[0] })},
];

const InvestmentFormFields: React.FC<{ formState: any, handleChange: (e: any) => void }> = ({ formState, handleChange }) => {
     switch (formState.investment_type) {
        case 'savings': return <>
            <FormField label="ACCOUNT_NAME"><Input name="name" value={formState.name || ''} onChange={handleChange} required /></FormField>
            <FormField label="BALANCE"><Input name="balance" type="number" value={formState.balance || 0} onChange={handleChange} required /></FormField>
            <FormField label="APY_PCT"><Input name="apy" type="number" value={formState.apy || 0} onChange={handleChange} required /></FormField>
            <FormField label="MONTHLY_CONTRIBUTION"><Input name="monthly_contribution" type="number" value={formState.monthly_contribution || 0} onChange={handleChange} /></FormField>
        </>;
        case 'stock': return <>
            <FormField label="STOCK_NAME"><Input name="name" value={formState.name || ''} onChange={handleChange} required /></FormField>
            <FormField label="CURRENT_VALUE"><Input name="value" type="number" value={formState.value || 0} onChange={handleChange} required /></FormField>
        </>;
        case 'crypto': return <>
            <FormField label="ASSET_NAME"><Input name="name" value={formState.name || ''} onChange={handleChange} required /></FormField>
            <FormField label="API_ID (COINGECKO)"><Input name="api_id" value={formState.api_id || ''} onChange={handleChange} required /></FormField>
            <FormField label="QUANTITY"><Input name="quantity" type="number" value={formState.quantity || 0} onChange={handleChange} required /></FormField>
        </>;
         case 'retirement': return <>
            <FormField label="ACCOUNT_NAME"><Input name="name" value={formState.name || ''} onChange={handleChange} required /></FormField>
            <FormField label="CURRENT_VALUE"><Input name="value" type="number" value={formState.value || 0} onChange={handleChange} required /></FormField>
            <FormField label="MONTHLY_CONTRIBUTION"><Input name="monthly_contribution" type="number" value={formState.monthly_contribution || 0} onChange={handleChange} /></FormField>
            <FormField label="EMPLOYER_CONTRIBUTION"><Input name="employer_contribution" type="number" value={formState.employer_contribution || 0} onChange={handleChange} /></FormField>
            <Checkbox name="deducted_from_income" label="Deducted from pre-tax income?" checked={formState.deducted_from_income || false} onChange={handleChange} />
        </>;
         case 'cd': return <>
            <FormField label="CD_NAME"><Input name="name" value={formState.name || ''} onChange={handleChange} required /></FormField>
            <FormField label="PRINCIPAL"><Input name="principal" type="number" value={formState.principal || 0} onChange={handleChange} required /></FormField>
            <FormField label="APY_PCT"><Input name="apy" type="number" value={formState.apy || 0} onChange={handleChange} required /></FormField>
            <FormField label="MATURITY_DATE"><Input name="maturity_date" type="date" value={formState.maturity_date || ''} onChange={handleChange} required /></FormField>
        </>;
         case 'tbill': return <>
            <FormField label="T-BILL_NAME"><Input name="name" value={formState.name || ''} onChange={handleChange} required /></FormField>
            <FormField label="FACE_VALUE"><Input name="face_value" type="number" value={formState.face_value || 0} onChange={handleChange} required /></FormField>
            <FormField label="PURCHASE_PRICE"><Input name="purchase_price" type="number" value={formState.purchase_price || 0} onChange={handleChange} required /></FormField>
            <FormField label="MATURITY_DATE"><Input name="maturity_date" type="date" value={formState.maturity_date || ''} onChange={handleChange} required /></FormField>
        </>;
        default: return <p>Unknown investment type</p>
    }
}

const InvestmentForm: React.FC<{ itemToEdit: InvestmentItem | null, onSave: (item: InvestmentItem) => void, onCancel: () => void }> = ({ itemToEdit, onSave, onCancel }) => {
    const [formState, setFormState] = useState<any>(itemToEdit || INVESTMENT_TYPES[0].default());

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        
        if (name === 'investment_type') {
            const newDefault = INVESTMENT_TYPES.find(d => d.key === value)?.default();
            setFormState(newDefault);
        } else if (type === 'checkbox') {
             const { checked } = e.target as HTMLInputElement;
             setFormState({ ...formState, [name]: checked });
        } else {
            const finalValue = type === 'number' ? parseFloat(value) : value;
            setFormState({ ...formState, [name]: finalValue });
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave({ id: itemToEdit?.id || crypto.randomUUID(), ...formState });
    };
    
    const currentType = INVESTMENT_TYPES.find(d => d.key === formState.investment_type)?.label || 'Investment';

    return (
         <form onSubmit={handleSubmit} className="p-2 border border-terminal-gray space-y-2">
            <h4 className="font-bold text-terminal-light-gray">{(itemToEdit ? `EDIT ${currentType}` : 'ADD INVESTMENT')}</h4>
            <FormField label="INVESTMENT_TYPE">
                <Select name="investment_type" value={formState.investment_type} onChange={handleChange} disabled={!!itemToEdit}>
                    {INVESTMENT_TYPES.map(d => <option key={d.key} value={d.key}>{d.label}</option>)}
                </Select>
            </FormField>
            <InvestmentFormFields formState={formState} handleChange={handleChange} />
            <div className="flex justify-end gap-2">
                <Button type="button" onClick={onCancel} variant="secondary">CANCEL</Button>
                <Button type="submit">SAVE</Button>
            </div>
        </form>
    );
};

const InvestmentList: React.FC<{ profile: FinancialProfile, manager: ProfileManager, isPrivacyActive: boolean }> = ({ profile, manager, isPrivacyActive }) => {
    const getInvestmentValue = (item: InvestmentItem): number => {
        switch (item.investment_type) {
            case 'stock':
            case 'retirement':
                return item.value;
            case 'crypto':
                return item.quantity * item.last_price;
            case 'savings':
                return item.balance;
            case 'cd':
                return item.principal;
            case 'tbill':
                return item.purchase_price;
            default:
                return 0;
        }
    };
    const renderItem = (item: InvestmentItem, onEdit: (item: InvestmentItem) => void, onDelete: (id: string) => void) => (
         <div key={item.id} className="p-2 border border-terminal-gray flex justify-between items-center">
            <div>
                <p className="font-bold">{item.name}</p>
                <div className="text-terminal-green flex items-center">
                    <span className="mr-1">VALUE:</span>
                    <CurrencyDisplay value={getInvestmentValue(item)} isPrivacyActive={isPrivacyActive} format="full" width="auto" />
                </div>
            </div>
            <div className="flex gap-2">
                <Button onClick={() => onEdit(item)} variant="secondary" className="!p-1"><PencilIcon className="h-4 w-4" /></Button>
                <Button onClick={() => onDelete(item.id)} variant="danger" className="!p-1"><TrashIcon className="h-4 w-4" /></Button>
            </div>
        </div>
    );
    return <ManageList items={profile.investments.items} renderItem={renderItem} FormComponent={InvestmentForm} noun="Investment" onSave={manager.saveInvestmentItem} onDelete={manager.deleteInvestmentItem} />;
};

const SettingsForm: React.FC<{ profile: FinancialProfile, manager: ProfileManager, onClose: () => void }> = ({ profile, manager, onClose }) => {
    const [settings, setSettings] = useState(profile.settings);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        if (type === 'checkbox') {
            const { checked } = e.target as HTMLInputElement;
            setSettings(s => ({ ...s, [name]: checked }));
        } else {
            const finalValue = type === 'number' ? parseFloat(value) : value;
            setSettings(s => ({ ...s, [name]: finalValue }));
        }
    };

    const handleSave = () => {
        manager.saveSettings(settings);
        onClose();
    };

    return (
        <div className="space-y-2">
            <h4 className="font-bold text-terminal-yellow">STRATEGY</h4>
            <FormField label="DEBT_STRATEGY">
                <Select name="debt_strategy" value={settings.debt_strategy} onChange={handleChange}>
                    <option value="none">None</option>
                    <option value="avalanche">Avalanche (Highest Interest First)</option>
                    <option value="snowball">Snowball (Lowest Balance First)</option>
                </Select>
            </FormField>
            <FormField label="EXTRA_DEBT_PAYMENT_PER_MONTH">
                <Input type="number" name="extra_debt_payment" value={settings.extra_debt_payment} onChange={handleChange} />
            </FormField>
            <div>
                <Checkbox name="use_surplus_for_debt" label="Apply entire net monthly cashflow to debt?" checked={settings.use_surplus_for_debt} onChange={handleChange} />
                <p className="text-xs text-terminal-gray mt-1 ml-6">When checked, your entire monthly cashflow after expenses will be used to pay down debt, pausing new investment contributions.</p>
            </div>
            
            <div className="border-t-2 border-dashed border-terminal-gray pt-2 mt-2">
                <h4 className="font-bold text-terminal-yellow">PROJECTION</h4>
                <div className="space-y-2 mt-2">
                    <FormField label="ANNUAL_INVESTMENT_GROWTH_RATE_PCT">
                        <Input type="number" name="annual_investment_growth_rate" value={settings.annual_investment_growth_rate} onChange={handleChange} />
                    </FormField>
                    <FormField label="ANNUAL_SALARY_INCREASE_RATE_PCT">
                        <Input type="number" name="annual_salary_increase_rate" value={settings.annual_salary_increase_rate} onChange={handleChange} />
                    </FormField>
                </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
                <Button onClick={onClose} variant="secondary">CANCEL</Button>
                <Button onClick={handleSave}>SAVE SETTINGS</Button>
            </div>
        </div>
    );
};


export const FormComponents = {
    CashForm,
    IncomeList,
    ProjectedExpenseList,
    ActualExpenseList,
    PhysicalAssetList,
    DebtList,
    InvestmentList,
    SettingsForm,
};