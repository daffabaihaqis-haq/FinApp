
import React, { useState, ReactNode } from 'react';
import { FinancialProfile, Cash, IncomeSource, ProjectedExpense, PhysicalAsset, DebtItem, InvestmentItem, Settings } from '../../types';
import { useProfileManager } from '../../hooks/useProfileManager';
import Modal from './Modal';
import { BanknotesIcon, CalendarDaysIcon, ChartPieIcon, CogIcon, GiftIcon, ScaleIcon, ClipboardDocumentListIcon, CurrencyDollarIcon } from '@heroicons/react/24/outline';
import { FormComponents } from '../forms/FormComponents';

// FIX: Corrected the `ProfileManager` type by adding `profileInfo`, `profiles`, and `closeMonth` to the `Omit` clause.
// This aligns the type with the object created using the rest operator in `App.tsx`, which excludes these properties.
type ProfileManager = Omit<ReturnType<typeof useProfileManager>, 'profile' | 'profileInfo' | 'profiles' | 'setProfile' | 'closeMonth'>;

interface EditDataModalProps {
    isOpen: boolean;
    onClose: () => void;
    profile: FinancialProfile;
    manager: ProfileManager;
    viewMonth: string;
    isPrivacyActive: boolean;
}

const SECTIONS = {
    CASH: 'Cash',
    INCOME: 'Income',
    PROJECTED_EXPENSES: 'Projected Expenses',
    SPENDING_REPORT: 'Spending Report',
    DEBT: 'Debt & Loans',
    INVESTMENTS: 'Investments',
    PHYSICAL_ASSETS: 'Physical Assets',
    SETTINGS: 'Settings'
};

const sectionIcons: { [key: string]: React.ElementType } = {
    [SECTIONS.CASH]: BanknotesIcon,
    [SECTIONS.INCOME]: CurrencyDollarIcon,
    [SECTIONS.PROJECTED_EXPENSES]: CalendarDaysIcon,
    [SECTIONS.SPENDING_REPORT]: ClipboardDocumentListIcon,
    [SECTIONS.DEBT]: ScaleIcon,
    [SECTIONS.INVESTMENTS]: ChartPieIcon,
    [SECTIONS.PHYSICAL_ASSETS]: GiftIcon,
    [SECTIONS.SETTINGS]: CogIcon
};


const EditDataModal: React.FC<EditDataModalProps> = ({ isOpen, onClose, profile, manager, viewMonth, isPrivacyActive }) => {
    const [activeSection, setActiveSection] = useState(SECTIONS.CASH);
    
    const renderContent = () => {
        switch(activeSection) {
            case SECTIONS.CASH:
                return <FormComponents.CashForm profile={profile} manager={manager} onClose={onClose} />;
            case SECTIONS.INCOME:
                return <FormComponents.IncomeList profile={profile} manager={manager} isPrivacyActive={isPrivacyActive} />;
            case SECTIONS.PROJECTED_EXPENSES:
                return <FormComponents.ProjectedExpenseList profile={profile} manager={manager} isPrivacyActive={isPrivacyActive} />;
            case SECTIONS.SPENDING_REPORT:
                return <FormComponents.ActualExpenseList profile={profile} manager={manager} viewMonth={viewMonth} isPrivacyActive={isPrivacyActive} />;
            case SECTIONS.DEBT:
                return <FormComponents.DebtList profile={profile} manager={manager} isPrivacyActive={isPrivacyActive} />;
            case SECTIONS.INVESTMENTS:
                 return <FormComponents.InvestmentList profile={profile} manager={manager} isPrivacyActive={isPrivacyActive} />;
            case SECTIONS.PHYSICAL_ASSETS:
                return <FormComponents.PhysicalAssetList profile={profile} manager={manager} isPrivacyActive={isPrivacyActive} />;
            case SECTIONS.SETTINGS:
                return <FormComponents.SettingsForm profile={profile} manager={manager} onClose={onClose} />;
            default:
                return <p>Select a section to edit.</p>;
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Edit Financial Profile">
            <div className="flex flex-col md:flex-row gap-4 min-h-[60vh]">
                <nav className="w-full md:w-1/4 border-r border-terminal-gray pr-4">
                    <ul className="space-y-1">
                        {Object.values(SECTIONS).map(section => {
                             const Icon = sectionIcons[section];
                             return (
                                <li key={section}>
                                    <button
                                        onClick={() => setActiveSection(section)}
                                        className={`w-full text-left px-2 py-1 font-medium flex items-center gap-2 transition-colors ${
                                            activeSection === section 
                                            ? 'bg-terminal-cyan/20 text-terminal-cyan' 
                                            : 'text-terminal-light-gray hover:bg-terminal-gray'
                                        }`}
                                    >
                                        {Icon && <Icon className="h-5 w-5" />}
                                        {section}
                                    </button>
                                </li>
                             );
                        })}
                    </ul>
                </nav>
                <div className="w-full md:w-3/4">
                    <h3 className="font-semibold text-terminal-light-gray mb-2 pb-1 border-b border-terminal-gray">{activeSection}</h3>
                    {renderContent()}
                </div>
            </div>
        </Modal>
    );
};

export default EditDataModal;
