import React, { useState, useEffect } from 'react';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  orderBy, 
  Timestamp,
  doc,
  updateDoc,
  increment
} from 'firebase/firestore';
import { User, ChatRoom } from '../types';
import { MessageSquare, Clock, User as UserIcon, Building2, CheckCircle2 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import ChatWindow from './ChatWindow';

interface LeadInboxProps {
  user: User;
  initialChatId?: string | null;
}

export default function LeadInbox({ user, initialChatId }: LeadInboxProps) {
  const [chats, setChats] = useState<ChatRoom[]>([]);
  const [selectedChatId, setSelectedChatId] = useState<string | null>(initialChatId || null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !auth.currentUser || !auth.currentUser.uid) {
      setLoading(false);
      return;
    }

    const field = user.role === 'brand_owner' ? 'brand_uid' : 'investor_uid';
    const q = query(
      collection(db, 'conversations'),
      where(field, '==', auth.currentUser.uid),
      orderBy('lastMessageTimestamp', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const chatList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as ChatRoom[];
      
      setChats(chatList);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'conversations');
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    if (initialChatId) {
      setSelectedChatId(initialChatId);
    }
  }, [initialChatId]);

  const selectedChat = chats.find(c => c.id === selectedChatId);

  return (
    <div className="flex h-[calc(100vh-120px)] bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
      {/* Sidebar: Chat List */}
      <div className="w-full md:w-80 lg:w-96 border-r border-slate-100 flex flex-col">
        <div className="p-6 border-b border-slate-100">
          <h2 className="text-lg font-bold text-slate-900">Lead Inbox</h2>
          <p className="text-xs text-slate-500 mt-1">Manage your active business enquiries</p>
        </div>

        <div className="flex-grow overflow-y-auto no-scrollbar">
          {loading ? (
            <div className="p-4 md:p-8 text-center text-slate-400 space-y-3">
              <div className="h-5 w-5 border-2 border-slate-200 border-t-slate-900 rounded-full animate-spin mx-auto" />
              <p className="text-[10px] font-bold uppercase tracking-widest">Loading Chats...</p>
            </div>
          ) : chats.length === 0 ? (
            <div className="p-12 text-center text-slate-400 space-y-4">
              <div className="h-12 w-12 bg-slate-50 rounded-full flex items-center justify-center mx-auto">
                <MessageSquare className="h-6 w-6 text-slate-300" />
              </div>
              <p className="text-xs font-medium">No active leads found yet.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-50">
              {chats.map((chat) => {
                const isSelected = selectedChatId === chat.id;
                const otherPartyName = user.role === 'brand_owner' ? chat.investorName : chat.brandName;
                const unread = chat.unreadCount?.[user.id] || 0;

                return (
                  <button
                    key={chat.id}
                    onClick={() => setSelectedChatId(chat.id)}
                    className={`w-full text-left p-5 transition-all hover:bg-slate-50 relative group ${
                      isSelected ? 'bg-slate-50 border-r-2 border-brand-indigo' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-900 font-bold text-xs shrink-0 border border-slate-200 group-hover:bg-white transition-colors">
                          {otherPartyName.substring(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-bold text-slate-900 truncate">
                              {otherPartyName}
                            </span>
                            {unread > 0 && (
                              <span className="h-2 w-2 rounded-full bg-brand-indigo" />
                            )}
                          </div>
                          <div className="flex items-center gap-1 text-[10px] text-slate-400 font-medium truncate mt-0.5">
                            <Building2 className="h-3 w-3" />
                            {chat.opportunityName}
                          </div>
                        </div>
                      </div>
                      
                      {chat.lastMessageTimestamp && (
                        <span className="text-[9px] text-slate-400 font-bold whitespace-nowrap mt-1">
                          {formatDistanceToNow(new Date(chat.lastMessageTimestamp), { addSuffix: true })}
                        </span>
                      )}
                    </div>

                    <div className="mt-3">
                      <p className={`text-xs truncate ${unread > 0 ? 'font-bold text-slate-900' : 'text-slate-500 font-medium'}`}>
                        {chat.lastMessage || 'Start a conversation'}
                      </p>
                    </div>

                    {unread > 0 && (
                      <div className="absolute right-5 bottom-5 h-5 min-w-[20px] px-1.5 bg-brand-indigo rounded-full flex items-center justify-center shadow-lg shadow-brand-indigo/10">
                        <span className="text-[10px] font-black text-white">{unread}</span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-grow flex flex-col bg-slate-50/30">
        {selectedChat ? (
          <ChatWindow 
            chat={selectedChat} 
            user={user} 
            onClose={() => setSelectedChatId(null)} 
          />
        ) : (
          <div className="flex-grow flex flex-col items-center justify-center p-12 text-center">
            <div className="max-w-md space-y-6">
              <div className="relative">
                <div className="h-24 w-24 bg-white rounded-3xl flex items-center justify-center mx-auto shadow-2xl shadow-slate-200 group animate-bounce-slow">
                  <MessageSquare className="h-10 w-10 text-brand-indigo" />
                </div>
                <div className="absolute -bottom-2 -right-2 h-10 w-10 bg-brand-indigo rounded-2xl flex items-center justify-center text-white shadow-xl">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-bold text-slate-900">Your Communication Hub</h3>
                <p className="text-sm text-slate-500 font-medium leading-relaxed">
                  Select a lead from the sidebar to start discussing business opportunities. All chats are private and secure.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 bg-white rounded-2xl border border-slate-100 text-left space-y-1">
                  <Clock className="h-4 w-4 text-brand-indigo" />
                  <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Response Rate</p>
                  <p className="text-xs font-bold text-slate-900">Track Speed</p>
                </div>
                <div className="p-4 bg-white rounded-2xl border border-slate-100 text-left space-y-1">
                  <Building2 className="h-4 w-4 text-brand-indigo" />
                  <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Direct Connect</p>
                  <p className="text-xs font-bold text-slate-900">Verified Brands</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
