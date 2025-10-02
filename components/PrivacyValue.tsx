import React, { useState } from 'react';

interface PrivacyValueProps {
  children: React.ReactNode; // The formatted value
  isPrivacyActive: boolean;
  placeholder?: React.ReactNode;
  className?: string;
}

const PrivacyValue: React.FC<PrivacyValueProps> = ({ 
  children, 
  isPrivacyActive, 
  placeholder = '$******',
  className = '',
}) => {
  const [isHovered, setIsHovered] = useState(false);

  if (!isPrivacyActive) {
    return <span className={className}>{children}</span>;
  }

  return (
    <span 
      onMouseEnter={() => setIsHovered(true)} 
      onMouseLeave={() => setIsHovered(false)}
      className={className}
      style={{ cursor: 'pointer' }}
    >
      {isHovered ? children : placeholder}
    </span>
  );
};

export default PrivacyValue;