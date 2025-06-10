import React, { createContext, useContext, useState } from 'react';
import type { ReactNode } from 'react';

interface SideContentContextType {
  content: ReactNode | null;
  setContent: (content: ReactNode | null) => void;
  title: string;
  setTitle: (title: string) => void;
}

const SideContentContext = createContext<SideContentContextType | undefined>(undefined);

export const SideContentProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [content, setContent] = useState<ReactNode | null>(null);
  const [title, setTitle] = useState<string>('Дополнительно');

  return (
    <SideContentContext.Provider value={{ content, setContent, title, setTitle }}>
      {children}
    </SideContentContext.Provider>
  );
};

export const useSideContent = () => {
  const context = useContext(SideContentContext);
  if (context === undefined) {
    throw new Error('useSideContent must be used within a SideContentProvider');
  }
  return context;
}; 