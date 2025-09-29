import { useState, useCallback } from 'react';
import { FinancialProfile, Cash, IncomeSource, ProjectedExpense, DebtItem, InvestmentItem, PhysicalAsset, Settings, ActualExpense } from '../types';
import { SAMPLE_DATA } from '../services/sampleData';
import * as financialModel from '../services/financialModel';

type ProfileUpdater<T> = (id: string, item: T) => void;
type ProfileDeleter = (id: string) => void;
type ProfileCreator<T> = (item: Omit<T, 'id'>) => void;

export const useProfileManager = () => {
    const [profile, setProfile] = useState<FinancialProfile | null>(() => {
        const loadedProfile = financialModel.checkAndCloseDebts(SAMPLE_DATA);
        return loadedProfile;
    });

    const updateCash = useCallback((on_hand: number) => {
        setProfile(prev => prev ? { ...prev, cash: { on_hand } } : null);
    }, []);
    
    // Generic list item saver
    const saveListItem = useCallback(<T extends {id: string}>(
        listKey: 'income' | 'expenses' | 'debt' | 'investments' | 'physical_assets', 
        item: T
    ) => {
        setProfile(prev => {
            if (!prev) return null;

            let newList;
            if (listKey === 'physical_assets') {
                const list = prev.physical_assets;
                const index = list.findIndex(i => i.id === item.id);
                 if (index > -1) {
                    newList = [...list];
                    // FIX: Use `as unknown as Type` for safer casting from a generic type.
                    newList[index] = item as unknown as PhysicalAsset;
                } else {
                    // FIX: Use `as unknown as Type` for safer casting from a generic type.
                    newList = [...list, item as unknown as PhysicalAsset];
                }
                return { ...prev, physical_assets: newList };
            } else {
                 const listContainer = prev[listKey] as { items?: any[], monthly_sources?: any[], projected_monthly?: any[] };
                 const items = listContainer.items || listContainer.monthly_sources || listContainer.projected_monthly;
                 const index = items.findIndex((i: any) => i.id === item.id);

                 if (index > -1) {
                    const newItems = [...items];
                    newItems[index] = item;
                    newList = { ...listContainer, [listContainer.items ? 'items' : (listContainer.monthly_sources ? 'monthly_sources' : 'projected_monthly')]: newItems };
                } else {
                    const newItems = [...items, item];
                     newList = { ...listContainer, [listContainer.items ? 'items' : (listContainer.monthly_sources ? 'monthly_sources' : 'projected_monthly')]: newItems };
                }
                return { ...prev, [listKey]: newList };
            }
        });
    }, []);

    // Generic list item deleter
    const deleteListItem = useCallback((
        listKey: 'income' | 'expenses' | 'debt' | 'investments' | 'physical_assets', 
        id: string
    ) => {
         setProfile(prev => {
            if (!prev) return null;

            let newList;
             if (listKey === 'physical_assets') {
                const list = prev.physical_assets;
                newList = list.filter(i => i.id !== id);
                return { ...prev, physical_assets: newList };
            } else {
                const listContainer = prev[listKey] as { items?: any[], monthly_sources?: any[], projected_monthly?: any[] };
                const items = listContainer.items || listContainer.monthly_sources || listContainer.projected_monthly;
                const newItems = items.filter((i: any) => i.id !== id);
                
                newList = { ...listContainer, [listContainer.items ? 'items' : (listContainer.monthly_sources ? 'monthly_sources' : 'projected_monthly')]: newItems };
                
                return { ...prev, [listKey]: newList };
            }
        });
    }, []);
    
    const saveSettings = useCallback((settings: Settings) => {
        setProfile(prev => (prev ? { ...prev, settings } : null));
    }, []);

    const saveActualExpense = useCallback((month: string, expense: ActualExpense) => {
        setProfile(prev => {
            if (!prev) return null;
            const newProfile = { ...prev };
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
    }, []);

    const deleteActualExpense = useCallback((month: string, expenseId: string) => {
        setProfile(prev => {
            if (!prev) return null;
            const newProfile = { ...prev };
            const monthData = newProfile.monthly_data[month];
            if (!monthData) return prev;

            const expenses = monthData.actual_expenses.filter(e => e.id !== expenseId);
            
            newProfile.monthly_data = {
                ...newProfile.monthly_data,
                [month]: { ...monthData, actual_expenses: expenses }
            };

            return newProfile;
        });
    }, []);


    return { 
        profile, 
        setProfile,
        updateCash,
        saveIncomeSource: (item: IncomeSource) => saveListItem('income', item),
        deleteIncomeSource: (id: string) => deleteListItem('income', id),
        saveProjectedExpense: (item: ProjectedExpense) => saveListItem('expenses', item),
        deleteProjectedExpense: (id: string) => deleteListItem('expenses', id),
        saveDebtItem: (item: DebtItem) => saveListItem('debt', item),
        deleteDebtItem: (id: string) => deleteListItem('debt', id),
        saveInvestmentItem: (item: InvestmentItem) => saveListItem('investments', item),
        deleteInvestmentItem: (id: string) => deleteListItem('investments', id),
        savePhysicalAsset: (item: PhysicalAsset) => saveListItem('physical_assets', item),
        deletePhysicalAsset: (id:string) => deleteListItem('physical_assets', id),
        saveSettings,
        saveActualExpense,
        deleteActualExpense
    };
};