import React from 'react';
import { Home, MapPin, ShieldCheck, User, Menu, X, Phone, LogOut, TrendingUp, Bell, Search, Users, Globe, MessageSquare } from 'lucide-react';
import { Button } from './ui/button';
import { motion, AnimatePresence } from 'motion/react';
import { User as UserType } from '../types';
import NotificationCenter from './NotificationCenter';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onCallRequest: (type: 'investor' | 'brand') => void;
  user: UserType | null;
  onLoginClick: (mode?: 'login' | 'signup') => void;
  onLogout: () => void;
  searchQuery: string;
  onSearchChange: (query: string, source?: 'nav' | 'hero') => void;
  unreadMessagesCount?: number;
  showVerifiedOnly: boolean;
  onShowVerifiedOnlyChange: (show: boolean) => void;
  onFeedbackClick: () => void;
  opportunities?: any[];
}

export default function Navbar({ 
  activeTab, 
  setActiveTab, 
  onCallRequest, 
  user, 
  onLoginClick, 
  onLogout,
  searchQuery,
  onSearchChange,
  unreadMessagesCount = 0,
  showVerifiedOnly,
  onShowVerifiedOnlyChange,
  onFeedbackClick,
  opportunities = [],
}: NavbarProps) {
  const [isMenuOpen, setIsMenuOpen] = React.useState(false);
  const [isScrolled, setIsScrolled] = React.useState(false);
  const [showSuggestions, setShowSuggestions] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState(-1);
  const searchRef = React.useRef<HTMLDivElement>(null);
  const mobileSearchRef = React.useRef<HTMLDivElement>(null);

  const suggestions = React.useMemo(() => {
    if (!searchQuery.trim() || searchQuery.length < 1) return [];
    
    const search = searchQuery.toLowerCase();
    
    // Create direct brand matches
    const brandMatches = opportunities
      .filter(o => o.brand_name?.toLowerCase().includes(search))
      .slice(0, 5)
      .map(o => ({ type: 'brand', label: o.brand_name, id: o.id }));
      
    // Create category matches
    const categories = Array.from(new Set(opportunities.map(o => o.category)))
      .filter(c => c?.toLowerCase().includes(search))
      .slice(0, 3)
      .map(c => ({ type: 'category', label: c, id: c }));
      
    return [...brandMatches, ...categories];
  }, [searchQuery, opportunities]);

  const handleSelectSuggestion = (suggestion: any) => {
    onSearchChange(suggestion.label, 'nav');
    setShowSuggestions(false);
    setActiveIndex(-1);
    if (isMenuOpen) setIsMenuOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex(prev => (prev < suggestions.length - 1 ? prev + 1 : prev));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex(prev => (prev > 0 ? prev - 1 : prev));
    } else if (e.key === 'Enter') {
      if (activeIndex >= 0) {
        handleSelectSuggestion(suggestions[activeIndex]);
      } else {
        // Trigger the search (which is already in the global state, but maybe we want to scroll)
        onSearchChange(searchQuery, 'nav');
        setShowSuggestions(false);
      }
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
    }
  };

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        (searchRef.current && !searchRef.current.contains(event.target as Node)) &&
        (mobileSearchRef.current && !mobileSearchRef.current.contains(event.target as Node))
      ) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  React.useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navItems = [
    { 
      id: 'landing', 
      label: 'Home',
      show: !user || user.role === 'investor'
    },
    { 
      id: 'find-franchise', 
      label: 'Franchise',
      show: true
    },
    { 
      id: 'find-dealership', 
      label: 'Dealership',
      show: true
    },
    { 
      id: 'find-distribution', 
      label: 'Distribution',
      show: true
    },
    { 
      id: 'brand-opportunities', 
      label: 'My Opportunities', 
      show: user?.role === 'brand_owner' || user?.role === 'admin'
    },
    { 
      id: 'brand-leads', 
      label: 'Leads Manager', 
      show: user?.role === 'brand_owner' || user?.role === 'admin'
    },
    { 
      id: 'messages', 
      label: 'Messages', 
      show: !!user
    },
    { 
      id: 'admin', 
      label: 'Admin', 
      show: user?.role === 'admin' || user?.email === 'singeakash2020@gmail.com'
    },
    { 
      id: 'status', 
      label: 'My Applications', 
      show: user?.role === 'investor',
      hideOnScroll: true
    }
  ].filter(item => (item.show === undefined || item.show) && (!isScrolled || !item.hideOnScroll));

  return (
    <nav className={`sticky top-0 z-50 transition-all duration-300 ${
      isScrolled ? 'py-1' : 'py-2'
    }`}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-4 md:px-8">
        <div className={`glass rounded-2xl px-6 py-2 flex items-center justify-between shadow-sm border-slate-200/60 transition-all ${
          isScrolled ? 'bg-white/95' : 'bg-white/80'
        }`}>
          <div className="flex items-center gap-4 md:p-4">
            <div 
              className="flex cursor-pointer items-center gap-3.5 group" 
              onClick={() => setActiveTab('landing')}
            >
              <div className="h-9 w-9 bg-slate-900 rounded-lg flex items-center justify-center shadow-lg shadow-slate-900/10 group-hover:scale-105 transition-transform">
                <TrendingUp className="h-5 w-5 text-white" />
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xl font-bold tracking-tight text-slate-900 leading-none">Bharat <span className="text-brand-indigo font-black tracking-tighter">Brand</span></span>
              </div>
            </div>

            <div className="hidden md:flex items-center gap-1 ml-4 overflow-x-auto lg:overflow-visible no-scrollbar">
              {navItems.filter(i => i.show !== false).map((item) => {
                const isMainType = ['landing'].includes(item.id);
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all shrink-0 relative ${
                      activeTab === item.id
                        ? 'bg-slate-900 text-white shadow-md'
                        : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    {item.label}
                    {item.id === 'messages' && unreadMessagesCount > 0 && (
                      <span className="absolute -top-1 -right-1 h-3 w-3 bg-red-500 rounded-full border-2 border-white shadow-sm animate-pulse" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden lg:flex items-center gap-2 px-3 h-9 rounded-xl border border-slate-100 bg-slate-50 shadow-inner group transition-all hover:bg-white hover:border-brand-indigo/30">
              <ShieldCheck className={`h-3.5 w-3.5 ${showVerifiedOnly ? 'text-brand-indigo' : 'text-slate-400'}`} />
              <div className="flex items-center gap-2">
                <input 
                  type="checkbox" 
                  id="nav-verified-only"
                  checked={showVerifiedOnly}
                  onChange={(e) => onShowVerifiedOnlyChange(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-brand-indigo focus:ring-brand-indigo cursor-pointer"
                />
                <label htmlFor="nav-verified-only" className="text-[9px] font-black uppercase tracking-widest text-slate-500 cursor-pointer whitespace-nowrap">Verified Only</label>
              </div>
            </div>

            {/* Integrated Search Hub - Wider and more prominent */}
            <div className="hidden md:block w-48 lg:w-80 xl:w-96 mr-4 relative" ref={searchRef}>
              <div className="relative group">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-brand-indigo transition-all duration-300" />
                <input 
                  type="text"
                  placeholder="Seach Brands, EV, Cafes..."
                  value={searchQuery}
                  onFocus={() => {
                    setShowSuggestions(true);
                    setActiveIndex(-1);
                  }}
                  onKeyDown={handleKeyDown}
                  onChange={(e) => {
                    onSearchChange(e.target.value, 'nav');
                    setShowSuggestions(true);
                    setActiveIndex(-1);
                  }}
                  className="w-full h-11 pl-11 pr-10 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:ring-4 focus:ring-brand-indigo/10 focus:border-brand-indigo transition-all text-xs font-bold placeholder:text-slate-400"
                />
                {searchQuery && (
                  <button 
                    onClick={() => onSearchChange('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 h-6 w-6 flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Suggestions Dropdown - Enhanced with Keywords label */}
              <AnimatePresence>
                {showSuggestions && suggestions.length > 0 && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.98 }}
                    className="absolute top-full left-0 right-0 mt-3 bg-white rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.15)] border border-slate-100 overflow-hidden z-[100]"
                  >
                    <div className="p-3 bg-slate-50/50 border-b border-slate-100 flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Search Keywords</span>
                      <span className="text-[9px] font-bold text-slate-400">{suggestions.length} results found</span>
                    </div>
                    <div className="max-h-80 overflow-y-auto p-1.5 space-y-1">
                      {suggestions.map((s, idx) => (
                        <button
                          key={`${s.type}-${s.id}-${idx}`}
                          onClick={() => handleSelectSuggestion(s)}
                          className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all text-left group ${
                            activeIndex === idx ? 'bg-brand-indigo text-white shadow-lg' : 'hover:bg-slate-50 text-slate-900 shadow-none'
                          }`}
                        >
                          <div className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 shadow-sm transition-transform group-hover:scale-110 ${
                            activeIndex === idx ? 'bg-white/20 text-white' : (s.type === 'brand' ? 'bg-blue-50 text-blue-600 border border-blue-100' : 'bg-amber-50 text-amber-600 border border-amber-100')
                          }`}>
                            {s.type === 'brand' ? <TrendingUp className="h-4.5 w-4.5" /> : <ShieldCheck className="h-4.5 w-4.5" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className={`text-xs font-bold truncate transition-colors ${activeIndex === idx ? 'text-white' : 'text-slate-900'}`}>{s.label}</p>
                            <p className={`text-[9px] font-black uppercase tracking-widest transition-colors ${activeIndex === idx ? 'text-white/60' : 'text-slate-400'}`}>Matches in {s.type}s</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            {!user && (
              <Button 
                onClick={() => setActiveTab('brand-landing')}
                variant="outline"
                className="hidden sm:flex text-brand-indigo hover:text-brand-indigo hover:bg-indigo-50 font-bold px-4 text-xs h-11 rounded-xl border-brand-indigo/30 transition-all shadow-sm"
              >
                List Your Brand
              </Button>
            )}

            {!user && (
              <Button 
                onClick={() => onLoginClick('login')}
                variant="ghost"
                className="text-slate-600 hover:text-slate-900 px-3 h-11 rounded-xl"
              >
                <User className="h-5 w-5" />
              </Button>
            )}

            {!user && (
              <Button 
                onClick={() => onLoginClick('signup')}
                className="bg-brand-indigo hover:bg-brand-indigo/90 text-white rounded-xl font-bold px-6 text-xs h-11 shadow-sm transition-all active:scale-[0.98]"
              >
                Grow Now
              </Button>
            )}

            {user && (
              <div className="flex items-center gap-3">
                <button
                  onClick={onFeedbackClick}
                  className="h-9 w-9 rounded-lg bg-slate-50 flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-brand-indigo transition-all border border-slate-100 hidden sm:flex"
                  title="Submit Feedback/Complaint"
                >
                  <MessageSquare className="h-4 w-4" />
                </button>
                <NotificationCenter user={user} />
                <div className="hidden sm:flex flex-col items-end mr-1">
                  <span className="text-[11px] font-bold text-slate-900">{user.name}</span>
                   <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-none mt-0.5">
                    {user.role === 'admin' ? 'Admin' : (user.role === 'brand_owner' ? 'Brand Owner' : 'Investor')}
                  </span>
                </div>
                <button
                  onClick={onLogout}
                  className="h-9 w-9 rounded-lg bg-slate-50 flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-red-600 transition-all border border-slate-100"
                  title="Logout"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            )}
            
            <button 
              className="md:hidden p-2 text-slate-600 ml-1"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
        
      </div>

      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute top-full left-0 w-full px-4 pt-2 md:hidden"
          >
            <div className="glass rounded-3xl p-4 shadow-2xl space-y-4">
              <div className="relative group px-1" ref={mobileSearchRef}>
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input 
                  type="text"
                  placeholder="Search brands..."
                  value={searchQuery}
                  onFocus={() => {
                    setShowSuggestions(true);
                    setActiveIndex(-1);
                  }}
                  onKeyDown={handleKeyDown}
                  onChange={(e) => {
                    onSearchChange(e.target.value, 'nav');
                    setShowSuggestions(true);
                    setActiveIndex(-1);
                  }}
                  className="w-full h-12 pl-10 pr-10 rounded-xl border border-slate-100 bg-slate-50 focus:bg-white transition-all text-sm font-bold"
                />
                {searchQuery && (
                  <button 
                    onClick={() => onSearchChange('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-400"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}

                {/* Suggestions Dropdown (Mobile) */}
                <AnimatePresence>
                  {showSuggestions && suggestions.length > 0 && (
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.95, y: 10 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95, y: 10 }}
                      className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden z-[110]"
                    >
                      <div className="p-3 border-b border-slate-50 flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Search Results</span>
                        <button 
                          onClick={() => setShowSuggestions(false)}
                          className="p-1 rounded-md bg-slate-50 text-slate-400"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                      <div className="max-h-[60vh] overflow-y-auto">
                        {suggestions.map((s, idx) => (
                          <button
                            key={`mobile-s-${s.type}-${s.id}-${idx}`}
                            onClick={() => {
                              handleSelectSuggestion(s);
                              setIsMenuOpen(false);
                            }}
                            className={`w-full flex items-center gap-4 px-4 py-4 transition-colors text-left border-b border-slate-50 last:border-0 ${
                              activeIndex === idx ? 'bg-blue-50' : ''
                            }`}
                          >
                            <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${
                              s.type === 'brand' ? 'bg-blue-50 text-blue-600' : 'bg-amber-50 text-amber-600'
                            }`}>
                              {s.type === 'brand' ? <TrendingUp className="h-5 w-5" /> : <ShieldCheck className="h-5 w-5" />}
                            </div>
                            <div>
                              <p className="text-sm font-bold text-slate-900">{s.label}</p>
                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{s.type}</p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="flex items-center justify-between px-4 py-3 bg-slate-50 rounded-2xl mx-1 border border-slate-100">
                <div className="flex items-center gap-3">
                  <ShieldCheck className={`h-5 w-5 ${showVerifiedOnly ? 'text-brand-indigo' : 'text-slate-400'}`} />
                  <span className="text-xs font-black uppercase tracking-widest text-slate-900">Show Verified Only</span>
                </div>
                <input 
                  type="checkbox" 
                  checked={showVerifiedOnly}
                  onChange={(e) => onShowVerifiedOnlyChange(e.target.checked)}
                  className="h-5 w-5 rounded-lg border-slate-300 text-brand-indigo focus:ring-brand-indigo transition-all cursor-pointer"
                />
              </div>

              <div className="space-y-1 px-1">
                {navItems.filter(i => i.show !== false).map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setIsMenuOpen(false);
                  }}
                  className={`w-full text-left px-4 py-3 rounded-xl text-sm font-bold transition-all ${
                    activeTab === item.id
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-500 hover:bg-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              ))}
              </div>
              
              <div className="px-1 pt-2 border-t border-slate-100">
                <button
                  onClick={() => {
                    onFeedbackClick();
                    setIsMenuOpen(false);
                  }}
                  className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-slate-50 text-slate-600 hover:bg-slate-100 transition-all group"
                >
                  <div className="flex items-center gap-3">
                    <MessageSquare className="h-4 w-4 text-slate-400 group-hover:text-brand-indigo" />
                    <span className="text-sm font-bold">Help & Feedback</span>
                  </div>
                  <TrendingUp className="h-4 w-4 text-slate-300" />
                </button>
              </div>
              {/* Request Call removed per instructions */}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Bottom Navigation - Compressed */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 px-4 pb-3">
        <div className="bg-white/95 backdrop-blur-xl border border-slate-200 rounded-[1.5rem] shadow-[0_-5px_25px_rgba(0,0,0,0.08)] p-1.5 flex items-center justify-around">
          <button 
            onClick={() => setActiveTab('landing')}
            className={`flex flex-col items-center gap-0.5 p-1.5 rounded-xl transition-all ${activeTab === 'landing' ? 'text-blue-600 bg-blue-50/50' : 'text-slate-400'}`}
          >
            <Home className="h-5 w-5" />
            <span className="text-[9px] font-black uppercase tracking-tight">Home</span>
          </button>
          
          <button 
            onClick={() => setActiveTab('find-franchise')}
            className={`flex flex-col items-center gap-0.5 p-1.5 rounded-xl transition-all ${activeTab === 'find-franchise' ? 'text-blue-600 bg-blue-50/50' : 'text-slate-400'}`}
          >
            <ShieldCheck className="h-5 w-5" />
            <span className="text-[9px] font-black uppercase tracking-tight">Franchise</span>
          </button>

          <button 
            onClick={() => setActiveTab('find-dealership')}
            className={`flex flex-col items-center gap-0.5 p-1.5 rounded-xl transition-all ${activeTab === 'find-dealership' ? 'text-blue-600 bg-blue-50/50' : 'text-slate-400'}`}
          >
            <MapPin className="h-5 w-5" />
            <span className="text-[9px] font-black uppercase tracking-tight">Dealer</span>
          </button>

          <button 
            onClick={() => setActiveTab('find-distribution')}
            className={`flex flex-col items-center gap-0.5 p-1.5 rounded-xl transition-all ${activeTab === 'find-distribution' ? 'text-blue-600 bg-blue-50/50' : 'text-slate-400'}`}
          >
            <Globe className="h-5 w-5" />
            <span className="text-[9px] font-black uppercase tracking-tight">Distributor</span>
          </button>

          {user?.role === 'brand_owner' ? (
            <button 
              onClick={() => setActiveTab('brand-leads')}
              className={`flex flex-col items-center gap-0.5 p-1.5 rounded-xl transition-all ${activeTab === 'brand-leads' ? 'text-blue-600 bg-blue-50/50' : 'text-slate-400'}`}
            >
              <Users className="h-5 w-5" />
              <span className="text-[9px] font-black uppercase tracking-tight">Leads</span>
            </button>
          ) : (
            <button 
              onClick={() => setActiveTab('status')}
              className={`flex flex-col items-center gap-0.5 p-1.5 rounded-xl transition-all ${activeTab === 'status' ? 'text-blue-600 bg-blue-50/50' : 'text-slate-400'}`}
            >
              <TrendingUp className="h-5 w-5" />
              <span className="text-[9px] font-black uppercase tracking-tight">Apps</span>
            </button>
          )}
          <button 
            onClick={() => {
              if (user) setActiveTab('profile');
              else onLoginClick();
            }}
            className={`flex flex-col items-center gap-0.5 p-1.5 rounded-xl transition-all ${activeTab === 'profile' ? 'text-blue-600 bg-blue-50/50' : 'text-slate-400'}`}
          >
            <User className="h-5 w-5" />
            <span className="text-[9px] font-black uppercase tracking-tight">Profile</span>
          </button>
        </div>
      </div>
    </nav>
  );
}
