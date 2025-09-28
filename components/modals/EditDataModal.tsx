import React, { useState, ReactNode } from 'react';
import { FinancialProfile, Cash, IncomeSource, ProjectedExpense, PhysicalAsset, DebtItem, InvestmentItem } from '../../types';
import { useProfileManager } from '../../hooks/useProfileManager';
import Modal from './Modal';
import { BanknotesIcon, BuildingLibraryIcon, CalendarDaysIcon, ChartPieIcon, CircleStackIcon, CogIcon, CreditCardIcon, CurrencyDollarIcon, GiftIcon, HomeIcon, ScaleIcon } from '@heroicons/react/24/outline';
import { FormComponents } from '../forms/FormComponents';

type ProfileManager = Omit<ReturnType<typeof useProfileManager>, 'profile' | 'setProfile'>;

interface EditDataModalProps {
    isOpen: boolean;
    onClose: () => void;
    profile: FinancialProfile;
    manager: ProfileManager;
}

const SECTIONS = {
    CASH: 'Cash',
    INCOME: 'Income',
    PROJECTED_EXPENSES: 'Projected Expenses',
    DEBT: 'Debt & Loans',
    INVESTMENTS: 'Investments',
    PHYSICAL_ASSETS: 'Physical Assets',
    SETTINGS: 'Settings'
};

const sectionIcons: { [key: string]: React.ElementType } = {
    [SECTIONS.CASH]: BanknotesIcon,
    [SECTIONS.INCOME]: CurrencyDollarIcon,
    [SECTIONS.PROJECTED_EXPENSES]: CalendarDaysIcon,
    [SECTIONS.DEBT]: ScaleIcon,
    [SECTIONS.INVESTMENTS]: ChartPieIcon,
    [SECTIONS.PHYSICAL_ASSETS]: GiftIcon,
    [SECTIONS.SETTINGS]: CogIcon
};


const EditDataModal: React.FC<EditDataModalProps> = ({ isOpen, onClose, profile, manager }) => {
    const [activeSection, setActiveSection] = useState(SECTIONS.CASH);
    
    const renderContent = () => {
        switch(activeSection) {
            case SECTIONS.CASH:
                return <FormComponents.CashForm profile={profile} manager={manager} onClose={onClose} />;
            case SECTIONS.INCOME:
                return <FormComponents.IncomeList profile={profile} manager={manager} />;
            case SECTIONS.PROJECTED_EXPENSES:
                return <FormComponents.ProjectedExpenseList profile={profile} manager={manager} />;
            case SECTIONS.DEBT:
                return <FormComponents.DebtList profile={profile} manager={manager} />;
            case SECTIONS.INVESTMENTS:
                 return <FormComponents.InvestmentList profile={profile} manager={manager} />;
            case SECTIONS.PHYSICAL_ASSETS:
                return <FormComponents.PhysicalAssetList profile={profile} manager={manager} />;
            default:
                return <p>Select a section to edit.</p>;
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Edit Financial Profile">
            <div className="flex flex-col md:flex-row gap-6 min-h-[60vh]">
                <nav className="w-full md:w-1/4 border-r border-gray-700 pr-6">
                    <ul className="space-y-2">
                        {Object.values(SECTIONS).map(section => {
                             const Icon = sectionIcons[section];
                             return (
                                <li key={section}>
                                    <button
                                        onClick={() => setActiveSection(section)}
                                        className={`w-full text-left px-3 py-2 rounded-md text-sm font-medium flex items-center gap-3 transition-colors ${
                                            activeSection === section 
                                            ? 'bg-cyan-glow/20 text-cyan-glow' 
                                            : 'text-gray-300 hover:bg-gray-700'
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
                    <h3 className="text-xl font-semibold text-gray-200 mb-4 pb-2 border-b border-gray-700">{activeSection}</h3>
                    {renderContent()}
                </div>
            </div>
        </Modal>
    );
};

export default EditDataModal;
