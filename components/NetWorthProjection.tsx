import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import Card from './Card';
import { format, addMonths } from 'date-fns';

interface ProjectionDataPoint {
    month: string;
    netWorth: number;
}

interface NetWorthProjectionProps {
    data: number[];
    viewMonth: string;
}

const formatYAxis = (tickItem: number) => {
    if (Math.abs(tickItem) >= 1e6) {
        return `$${(tickItem / 1e6).toFixed(1)}M`;
    }
    if (Math.abs(tickItem) >= 1e3) {
        return `$${(tickItem / 1e3).toFixed(0)}k`;
    }
    return `$${tickItem}`;
};

const CustomTooltip: React.FC<any> = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
        return (
            <div className="bg-terminal-bg border border-terminal-gray p-2">
                <p className="label font-bold text-terminal-light-gray">{label}</p>
                <p className="intro text-terminal-cyan">{`Net Worth: ${formatYAxis(payload[0].value)}`}</p>
            </div>
        );
    }
    return null;
};

const NetWorthProjection: React.FC<NetWorthProjectionProps> = ({ data, viewMonth }) => {
    const chartData: ProjectionDataPoint[] = data.map((value, index) => {
        const date = addMonths(new Date(`${viewMonth}-02`), index); // Use day 02 to avoid timezone issues
        return {
            month: format(date, 'MMM-yy'),
            netWorth: value,
        };
    });

    return (
        <Card title="Projection">
            <div style={{ width: '100%', height: 250 }}>
                <ResponsiveContainer>
                    <LineChart
                        data={chartData}
                        margin={{
                            top: 5,
                            right: 5,
                            left: 15,
                            bottom: 5,
                        }}
                    >
                        <CartesianGrid strokeDasharray="1 1" stroke="#333" />
                        <XAxis 
                            dataKey="month" 
                            stroke="#AAAAAA"
                            fontSize={12}
                            tickLine={false}
                            axisLine={{stroke: '#555555'}}
                            interval={11}
                        />
                        <YAxis 
                            stroke="#AAAAAA" 
                            fontSize={12}
                            tickLine={false}
                            axisLine={{stroke: '#555555'}}
                            tickFormatter={formatYAxis} 
                        />
                        <Tooltip content={<CustomTooltip />} cursor={{stroke: '#F3F99D', strokeWidth: 1, strokeDasharray: '3 3'}}/>
                        <Legend wrapperStyle={{fontSize: "12px", paddingTop: '10px'}}/>
                        <Line type="monotone" dataKey="netWorth" stroke="#33FF33" strokeWidth={2} dot={false} name="Projected Net Worth" />
                    </LineChart>
                </ResponsiveContainer>
            </div>
        </Card>
    );
};

export default NetWorthProjection;