import { useState, useCallback, useEffect, useMemo } from 'react';
import { FinancialProfile, StoredProfile, Cash, IncomeSource, ProjectedExpense, DebtItem, InvestmentItem, PhysicalAsset, Settings, ActualExpense } from '../types';
import { BLANK_DATA, SAMPLE_DATA } from '../services/sampleData';
import * as financialModel from '../services/financialModel';
import { format } from 'date-fns';

const PROFILES_KEY = 'finapp_profiles';
const ACTIVE_PROFILE_ID_KEY = 'finapp_active_profile_id';

/**
 * Normalizes a sample profile's monthly data to the current real-world month.
 * This prevents new profiles from being created with outdated historical data,
 * ensuring the user can always interact with the current month from a fresh start.
 * @param profileData The raw sample FinancialProfile.
 * @returns A new FinancialProfile with monthly_data adjusted to the current month.
 */
const initializeProfileMonthlyData = (profileData: FinancialProfile): FinancialProfile => {
    const newProfile = JSON.parse(JSON.stringify(profileData));
    const currentMonth = format(new Date(), 'yyyy-MM');

    // Take the sample data from the first key, regardless of what it is.
    const sampleMonthKey = Object.keys(newProfile.monthly_data)[0];
    const sampleMonthData = sampleMonthKey ? newProfile.monthly_data[sampleMonthKey] : null;

    // Reset monthly_data
    newProfile.monthly_data = {};

    if (sampleMonthData) {
        // Move sample expenses to the current month, updating their dates
        const updatedExpenses = sampleMonthData.actual_expenses.map((exp: ActualExpense) => ({
            ...exp,
            date: exp.date.replace(/^\d{4}-\d{2}/, currentMonth) // Replace YYYY-MM
        }));

        newProfile.monthly_data[currentMonth] = {
            ...sampleMonthData,
            actual_expenses: updatedExpenses,
            is_closed: false // Ensure it's not closed
        };
    } else {
        // If no sample month data, create a clean entry for the current month
         newProfile.monthly_data[currentMonth] = {
            actual_expenses: [],
            paid_statuses: {},
            is_closed: false
        };
    }
    
    return newProfile;
};


export const useProfileManager = () => {
    const [profiles, setProfiles] = useState<StoredProfile[]>([]);
    const [activeProfileId, setActiveProfileId] = useState<string | null>(null);

    useEffect(() => {
        let loadedProfiles: StoredProfile[] = [];
        try {
            const storedProfilesJSON = localStorage.getItem(PROFILES_KEY);
            if (storedProfilesJSON) {
                loadedProfiles = JSON.parse(storedProfilesJSON);
                
                const currentMonthStr = format(new Date(), 'yyyy-MM');

                // MIGRATION: Auto-close past months for existing profiles to fix state.
                loadedProfiles = loadedProfiles.map(p => {
                    let profile = p.profile;
                    const monthsToClose = Object.keys(profile.monthly_data)
                        .filter(m => !profile.monthly_data[m].is_closed && m < currentMonthStr)
                        .sort();
                    
                    if (monthsToClose.length > 0) {
                        console.log(`MIGRATING PROFILE: "${p.name}". Auto-closing past months:`, monthsToClose);
                        for (const month of monthsToClose) {
                            const result = financialModel.closeMonth(profile, month);
                            profile = result.newProfile;
                        }
                        return { ...p, profile };
                    }
                    return p;
                });
            }
        } catch (error) {
            console.error("Failed to parse or migrate profiles from localStorage", error);
        }

        if (loadedProfiles.length === 0) {
            const defaultProfile: StoredProfile = {
                id: crypto.randomUUID(),
                name: "Default Profile",
                profile: financialModel.checkAndCloseDebts(initializeProfileMonthlyData(SAMPLE_DATA))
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

    const setProfileUpdater = useCallback((updater: (profile: FinancialProfile) => FinancialProfile) => {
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
        setProfileUpdater(profile => ({ ...profile, cash: { on_hand } }));
    }, [setProfileUpdater]);

    const saveListItem = useCallback(<T extends {id: string}>(
        listKey: 'income' | 'expenses' | 'debt' | 'investments' | 'physical_assets', 
        item: T
    ) => {
        setProfileUpdater(profile => {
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
    }, [setProfileUpdater]);

    const deleteListItem = useCallback((
        listKey: 'income' | 'expenses' | 'debt' | 'investments' | 'physical_assets', 
        id: string
    ) => {
         setProfileUpdater(profile => {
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
    }, [setProfileUpdater]);
    
    const saveSettings = useCallback((settings: Settings) => {
        setProfileUpdater(profile => ({ ...profile, settings }));
    }, [setProfileUpdater]);

    const saveActualExpense = useCallback((month: string, expense: ActualExpense) => {
        setProfileUpdater(profile => {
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
    }, [setProfileUpdater]);

    const deleteActualExpense = useCallback((month: string, expenseId: string) => {
        setProfileUpdater(profile => {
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
    }, [setProfileUpdater]);
    
    const closeMonth = useCallback((month: string): string | undefined => {
        if (!activeProfile) return;
        const { newProfile, nextMonth } = financialModel.closeMonth(activeProfile.profile, month);
        updateProfileData(newProfile);
        return nextMonth;
    }, [activeProfile, updateProfileData]);


    // --- New Profile Management Functions ---
    const switchProfile = useCallback((id: string) => {
        if (profiles.some(p => p.id === id)) {
            setActiveProfileId(id);
        }
    }, [profiles]);

    const createNewProfile = useCallback((name: string) => {
        const newProfile: StoredProfile = {
            id: crypto.randomUUID(),
            name,
            profile: financialModel.checkAndCloseDebts(initializeProfileMonthlyData(BLANK_DATA))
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
        closeMonth,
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