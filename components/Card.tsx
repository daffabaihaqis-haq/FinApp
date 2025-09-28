import React, { ReactNode } from 'react';

interface CardProps {
    children: ReactNode;
    className?: string;
    title?: string;
}

const Card: React.FC<CardProps> = ({ children, className = '', title }) => {
    return (
        <div className={`bg-black border-2 border-terminal-gray ${className}`}>
            {title && (
                <div className="bg-terminal-gray text-terminal-bg px-2 py-1">
                    <h3 className="text-sm font-bold tracking-widest uppercase">
                        {`C:\\FINAPP\\${title.replace(/\s/g, '_')}`}
                    </h3>
                </div>
            )}
            <div className="p-2 sm:p-4">
                {children}
            </div>
        </div>
    );
};

export default Card;