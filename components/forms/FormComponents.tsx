import React, { useState, Fragment } from 'react';
import { FinancialProfile, Cash, IncomeSource, ProjectedExpense, PhysicalAsset, DebtItem, InvestmentItem, CreditCard, StudentLoan, PersonalLoan, Mortgage, AutoLoan, SavingsAccount, Stock, CertificateOfDeposit, TBill, CryptoAsset, RetirementAccount } from '../../types';
import { useProfileManager } from '../../hooks/useProfileManager';
import { PlusIcon, PencilIcon, TrashIcon, ChevronDownIcon, ChevronUpIcon } from '@heroicons/react/24/solid';

type ProfileManager = Omit<ReturnType<typeof useProfileManager>, 'profile' | 'setProfile'>;

// Generic components
const FormField: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
    <div>
        <label className="block text-sm text-terminal-light-gray mb-1">{label}:</label>
        {children}
    </div>
);

const Input = (props: React.ComponentProps<'input'>) => (
    <input {...props} className={`w-full bg-terminal-bg border border-terminal-gray rounded-none px-2 py-1 text-sm text-terminal-green focus:ring-1 focus:ring-terminal-green focus:border-terminal-green ${props.className}`} />
);

const Select = (props: React.ComponentProps<'select'>) => (
    <select {...props} className={`w-full bg-terminal-bg border border-terminal-gray rounded-none px-2 py-1 text-sm text-terminal-green focus:ring-1 focus:ring-terminal-green focus:border-terminal-green ${props.className}`} />
);

const Button: React.FC<{ onClick?: () => void; type?: 'button' | 'submit' | 'reset'; children: React.ReactNode; variant?: 'primary' | 'secondary' | 'danger'; className?: string }> = ({ children, variant = 'primary', ...props }) => {
    const baseClasses = "px-2 py-1 font-bold transition-colors disabled:opacity-50";
    const variantClasses = {
        primary: "bg-terminal-green-dark text-terminal-bg hover:bg-terminal-green",
        secondary: "bg-terminal-gray text-terminal-bg hover:bg-terminal-light-gray",
        danger: "bg-terminal-red text-white hover:bg-opacity-75"
    };
    return <button {...props} className={`${baseClasses} ${variantClasses[variant]} ${props.className}`}>[ {children} ]</button>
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
                    <div className="flex justify-end mb-4">
                        <Button onClick={handleAddNew} className="flex items-center gap-2">
                           <PlusIcon className="h-4 w-4" /> ADD {noun.toUpperCase()}
                        </Button>
                    </div>
                    <div className="space-y-2">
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
        <div className="space-y-4">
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
        <form onSubmit={handleSubmit} className="p-4 border border-terminal-gray space-y-4">
            <FormField label="SOURCE"><Input type="text" value={source} onChange={e => setSource(e.target.value)} required /></FormField>
            <FormField label="AMOUNT"><Input type="number" value={amount} onChange={e => setAmount(parseFloat(e.target.value))} required /></FormField>
            <div className="flex justify-end gap-2">
                <Button type="button" onClick={onCancel} variant="secondary">CANCEL</Button>
                <Button type="submit">SAVE</Button>
            </div>
        </form>
    );
};

const IncomeList: React.FC<{ profile: FinancialProfile, manager: ProfileManager }> = ({ profile, manager }) => {
    const renderIncomeItem = (item: IncomeSource, onEdit: (item: IncomeSource) => void, onDelete: (id: string) => void) => (
        <div key={item.id} className="p-2 border border-terminal-gray flex justify-between items-center">
            <div>
                <p className="font-bold">{item.source}</p>
                <p className="text-sm text-terminal-green">${item.amount.toLocaleString()}/mo</p>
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
        <form onSubmit={handleSubmit} className="p-4 border border-terminal-gray space-y-4">
            <FormField label="EXPENSE_ITEM"><Input type="text" value={item} onChange={e => setItem(e.target.value)} required /></FormField>
            <FormField label="AMOUNT"><Input type="number" value={amount} onChange={e => setAmount(parseFloat(e.target.value))} required /></FormField>
            <div className="flex justify-end gap-2">
                <Button type="button" onClick={onCancel} variant="secondary">CANCEL</Button>
                <Button type="submit">SAVE</Button>
            </div>
        </form>
    );
};

const ProjectedExpenseList: React.FC<{ profile: FinancialProfile, manager: ProfileManager }> = ({ profile, manager }) => {
    const renderItem = (item: ProjectedExpense, onEdit: (item: ProjectedExpense) => void, onDelete: (id: string) => void) => (
         <div key={item.id} className="p-2 border border-terminal-gray flex justify-between items-center">
            <div>
                <p className="font-bold">{item.item}</p>
                <p className="text-sm text-terminal-red">${item.amount.toLocaleString()}/mo</p>
            </div>
            <div className="flex gap-2">
                <Button onClick={() => onEdit(item)} variant="secondary" className="!p-1"><PencilIcon className="h-4 w-4" /></Button>
                <Button onClick={() => onDelete(item.id)} variant="danger" className="!p-1"><TrashIcon className="h-4 w-4" /></Button>
            </div>
        </div>
    );

    return <ManageList items={profile.expenses.projected_monthly} renderItem={renderItem} FormComponent={ProjectedExpenseForm} noun="Projected Expense" onSave={manager.saveProjectedExpense} onDelete={manager.deleteProjectedExpense} />;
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
        <form onSubmit={handleSubmit} className="p-4 border border-terminal-gray space-y-4">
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

const PhysicalAssetList: React.FC<{ profile: FinancialProfile, manager: ProfileManager }> = ({ profile, manager }) => {
    const renderItem = (item: PhysicalAsset, onEdit: (item: PhysicalAsset) => void, onDelete: (id: string) => void) => (
        <div key={item.id} className="p-2 border border-terminal-gray flex justify-between items-center">
            <div>
                <p className="font-bold">{item.name} <span className="text-xs text-terminal-gray">({item.category})</span></p>
                <p className="text-sm text-terminal-yellow">${item.value.toLocaleString()}</p>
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
const DebtForm: React.FC<{ itemToEdit: DebtItem | null, onSave: (item: DebtItem) => void, onCancel: () => void }> = ({ itemToEdit, onSave, onCancel }) => {
    const [formState, setFormState] = useState<any>(itemToEdit || { debt_type: 'credit_card', status: 'open' });
    
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        const isNumber = type === 'number';
        setFormState({ ...formState, [name]: isNumber ? parseFloat(value) : value });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave({ id: itemToEdit?.id || crypto.randomUUID(), ...formState });
    };
    
    return (
         <form onSubmit={handleSubmit} className="p-4 border border-terminal-gray space-y-4">
             <h4 className="text-lg font-bold text-terminal-light-gray">{(itemToEdit ? 'EDIT' : 'ADD') + ' CREDIT CARD'}</h4>
            <FormField label="CARD_NAME"><Input name="card" type="text" value={formState.card || ''} onChange={handleChange} required /></FormField>
            <FormField label="BALANCE"><Input name="balance" type="number" value={formState.balance || 0} onChange={handleChange} required /></FormField>
            <FormField label="INTEREST_RATE_PCT"><Input name="interest_rate" type="number" value={formState.interest_rate || 0} onChange={handleChange} required /></FormField>
            <FormField label="MINIMUM_PAYMENT"><Input name="minimum_payment" type="number" value={formState.minimum_payment || 0} onChange={handleChange} required /></FormField>
            <div className="flex justify-end gap-2">
                <Button type="button" onClick={onCancel} variant="secondary">CANCEL</Button>
                <Button type="submit">SAVE</Button>
            </div>
        </form>
    )
}

const DebtList: React.FC<{ profile: FinancialProfile, manager: ProfileManager }> = ({ profile, manager }) => {
    const renderItem = (item: DebtItem, onEdit: (item: DebtItem) => void, onDelete: (id: string) => void) => {
        const displayName =
            item.debt_type === 'credit_card' ? item.card :
            item.debt_type === 'student_loan' ? item.provider :
            item.name;

        return (
            <div key={item.id} className="p-2 border border-terminal-gray flex justify-between items-center">
                <div>
                    <p className="font-bold">{displayName}</p>
                    <p className="text-sm text-terminal-red">BALANCE: ${('balance' in item ? item.balance : item.principal_balance).toLocaleString()}</p>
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
const InvestmentForm: React.FC<{ itemToEdit: InvestmentItem | null, onSave: (item: InvestmentItem) => void, onCancel: () => void }> = ({ itemToEdit, onSave, onCancel }) => {
    const [formState, setFormState] = useState<any>(itemToEdit || { investment_type: 'savings' });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        setFormState({ ...formState, [name]: type === 'number' ? parseFloat(value) : value });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave({ id: itemToEdit?.id || crypto.randomUUID(), ...formState });
    };

    return (
         <form onSubmit={handleSubmit} className="p-4 border border-terminal-gray space-y-4">
            <h4 className="text-lg font-bold text-terminal-light-gray">{(itemToEdit ? 'EDIT' : 'ADD') + ' SAVINGS ACCOUNT'}</h4>
            <FormField label="ACCOUNT_NAME"><Input name="name" type="text" value={formState.name || ''} onChange={handleChange} required /></FormField>
            <FormField label="BALANCE"><Input name="balance" type="number" value={formState.balance || 0} onChange={handleChange} required /></FormField>
            <FormField label="APY_PCT"><Input name="apy" type="number" value={formState.apy || 0} onChange={handleChange} required /></FormField>
            <FormField label="MONTHLY_CONTRIBUTION"><Input name="monthly_contribution" type="number" value={formState.monthly_contribution || 0} onChange={handleChange} required /></FormField>
            <div className="flex justify-end gap-2">
                <Button type="button" onClick={onCancel} variant="secondary">CANCEL</Button>
                <Button type="submit">SAVE</Button>
            </div>
        </form>
    );
};

const InvestmentList: React.FC<{ profile: FinancialProfile, manager: ProfileManager }> = ({ profile, manager }) => {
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
                <p className="text-sm text-terminal-green">VALUE: ${getInvestmentValue(item).toLocaleString()}</p>
            </div>
            <div className="flex gap-2">
                <Button onClick={() => onEdit(item)} variant="secondary" className="!p-1"><PencilIcon className="h-4 w-4" /></Button>
                <Button onClick={() => onDelete(item.id)} variant="danger" className="!p-1"><TrashIcon className="h-4 w-4" /></Button>
            </div>
        </div>
    );
    return <ManageList items={profile.investments.items} renderItem={renderItem} FormComponent={InvestmentForm} noun="Investment" onSave={manager.saveInvestmentItem} onDelete={manager.deleteInvestmentItem} />;
};


export const FormComponents = {
    CashForm,
    IncomeList,
    ProjectedExpenseList,
    PhysicalAssetList,
    DebtList,
    InvestmentList,
};