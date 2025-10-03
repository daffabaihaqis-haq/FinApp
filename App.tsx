
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { NetWorthSummary, CashflowSummary } from './types';
import * as financialModel from './services/financialModel';
import Header from './components/Header';
import NetWorthSummaryPanel from './components/NetWorthSummaryPanel';
import MonthlyOverview from './components/MonthlyOverview';
import SpendingTable from './components/SpendingTable';
import NetWorthProjection from './components/NetWorthProjection';
import { refreshCryptoPrices } from './services/cryptoService';
import { ArrowPathIcon } from '@heroicons/react/24/solid';
import { useProfileManager } from './hooks/useProfileManager';
import EditDataModal from './components/modals/EditDataModal';
import ProfileManagerModal from './components/modals/ProfileManagerModal';


const App: React.FC = () => {
    const { profile, profileInfo, profiles, setProfile, closeMonth, ...profileManager } = useProfileManager();
    const [viewMonth, setViewMonth] = useState<string>(new Date().toISOString().slice(0, 7));
    const [isLoading, setIsLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
    const [isPrivacyActive, setIsPrivacyActive] = useState(true); // Default to on
    const [monthToNavigate, setMonthToNavigate] = useState<string | null>(null);

    // Use a ref to hold the latest profile to prevent refresh loops
    const profileRef = useRef(profile);
    useEffect(() => {
        profileRef.current = profile;
    });

    useEffect(() => {
        if (profile) {
            setIsLoading(false);
        }
    }, [profile]);
    

    const handleRefreshCrypto = useCallback(async () => {
        if (!profileRef.current) return;
        setIsRefreshing(true);
        try {
            const updatedProfile = await refreshCryptoPrices(profileRef.current);
            setProfile(updatedProfile);
        // FIX: Corrected syntax for the try-catch block.
        } catch (error) {
            console.error("Failed to refresh crypto prices:", error);
        } finally {
            setIsRefreshing(false);
        }
    }, [setProfile]);
    
    useEffect(() => {
      if (profile) { // Only run if a profile is loaded
        handleRefreshCrypto(); // Initial refresh
        const intervalId = setInterval(handleRefreshCrypto, 300000); // Refresh every 5 minutes
        return () => clearInterval(intervalId);
      }
    }, [profile, handleRefreshCrypto]);

    const isMonthClosed = useMemo(() => {
        return profile?.monthly_data[viewMonth]?.is_closed || false;
    }, [profile, viewMonth]);
    
    const earliestUnclosedMonth = useMemo(() => {
        if (!profile) return null;
        const monthsWithData = Object.keys(profile.monthly_data);
        const currentRealMonth = new Date().toISOString().slice(0, 7);
        const allMonthsToCheck = [...new Set([...monthsWithData, currentRealMonth])].sort();
        return allMonthsToCheck.find(m => !profile.monthly_data[m]?.is_closed) || null;
    }, [profile]);
    
    const canCloseMonth = viewMonth === earliestUnclosedMonth;

    const handleCloseMonth = useCallback(() => {
        if (canCloseMonth && viewMonth) {
            if (window.confirm(`Are you sure you want to close ${viewMonth}? This will create a permanent record for the month and cannot be undone.`)) {
                const nextMonth = closeMonth(viewMonth);
                if (nextMonth) {
                    // Set the trigger state instead of navigating directly
                    setMonthToNavigate(nextMonth);
                }
            }
        }
    }, [canCloseMonth, viewMonth, closeMonth, setViewMonth]);

    useEffect(() => {
        if (monthToNavigate) {
            setViewMonth(monthToNavigate);
            // Reset the trigger after navigation
            setMonthToNavigate(null);
        }
    }, [monthToNavigate]);

    const profileForView = useMemo(() => {
        if (!profile) return null;
        return financialModel.getProfileForMonthView(profile, viewMonth);
    }, [profile, viewMonth]);
    
    const startingBalancesForView = useMemo(() => {
        if (!profile) return {};
        return financialModel.projectBalancesToMonth(profile, viewMonth);
    }, [profile, viewMonth]);

    const netWorthSummary: NetWorthSummary | null = useMemo(() => {
        if (!profileForView) return null;
        return financialModel.getNetWorthSummaryForMonth(profile, viewMonth);
    }, [profile, profileForView, viewMonth]);
    
    const cashflowSummary: CashflowSummary | null = useMemo(() => {
        if (!profileForView) return null;
        return financialModel.getMonthlyCashflowSummary(profile, viewMonth);
    }, [profile, profileForView, viewMonth]);
    
    const projectionData = useMemo(() => {
        if (!profile) return [];
        const simProfile = financialModel.checkAndCloseDebts(profile);
        return financialModel.runDebtSimulation(simProfile, 5, viewMonth);
    }, [profile, viewMonth]);

    if (isLoading || !profile || !profileForView || !netWorthSummary || !cashflowSummary || !profileInfo) {
        return (
            <div className="flex items-center justify-center min-h-screen text-terminal-green">
                <ArrowPathIcon className="h-12 w-12 animate-spin" />
                <span className="ml-4">LOADING SYSTEM...</span>
            </div>
        );
    }
    
    return (
        <div className="min-h-screen bg-terminal-bg p-2">
            <div className="max-w-4xl mx-auto space-y-1">
                <Header 
                  profile={profile}
                  profileName={profileInfo.name}
                  viewMonth={viewMonth}
                  onViewMonthChange={setViewMonth}
                  onRefresh={handleRefreshCrypto}
                  isRefreshing={isRefreshing}
                  onEditClick={() => setIsEditModalOpen(true)}
                  onManageProfilesClick={() => setIsProfileModalOpen(true)}
                  isPrivacyActive={isPrivacyActive}
                  onPrivacyToggle={() => setIsPrivacyActive(p => !p)}
                  isMonthClosed={isMonthClosed}
                  earliestUnclosedMonth={earliestUnclosedMonth}
                  onCloseMonth={handleCloseMonth}
                />
                
                <NetWorthSummaryPanel summary={netWorthSummary} isPrivacyActive={isPrivacyActive} />
                <MonthlyOverview summary={cashflowSummary} isPrivacyActive={isPrivacyActive} />
                <SpendingTable 
                    profile={profileForView} 
                    viewMonth={viewMonth} 
                    isPrivacyActive={isPrivacyActive} 
                    startingBalances={startingBalancesForView}
                />
                <NetWorthProjection data={projectionData} viewMonth={viewMonth} isPrivacyActive={isPrivacyActive}/>
            </div>
            <EditDataModal
                isOpen={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
                profile={profile}
                manager={profileManager}
                viewMonth={viewMonth}
                isPrivacyActive={isPrivacyActive}
            />
            <ProfileManagerModal
                isOpen={isProfileModalOpen}
                onClose={() => setIsProfileModalOpen(false)}
                profiles={profiles}
                activeProfileId={profileInfo.id}
                manager={profileManager}
            />
        </div>
    );
};

export default App;