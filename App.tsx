
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { NetWorthSummary } from './types';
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
    const { profile, profileInfo, profiles, setProfile, ...profileManager } = useProfileManager();
    const [viewMonth, setViewMonth] = useState<string>(new Date().toISOString().slice(0, 7));
    const [isLoading, setIsLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
    const [isPrivacyActive, setIsPrivacyActive] = useState(true); // Default to on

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


    const netWorthSummary: NetWorthSummary | null = useMemo(() => {
        if (!profile) return null;
        return financialModel.getNetWorthSummaryForMonth(profile, viewMonth);
    }, [profile, viewMonth]);
    
    const cashflowSummary = useMemo(() => {
        if (!profile) return null;
        return financialModel.getMonthlyCashflowSummary(profile, viewMonth);
    }, [profile, viewMonth]);
    
    const projectionData = useMemo(() => {
        if (!profile) return [];
        const simProfile = financialModel.checkAndCloseDebts(profile);
        return financialModel.runDebtSimulation(simProfile, 5, viewMonth);
    }, [profile, viewMonth]);

    if (isLoading || !profile || !netWorthSummary || !cashflowSummary || !profileInfo) {
        return (
            <div className="flex items-center justify-center min-h-screen text-terminal-green">
                <ArrowPathIcon className="h-12 w-12 animate-spin" />
                <span className="ml-4">LOADING SYSTEM...</span>
            </div>
        );
    }
    
    return (
        <div className="min-h-screen bg-terminal-bg p-2">
            <div className="max-w-7xl mx-auto space-y-1">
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
                />
                
                <NetWorthSummaryPanel summary={netWorthSummary} isPrivacyActive={isPrivacyActive} />
                <MonthlyOverview summary={cashflowSummary} isPrivacyActive={isPrivacyActive} />
                <NetWorthProjection data={projectionData} viewMonth={viewMonth} isPrivacyActive={isPrivacyActive}/>
                <SpendingTable profile={profile} viewMonth={viewMonth} isPrivacyActive={isPrivacyActive} />
            </div>
            <EditDataModal
                isOpen={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
                profile={profile}
                manager={profileManager}
                viewMonth={viewMonth}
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