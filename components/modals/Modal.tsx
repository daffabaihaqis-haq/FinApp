import React, { ReactNode, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
  title: string;
}

const Modal: React.FC<ModalProps> = ({ isOpen, onClose, children, title }) => {
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'auto';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return ReactDOM.createPortal(
    <div
      className="fixed inset-0 bg-black bg-opacity-70 z-50 flex justify-center items-center p-4 font-mono"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={onClose}
    >
      <div
        ref={modalRef}
        className="bg-terminal-bg border-2 border-terminal-gray w-full max-w-4xl max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex justify-between items-center p-2 bg-terminal-gray text-terminal-bg flex-shrink-0">
          <h2 id="modal-title" className="text-sm font-bold tracking-widest uppercase">
            {`C:\\FINAPP\\${title.replace(/\s/g, '_')}`}
          </h2>
          <button
            onClick={onClose}
            className="text-terminal-bg hover:text-terminal-red transition-colors font-bold"
            aria-label="Close modal"
          >
            [X]
          </button>
        </header>
        <main className="p-4 sm:p-6 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>,
    document.body
  );
};

export default Modal;