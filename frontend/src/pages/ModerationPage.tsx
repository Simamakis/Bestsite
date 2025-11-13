import React from 'react';
import ModerationPanel from '../components/Admin/ModerationPanel';

const ModerationPage: React.FC = () => {
  return (
    <div 
      className="min-h-screen bg-gray-50" 
      style={{ 
        padding: '20mm',
        boxSizing: 'border-box',
        overflow: 'auto'
      }}
    >
      <ModerationPanel />
    </div>
  );
};

export default ModerationPage;
