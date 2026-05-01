import React from 'react';
import { ShieldCheck, ArrowRight } from 'lucide-react';
import { Button } from './ui/button';
import { motion } from 'motion/react';

interface HeroProps {
  onCallRequest: () => void;
}

export default function Hero({ onCallRequest }: HeroProps) {
  return (
    <div className="relative py-10 md:py-16 min-h-[300px] w-full overflow-hidden flex items-center bg-slate-950">
      {/* Dynamic Background Image Layer */}
      <div className="absolute inset-0 z-0">
        <img 
          src="https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&q=80" 
          alt="Business Opportunities" 
          className="w-full h-full object-cover opacity-20"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/80 to-transparent" />
      </div>

      <div className="container-safe relative z-10 w-full">
        <motion.div
           initial={{ opacity: 0, y: 20 }}
           animate={{ opacity: 1, y: 0 }}
           transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
           className="w-full"
        >
          <div className="flex flex-col gap-6 w-full max-w-5xl">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-white/10 bg-white/5 backdrop-blur-md">
                <ShieldCheck className="h-3 w-3 text-brand-indigo" />
                <span className="text-[10px] uppercase tracking-[0.2em] font-black text-slate-400">
                  India's Trusted Business Directory
                </span>
              </div>
              <h1 className="text-4xl md:text-7xl text-white font-black leading-[1.1] tracking-tight">
                Find Your Perfect <br/>
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-500">Business Opportunity</span>
              </h1>
              <p className="text-slate-400 text-lg font-medium max-w-2xl leading-relaxed">
                Connect with verified brands, secure dealership rights, and launch profitable business ventures across India's Tier 2 and Tier 3 cities.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-4">
              <Button 
                onClick={onCallRequest}
                className="h-14 px-8 bg-blue-600 hover:bg-blue-700 text-white font-black uppercase tracking-widest text-xs rounded-2xl shadow-xl shadow-blue-500/20"
              >
                Join as Brand <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
              <div className="flex items-center gap-4 px-6 h-14 rounded-2xl border border-white/10 bg-white/5 backdrop-blur-md">
                <div className="flex -space-x-3">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="h-8 w-8 rounded-full border-2 border-slate-950 bg-slate-800 flex items-center justify-center overflow-hidden">
                      <img src={`https://i.pravatar.cc/100?img=${i+10}`} alt="User" />
                    </div>
                  ))}
                </div>
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">500+ Active Brands</span>
              </div>
            </div>

            {/* Workflow Points */}
            <div className="flex flex-wrap items-center gap-6 md:gap-12 pt-8 border-t border-white/5 mt-4">
              <div className="flex items-center gap-4">
                <div className="h-10 w-10 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center text-xs font-black text-white shadow-xl shadow-blue-500/10">1</div>
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Discover Brands</span>
              </div>
              <div className="flex items-center gap-4">
                <div className="h-10 w-10 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center text-xs font-black text-white">2</div>
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Apply Directly</span>
              </div>
              <div className="flex items-center gap-4">
                <div className="h-10 w-10 rounded-xl bg-blue-600 border border-blue-400 flex items-center justify-center text-xs font-black text-white shadow-xl shadow-blue-500/30">3</div>
                <span className="text-[10px] font-black uppercase tracking-widest text-white shadow-blue-500">Go Live</span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Subtle Bottom Accent */}
      <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-slate-950 to-transparent pointer-events-none" />
    </div>
  );
}


