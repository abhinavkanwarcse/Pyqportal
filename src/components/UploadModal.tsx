import React from 'react';
import { UserDoc } from '../types.js';
import { UploadForm } from './UploadForm.js';

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  users: UserDoc[];
}

export const UploadModal: React.FC<UploadModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  users,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-4 bg-slate-950/65 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full md:max-w-3xl rounded-t-3xl md:rounded-3xl max-h-[88vh] overflow-y-auto bg-white dark:bg-slate-950 shadow-2xl pb-[env(safe-area-inset-bottom)]"
      >
        <div className="md:hidden sticky top-0 z-20 flex items-center justify-between px-4 py-2.5 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-slate-100 dark:border-white/10">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
            Upload Academic Resource
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Upload Modal"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full text-slate-500 hover:text-slate-900 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition cursor-pointer"
          >
            ✕
          </button>
        </div>
        <UploadForm
          users={users}
          onSuccess={() => {
            onSuccess();
            onClose();
          }}
          onCancel={onClose}
        />
      </div>
    </div>
  );
};
