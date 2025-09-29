import { useState, useCallback, useEffect, useMemo } from 'react';
import { FinancialProfile, StoredProfile, Cash, IncomeSource, ProjectedExpense, DebtItem, InvestmentItem, PhysicalAsset, Settings, ActualExpense } from '../types';
import { SAMPLE_DATA } from '../services/sampleData';
import * as financialModel from '../services/financialModel';

const PROFILES_KEY = 'finapp_profiles';
const ACTIVE_PROFILE_ID_KEY = 'finapp_active_profile_id';

export const useProfileManager = () => {
    const [profiles, setProfiles] = useState<StoredProfile[]>([]);
    const [activeProfileId, setActiveProfileId] = useState<string | null>(null);

    useEffect(() => {
        let loadedProfiles: StoredProfile[] = [];
        try {
            const storedProfilesJSON = localStorage.getItem(PROFILES_KEY);
            if (storedProfilesJSON) {
                loadedProfiles = JSON.parse(storedProfilesJSON);
            }
        } catch (error) {
            console.error("Failed to parse profiles from localStorage", error);
        }

        if (loadedProfiles.length === 0) {
            const defaultProfile: StoredProfile = {
                id: crypto.randomUUID(),
                name: "Sample Profile",
                profile: financialModel.checkAndCloseDebts(SAMPLE_DATA)
            };
            loadedProfiles.push(defaultProfile);
        }
        setProfiles(loadedProfiles);

        const storedActiveId = localStorage.getItem(ACTIVE_PROFILE_ID_KEY);
        if (storedActiveId && loadedProfiles.some(p => p.id === storedActiveId)) {
            setActiveProfileId(storedActiveId);
        } else if (loadedProfiles.length > 0) {
            setActiveProfileId(loadedProfiles[0].id);
        }
    }, []);

    useEffect(() => {
        if (profiles.length > 0) {
            localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles));
        }
        if (activeProfileId) {
            localStorage.setItem(ACTIVE_PROFILE_ID_KEY, activeProfileId);
        }
    }, [profiles, activeProfileId]);

    const activeProfile = useMemo(() => {
        return profiles.find(p => p.id === activeProfileId) || null;
    }, [profiles, activeProfileId]);

    const setProfile = useCallback((updater: (profile: FinancialProfile) => FinancialProfile) => {
        if (!activeProfileId) return;
        setProfiles(prev => prev.map(p => 
            p.id === activeProfileId 
                ? { ...p, profile: updater(p.profile) } 
                : p
        ));
    }, [activeProfileId]);
    
    const updateProfileData = useCallback((newProfileData: FinancialProfile) => {
         if (!activeProfileId) return;
         setProfiles(prev => prev.map(p => 
            p.id === activeProfileId
                ? { ...p, profile: newProfileData }
                : p
         ));
    }, [activeProfileId]);

    const updateCash = useCallback((on_hand: number) => {
        setProfile(profile => ({ ...profile, cash: { on_hand } }));
    }, [setProfile]);

    const saveListItem = useCallback(<T extends {id: string}>(
        listKey: 'income' | 'expenses' | 'debt' | 'investments' | 'physical_assets', 
        item: T
    ) => {
        setProfile(profile => {
            let newList;
            if (listKey === 'physical_assets') {
                const list = profile.physical_assets;
                const index = list.findIndex(i => i.id === item.id);
                 if (index > -1) {
                    newList = [...list];
                    newList[index] = item as unknown as PhysicalAsset;
                } else {
                    newList = [...list, item as unknown as PhysicalAsset];
                }
                return { ...profile, physical_assets: newList };
            } else {
                 const listContainer = profile[listKey] as { items?: any[], monthly_sources?: any[], projected_monthly?: any[] };
                 const items = listContainer.items || listContainer.monthly_sources || listContainer.projected_monthly;
                 const index = items.findIndex((i: any) => i.id === item.id);

                 let newItems;
                 if (index > -1) {
                    newItems = [...items];
                    newItems[index] = item;
                } else {
                    newItems = [...items, item];
                }
                 const keyToUpdate = listContainer.items ? 'items' : (listContainer.monthly_sources ? 'monthly_sources' : 'projected_monthly');
                 newList = { ...listContainer, [keyToUpdate]: newItems };
                 return { ...profile, [listKey]: newList };
            }
        });
    }, [setProfile]);

    const deleteListItem = useCallback((
        listKey: 'income' | 'expenses' | 'debt' | 'investments' | 'physical_assets', 
        id: string
    ) => {
         setProfile(profile => {
            let newList;
             if (listKey === 'physical_assets') {
                const list = profile.physical_assets;
                newList = list.filter(i => i.id !== id);
                return { ...profile, physical_assets: newList };
            } else {
                const listContainer = profile[listKey] as { items?: any[], monthly_sources?: any[], projected_monthly?: any[] };
                const items = listContainer.items || listContainer.monthly_sources || listContainer.projected_monthly;
                const newItems = items.filter((i: any) => i.id !== id);
                
                const keyToUpdate = listContainer.items ? 'items' : (listContainer.monthly_sources ? 'monthly_sources' : 'projected_monthly');
                newList = { ...listContainer, [keyToUpdate]: newItems };
                
                return { ...profile, [listKey]: newList };
            }
        });
    }, [setProfile]);
    
    const saveSettings = useCallback((settings: Settings) => {
        setProfile(profile => ({ ...profile, settings }));
    }, [setProfile]);

    const saveActualExpense = useCallback((month: string, expense: ActualExpense) => {
        setProfile(profile => {
            const newProfile = { ...profile };
            const monthData = newProfile.monthly_data[month] || { actual_expenses: [], paid_statuses: {}, is_closed: false };
            const expenses = [...monthData.actual_expenses];
            const index = expenses.findIndex(e => e.id === expense.id);

            if (index > -1) {
                expenses[index] = expense;
            } else {
                expenses.push(expense);
            }
            
            newProfile.monthly_data = {
                ...newProfile.monthly_data,
                [month]: { ...monthData, actual_expenses: expenses }
            };
            
            return newProfile;
        });
    }, [setProfile]);

    const deleteActualExpense = useCallback((month: string, expenseId: string) => {
        setProfile(profile => {
            const newProfile = { ...profile };
            const monthData = newProfile.monthly_data[month];
            if (!monthData) return profile;

            const expenses = monthData.actual_expenses.filter(e => e.id !== expenseId);
            
            newProfile.monthly_data = {
                ...newProfile.monthly_data,
                [month]: { ...monthData, actual_expenses: expenses }
            };

            return newProfile;
        });
    }, [setProfile]);

    // --- New Profile Management Functions ---
    const switchProfile = useCallback((id: string) => {
        if (profiles.some(p => p.id === id)) {
            setActiveProfileId(id);
        }
    }, [profiles]);

    const createNewProfile = useCallback((name: string) => {
        const newProfileData: FinancialProfile = JSON.parse(JSON.stringify(SAMPLE_DATA));
        newProfileData.monthly_data = {}; // Start with clean monthly data

        const newProfile: StoredProfile = {
            id: crypto.randomUUID(),
            name,
            profile: financialModel.checkAndCloseDebts(newProfileData)
        };
        setProfiles(prev => [...prev, newProfile]);
        setActiveProfileId(newProfile.id);
    }, []);

    const deleteProfile = useCallback((id: string) => {
        const remainingProfiles = profiles.filter(p => p.id !== id);
        if (remainingProfiles.length === 0) {
            alert("Cannot delete the last profile.");
            return;
        }
        
        setProfiles(remainingProfiles);
        if (activeProfileId === id) {
            setActiveProfileId(remainingProfiles[0].id);
        }
    }, [profiles, activeProfileId]);

    const loadProfileFromFile = useCallback(async (jsonContent: string, fileName: string): Promise<{ success: boolean; error?: string }> => {
        try {
            const loadedProfileData: FinancialProfile = JSON.parse(jsonContent);
            if (!loadedProfileData.cash || !loadedProfileData.settings) {
                throw new Error("Invalid profile file format.");
            }
            
            const profileName = fileName.replace(/\.json$/i, '');
            const newProfile: StoredProfile = {
                id: crypto.randomUUID(),
                name: profileName,
                profile: financialModel.checkAndCloseDebts(loadedProfileData)
            };
            setProfiles(prev => [...prev, newProfile]);
            setActiveProfileId(newProfile.id);
            return { success: true };
        } catch (error) {
            console.error("Failed to load profile from file:", error);
            return { success: false, error: (error as Error).message };
        }
    }, []);

    return { 
        profile: activeProfile?.profile,
        profileInfo: activeProfile,
        profiles,
        setProfile: updateProfileData,
        switchProfile,
        createNewProfile,
        deleteProfile,
        loadProfileFromFile,
        updateCash,
        saveIncomeSource: (item: IncomeSource) => saveListItem('income', item),
        deleteIncomeSource: (id: string) => deleteListItem('income', id),
        saveProjectedExpense: (item: ProjectedExpense) => saveListItem('expenses', item),
        deleteProjectedExpense: (id: string) => deleteListItem('expenses', id),
        saveDebtItem: (item: DebtItem) => saveListItem('debt', item),
        deleteDebtItem: (id: string) => deleteListItem('debt', id),
        saveInvestmentItem: (item: InvestmentItem) => saveListItem('investments', item),
        deleteInvestmentItem: (id: string) => deleteListItem('investments',id),
        savePhysicalAsset: (item: PhysicalAsset) => saveListItem('physical_assets', item),
        deletePhysicalAsset: (id:string) => deleteListItem('physical_assets', id),
        saveSettings,
        saveActualExpense,
        deleteActualExpense
    };
};