import React, { useState, useEffect, useRef } from 'react';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { 
  collection, 
  query, 
  onSnapshot, 
  orderBy, 
  addDoc, 
  updateDoc, 
  doc, 
  getDoc, 
  increment
} from 'firebase/firestore';
import { User, ChatRoom, ChatMessage } from '../types';
import { 
  Send, 
  Calendar, 
  PhoneCall, 
  MapPin, 
  CheckCircle2, 
  XCircle, 
  Clock,
  ArrowLeft,
  ChevronRight,
  ShieldCheck,
  Building2,
  CalendarDays
} from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';

interface ChatWindowProps {
  chat: ChatRoom;
  user: User;
  onClose: () => void;
}

export default function ChatWindow({ chat, user, onClose }: ChatWindowProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isScheduling, setIsScheduling] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [investorProfile, setInvestorProfile] = useState<User | null>(null);
  const [opportunityData, setOpportunityData] = useState<any>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (user.role === 'brand_owner' && chat.investor_uid) {
      getDoc(doc(db, 'users', chat.investor_uid)).then(docSnap => {
        if (docSnap.exists()) {
          setInvestorProfile(docSnap.data() as User);
        }
      });
    } else if (user.role === 'investor' && chat.opportunityId) {
      getDoc(doc(db, 'opportunities', chat.opportunityId)).then(docSnap => {
        if (docSnap.exists()) {
          setOpportunityData(docSnap.data());
        }
      });
    }
  }, [user.role, chat.investor_uid, chat.opportunityId]);

  useEffect(() => {
    if (!auth.currentUser) return;

    const q = query(
      collection(db, 'conversations', chat.id, 'messages'),
      orderBy('timestamp', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as ChatMessage[];
      setMessages(msgList);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `conversations/${chat.id}/messages`);
    });

    // Reset unread count when opening chat
    if (chat.unreadCount?.[user.id] && chat.unreadCount[user.id] > 0) {
      updateDoc(doc(db, 'conversations', chat.id), {
        [`unreadCount.${user.id}`]: 0
      }).catch(e => handleFirestoreError(e, OperationType.UPDATE, `conversations/${chat.id}`));
    }

    return () => unsubscribe();
  }, [chat.id, user.id]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const sendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newMessage.trim()) return;

    const messageText = newMessage.trim();
    setNewMessage('');

    try {
      if (!auth.currentUser) {
        toast.error("Offline Chat", { description: "You are in demo mode. Messages cannot be sent to other users." });
        return;
      }

      const timestamp = new Date().toISOString();
      const otherPartyId = user.role === 'brand_owner' ? chat.investor_uid : chat.brand_uid;

      await addDoc(collection(db, 'conversations', chat.id, 'messages'), {
        chatId: chat.id,
        senderId: auth.currentUser.uid,
        senderName: user.name,
        text: messageText,
        type: 'text',
        timestamp
      });

      // Update conversation room metadata
      await updateDoc(doc(db, 'conversations', chat.id), {
        lastMessage: messageText,
        lastMessageTimestamp: timestamp,
        [`unreadCount.${otherPartyId}`]: increment(1)
      });

      // Update brand response stats if brand is replying to the first message
      if (user.role === 'brand_owner' && messages.length > 0) {
        // Find the first message from investor that hasn't been responded to
        const firstInvestorMsg = messages.find(m => m.senderId === chat.investor_uid);
        const hasBrandResponded = messages.some(m => m.senderId === chat.brand_uid);

        if (firstInvestorMsg && !hasBrandResponded) {
          const responseTime = new Date().getTime() - new Date(firstInvestorMsg.timestamp).getTime();
          
          await updateDoc(doc(db, 'users', auth.currentUser.uid), {
            responseCount: increment(1),
            totalResponseTime: increment(responseTime),
            lastActive: timestamp
          });
        }
      }
      
      // Update last active for current user anyway
      await updateDoc(doc(db, 'users', auth.currentUser.uid), {
        lastActive: timestamp
      });

    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `conversations/${chat.id}/messages`);
      toast.error("Failed to send message");
    }
  };

  const scheduleMeeting = async (meetingDetails: any) => {
    try {
      const timestamp = new Date().toISOString();
      const otherPartyId = chat.investor_uid; // Only brands can schedule meetings with investors

      const text = `Proposing a ${meetingDetails.type.replace('_', ' ')} for ${meetingDetails.date} at ${meetingDetails.time}`;

      await addDoc(collection(db, 'conversations', chat.id, 'messages'), {
        chatId: chat.id,
        senderId: user.id,
        senderName: user.name,
        text,
        type: 'meeting_invite',
        timestamp,
        meetingDetails: {
          ...meetingDetails,
          status: 'pending'
        }
      });

      await updateDoc(doc(db, 'conversations', chat.id), {
        lastMessage: text,
        lastMessageTimestamp: timestamp,
        [`unreadCount.${otherPartyId}`]: increment(1)
      });

      setIsScheduling(false);
      toast.success("Meeting proposal sent");
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `conversations/${chat.id}/messages`);
      toast.error("Failed to schedule meeting");
    }
  };

  const updateMeetingStatus = async (messageId: string, status: 'accepted' | 'declined') => {
    try {
      await updateDoc(doc(db, 'conversations', chat.id, 'messages', messageId), {
        'meetingDetails.status': status
      });
      toast.success(`Meeting proposal ${status}`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `conversations/${chat.id}/messages/${messageId}`);
    }
  };

  const otherPartyName = user.role === 'brand_owner' ? chat.investorName : chat.brandName;

  return (
    <div className="flex flex-col h-full bg-white relative">
      {/* Header */}
      <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-white z-10">
        <div className="flex items-center gap-4">
          <button 
            onClick={onClose}
            className="md:hidden h-8 w-8 rounded-full hover:bg-slate-50 flex items-center justify-center text-slate-500"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-3">
             <div className="h-10 w-10 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-900 font-black overflow-hidden">
                {user.role === 'investor' && opportunityData?.logo ? (
                  <img src={opportunityData.logo} className="w-full h-full object-contain p-1" referrerPolicy="no-referrer" />
                ) : (
                  <span className="text-xs">{otherPartyName.substring(0, 2).toUpperCase()}</span>
                )}
             </div>
             <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  {otherPartyName}
                  <ShieldCheck className="h-3 w-3 text-indigo-500" />
                  {user.role === 'brand_owner' && chat.lead_quality_score && (
                    <Badge variant="outline" className="ml-2 bg-amber-50 text-amber-700 border-amber-100 font-bold text-[8px] uppercase px-1.5 py-0 h-4">
                      {chat.lead_quality_score}
                    </Badge>
                  )}
                </h3>
                <div className="flex items-center gap-2 text-[10px] text-slate-400 font-bold tracking-tight">
                  <span className="flex items-center gap-1">
                    <Building2 className="h-2.5 w-2.5" />
                    {chat.opportunityName}
                  </span>
                  <span className="h-1 w-1 rounded-full bg-green-500" />
                  <span className="text-green-500 font-semibold">Active</span>
                </div>
             </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
           {user.role === 'brand_owner' && (
             <>
               <Button
                 onClick={() => setShowProfileModal(true)}
                 variant="outline"
                 className="h-9 px-4 border-slate-200 text-slate-700 font-bold text-[10px] uppercase tracking-widest hover:bg-slate-50 flex items-center gap-2"
               >
                 View Profile
               </Button>
               <Button
                 onClick={() => setIsScheduling(true)}
                 variant="outline"
                 className="h-9 px-4 border-slate-200 text-slate-700 font-bold text-[10px] uppercase tracking-widest hover:bg-slate-50 flex items-center gap-2"
               >
                 <CalendarDays className="h-3.5 w-3.5" />
                 Schedule Meeting
               </Button>
             </>
           )}
           {user.role === 'investor' && (
             <Button
               onClick={async () => {
                 try {
                   await addDoc(collection(db, 'conversations', chat.id, 'messages'), {
                     chatId: chat.id,
                     senderId: user.id,
                     senderName: user.name,
                     text: `Requesting a priority call back.`,
                     type: 'text',
                     timestamp: new Date().toISOString()
                   });
                   toast.success("Call back requested!");
                 } catch (e) {
                   toast.error("Failed to request call back");
                 }
               }}
               variant="outline"
               className="h-9 px-4 border-slate-200 text-slate-700 font-bold text-[10px] uppercase tracking-widest hover:bg-slate-50 flex items-center gap-2"
             >
               <PhoneCall className="h-3.5 w-3.5" />
               Request Call Back
             </Button>
           )}
        </div>
      </div>

      {/* Messages */}
      <div 
        ref={scrollRef}
        className="flex-grow overflow-y-auto p-6 space-y-6 bg-slate-50/30 no-scrollbar"
      >
        <div className="max-w-md mx-auto text-center space-y-4 py-8">
           <div className="h-12 w-12 bg-white rounded-full flex items-center justify-center mx-auto shadow-sm border border-slate-100">
              <ShieldCheck className="h-6 w-6 text-indigo-500" />
           </div>
           <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 font-bold">Secure Conversation</p>
              <p className="text-[11px] text-slate-500 font-medium leading-relaxed italic">
                Discuss business terms, project requirements and expansion plans directly. Terms are strictly confidential.
              </p>
           </div>
           <div className="h-px w-12 bg-slate-100 mx-auto" />
        </div>

        {messages.map((msg) => {
          const isOwn = msg.senderId === user.id;
          
          return (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              key={msg.id}
              className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`max-w-[80%] space-y-1 flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}>
                <div className={`px-4 py-2.5 rounded-[1.2rem] text-[15px] ${
                  isOwn 
                    ? 'bg-slate-900 text-white rounded-tr-none shadow-sm' 
                    : 'bg-[#F2F2F2] border-none text-slate-900 rounded-tl-none'
                }`}>
                  {msg.type === 'text' ? (
                    <p className="font-medium leading-relaxed">{msg.text}</p>
                  ) : (
                    <div className="space-y-4 min-w-[240px]">
                       <div className="flex items-center gap-2 text-indigo-500">
                          {msg.meetingDetails?.type === 'phone_call' ? <PhoneCall className="h-4 w-4" /> : <MapPin className="h-4 w-4" />}
                          <span className="text-[10px] font-bold uppercase tracking-widest">Meeting Proposal</span>
                       </div>
                       
                       <div className="space-y-3">
                          <div className="flex items-center justify-between bg-slate-50/10 p-2 rounded-lg border border-white/10">
                             <div className="space-y-0.5">
                                <p className="text-[9px] font-bold uppercase tracking-widest text-white/50">Scheduled Date</p>
                                <p className="text-xs font-bold">{msg.meetingDetails?.date}</p>
                             </div>
                             <div className="text-right space-y-0.5">
                                <p className="text-[9px] font-bold uppercase tracking-widest text-white/50">Time</p>
                                <p className="text-xs font-bold">{msg.meetingDetails?.time}</p>
                             </div>
                          </div>
                          
                          <div className="flex items-center gap-2">
                             <MapPin className="h-3 w-3 text-white/50" />
                             <p className="text-[11px] font-medium opacity-80 truncate">{msg.meetingDetails?.location}</p>
                          </div>
                       </div>

                       {msg.meetingDetails?.status === 'pending' ? (
                          !isOwn ? (
                            <div className="flex gap-2 pt-2">
                               <button 
                                 onClick={() => updateMeetingStatus(msg.id!, 'accepted')}
                                 className="flex-grow bg-white text-slate-900 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-slate-100 transition-colors"
                               >
                                 Accept
                               </button>
                               <button 
                                 onClick={() => updateMeetingStatus(msg.id!, 'declined')}
                                 className="flex-grow bg-white/10 text-white py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-white/20 transition-colors border border-white/20"
                               >
                                 Decline
                               </button>
                            </div>
                          ) : (
                            <div className="bg-white/5 border border-white/10 rounded-xl p-2 text-center">
                               <p className="text-[10px] font-bold uppercase tracking-widest text-white/50 animate-pulse">Awaiting Confirmation</p>
                            </div>
                          )
                       ) : (
                         <div className={`p-2 rounded-xl text-center border capitalize text-[10px] font-bold uppercase tracking-widest flex items-center justify-center gap-2 ${
                           msg.meetingDetails?.status === 'accepted' ? 'bg-green-500/10 border-green-500/20 text-green-400' : 'bg-red-500/10 border-red-500/20 text-red-400'
                         }`}>
                           {msg.meetingDetails?.status === 'accepted' ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                           {msg.meetingDetails?.status}
                         </div>
                       )}
                    </div>
                  )}
                </div>
                <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest px-1">
                  {format(new Date(msg.timestamp), 'HH:mm')}
                </p>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Input */}
      <div className="p-4 border-t border-slate-100 bg-white">
        <form onSubmit={sendMessage} className="flex items-center gap-3">
          <input
            type="text"
            value={newMessage}
            disabled={isScheduling}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type your message about business..."
            className="flex-grow bg-slate-50 border border-slate-200 rounded-xl py-3 px-5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:bg-white transition-all"
          />
          <button 
            type="submit"
            disabled={!newMessage.trim() || isScheduling}
            className="h-12 w-12 bg-slate-900 text-white rounded-xl flex items-center justify-center hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-slate-900/10 active:scale-95 transition-all"
          >
            <Send className="h-5 w-5" />
          </button>
        </form>
      </div>

      {/* Scheduling Modal Overlay */}
      <AnimatePresence>
        {isScheduling && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-20 bg-slate-950/20 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white rounded-3xl w-full max-w-sm shadow-2xl p-6 border border-slate-100"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600">
                    <Calendar className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">Schedule Meeting</h4>
                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-0.5">Investor Briefing</p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsScheduling(false)}
                  className="h-8 w-8 rounded-full hover:bg-slate-50 flex items-center justify-center text-slate-400"
                >
                  <XCircle className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest pl-1">Meeting Type</label>
                    <select 
                      id="meetingType"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    >
                      <option value="phone_call">Phone Call</option>
                      <option value="site_visit">Site Visit</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest pl-1">Best Time</label>
                    <input 
                      type="time" 
                      id="meetingTime"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest pl-1">Proposed Date</label>
                  <input 
                    type="date" 
                    id="meetingDate"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest pl-1">Location / Dial Info</label>
                  <input 
                    type="text" 
                    id="meetingLocation"
                    placeholder="E.g. Phone Call or Office Address"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <Button 
                  onClick={() => {
                    const type = (document.getElementById('meetingType') as HTMLSelectElement).value;
                    const date = (document.getElementById('meetingDate') as HTMLInputElement).value;
                    const time = (document.getElementById('meetingTime') as HTMLInputElement).value;
                    const location = (document.getElementById('meetingLocation') as HTMLInputElement).value;

                    if (!date || !time || !location) {
                      toast.error("Please fill all details");
                      return;
                    }

                    scheduleMeeting({ type, date, time, location });
                  }}
                  className="w-full bg-slate-900 text-white rounded-xl py-4 md:py-6 font-bold text-xs uppercase tracking-widest shadow-xl shadow-slate-900/10 active:scale-[0.98] transition-all"
                >
                  Propose Meeting
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {showProfileModal && investorProfile && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-30 bg-slate-950/20 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden border border-slate-100"
            >
              <div className="bg-slate-50 p-6 border-b border-slate-100 relative">
                <button 
                  onClick={() => setShowProfileModal(false)}
                  className="absolute top-6 right-6 h-8 w-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-400 shadow-sm"
                >
                  <XCircle className="h-4 w-4" />
                </button>
                <div className="flex items-center gap-4">
                  <div className="h-16 w-16 bg-white rounded-2xl flex items-center justify-center text-slate-900 font-black text-xl shadow-md border border-slate-100">
                    {investorProfile.name.substring(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-slate-900">{investorProfile.name}</h3>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mt-1">Verified Investor</p>
                  </div>
                </div>
              </div>

              <div className="p-6 space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Investment Limit</p>
                    <p className="text-sm font-bold text-slate-900">{investorProfile.investment_range || 'Not Disclosed'}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Target Interest</p>
                    <p className="text-sm font-bold text-slate-900 capitalize">{investorProfile.interestType || 'All'}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">State / District</p>
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {investorProfile.location ? 'Provided directly in responses' : 'Willing to explore'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Primary Interest</p>
                    <p className="text-sm font-bold text-slate-900 truncate">{investorProfile.interestedCategories?.[0] || 'Any'}</p>
                  </div>
                </div>

                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex items-center gap-4 text-slate-500 text-xs font-medium">
                  <ShieldCheck className="h-8 w-8 text-indigo-500 shrink-0" />
                  <p>Contact number is hidden for privacy. Continue chat here or setup a meeting.</p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
