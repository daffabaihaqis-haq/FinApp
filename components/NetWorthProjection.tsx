import React from 'react';
import Card from './Card';
import { format, addMonths } from 'date-fns';
import PrivacyValue from './PrivacyValue';

interface NetWorthProjectionProps {
    data: number[];
    viewMonth: string;
    isPrivacyActive: boolean;
}

const formatProjectionNumber = (num: number): string => {
    const sign = num >= 0 ? ' ' : '-';
    const absNum = Math.abs(num);
    let s_num: string;
    if (absNum < 1000) {
        s_num = `${absNum.toFixed(0)}`;
    } else if (absNum < 100000) {
        s_num = `${Math.ceil(absNum / 1000).toFixed(0)}k`;
    } else if (absNum < 1_000_000) {
        s_num = `${(absNum / 1000).toFixed(0)}k`;
    } else {
        s_num = `${(absNum / 1_000_000).toFixed(1)}M`;
    }
    return `${sign}$${s_num.padEnd(4)}`;
};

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
            <div className="overflow-x-auto">
                <table className="w-full whitespace-nowrap">
                    <thead>
                        <tr>
                            <th className="text-left font-normal py-0.5 pr-2 w-14 text-terminal-cyan">YEAR</th>
                            {monthHeaders.map(m => <th key={m} className="text-right font-normal py-0.5 px-1 w-20">{m}</th>)}
                        </tr>
                        <tr><td colSpan={13} className="py-0.5"><div className="border-t-2 border-dashed border-terminal-gray"></div></td></tr>
                    </thead>
                    <tbody>
                        {yearlyData.map(({ year, values }) => (
                            <tr key={year}>
                                <td className="font-bold text-terminal-cyan py-0.5 pr-2">{year}</td>
                                {values.map((val, idx) => (
                                    <td key={idx} className="text-right py-0.5 px-1">
                                      <PrivacyValue isPrivacyActive={isPrivacyActive} placeholder=" $**** ">
                                        {formatProjectionNumber(val)}
                                      </PrivacyValue>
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