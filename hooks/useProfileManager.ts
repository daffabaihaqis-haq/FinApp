

import { useState, useCallback, useEffect, useMemo } from 'react';
import { FinancialProfile, StoredProfile, Cash, IncomeSource, ProjectedExpense, DebtItem, InvestmentItem, PhysicalAsset, Settings, ActualExpense } from '../types';
import { BLANK_DATA, SAMPLE_DATA } from '../services/sampleData';
import * as financialModel from '../services/financialModel';
import { format } from 'date-fns';

const PROFILES_KEY = 'finapp_profiles';
const ACTIVE_PROFILE_ID_KEY = 'finapp_active_profile_id';

/**
 * Validates the structure of a FinancialProfile object.
 * @param profile The object to validate.
 * @returns True if the object conforms to the FinancialProfile structure.
 */
function isValidFinancialProfile(profile: any): profile is FinancialProfile {
    if (typeof profile !== 'object' || profile === null) return false;

    // Check top-level keys
    const hasCash = typeof profile.cash === 'object' && profile.cash !== null && typeof profile.cash.on_hand === 'number';
    const hasIncome = typeof profile.income === 'object' && profile.income !== null && Array.isArray(profile.income.monthly_sources);
    const hasExpenses = typeof profile.expenses === 'object' && profile.expenses !== null && Array.isArray(profile.expenses.projected_monthly);
    const hasDebt = typeof profile.debt === 'object' && profile.debt !== null && Array.isArray(profile.debt.items);
    const hasInvestments = typeof profile.investments === 'object' && profile.investments !== null && Array.isArray(profile.investments.items);
    const hasPhysicalAssets = Array.isArray(profile.physical_assets);
    const hasMonthlyData = typeof profile.monthly_data === 'object' && profile.monthly_data !== null;
    
    // Check settings object
    const hasSettings = typeof profile.settings === 'object' && profile.settings !== null &&
        typeof profile.settings.annual_investment_growth_rate === 'number' &&
        typeof profile.settings.annual_salary_increase_rate === 'number' &&
        ['none', 'avalanche', 'snowball'].includes(profile.settings.debt_strategy) &&
        typeof profile.settings.extra_debt_payment === 'number' &&
        typeof profile.settings.use_surplus_for_debt === 'boolean';

    return hasCash && hasIncome && hasExpenses && hasDebt && hasInvestments && hasPhysicalAssets && hasSettings && hasMonthlyData;
}

/**
 * Validates the structure of a StoredProfile object.
 * @param storedProfile The object to validate.
 * @returns True if the object conforms to the StoredProfile structure.
 */
function isValidStoredProfile(storedProfile: any): storedProfile is StoredProfile {
    if (typeof storedProfile !== 'object' || storedProfile === null) return false;

    const hasId = typeof storedProfile.id === 'string';
    const hasName = typeof storedProfile.name === 'string';
    const hasProfile = isValidFinancialProfile(storedProfile.profile);

    return hasId && hasName && hasProfile;
}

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

/**
 * Migrates a legacy FinancialProfile JSON to the current schema.
 * - Adds default `cash` and `settings` objects if missing.
 * - Injects a unique `id` into every list item that lacks one.
 * @param legacyData The raw, parsed object from a legacy JSON file.
 * @returns A FinancialProfile object that conforms to the current schema.
 */
const migrateLegacyProfile = (legacyData: any): FinancialProfile => {
    // Start with a blank slate and merge legacy data to ensure all top-level keys exist.
    const migratedProfile: FinancialProfile = {
        ...BLANK_DATA,
        ...legacyData,
        // Deep merge nested objects to be safe
        cash: { ...BLANK_DATA.cash, ...legacyData.cash },
        settings: { ...BLANK_DATA.settings, ...legacyData.settings },
        income: { ...BLANK_DATA.income, ...legacyData.income },
        expenses: { ...BLANK_DATA.expenses, ...legacyData.expenses },
        debt: { ...BLANK_DATA.debt, ...legacyData.debt },
        investments: { ...BLANK_DATA.investments, ...legacyData.investments },
    };

    const addId = <T extends {}>(item: T): T & { id: string } => ({ ...item, id: crypto.randomUUID() });

    // Safely inject IDs into list items if they don't have one
    const addIdIfNeeded = <T extends {}>(item: T): T & { id: string } => ('id' in item ? item as T & { id: string } : addId(item));

    if (Array.isArray(migratedProfile.income.monthly_sources)) {
        migratedProfile.income.monthly_sources = migratedProfile.income.monthly_sources.map(addIdIfNeeded);
    }
    if (Array.isArray(migratedProfile.expenses.projected_monthly)) {
        migratedProfile.expenses.projected_monthly = migratedProfile.expenses.projected_monthly.map(addIdIfNeeded);
    }
    if (Array.isArray(migratedProfile.debt.items)) {
        migratedProfile.debt.items = migratedProfile.debt.items.map(addIdIfNeeded);
    }
    if (Array.isArray(migratedProfile.investments.items)) {
        migratedProfile.investments.items = migratedProfile.investments.items.map(addIdIfNeeded);
    }
    if (Array.isArray(migratedProfile.physical_assets)) {
        migratedProfile.physical_assets = migratedProfile.physical_assets.map(addIdIfNeeded);
    }

    // Inject IDs for nested actual_expenses
    if (migratedProfile.monthly_data) {
        for (const monthKey in migratedProfile.monthly_data) {
            const month = migratedProfile.monthly_data[monthKey];
            if (month && Array.isArray(month.actual_expenses)) {
                month.actual_expenses = month.actual_expenses.map(addIdIfNeeded);
            }
        }
    }

    return migratedProfile;
};


export const useProfileManager = () => {
    const [profiles, setProfiles] = useState<StoredProfile[]>([]);
    const [activeProfileId, setActiveProfileId] = useState<string | null>(null);

    useEffect(() => {
        let loadedProfiles: StoredProfile[] = [];
        let invalidProfileCount = 0;
        try {
            const storedProfilesJSON = localStorage.getItem(PROFILES_KEY);
            if (storedProfilesJSON) {
                const parsedProfiles = JSON.parse(storedProfilesJSON);
                if (Array.isArray(parsedProfiles)) {
                    loadedProfiles = parsedProfiles.filter(p => {
                        const isValid = isValidStoredProfile(p);
                        if (!isValid) {
                            invalidProfileCount++;
                        }
                        return isValid;
                    });
                }
            }
        } catch (error) {
            console.error("Failed to parse or validate profiles from localStorage", error);
            // On parsing error, loadedProfiles will be empty, leading to a default profile.
        }

        if (invalidProfileCount > 0) {
            alert(`${invalidProfileCount} profile(s) could not be loaded due to invalid or corrupted data. They have been ignored.`);
        }

        try {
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
        } catch (error) {
            console.error("Failed to migrate profiles after validation", error);
            // If migration fails on a valid profile, something is wrong with the migration logic.
            // We will proceed with the un-migrated but valid profiles.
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
            const loadedData = JSON.parse(jsonContent);
            let profileToLoad: FinancialProfile;

            // Robustly detect legacy format by checking for missing `settings` or missing `id` on list items.
            const isLegacy = !loadedData.settings || (loadedData.debt?.items?.length > 0 && loadedData.debt.items[0].id === undefined);

            if (isLegacy) {
                console.log("Legacy profile format detected. Running migration...");
                profileToLoad = migrateLegacyProfile(loadedData);
            } else {
                profileToLoad = loadedData;
            }

            if (!isValidFinancialProfile(profileToLoad)) {
                throw new Error("Invalid or corrupted profile file format.");
            }
            
            const profileName = fileName.replace(/\.json$/i, '');
            const newProfile: StoredProfile = {
                id: crypto.randomUUID(),
                name: profileName,
                profile: financialModel.checkAndCloseDebts(profileToLoad)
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