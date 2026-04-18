import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, XCircle } from 'lucide-react';

interface ToastProps {
  message: string;
  type?: 'success' | 'info';
  isVisible: boolean;
}

export default function Toast({ message, type = 'success', isVisible }: ToastProps) {
  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: 10, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="fixed bottom-36 left-1/2 -translate-x-1/2 z-[100] pointer-events-none"
        >
          <div className="bg-primary/90 backdrop-blur-md text-white px-4 py-2 rounded-full flex items-center gap-2 shadow-xl border border-white/5">
            {type === 'success' ? <CheckCircle2 size={14} className="text-secondary-container" /> : <XCircle size={14} className="text-red-300" />}
            <span className="text-[11px] font-medium tracking-wide">{message}</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
