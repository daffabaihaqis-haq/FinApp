import React from 'react';
import { FinancialProfile } from '../types';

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
}

const Header: React.FC<HeaderProps> = ({ profile, profileName, viewMonth, onViewMonthChange, onRefresh, isRefreshing, onEditClick, onManageProfilesClick, isPrivacyActive, onPrivacyToggle }) => {
    const { settings } = profile;
    const strategy = settings.debt_strategy.toUpperCase();

    const handleMonthChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        onViewMonthChange(e.target.value);
    };

    return (
        <div className="bg-black border-2 border-terminal-gray p-2 flex flex-col sm:flex-row justify-between items-center space-y-2 sm:space-y-0">
            <h1 className="font-bold text-terminal-green text-lg">
                FINAPP_v1.0
            </h1>
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
                <span className="text-terminal-light-gray">
                    PROFILE: <span className="font-semibold text-terminal-cyan">{profileName}</span>
                </span>
                <span className="text-terminal-light-gray">
                    STRATEGY: <span className="font-semibold text-terminal-yellow">{strategy}</span>
                </span>
                <div className="flex items-center gap-1">
                    <label htmlFor="view-month" className="text-terminal-light-gray">DATE:</label>
                    <input
                        id="view-month"
                        type="month"
                        value={viewMonth}
                        onChange={handleMonthChange}
                        className="bg-terminal-bg border border-terminal-gray rounded-none px-2 py-0.5 focus:ring-1 focus:ring-terminal-green focus:border-terminal-green"
                    />
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={onManageProfilesClick}
                        className="text-terminal-yellow hover:bg-terminal-yellow hover:text-terminal-bg px-2 py-0"
                    >
                        &gt; MANAGE_PROFILES
                    </button>
                    <button
                        onClick={onEditClick}
                        className="text-terminal-yellow hover:bg-terminal-yellow hover:text-terminal-bg px-2 py-0"
                    >
                        &gt; EDIT_DATA
                    </button>
                    <button
                        onClick={onPrivacyToggle}
                        className="text-terminal-yellow hover:bg-terminal-yellow hover:text-terminal-bg px-2 py-0"
                    >
                        &gt; PRIVACY: {isPrivacyActive ? 'ON' : 'OFF'}
                    </button>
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