import React, { useState, useEffect, useMemo, useCallback } from 'react';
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


const App: React.FC = () => {
    const { profile, setProfile, ...profileManager } = useProfileManager();
    const [viewMonth, setViewMonth] = useState<string>(new Date().toISOString().slice(0, 7));
    const [isLoading, setIsLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);

    useEffect(() => {
        if (profile) {
            setIsLoading(false);
        }
    }, [profile]);
    

    const handleRefreshCrypto = useCallback(async () => {
        if (!profile) return;
        setIsRefreshing(true);
        try {
            const updatedProfile = await refreshCryptoPrices(profile);
            setProfile(updatedProfile);
        } catch (error) {
            console.error("Failed to refresh crypto prices:", error);
        } finally {
            setIsRefreshing(false);
        }
    }, [profile, setProfile]);
    
    useEffect(() => {
      handleRefreshCrypto(); // Initial refresh
      const intervalId = setInterval(handleRefreshCrypto, 300000); // Refresh every 5 minutes
      return () => clearInterval(intervalId);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [profile?.investments.items]);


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

    if (isLoading || !profile || !netWorthSummary || !cashflowSummary) {
        return (
            <div className="flex items-center justify-center min-h-screen text-terminal-green">
                <ArrowPathIcon className="h-12 w-12 animate-spin" />
                <span className="ml-4 text-xl">LOADING SYSTEM...</span>
            </div>
        );
    }
    
    return (
        <div className="min-h-screen bg-terminal-bg p-2 sm:p-4">
            <div className="max-w-7xl mx-auto space-y-4">
                <Header 
                  profile={profile}
                  viewMonth={viewMonth}
                  onViewMonthChange={setViewMonth}
                  onRefresh={handleRefreshCrypto}
                  isRefreshing={isRefreshing}
                  onEditClick={() => setIsEditModalOpen(true)}
                />
                
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    <div className="lg:col-span-3">
                         <NetWorthSummaryPanel summary={netWorthSummary} />
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <MonthlyOverview summary={cashflowSummary} />
                    <NetWorthProjection data={projectionData} viewMonth={viewMonth}/>
                </div>
                
                <SpendingTable profile={profile} viewMonth={viewMonth} />
            </div>
            <EditDataModal
                isOpen={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
                profile={profile}
                manager={profileManager}
            />
        </div>
    );
};

export default App;