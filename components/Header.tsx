
import React, { useMemo } from 'react';
import { FinancialProfile } from '../types';
import DatePicker from './DatePicker';
// FIX: Import `parse` from its specific submodule `date-fns/parse` to resolve the export error.
import { format } from 'date-fns';
import parse from 'date-fns/parse';

interface HeaderProps {
    profile: FinancialProfile;
    profileName: string;
    viewMonth: string;
    onViewMonthChange: (month: string) => void;
    onRefresh: () => void;
    isRefreshing: boolean;
    onEditClick: () => void;
    onManageProfilesClick: () => void;
    isPrivacyActive: boolean;
    onPrivacyToggle: () => void;
    isMonthClosed: boolean;
    earliestUnclosedMonth: string | null;
    onCloseMonth: () => void;
}

const Header: React.FC<HeaderProps> = ({ 
    profile, profileName, viewMonth, onViewMonthChange, 
    onRefresh, isRefreshing, onEditClick, onManageProfilesClick, 
    isPrivacyActive, onPrivacyToggle, isMonthClosed, earliestUnclosedMonth, onCloseMonth 
}) => {
    const { settings } = profile;
    const strategy = settings.debt_strategy.toUpperCase();

    const showCloseButton = earliestUnclosedMonth !== null;
    const isCloseButtonDisabled = viewMonth !== earliestUnclosedMonth;
    
    const disabledTooltip = useMemo(() => {
        if (!isCloseButtonDisabled || !earliestUnclosedMonth) {
            return '';
        }
        try {
            const date = parse(earliestUnclosedMonth, 'yyyy-MM', new Date());
            const formattedDate = format(date, 'MMM yyyy').toUpperCase();
            return `Please navigate to ${formattedDate} to close the month.`;
        } catch (error)
        {
            console.error("Error parsing date for tooltip:", error);
            return `Please navigate to ${earliestUnclosedMonth} to close the month.`;
        }
    }, [isCloseButtonDisabled, earliestUnclosedMonth]);

    return (
        <div className="bg-black border-2 border-terminal-gray p-2 flex flex-col">
            {/* --- LINE 1 --- */}
            <div className="flex justify-between items-center w-full">
                <h1 className="font-bold text-terminal-green text-lg">
                    FINAPP
                </h1>
                <div className="flex items-center gap-x-4">
                     <span className="text-terminal-light-gray">
                        PROFILE:{' '}
                        <button
                          onClick={onManageProfilesClick}
                          className="font-semibold text-terminal-cyan hover:bg-terminal-cyan hover:text-terminal-bg px-1"
                        >
                            {profileName}
                        </button>
                    </span>
                    <div className="flex items-center gap-1">
                        <span className="text-terminal-light-gray">DATE:</span>
                        <DatePicker
                            currentMonth={viewMonth}
                            onMonthChange={onViewMonthChange}
                            monthlyData={profile.monthly_data}
                        />
                        {isMonthClosed ? (
                           <span className="text-terminal-red font-bold ml-2">[VIEW MODE]</span>
                        ) : (
                           <span className="text-terminal-green font-bold ml-2">[ACTIVE MODE]</span>
                        )}
                    </div>
                </div>
            </div>

            {/* --- LINE 2 --- */}
            <div className="flex justify-between items-center w-full">
                <span className="text-terminal-light-gray text-xs">
                    STRATEGY: <span className="font-semibold text-terminal-yellow">{strategy}</span>
                </span>
                <div className="flex items-center gap-2">
                    <button
                        onClick={onEditClick}
                        disabled={isMonthClosed}
                        className="text-terminal-yellow hover:bg-terminal-yellow hover:text-terminal-bg px-2 py-0 disabled:opacity-50 disabled:hover:bg-transparent disabled:hover:text-terminal-yellow"
                    >
                        &gt; EDIT_DATA
                    </button>
                    <button
                        onClick={onPrivacyToggle}
                        className="text-terminal-yellow hover:bg-terminal-yellow hover:text-terminal-bg px-2 py-0"
                    >
                        &gt; PRIVACY: {isPrivacyActive ? 'ON' : 'OFF'}
                    </button>
                    {showCloseButton && (
                        <span
                            className={`relative group ${isCloseButtonDisabled ? 'cursor-not-allowed' : ''}`}
                        >
                            <button
                                onClick={onCloseMonth}
                                disabled={isCloseButtonDisabled}
                                className="text-terminal-yellow hover:bg-terminal-yellow hover:text-terminal-bg px-2 py-0 disabled:opacity-50 disabled:hover:bg-transparent disabled:hover:text-terminal-yellow disabled:pointer-events-none"
                            >
                                &gt; CLOSE_MONTH
                            </button>
                             {isCloseButtonDisabled && disabledTooltip && (
                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-max max-w-xs bg-terminal-gray text-terminal-bg p-2 text-xs z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
                                    {disabledTooltip}
                                </div>
                            )}
                        </span>
                    )}
                    <button
                        onClick={onRefresh}
                        disabled={isRefreshing}
                        className="text-terminal-cyan hover:bg-terminal-cyan hover:text-terminal-bg px-2 py-0 disabled:opacity-50"
                    >
                        {isRefreshing ? 'REFRESHING...' : '> REFRESH_DATA'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Header;