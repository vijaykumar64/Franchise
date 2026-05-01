import React from 'react';
import { Shield, Briefcase, UserCircle, Rocket } from 'lucide-react';
import { User } from '../types';
import { motion } from 'motion/react';

interface DevRoleSwitcherProps {
  currentUser: User | null;
  onRoleChange: (role: 'investor' | 'brand_owner' | 'admin') => void;
}

export default function DevRoleSwitcher({ currentUser, onRoleChange }: DevRoleSwitcherProps) {
  return (
    <motion.div 
      initial={{ y: 100 }}
      animate={{ y: 0 }}
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[100] bg-slate-900/90 backdrop-blur-xl border border-white/10 p-2 rounded-2xl shadow-2xl flex items-center gap-1"
    >
      <div className="px-4 py-2 border-r border-white/10 mr-1 flex flex-col justify-center">
        <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Dev Persona</span>
        <span className="text-[11px] font-bold text-white whitespace-nowrap">{currentUser?.name}</span>
      </div>

      <RoleButton 
        active={currentUser?.role === 'investor'} 
        icon={<UserCircle className="h-4 w-4" />} 
        label="Investor" 
        onClick={() => onRoleChange('investor')} 
      />
      <RoleButton 
        active={currentUser?.role === 'brand_owner'} 
        icon={<Briefcase className="h-4 w-4" />} 
        label="Brand Owner" 
        onClick={() => onRoleChange('brand_owner')} 
      />
      <RoleButton 
        active={currentUser?.role === 'admin'} 
        icon={<Shield className="h-4 w-4" />} 
        label="Admin" 
        onClick={() => onRoleChange('admin')} 
      />
      
      <div className="ml-2 pl-2 border-l border-white/10 flex items-center pr-2">
        <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse shadow-[0_0_8px_#22c55e]" />
        <span className="ml-2 text-[10px] font-bold text-slate-400">Dev Mode Active</span>
      </div>
    </motion.div>
  );
}

function RoleButton({ active, icon, label, onClick }: { active: boolean; icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-3 py-2 rounded-xl text-[11px] font-bold transition-all ${
        active 
          ? 'bg-orange-600 text-white shadow-lg' 
          : 'text-slate-400 hover:text-white hover:bg-white/5'
      }`}
    >
      {icon}
      {label}
    </button>
  );
}
