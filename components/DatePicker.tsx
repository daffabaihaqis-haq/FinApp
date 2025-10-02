
import React, { useState, useEffect, useRef } from 'react';
// FIX: Import `parse` from its specific submodule `date-fns/parse` to resolve the export error.
import { format, getYear, getMonth } from 'date-fns';
import parse from 'date-fns/parse';
import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/solid';
import { FinancialProfile } from '../types';

const MONTHS = [
    'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'
];

interface DatePickerProps {
    currentMonth: string; // YYYY-MM
    onMonthChange: (month: string) => void;
    monthlyData: FinancialProfile['monthly_data'];
}

const DatePicker: React.FC<DatePickerProps> = ({ currentMonth, onMonthChange, monthlyData }) => {
    const [isOpen, setIsOpen] = useState(false);
    const wrapperRef = useRef<HTMLDivElement>(null);
    
    const currentDate = parse(currentMonth, 'yyyy-MM', new Date());
    const [displayYear, setDisplayYear] = useState(getYear(currentDate));
    const realCurrentMonth = format(new Date(), 'yyyy-MM');

    // Click outside to close
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [wrapperRef]);
    
    // Reset display year when picker opens to match the currently selected date
    useEffect(() => {
      if (isOpen) {
        // Parse from the stable `currentMonth` prop string instead of the `currentDate` object,
        // which is a new object on every render. This prevents the effect from re-running unnecessarily.
        const date = parse(currentMonth, 'yyyy-MM', new Date());
        setDisplayYear(getYear(date));
      }
    }, [isOpen, currentMonth]); // Dependency changed from `currentDate` to `currentMonth`

    const handleMonthSelect = (monthIndex: number) => {
        // Using the 2nd day of the month avoids timezone-related date shifts.
        const newDate = new Date(displayYear, monthIndex, 2);
        onMonthChange(format(newDate, 'yyyy-MM'));
        setIsOpen(false);
    };

    const handleYearChange = (offset: number) => {
        setDisplayYear(prev => prev + offset);
    };

    return (
        <div className="relative" ref={wrapperRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="font-semibold text-terminal-cyan hover:bg-terminal-cyan hover:text-terminal-bg px-1"
            >
                {format(currentDate, 'MMM yyyy').toUpperCase()}
            </button>
            {isOpen && (
                <div className="absolute z-10 top-full mt-1 bg-terminal-bg border-2 border-terminal-gray p-2 w-48 shadow-lg">
                    {/* Year Selector */}
                    <div className="flex items-center justify-between mb-2">
                        <button onClick={() => handleYearChange(-1)} className="p-1 hover:text-terminal-green"><ChevronLeftIcon className="h-5 w-5"/></button>
                        <span className="font-bold text-terminal-yellow text-lg">{displayYear}</span>
                        <button onClick={() => handleYearChange(1)} className="p-1 hover:text-terminal-green"><ChevronRightIcon className="h-5 w-5"/></button>
                    </div>

                    {/* Month Selector */}
                    <div className="grid grid-cols-3 gap-1">
                        {MONTHS.map((month, index) => {
                            const monthKey = format(new Date(displayYear, index, 2), 'yyyy-MM');
                            const isSelected = monthKey === currentMonth;
                            const isRealCurrentMonth = monthKey === realCurrentMonth;
                            
                            const monthStatusData = monthlyData[monthKey];
                            const isClosed = monthStatusData?.is_closed;
                            const hasActivity = !isClosed && monthStatusData && monthStatusData.actual_expenses.length > 0;

                            let buttonClasses = 'w-full py-1 text-center text-sm transition-colors';

                            if (isSelected) {
                                buttonClasses += ' bg-terminal-cyan text-terminal-bg font-bold';
                            } else {
                                if (isClosed) {
                                    buttonClasses += ' bg-terminal-red/30 text-terminal-light-gray';
                                } else if (hasActivity) {
                                    buttonClasses += ' text-terminal-green';
                                } else {
                                    buttonClasses += ' text-terminal-gray';
                                }
                                buttonClasses += ' hover:bg-terminal-gray';
                            }
                            
                            if (isRealCurrentMonth) {
                                 buttonClasses += ' ring-1 ring-inset ring-terminal-yellow';
                            }

                            return (
                                <button
                                    key={month}
                                    onClick={() => handleMonthSelect(index)}
                                    className={buttonClasses}
                                >
                                    {month}
                                </button>
                            );
                         })}
                    </div>
                </div>
            )}
        </div>
    );
};

export default DatePicker;