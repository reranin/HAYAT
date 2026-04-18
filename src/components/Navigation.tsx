import { useState } from 'react';
import { UserCircle, Sparkles, TrendingUp, BookOpen, Castle, Menu, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const navItems = [
  { icon: <Sparkles size={22} />, label: 'Presence', active: false },
  { icon: <TrendingUp size={22} />, label: 'Insights', active: false },
  { icon: <BookOpen size={22} />, label: 'Reflect', active: true },
  { icon: <Castle size={22} />, label: 'Sanctuary', active: false },
];

export function Header() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <header className="fixed top-0 w-full z-[60] flex justify-between items-center px-4 py-3 pointer-events-none">
        <div className="flex items-center gap-3 pointer-events-auto">
          <button 
            onClick={() => setIsOpen(!isOpen)}
            className="text-primary p-2 hover:bg-primary/5 rounded-full transition-colors bg-surface/40 backdrop-blur-md"
          >
            {isOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
        
        <div className="flex items-center gap-2 pointer-events-auto bg-surface/40 backdrop-blur-md px-3 py-1.5 rounded-full">
          <Sparkles className="text-primary" size={18} />
          <h1 className="text-lg font-semibold text-primary font-noto-serif italic tracking-tight">Hayat</h1>
        </div>

        <div className="w-10 h-10 invisible" /> {/* Spacer to center logo if needed, but flex justify-between works */}
      </header>

      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 bg-black/20 backdrop-blur-sm z-[55]"
            />
            
            {/* Menu Drawer */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed inset-y-0 right-0 w-72 bg-surface shadow-2xl z-[58] flex flex-col pt-20 px-4 border-l border-outline-variant/10"
            >
              <div className="flex flex-col gap-2">
                <p className="text-[10px] uppercase font-bold text-primary/40 tracking-widest mb-4 mr-4">منوی اصلی</p>
                {navItems.map((item, idx) => (
                  <button
                    key={idx}
                    className={`flex items-center gap-4 w-full px-5 py-4 transition-all rounded-2xl ${
                      item.active 
                        ? 'bg-primary/10 text-primary font-bold shadow-xs' 
                        : 'text-primary/60 hover:bg-primary/5 hover:text-primary'
                    }`}
                  >
                    <div className={item.active ? 'text-primary' : 'text-primary/40'}>
                      {item.icon}
                    </div>
                    <span className="font-body text-sm tracking-wide">
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>

              <div className="mt-auto pb-10 flex flex-col gap-6">
                <button className="flex items-center gap-4 w-full px-5 py-4 text-primary/70 hover:bg-primary/5 hover:text-primary transition-all rounded-2xl border border-outline-variant/10">
                  <UserCircle size={24} className="text-primary/40" />
                  <span className="font-body text-sm font-medium">پروفایل کاربری</span>
                </button>

                <div className="p-6 bg-surface-container-low rounded-[2rem] border border-outline-variant/10">
                  <p className="text-xs text-primary/60 italic leading-relaxed text-center">
                    "هر عمل به نیت آن بستگی دارد."
                  </p>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
