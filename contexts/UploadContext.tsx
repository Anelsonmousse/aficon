import { createContext, ReactNode, useContext, useState } from 'react';

interface UploadStatus {
  isUploading: boolean;
  status: 'uploading' | 'success' | 'error' | null;
  message: string;
  postId?: number;
}

interface UploadContextType {
  uploadStatus: UploadStatus;
  setUploadStatus: (status: UploadStatus) => void;
  clearUploadStatus: () => void;
}

const UploadContext = createContext<UploadContextType | undefined>(undefined);

export function UploadProvider({ children }: { children: ReactNode }) {
  const [uploadStatus, setUploadStatus] = useState<UploadStatus>({
    isUploading: false,
    status: null,
    message: '',
  });

  const clearUploadStatus = () => {
    setUploadStatus({
      isUploading: false,
      status: null,
      message: '',
    });
  };

  return (
    <UploadContext.Provider value={{ uploadStatus, setUploadStatus, clearUploadStatus }}>
      {children}
    </UploadContext.Provider>
  );
}

export function useUpload() {
  const context = useContext(UploadContext);
  if (context === undefined) {
    throw new Error('useUpload must be used within an UploadProvider');
  }
  return context;
}

