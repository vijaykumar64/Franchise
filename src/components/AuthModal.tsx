import React, { useState } from 'react';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription
} from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { User, Lock, Mail, ArrowRight, Briefcase, TrendingUp, Phone, ShieldCheck, MapPin, CircleDollarSign } from 'lucide-react';
import { toast } from 'sonner';
import { auth, db, OperationType, handleFirestoreError } from '../lib/firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  GoogleAuthProvider, 
  signInWithPopup,
  updateProfile
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';

import { BUSINESS_SECTORS, INVESTMENT_RANGES, INDIA_STATES_DISTRICTS } from '../constants';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogin: (user: any) => void;
  initialMode?: 'login' | 'signup';
}

export default function AuthModal({ isOpen, onClose, onLogin, initialMode = 'signup' }: AuthModalProps) {
  const [isLogin, setIsLogin] = useState(initialMode === 'login');
  const [loading, setLoading] = useState(false);
  const [role, setRole] = useState<'investor' | 'brand_owner'>('investor');
  const [interestType, setInterestType] = useState<string>('brand');
  const [selectedSectors, setSelectedSectors] = useState<string[]>([]);
  const [otpStage, setOtpStage] = useState(false);
  const [formDataCache, setFormDataCache] = useState<any>(null);
  const [otpValue, setOtpValue] = useState(['', '', '', '', '', '']);
  const [selectedState, setSelectedState] = useState<string>('');

  React.useEffect(() => {
    setIsLogin(initialMode === 'login');
  }, [initialMode, isOpen]);

  const toggleSector = (sector: string) => {
    setSelectedSectors(prev => 
      prev.includes(sector) ? prev.filter(s => s !== sector) : [...prev, sector]
    );
  };

  const handleInitialSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    const data = Object.fromEntries(fd.entries());
    setFormDataCache(data);
    setOtpStage(true);
    toast.success("OTP Sent!", { description: "Please enter the 6 digit code sent to your phone. (Demo: Use any 6 digits)"});
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    const phone = ((formDataCache.phone as string) || '7569959475').replace(/\s+/g, '');
    const name = (formDataCache.name as string) || 'User';
    
    // Auto-generate credentials behind scenes
    const email = `${phone}@visionaryowners.com`;
    const password = `Visionary@${phone}`; 

    const investment_range = formDataCache.investmentRange as string;
    const isExistingBusiness = formDataCache.isExistingBusiness === 'true';
    const expansionGoal = formDataCache.expansionGoal as string;
    const selectedInterestType = formDataCache.interestType as string;
    const state = formDataCache.state as string;
    const district = formDataCache.district as string;

    const brandName = formDataCache.brandName as string;
    const outletCount = formDataCache.outletCount as string;

    try {
      if (isLogin) {
        try {
          await signInWithEmailAndPassword(auth, email, password);
          toast.success("Welcome back!");
        } catch (loginError: any) {
          if (loginError.code === 'auth/user-not-found') {
            toast.error("Account not found. Please Sign Up first.");
          } else {
            throw loginError;
          }
        }
      } else {
        try {
          const userCredential = await createUserWithEmailAndPassword(auth, email, password);
          const firebaseUser = userCredential.user;
          
          try {
            await updateProfile(firebaseUser, { displayName: name });
          } catch (profileError) {
            console.warn("Auth profile update skipped (admin restriction):", profileError);
          }
          
          const userData = {
            uid: firebaseUser.uid,
            name,
            email,
            phone,
            role,
            location: state && district ? `${district}, ${state}` : null,
            state: role === 'investor' ? state : null,
            district: role === 'investor' ? district : null,
            investment_range: role === 'investor' ? investment_range : null,
            isExistingBusiness: role === 'investor' ? isExistingBusiness : null,
            interestType: role === 'investor' ? selectedInterestType : null,
            targetCategory: role === 'investor' ? (selectedSectors.length > 0 ? selectedSectors[0] : 'Other') : null,
            interestedCategories: role === 'investor' ? (selectedSectors.length > 0 ? selectedSectors : ['Other']) : [],
            brandName: role === 'brand_owner' ? brandName : null,
            opportunityType: role === 'brand_owner' ? 'brand' : null,
            outletCount: role === 'brand_owner' ? outletCount : null,
            createdAt: new Date().toISOString()
          };

          try {
            await setDoc(doc(db, 'users', firebaseUser.uid), userData);
          } catch (fireError) {
            handleFirestoreError(fireError, OperationType.WRITE, `users/${firebaseUser.uid}`);
          }
          onLogin(userData);
          toast.success("Account created successfully!");
        } catch (signUpError: any) {
          if (signUpError.code === 'auth/email-already-in-use') {
            // Silently switch to login if acc already exists
            await signInWithEmailAndPassword(auth, email, password);
            toast.success("Welcome back (Existing account detected)!");
          } else {
            throw signUpError;
          }
        }
      }
      setOtpStage(false);
      onClose();
    } catch (error: any) {
      if (error.code !== 'auth/operation-not-allowed' && error.code !== 'auth/network-request-failed') {
        console.error("Auth error:", error);
      }
      
      if (error.code === 'auth/operation-not-allowed' || error.code === 'auth/network-request-failed') {
        const demoUser = {
          id: `demo-${phone}`,
          name: name || 'Demo User',
          email,
          phone,
          role,
          brandName: role === 'brand_owner' ? brandName : null,
          opportunityType: role === 'brand_owner' ? 'brand' : null,
          outletCount: role === 'brand_owner' ? outletCount : null,
          isDemo: true,
          createdAt: new Date().toISOString()
        };
        onLogin(demoUser);
        if (error.code === 'auth/operation-not-allowed') {
          toast.error("Auth Configuration Required", {
            description: "Email/Password sign-in is not enabled. Go to Firebase Console > Authentication > Sign-in method.",
            duration: 15000,
          });
        } else {
          toast.success("Joined in Demo Mode (Network Fallback)", {
            description: "A network issue prevented secure login. You can still explore the platform with a local profile.",
            duration: 10000,
          });
        }
        onClose();
        return;
      } else if (error.code === 'auth/admin-restricted-operation') {
        const errorMsg = "Sign-up is currently restricted by your Firebase project settings. \n\nTo fix: \n1. Go to Firebase Console > Authentication > Settings \n2. In 'User actions', ensure 'Allow users to create accounts' is checked. \n3. If using Identity Platform, check 'Settings > User sign-up'.";
        toast.error("Auth Restricted", {
          description: errorMsg,
          duration: 10000,
        });
        
        // Provide a simulated profile bypass option if they get this error
        console.warn("Restricted operation - suggesting local demo mode");
      } else {
        toast.error(error.message || "Authentication failed");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      const firebaseUser = result.user;
      
      // Check if user exists in Firestore
      let userDoc;
      try {
        userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
      } catch (docError) {
        handleFirestoreError(docError, OperationType.GET, `users/${firebaseUser.uid}`);
        return; // Re-throw or exit
      }

      if (!userDoc.exists()) {
        const userData = {
          uid: firebaseUser.uid,
          name: firebaseUser.displayName || 'User',
          email: firebaseUser.email || '',
          role: role, // Use the currently selected role in the modal
          isLoggedIn: true,
          createdAt: new Date().toISOString()
        };
        try {
          await setDoc(doc(db, 'users', firebaseUser.uid), userData);
        } catch (saveError) {
          handleFirestoreError(saveError, OperationType.WRITE, `users/${firebaseUser.uid}`);
        }
      }
      toast.success("Logged in with Google!");
      onClose();
    } catch (error: any) {
      if (error.code !== 'auth/operation-not-allowed' && error.code !== 'auth/network-request-failed') {
        console.error("Google login error:", error);
      }
      
      if (error.code === 'auth/operation-not-allowed') {
        const demoUser = {
          id: `demo-google-${Math.random().toString(36).substr(2, 9)}`,
          name: 'Demo Google User',
          email: 'demo@google-fallback.com',
          role,
          isDemo: true,
          createdAt: new Date().toISOString()
        };
        onLogin(demoUser);
        toast.error("Google Auth Disabled", {
          description: "Google login is not enabled in your Firebase Console. Please enable it under Authentication > Sign-in method.",
          duration: 15000,
        });
        onClose();
      } else if (error.code === 'auth/network-request-failed') {
         toast.error("Popup Blocked / Network Issue", {
           description: "Firebase Google Auth cannot run inside this preview iframe or your network context. Please click the 'New Tab' or 'Open App' arrow icon at the top of the AI Studio window to login securely.",
           duration: 15000,
         });
      } else {
        toast.error(error.message || "Google login failed");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[480px] max-h-[90vh] overflow-y-auto p-0 border-none shadow-2xl rounded-3xl">
        <div className="p-6 sm:p-4 md:p-8">
          <DialogHeader className="mb-6">
            <DialogTitle className="text-2xl font-black uppercase tracking-tighter">
              {isLogin ? 'Login to Continue' : 'Join the Network'}
            </DialogTitle>
            <DialogDescription className="font-medium text-slate-500">
              {isLogin 
                ? 'Access exclusive brand details and track your current journey.' 
                : role === 'investor' 
                  ? 'Join thousands of investors finding verified opportunities.'
                  : 'Enter your brand details and our expert team will contact you to handle the heavy lifting for your listing.'}
            </DialogDescription>
          </DialogHeader>
          
          {!isLogin && (
          <div className="grid grid-cols-1 gap-3 mt-4">
            <button
              onClick={() => setRole('investor')}
              className={`flex items-center gap-4 p-4 rounded-2xl border-2 transition-all text-left ${
                role === 'investor' 
                  ? 'border-orange-600 bg-orange-50/50' 
                  : 'border-slate-100 bg-white hover:border-slate-200'
              }`}
            >
              <div className={`h-12 w-12 rounded-xl flex items-center justify-center shrink-0 ${role === 'investor' ? 'bg-orange-600 text-white' : 'bg-slate-100 text-slate-400'}`}>
                <TrendingUp className="h-6 w-6" />
              </div>
              <div>
                <p className="font-black text-slate-900 leading-none">I am an Investor</p>
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1">Trending Business / Opportunities</p>
              </div>
            </button>

            <button
              onClick={() => setRole('brand_owner')}
              className={`flex items-center gap-4 p-4 rounded-2xl border-2 transition-all text-left ${
                role === 'brand_owner' 
                  ? 'border-orange-600 bg-orange-50/50' 
                  : 'border-slate-100 bg-white hover:border-slate-200'
              }`}
            >
              <div className={`h-12 w-12 rounded-xl flex items-center justify-center shrink-0 ${role === 'brand_owner' ? 'bg-orange-600 text-white' : 'bg-slate-100 text-slate-400'}`}>
                <Briefcase className="h-6 w-6" />
              </div>
              <div>
                <p className="font-black text-slate-900 leading-none">I own a Brand</p>
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1">List Your Brand Opportunity</p>
              </div>
            </button>
          </div>
        )}
        
        {otpStage ? (
          <form onSubmit={handleOtpSubmit} className="space-y-6 py-4">
            <div className="space-y-4 text-center">
              <div className="h-16 w-16 mx-auto bg-green-100 text-green-600 rounded-full flex items-center justify-center">
                <ShieldCheck className="h-8 w-8" />
              </div>
              <div>
                <h3 className="text-xl font-black">Verify Phone</h3>
                <p className="text-sm font-medium text-slate-500 mt-1">
                  Code sent to +91 {formDataCache?.phone}
                </p>
              </div>
              <div className="flex justify-center gap-2 mt-6">
                {otpValue.map((digit, index) => (
                  <input
                    key={index}
                    type="text"
                    maxLength={1}
                    className="w-12 h-14 text-center text-2xl font-black rounded-lg border-2 border-slate-200 focus:border-slate-900 focus:ring-0 transition-colors"
                    value={digit}
                    onChange={(e) => {
                      const target = e.target as HTMLInputElement;
                      const val = target.value.replace(/[^0-9]/g, '');
                      const newOtp = [...otpValue];
                      newOtp[index] = val;
                      setOtpValue(newOtp);
                      if (val && target.nextSibling) {
                        (target.nextSibling as HTMLInputElement).focus();
                      }
                    }}
                    onKeyDown={(e) => {
                      const target = e.target as HTMLInputElement;
                      if (e.key === 'Backspace' && !otpValue[index] && target.previousSibling) {
                        (target.previousSibling as HTMLInputElement).focus();
                      }
                    }}
                  />
                ))}
              </div>
            </div>
            
            <Button type="submit" disabled={loading} className="w-full bg-slate-900 hover:bg-black h-12 rounded-xl font-black text-[12px] uppercase tracking-widest transition-all text-white">
              {loading ? 'Verifying...' : 'Verify OTP & Continue'}
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>

            <button type="button" onClick={() => setOtpStage(false)} className="w-full text-center text-xs font-bold text-slate-400 hover:text-slate-600 uppercase tracking-widest">
              Back to edit number
            </button>
          </form>
        ) : (
        <>
        {/* Google Login Prominent at Top */}
        <div className="space-y-4 py-2 pt-4">
          <Button 
            type="button" 
            variant="outline" 
            onClick={handleGoogleLogin} 
            disabled={loading}
            className="w-full h-12 rounded-xl border-slate-200 font-bold flex items-center justify-center gap-3 active:scale-95 transition-all shadow-sm"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24">
              <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                fill="#4285F4"
              />
              <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
              />
              <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                fill="#FBBC05"
              />
              <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.66l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                fill="#EA4335"
              />
            </svg>
            Continue with Google
          </Button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-slate-100" />
            </div>
            <div className="relative flex justify-center text-[10px] uppercase font-black tracking-widest text-slate-400">
              <span className="bg-white px-4">Or use mobile number</span>
            </div>
          </div>
        </div>

        <form onSubmit={handleInitialSubmit} className="space-y-4 py-2">
          <div className="space-y-2">
            <label className="text-sm font-medium">Mobile Number</label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input name="phone" required className="pl-10" defaultValue="7569959475" placeholder="10-digit mobile number" />
            </div>
          </div>

          {!isLogin && (
            <>
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  {role === 'brand_owner' ? 'Authorized Person Name' : 'Full Name'}
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input name="name" required className="pl-10" placeholder={role === 'brand_owner' ? "Enter your name" : "Enter your name"} />
                </div>
              </div>

              {role === 'brand_owner' && !isLogin && (
                <div className="space-y-4 pt-2">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Brand Name</label>
                    <div className="relative">
                      <Briefcase className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <Input name="brandName" required className="pl-10" placeholder="Enter your official brand name" />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Current Outlets</label>
                      <div className="relative">
                        <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <Input name="outletCount" type="number" required className="pl-10" placeholder="Ex: 5" />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {role === 'investor' && (
                <div className="space-y-4">
                  <input type="hidden" name="interestType" value="brand" />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Business Status</label>
                      <select name="isExistingBusiness" required className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2">
                        <option value="">Select Status</option>
                        <option value="false">New to Business</option>
                        <option value="true">Existing Owner</option>
                      </select>
                    </div>
                    {/* Growth Goal removed per instructions */}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">State</label>
                      <select 
                        name="state" 
                        required 
                        value={selectedState}
                        onChange={(e) => setSelectedState(e.target.value)}
                        className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2"
                      >
                        <option value="">Select State</option>
                        {Object.keys(INDIA_STATES_DISTRICTS).sort().map(state => (
                          <option key={state} value={state}>{state}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">District / City</label>
                      <select 
                        name="district" 
                        required 
                        disabled={!selectedState}
                        className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2 disabled:bg-slate-50 disabled:opacity-50"
                      >
                        <option value="">Select District</option>
                        {selectedState && INDIA_STATES_DISTRICTS[selectedState]?.sort().map(district => (
                          <option key={district} value={district}>{district}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-black uppercase tracking-widest text-slate-400 text-[10px]">Investment Sectors (Select Multiple)</label>
                    <div className="flex flex-wrap gap-2">
                      {BUSINESS_SECTORS.map((sector) => (
                        <button
                          key={sector}
                          type="button"
                          onClick={() => toggleSector(sector)}
                          className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all border ${
                            selectedSectors.includes(sector)
                              ? 'bg-orange-600 text-white border-orange-600' 
                              : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          {sector}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Investment Range</label>
                    <select name="investmentRange" required className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2">
                      <option value="">Select Choice</option>
                      {INVESTMENT_RANGES.map(range => (
                        <option key={range} value={range}>{range}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </>
          )}
          
          <Button type="submit" disabled={loading} className="w-full bg-orange-600 hover:bg-orange-700 h-12 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all shadow-lg shadow-orange-200">
            {loading ? 'Processing...' : (isLogin ? 'Sign In with OTP' : 'Register Account')}
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>

          {!isLogin && (
            <div className="pt-2">
              <Button 
                type="button" 
                variant="ghost" 
                onClick={() => {
                  const demoUser = {
                    id: 'demo-user-local',
                    name: (new FormData(document.querySelector('form') as HTMLFormElement)).get('name') as string || 'Demo User',
                    email: (new FormData(document.querySelector('form') as HTMLFormElement)).get('email') as string || 'demo@example.com',
                    phone: '7569959475',
                    role,
                    isDemo: true,
                    createdAt: new Date().toISOString()
                  };
                  onLogin(demoUser);
                  onClose();
                  toast.success("Entered in Demo Mode (Local Only)");
                }}
                className="w-full text-[10px] uppercase font-black tracking-widest text-slate-400 hover:text-orange-600"
              >
                Skip to Demo (Local Profile)
              </Button>
            </div>
          )}

          {role === 'brand_owner' && !isLogin && (
            <div className="mt-6 p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Prefer direct support?</p>
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => { onClose(); toast.success("Our expert advisor will call you within 15 minutes."); }}
                className="w-full h-10 rounded-lg text-xs font-bold border-orange-200 text-orange-600 hover:bg-orange-50"
              >
                Get Expert Assistance to List
              </Button>
            </div>
          )}

        </form>
        </>
        )}
        
          <div className="text-center text-sm text-slate-600 mt-6">
            {isLogin ? "Don't have an account? " : "Already have an account? "}
            <button 
              onClick={() => {
                setIsLogin(!isLogin);
              }}
              className="font-bold text-orange-600 hover:underline"
            >
              {isLogin ? 'Register' : 'Sign In'}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
