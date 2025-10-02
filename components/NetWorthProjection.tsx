import React from 'react';
import Card from './Card';
import { format, addMonths } from 'date-fns';
import { CurrencyDisplay } from './CurrencyDisplay';

interface NetWorthProjectionProps {
    data: number[];
    viewMonth: string;
    isPrivacyActive: boolean;
}

const NetWorthProjection: React.FC<NetWorthProjectionProps> = ({ data, viewMonth, isPrivacyActive }) => {
    if (!data || data.length === 0) {
        return (
            <Card title="5-YEAR NET WORTH PROJECTION">
                <p className="text-center text-terminal-gray">No projection data available.</p>
            </Card>
        );
    }
    
    const startDate = new Date(`${viewMonth}-02`); // Use day 02 to avoid timezone issues
    
    const monthHeaders = Array.from({ length: 12 }, (_, i) => format(addMonths(startDate, i), 'MMM'));

    const yearlyData: { year: number; values: number[] }[] = [];
    for (let i = 0; i < data.length / 12; i++) {
        const year = startDate.getFullYear() + i;
        const rowData = data.slice(i * 12, (i + 1) * 12);
        yearlyData.push({ year, values: rowData });
    }

    return (
        <Card title="5-YEAR NET WORTH PROJECTION">
            <div className="-mx-2">
                <table className="w-full table-fixed text-[13px]">
                    <thead>
                        <tr className="h-5">
                            <th className="text-left font-normal px-2 align-middle text-terminal-cyan">YEAR</th>
                            {monthHeaders.map(m => <th key={m} className="text-right font-normal px-2 align-middle">{m}</th>)}
                        </tr>
                        <tr><td colSpan={13} className="py-1"><div className="border-t-2 border-dashed border-terminal-gray"></div></td></tr>
                    </thead>
                    <tbody>
                        {yearlyData.map(({ year, values }) => (
                            <tr key={year} className="h-5">
                                <td className="font-bold text-terminal-cyan px-2 align-middle">{year}</td>
                                {values.map((val, idx) => (
                                    <td key={idx} className="px-2 align-middle text-right">
                                      <CurrencyDisplay value={val} isPrivacyActive={isPrivacyActive} format="compact" width="auto" />
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </Card>
    );
};

export default NetWorthProjection;