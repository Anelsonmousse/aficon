import React, { createContext, useContext, useState, ReactNode } from 'react';

interface VideoItemData {
  id: string;
  username: string;
  caption: string;
  countryFlag?: string;
  categoryName?: string;
  userId: string;
  mediaType?: 'image' | 'video';
  images?: string[];
  currentImageIndex?: number;
  profilePicture?: string;
  followed?: boolean;
  user_name?: string;
  votesCount?: string;
  savesCount?: string;
  comments?: string;
  isVoted?: boolean;
  isBookmarked?: boolean;
}

interface ActionHandlers {
  onVote?: () => void;
  onBookmark?: () => void;
  onComment?: () => void;
  onShare?: () => void;
  onProfilePress?: () => void;
}

interface VideoContextType {
  currentVideoItem: VideoItemData | null;
  setCurrentVideoItem: (item: VideoItemData | null) => void;
  isCaptionExpanded: boolean;
  setIsCaptionExpanded: (expanded: boolean) => void;
  actionHandlers: ActionHandlers;
  setActionHandlers: (handlers: ActionHandlers) => void;
}

const VideoContext = createContext<VideoContextType | undefined>(undefined);

export function VideoProvider({ children }: { children: ReactNode }) {
  const [currentVideoItem, setCurrentVideoItem] = useState<VideoItemData | null>(null);
  const [isCaptionExpanded, setIsCaptionExpanded] = useState(false);
  const [actionHandlers, setActionHandlers] = useState<ActionHandlers>({});
  
  // Reset caption expansion when video changes
  const setCurrentVideoItemWithReset = (item: VideoItemData | null) => {
    setCurrentVideoItem(item);
    setIsCaptionExpanded(false);
  };

  return (
    <VideoContext.Provider value={{ 
      currentVideoItem, 
      setCurrentVideoItem: setCurrentVideoItemWithReset, 
      isCaptionExpanded, 
      setIsCaptionExpanded,
      actionHandlers,
      setActionHandlers,
    }}>
      {children}
    </VideoContext.Provider>
  );
}

export function useVideo() {
  const context = useContext(VideoContext);
  if (context === undefined) {
    throw new Error('useVideo must be used within a VideoProvider');
  }
  return context;
}

