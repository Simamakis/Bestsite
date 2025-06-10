import React, { createContext, useContext, useState } from 'react';

type ContentId = string | null;

interface ChatWindow {
  id: string;
  userId: string;
  username: string;
}

interface LayoutContextType {
  leftContent: ContentId;
  rightContent: ContentId;
  chatWindows: ChatWindow[];
  setLeftContent: (id: ContentId) => void;
  setRightContent: (id: ContentId) => void;
  addChatWindow: (userId: string, username: string) => void;
  removeChatWindow: (id: string) => void;
}

const LayoutContext = createContext<LayoutContextType | undefined>(undefined);

export const LayoutProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [leftContent, setLeftContent] = useState<ContentId>(null);
  const [rightContent, setRightContent] = useState<ContentId>(null);
  const [chatWindows, setChatWindows] = useState<ChatWindow[]>([]);

  const addChatWindow = (userId: string, username: string) => {
    const newChat: ChatWindow = {
      id: `chat-${Date.now()}`,
      userId,
      username
    };
    setChatWindows(prev => [...prev, newChat]);
  };

  const removeChatWindow = (id: string) => {
    setChatWindows(prev => prev.filter(chat => chat.id !== id));
  };

  return (
    <LayoutContext.Provider
      value={{
        leftContent,
        rightContent,
        chatWindows,
        setLeftContent,
        setRightContent,
        addChatWindow,
        removeChatWindow,
      }}
    >
      {children}
    </LayoutContext.Provider>
  );
};

export const useLayoutState = () => {
  const context = useContext(LayoutContext);
  if (!context) {
    throw new Error('useLayoutState must be used within a LayoutProvider');
  }
  return context;
}; 