import React, { useState, useEffect, useMemo, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import { 
  getFirestore, collection, doc, setDoc, onSnapshot, 
  addDoc, deleteDoc, updateDoc, query, orderBy, serverTimestamp, where, getDocs 
} from 'firebase/firestore';
import { 
  getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, onAuthStateChanged, signOut, updateProfile
} from 'firebase/auth';

// ==============================================
// 0. ÍCONES (INLINE para evitar erros de importação)
// ==============================================

const IconBase = ({ size = 24, className = "", children, ...props }) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    width={size} 
    height={size} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={className}
    {...props}
  >
    {children}
  </svg>
);

const Plus = (props) => <IconBase {...props}><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></IconBase>;
const Calendar = (props) => <IconBase {...props}><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></IconBase>;
const Layout = (props) => <IconBase {...props}><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="3" y1="9" x2="21" y2="9"></line><line x1="9" y1="21" x2="9" y2="9"></line></IconBase>;
const Trash2 = (props) => <IconBase {...props}><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></IconBase>;
const Share2 = (props) => <IconBase {...props}><circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line></IconBase>;
const X = (props) => <IconBase {...props}><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></IconBase>;
const Menu = (props) => <IconBase {...props}><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></IconBase>;
const ChevronLeft = (props) => <IconBase {...props}><polyline points="15 18 9 12 15 6"></polyline></IconBase>;
const ChevronRight = (props) => <IconBase {...props}><polyline points="9 18 15 12 9 6"></polyline></IconBase>;
const Sun = (props) => <IconBase {...props}><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></IconBase>;
const User = (props) => <IconBase {...props}><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></IconBase>;
const Users = (props) => <IconBase {...props}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></IconBase>;
const MessageSquare = (props) => <IconBase {...props}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></IconBase>;
const Video = (props) => <IconBase {...props}><polygon points="23 7 16 12 23 17 23 7"></polygon><rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect></IconBase>;
const ImageIcon = (props) => <IconBase {...props}><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></IconBase>;
const Circle = (props) => <IconBase {...props}><circle cx="12" cy="12" r="10"></circle></IconBase>;
const Send = (props) => <IconBase {...props}><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></IconBase>;
const Bell = (props) => <IconBase {...props}><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></IconBase>;
const FileText = (props) => <IconBase {...props}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></IconBase>;
const Type = (props) => <IconBase {...props}><polyline points="4 7 4 4 20 4 20 7"></polyline><line x1="9" y1="20" x2="15" y2="20"></line><line x1="12" y1="4" x2="12" y2="20"></line></IconBase>;
const Loader2 = (props) => <IconBase {...props}><path d="M21 12a9 9 0 1 1-6.219-8.56"></path></IconBase>;
const LogOut = (props) => <IconBase {...props}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></IconBase>;
const Target = (props) => <IconBase {...props}><circle cx="12" cy="12" r="10"></circle><circle cx="12" cy="12" r="6"></circle><circle cx="12" cy="12" r="2"></circle></IconBase>;
const Star = (props) => <IconBase {...props}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></IconBase>;
const ChevronDown = (props) => <IconBase {...props}><polyline points="6 9 12 15 18 9"></polyline></IconBase>;
const List = (props) => <IconBase {...props}><line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line></IconBase>;
const Search = (props) => <IconBase {...props}><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></IconBase>;
const CheckSquare = (props) => <IconBase {...props}><polyline points="9 11 12 14 22 4"></polyline><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path></IconBase>;
const AtSign = (props) => <IconBase {...props}><circle cx="12" cy="12" r="4"></circle><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-3.92 7.94"></path></IconBase>;
const UserPlus = (props) => <IconBase {...props}><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="8.5" cy="7" r="4"></circle><line x1="20" y1="8" x2="20" y2="14"></line><line x1="23" y1="11" x2="17" y2="11"></line></IconBase>;
const MessageCircle = (props) => <IconBase {...props}><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path></IconBase>;
const Lightbulb = (props) => <IconBase {...props}><line x1="9" y1="18" x2="15" y2="18"></line><line x1="10" y1="22" x2="14" y2="22"></line><path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 12 3a4.65 4.65 0 0 0-4.5 8.5c.75.75 1.23 1.51 1.41 2.5"></path></IconBase>;
const Smile = (props) => <IconBase {...props}><circle cx="12" cy="12" r="10"></circle><path d="M8 14s1.5 2 4 2 4-2 4-2"></path><line x1="9" y1="9" x2="9.01" y2="9"></line><line x1="15" y1="9" x2="15.01" y2="9"></line></IconBase>;
const LinkIcon = (props) => <IconBase {...props}><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path></IconBase>;
const ExternalLink = (props) => <IconBase {...props}><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></IconBase>;
const ArrowUp = (props) => <IconBase {...props}><line x1="12" y1="19" x2="12" y2="5"></line><polyline points="5 12 12 5 19 12"></polyline></IconBase>;
const ArrowDown = (props) => <IconBase {...props}><line x1="12" y1="5" x2="12" y2="19"></line><polyline points="19 12 12 19 5 12"></polyline></IconBase>;
const Folder = (props) => <IconBase {...props}><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></IconBase>;
const FolderOpen = (props) => <IconBase {...props}><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></IconBase>;
const Edit2 = (props) => <IconBase {...props}><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path></IconBase>;
const FolderPlus = (props) => <IconBase {...props}><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path><line x1="12" y1="11" x2="12" y2="17"></line><line x1="9" y1="14" x2="15" y2="14"></line></IconBase>;
const AlertCircle = (props) => <IconBase {...props}><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></IconBase>;
const Check = (props) => <IconBase {...props}><polyline points="20 6 9 17 4 12"></polyline></IconBase>;
const History = (props) => <IconBase {...props}><path d="M3 3v5h5"></path><path d="M3.05 13A9 9 0 1 0 6 5.3L3 8"></path></IconBase>;
const RotateCcw = (props) => <IconBase {...props}><polyline points="1 4 1 10 7 10"></polyline><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"></path></IconBase>;
const CornerDownRight = (props) => <IconBase {...props}><polyline points="15 10 20 15 15 20"></polyline><path d="M4 4v7a4 4 0 0 0 4 4h12"></path></IconBase>;
const TableIcon = (props) => <IconBase {...props}><rect x="3" y="3" width="18" height="18" rx="2"></rect><line x1="3" y1="9" x2="21" y2="9"></line><line x1="3" y1="15" x2="21" y2="15"></line><line x1="9" y1="3" x2="9" y2="21"></line></IconBase>;
const PanelLeft = (props) => <IconBase {...props}><rect x="3" y="3" width="18" height="18" rx="2"></rect><line x1="9" y1="3" x2="9" y2="21"></line></IconBase>;
const Heading = (props) => <IconBase {...props}><path d="M6 4v16"></path><path d="M18 4v16"></path><path d="M6 12h12"></path></IconBase>;
const Eraser = (props) => <IconBase {...props}><path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"></path><path d="M22 21H7"></path><path d="m5 11 9 9"></path></IconBase>;

// ==============================================
// 1. CONFIGURAÇÃO & CONSTANTES GLOBAIS
// ==============================================

const firebaseConfig = {
  apiKey: "AIzaSyAWKrUh9S2fsXkecNC_tOTlG5elBTg2C6A",
  authDomain: "organize-app-a41dc.firebaseapp.com",
  projectId: "organize-app-a41dc",
  storageBucket: "organize-app-a41dc.firebasestorage.app",
  messagingSenderId: "578702679496",
  appId: "1:578702679496:web:48ac304b5ceca536ddf4fd",
  measurementId: "G-TCP5HNB5DH"
};

const ADMIN_EMAIL = "iago.gomes.cs@live.com"; 

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = 'organize-production-v3'; 

const diasSemanaRotina = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
const diasSemanaCalendario = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const meses = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

const tagColors = [
  'bg-red-100 text-red-700', 'bg-orange-100 text-orange-700', 'bg-amber-100 text-amber-700',
  'bg-green-100 text-green-700', 'bg-emerald-100 text-emerald-700', 'bg-teal-100 text-teal-700',
  'bg-cyan-100 text-cyan-700', 'bg-blue-100 text-blue-700', 'bg-indigo-100 text-indigo-700',
  'bg-violet-100 text-violet-700', 'bg-purple-100 text-purple-700', 'bg-fuchsia-100 text-fuchsia-700',
  'bg-pink-100 text-pink-700', 'bg-rose-100 text-rose-700'
];

const priorityConfig = {
  'urgent': { label: 'Urgente', bg: 'bg-red-100', text: 'text-red-700', border: 'border-red-200' },
  'high':   { label: 'Alta',    bg: 'bg-orange-100', text: 'text-orange-700', border: 'border-orange-200' },
  'medium': { label: 'Média',   bg: 'bg-blue-100', text: 'text-blue-700', border: 'border-blue-200' },
  'low':    { label: 'Baixa',   bg: 'bg-gray-100', text: 'text-gray-600', border: 'border-gray-200' }
};

const priorityOrder = { 'urgent': 1, 'high': 2, 'medium': 3, 'low': 4 };

const rangeColors = {
  'ideas': 'bg-yellow-200 text-yellow-900',
  'backlog': 'bg-gray-200 text-gray-900',
  'production': 'bg-blue-200 text-blue-900',
  'review': 'bg-indigo-200 text-indigo-900',
  'approve_copy': 'bg-orange-200 text-orange-900',
  'approve_art': 'bg-pink-200 text-pink-900',
  'approved': 'bg-teal-200 text-teal-900',
  'posted': 'bg-green-200 text-green-900'
};

const statusPill = {
  'ideas': 'bg-amber-100 text-amber-800',
  'backlog': 'bg-slate-200 text-slate-700',
  'production': 'bg-sky-100 text-sky-800',
  'review': 'bg-indigo-100 text-indigo-800',
  'approve_copy': 'bg-orange-100 text-orange-800',
  'approve_art': 'bg-pink-100 text-pink-800',
  'approved': 'bg-[#00A3AD]/15 text-[#007A82]',
  'posted': 'bg-[#46B594]/20 text-[#2B7A62]'
};

const statusLabels = {
  'ideas': 'Ideias',
  'backlog': 'Backlog',
  'production': 'Em Produção',
  'review': 'Revisão',
  'approve_copy': 'Aprovação Copy',
  'approve_art': 'Aprovação Arte',
  'approved': 'Aprovado',
  'posted': 'Postado'
};

const contentTypes = {
  'reels': { label: 'Reels', icon: Video, color: 'text-pink-600 bg-pink-50 border-pink-200' },
  'carousel': { label: 'Carrossel', icon: ImageIcon, color: 'text-purple-600 bg-purple-50 border-purple-200' },
  'story': { label: 'Story', icon: Circle, color: 'text-orange-600 bg-orange-50 border-orange-200' },
  'default': { label: 'Geral', icon: Layout, color: 'text-gray-600 bg-gray-50 border-gray-200' }
};

// --- 2. FUNÇÕES AUXILIARES ---

const getTagColor = (text) => {
  if (!text || typeof text !== 'string') return tagColors[0];
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = text.charCodeAt(i) + ((hash << 5) - hash);
  }
  return tagColors[Math.abs(hash) % tagColors.length];
};

const formatDate = (dateStr) => { 
  if (!dateStr) return ''; 
  const parts = dateStr.split('-'); 
  if (parts.length !== 3) return ''; 
  return `${parts[2]}/${parts[1]}`; 
};

const safeString = (data) => {
  if (data === null || data === undefined) return '';
  if (typeof data === 'string') return data;
  if (typeof data === 'number') return String(data);
  if (Array.isArray(data)) {
    return data.map(b => {
      if (typeof b === 'string') return b;
      if (b && typeof b === 'object' && b.type !== 'image' && typeof b.content === 'string') return b.content;
      return '';
    }).join(' ');
  }
  if (typeof data === 'object') return '';
  return String(data);
};

// --- 3. COMPONENTES UI BÁSICOS (ATOMS) ---

const HubLumesLogo = ({ className = "w-8 h-auto" }) => (
  <svg viewBox="0 0 68.61 49.02" fill="currentColor" className={className} aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <g>
      <polygon points="9.76 0 0 0 0 49.02 49.11 49.02 49.11 39.22 9.76 39.22 9.76 0"/>
      <polygon points="58.85 0 58.85 48.98 68.61 49.02 68.61 0 58.85 0"/>
      <polygon points="49.02 29.46 49.02 29.41 49.02 0 39.22 0 39.22 19.56 29.41 19.56 29.41 0 19.61 0 19.61 29.41 19.61 29.46 49.02 29.46"/>
    </g>
  </svg>
);

const Button = ({ children, onClick, variant = 'primary', className = '', icon: Icon, disabled, loading }) => {
  const variants = {
    primary: "bg-lumes-teal text-white hover:bg-lumes-tealDark",
    secondary: "bg-white text-lumes-navy border border-surface-line hover:bg-surface-hover",
    ghost: "bg-transparent text-lumes-navy/70 hover:bg-surface-hover",
    danger: "bg-red-50 text-red-600 hover:bg-red-100 border border-red-200",
    ai: "bg-[#00A3AD] text-white hover:bg-[#008c96]"
  };
  return (
    <button onClick={onClick} disabled={disabled || loading} className={`flex items-center justify-center h-8 px-3 rounded-md text-[13px] font-semibold transition-colors disabled:opacity-50 ${variants[variant]} ${className}`}>
      {loading ? <Loader2 size={16} className="animate-spin mr-2" /> : (Icon && <Icon size={16} className={children ? "mr-2" : ""} />)}
      {children}
    </button>
  );
};

const Modal = ({ isOpen, onClose, title, children, size = 'md', zIndex = 'z-50' }) => {
  if (!isOpen) return null;
  const sizeClasses = size === 'lg' ? 'max-w-4xl' : 'max-w-md';
  return (
    <div className={`fixed inset-0 bg-lumes-navy/30 ${zIndex} flex items-center justify-center p-4 overflow-y-auto`}>
      <div role="dialog" aria-modal="true" className={`bg-white rounded-xl shadow-pop border border-surface-line w-full ${sizeClasses} flex flex-col my-8 relative max-h-[90vh]`}>
        <div className="px-5 py-3 border-b border-surface-line flex justify-between items-center bg-white rounded-t-xl sticky top-0 z-20 min-h-[52px]">
          <h3 className="font-semibold text-[15px] text-lumes-navy truncate pr-4">{title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-[#141E29] p-1 hover:bg-gray-100 rounded-full transition-colors"><X size={20} /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-0 bg-white custom-scrollbar relative">
          {children}
        </div>
      </div>
    </div>
  );
};

const PropertyRow = ({ icon: Icon, label, children }) => (
  <div className="flex items-center py-1.5 hover:bg-gray-50 px-2 -mx-2 rounded group">
    <div className="w-36 flex items-center gap-2 text-sm text-gray-500 flex-shrink-0">
      <Icon size={16} className="text-gray-400 group-hover:text-[#141E29]" />
      <span>{label}</span>
    </div>
    <div className="flex-1 min-w-0 text-sm text-[#141E29]">
      {children}
    </div>
  </div>
);

const MentionInput = ({ value, onChange, onEnter, placeholder, assignees = [], autoFocus, className, rows }) => {
  const [showMentions, setShowMentions] = useState(false);
  const handleChange = (e) => {
    const val = e.target.value;
    onChange(val);
    if (val.endsWith('@')) { setShowMentions(true); } 
    else if (val.includes(' ') && !val.match(/@\S*$/)) { setShowMentions(false); }
  };
  const insertMention = (name) => {
    const newValue = value.replace(/@\S*$/, `@${name} `);
    onChange(newValue);
    setShowMentions(false);
  };
  return (
    <div className="relative w-full">
      {rows ? (
        <textarea className={className} placeholder={placeholder} rows={rows} value={value} onChange={handleChange} autoFocus={autoFocus} />
      ) : (
        <input className={className} placeholder={placeholder} value={value} onChange={handleChange} onKeyDown={onEnter} autoFocus={autoFocus} />
      )}
      {showMentions && assignees.length > 0 && (
        <div className="absolute bottom-full left-0 mb-1 w-48 bg-white border border-gray-200 shadow-lg rounded-lg overflow-hidden z-50">
           <div className="bg-gray-50 px-2 py-1 text-xs text-gray-400 font-bold uppercase">Mencionar</div>
           {assignees.map((u, i) => (
             <button key={i} className="w-full text-left px-3 py-2 hover:bg-blue-50 text-sm text-gray-700 flex items-center gap-2" onClick={() => insertMention(u.name)}>
               <div className="w-5 h-5 bg-[#141E29] text-white rounded-full flex items-center justify-center text-[10px]">{u.name[0]}</div>{u.name}
             </button>
           ))}
        </div>
      )}
    </div>
  );
};

// --- 4. COMPONENTES DE CARTÃO & BLOCOS (Base) ---

const RoutineCard = ({ task, onClick, onDragStart }) => {
  const pConfig = priorityConfig[task.priority] || priorityConfig.medium;
  return (
    <div draggable onDragStart={e => onDragStart(e, task.id)} onClick={onClick} className={`bg-white p-3 rounded-xl shadow-sm border hover:shadow-md transition-all cursor-grab group flex flex-col gap-2 ${task.isDone ? 'border-[#46B594]/50 bg-[#46B594]/10 opacity-70' : 'border-gray-200'}`}>
      <div className="flex items-center gap-3"><div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${task.isDone ? 'bg-[#46B594] border-[#46B594] text-white' : 'border-gray-300'}`}>{task.isDone && <CheckSquare size={14} />}</div><div className="flex-1 min-w-0"><div className={`text-sm font-medium truncate ${task.isDone ? 'text-gray-500 line-through' : 'text-[#141E29]'}`}>{task.title}</div></div></div>
      <div className="flex flex-wrap gap-1 pl-8">{task.priority && <span className={`text-[10px] px-1.5 rounded border ${pConfig.bg} ${pConfig.text} ${pConfig.border}`}>{pConfig.label}</span>}{task.assignees?.map((name, i) => <span key={i} className={`text-[10px] px-1.5 rounded ${getTagColor(typeof name === 'string' ? name : 'User')}`}>{typeof name === 'string' ? name : 'User'}</span>)}</div>
    </div>
  );
};

const TaskCard = ({ task, onClick, onDragStart }) => {
  const type = contentTypes[task.contentType] || contentTypes.default;
  const Icon = type.icon || Layout; 
  const textPreview = safeString(task.script) || safeString(task.caption);
  const hasImage = Array.isArray(task.script) && task.script.some(b => b.type === 'image');
  
  if (task.desc !== undefined) { 
    return (
      <div draggable onDragStart={e => onDragStart(e, task.id)} onClick={onClick} className={`bg-white p-3 rounded-xl shadow-sm border hover:shadow-md transition-all cursor-grab group flex items-center gap-3 ${task.isDone ? 'border-[#46B594]/50 bg-[#46B594]/10 opacity-70' : 'border-gray-200'}`}>
        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${task.isDone ? 'bg-[#46B594] border-[#46B594] text-white' : 'border-gray-300'}`}>{task.isDone && <div className="w-2.5 h-2.5 bg-white rounded-full" />}</div>
        <div className="flex-1 min-w-0"><div className={`text-sm font-medium truncate ${task.isDone ? 'text-gray-500 line-through' : 'text-[#141E29]'}`}>{task.title}</div></div>
      </div>
    );
  }

  return (
    <div draggable onDragStart={e => onDragStart(e, task.id)} onClick={onClick} className="bg-white px-3 py-2.5 rounded-lg border border-surface-line hover:border-[#00A3AD]/40 hover:bg-[#FBFCFD] transition-colors cursor-pointer active:cursor-grabbing flex flex-col gap-2">
      <div className="text-[13px] font-semibold text-lumes-navy leading-snug line-clamp-3">
         {task.icon && <span className="mr-1">{task.icon}</span>}{safeString(task.title) || <span className="text-surface-muted font-normal">Sem título</span>}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className={`text-[11px] font-medium px-1.5 py-0.5 rounded flex items-center gap-1 border ${type.color}`}><Icon size={11}/> {type.label}</span>
        {task.date && <span className="text-[11px] text-surface-muted flex items-center gap-1"><Calendar size={11}/> {formatDate(task.date)}{task.endDate && task.endDate !== task.date ? ` – ${formatDate(task.endDate)}` : ''}</span>}
        <span className="ml-auto flex items-center gap-1.5 text-surface-muted">
          {hasImage && <ImageIcon size={13} className="text-lumes-teal"/>}{textPreview && <FileText size={13}/>}
          {task.assignee && <span className="w-5 h-5 rounded-full bg-lumes-navy text-white text-[10px] flex items-center justify-center font-bold" title={task.assignee}>{task.assignee[0].toUpperCase()}</span>}
        </span>
      </div>
    </div>
  );
};

// --- 5. BLOCOS DO EDITOR ---

const NotionBlock = ({ block, onUpdate, onDelete }) => {
  const [localContent, setLocalContent] = useState(block.content);
  const textareaRef = useRef(null);

  useEffect(() => {
    if (block.content !== localContent && document.activeElement !== textareaRef.current) {
      setLocalContent(block.content);
    }
  }, [block.content]);

  useEffect(() => { 
    if (textareaRef.current) { 
      textareaRef.current.style.height = 'auto'; 
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px'; 
    } 
  }, [localContent]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (localContent !== block.content) {
        onUpdate({ ...block, content: localContent });
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [localContent]);

  return (
    <div className="group flex items-start gap-2 mb-2 hover:bg-[#f2f2f2] p-1 rounded -ml-1">
      <div className="mt-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
        <button onClick={onDelete} className="text-gray-300 hover:text-red-500"><Trash2 size={12}/></button>
      </div>
      {block.type === 'list' && <div className="mt-2 w-1.5 h-1.5 rounded-full bg-[#141E29] flex-shrink-0" />}
      {block.type === 'h1' && <div className="w-1 bg-[#141E29] self-stretch rounded-full flex-shrink-0 mr-1" />}
      <textarea 
        ref={textareaRef} 
        value={localContent} 
        onChange={(e) => setLocalContent(e.target.value)} 
        placeholder={block.type === 'h1' ? 'Título...' : 'Escreva algo...'} 
        className={`w-full bg-transparent outline-none resize-none overflow-hidden text-[#141E29] placeholder-gray-400 ${block.type === 'h1' ? 'text-lg font-bold' : 'text-sm'}`} 
        rows={1} 
      />
    </div>
  );
};

const slashOptions = [
  { type: 'text', label: 'Texto', hint: 'Parágrafo simples', icon: Type },
  { type: 'h1', label: 'Título', hint: 'Cabeçalho de seção', icon: Heading },
  { type: 'list', label: 'Lista', hint: 'Lista com marcadores', icon: List },
  { type: 'toggle', label: 'Sanfona', hint: 'Seção que abre e fecha', icon: ChevronRight },
  { type: 'embed', label: 'Link ou embed', hint: 'Instagram ou link externo', icon: LinkIcon },
];

const SlashMenu = ({ activeIndex, onPick }) => (
  <div role="listbox" aria-label="Inserir bloco" className="absolute left-6 top-full mt-1 z-50 w-64 bg-white border border-surface-line rounded-lg shadow-pop py-1">
    <div className="px-3 pt-1 pb-1.5 text-[12px] text-surface-muted">Inserir bloco</div>
    {slashOptions.map((o, i) => (
      <button key={o.type} role="option" aria-selected={i === activeIndex} onMouseDown={(e) => { e.preventDefault(); onPick(o.type); }}
        className={`w-full flex items-center gap-3 px-3 py-1.5 text-left ${i === activeIndex ? 'bg-surface-hover' : 'hover:bg-surface-hover'}`}>
        <span className="w-8 h-8 rounded-md border border-surface-line bg-white flex items-center justify-center text-lumes-navy"><o.icon size={16}/></span>
        <span><span className="block text-[13px] font-semibold text-lumes-navy">{o.label}</span><span className="block text-[12px] text-surface-muted">{o.hint}</span></span>
      </button>
    ))}
  </div>
);

const EditableBlock = ({ block, updateBlock, addBlock, removeBlock, index, onSelectText }) => {
  const contentRef = useRef(null);
  const [showSuggestionMenu, setShowSuggestionMenu] = useState(null);
  const [slash, setSlash] = useState(null); // índice ativo do menu "/"
  const pickSlash = (type) => { setSlash(null); updateBlock(index, { type, content: '', ...(type === 'toggle' ? { isOpen: true, summary: '' } : {}), ...(type === 'embed' ? { url: '' } : {}) }); };

  useEffect(() => { if (contentRef.current && contentRef.current.innerHTML !== block.content) { contentRef.current.innerHTML = block.content; } }, [block.content, block.isOpen]);
  const handleInput = (e) => { const text = e.currentTarget.textContent; setSlash(block.type !== 'toggle' && text === '/' ? 0 : null); updateBlock(index, 'content', e.currentTarget.innerHTML); };
  const handleMouseUp = () => { const selection = window.getSelection(); if (!selection.isCollapsed && contentRef.current.contains(selection.anchorNode)) { const range = selection.getRangeAt(0); const rect = range.getBoundingClientRect(); onSelectText(rect, selection, index); } };
  
  const handleKeyDown = (e) => { 
      if (slash !== null) {
          if (e.key === 'ArrowDown') { e.preventDefault(); setSlash((slash + 1) % slashOptions.length); return; }
          if (e.key === 'ArrowUp') { e.preventDefault(); setSlash((slash - 1 + slashOptions.length) % slashOptions.length); return; }
          if (e.key === 'Enter') { e.preventDefault(); pickSlash(slashOptions[slash].type); return; }
          if (e.key === 'Escape') { e.preventDefault(); setSlash(null); return; }
      }
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); addBlock('text', '', index + 1); } 
      
      // Backspace handling removed for simplicity here, relying on menu button or delete
      if (e.key === 'Backspace' && !contentRef.current.textContent && index > 0) { 
          e.preventDefault(); removeBlock(index); 
      } 
  };

  const handlePaste = (e) => { const items = e.clipboardData.items; for (let i = 0; i < items.length; i++) { if (items[i].type.indexOf('image') !== -1) { e.preventDefault(); const file = items[i].getAsFile(); const reader = new FileReader(); reader.onloadend = () => addBlock('image', reader.result, index + 1); reader.readAsDataURL(file); return; } } };

  const handleClick = (e) => {
      if (e.target.tagName === 'DEL' || e.target.tagName === 'INS') {
         e.stopPropagation();
         const rect = e.target.getBoundingClientRect();
         setShowSuggestionMenu({ type: e.target.tagName, target: e.target, top: rect.bottom, left: rect.left });
      } else if (e.target.tagName === 'MARK' && e.target.dataset.commentId) { 
         const event = new CustomEvent('openComment', { detail: e.target.dataset.commentId }); 
         window.dispatchEvent(event); 
         e.stopPropagation(); 
      } else {
         setShowSuggestionMenu(null);
      }
  };

  const applySuggestion = (action) => {
      if (!showSuggestionMenu) return;
      const el = showSuggestionMenu.target;
      if (action === 'accept') {
          if (el.tagName === 'DEL') el.remove(); 
          if (el.tagName === 'INS') { const text = document.createTextNode(el.textContent); el.parentNode.replaceChild(text, el); }
      } else {
          if (el.tagName === 'DEL') { const text = document.createTextNode(el.textContent); el.parentNode.replaceChild(text, el); }
          if (el.tagName === 'INS') el.remove(); 
      }
      updateBlock(index, 'content', contentRef.current.innerHTML);
      setShowSuggestionMenu(null);
  };

  const Tag = block.type === 'h1' ? 'h1' : 'div';
  const baseClasses = "flex-1 outline-none min-h-[24px] focus:empty:before:content-[attr(placeholder)] empty:before:text-gray-300 cursor-text";
  const typeClasses = block.type === 'h1' ? 'text-2xl font-extrabold tracking-tight text-lumes-navy mb-2 mt-6' : 'text-[15px] text-lumes-navy/90 leading-7 mb-1';

  if (block.type === 'toggle') {
    return (
      <div className="my-2 border border-gray-200 rounded-lg overflow-hidden bg-white group/toggle shadow-sm hover:border-[#00A3AD]/30 transition-all">
         <div className="flex items-center px-3 py-2 bg-gray-50 cursor-pointer select-none" onClick={() => updateBlock(index, { isOpen: !block.isOpen })}>
            <div className={`mr-2 transform transition-transform duration-200 ${block.isOpen ? 'rotate-90' : ''}`}>
               <ChevronRight size={16} className="text-gray-500" />
            </div>
            <input 
               className="bg-transparent outline-none flex-1 font-bold text-sm text-[#141E29] placeholder-gray-400"
               placeholder="Título da seção..."
               value={block.summary || ''}
               onChange={(e) => updateBlock(index, { summary: e.target.value })}
               onClick={(e) => e.stopPropagation()} 
            />
            <button onClick={() => removeBlock(index)} className="text-gray-400 hover:text-red-500 opacity-0 group-hover/toggle:opacity-100 transition-opacity ml-2"><Trash2 size={14}/></button>
         </div>
         {block.isOpen && (
            <div className="p-4 border-t border-gray-100 bg-white animate-in slide-in-from-top-2 duration-200 relative">
               {showSuggestionMenu && (
                  <div className="absolute z-50 bg-white shadow-xl border border-gray-200 rounded-lg p-2 flex gap-2 animate-in fade-in zoom-in duration-150 items-center" 
                        style={{ top: showSuggestionMenu.target.offsetTop + 30, left: showSuggestionMenu.target.offsetLeft }}>
                      <span className="text-[10px] font-bold text-gray-500 uppercase mr-1">{showSuggestionMenu.type === 'DEL' ? 'Excluir?' : 'Inserir?'}</span>
                      <button onClick={() => applySuggestion('accept')} className="p-1.5 bg-green-100 text-green-700 rounded hover:bg-green-200 transition-colors" title="Aceitar (OK)"><Check size={14}/></button>
                      <button onClick={() => applySuggestion('reject')} className="p-1.5 bg-red-100 text-red-700 rounded hover:bg-red-200 transition-colors" title="Rejeitar (Cancelar)"><X size={14}/></button>
                  </div>
               )}
               <Tag 
                  ref={contentRef}
                  contentEditable
                  suppressContentEditableWarning
                  className="outline-none min-h-[60px] text-gray-800 leading-relaxed empty:before:content-['Digite_o_conteúdo_aqui...'] empty:before:text-gray-300"
                  onInput={handleInput}
                  onKeyDown={handleKeyDown}
                  onMouseUp={handleMouseUp}
                  onPaste={handlePaste}
                  onClick={handleClick}
               />
            </div>
         )}
      </div>
    );
  }

  if (block.type === 'image') return (<div className="group relative my-4"><img src={block.content} alt="Content" className="rounded-lg max-h-[500px] w-auto border border-gray-100 shadow-sm" /><button onClick={() => removeBlock(index)} className="absolute top-2 right-2 bg-white/90 p-1.5 rounded-full shadow-md opacity-0 group-hover:opacity-100 hover:text-red-500 transition-all"><Trash2 size={16}/></button></div>);
  
  if (block.type === 'embed') {
    let embedUrl = null;
    let isInstagram = block.url && block.url.includes('instagram.com');
    if (isInstagram) { try { const urlObj = new URL(block.url); if (urlObj.pathname.includes('/p/') || urlObj.pathname.includes('/reel/') || urlObj.pathname.includes('/tv/')) { let path = urlObj.pathname; if (!path.endsWith('/')) path += '/'; embedUrl = `${urlObj.origin}${path}embed`; } } catch (e) { console.error("Erro ao processar URL do Instagram", e); } }
    return (
      <div className="my-4 p-4 bg-gray-50 border border-gray-200 rounded-xl">
        {!block.url ? (
          <input autoFocus className="w-full bg-transparent outline-none text-sm" placeholder="Cole o link aqui e aperte Enter..." onKeyDown={(e) => { if(e.key === 'Enter') { e.preventDefault(); updateBlock(index, { url: e.target.value, content: e.target.value }); } if(e.key === 'Backspace' && !e.target.value) removeBlock(index); }} />
        ) : (
          <div className="relative group/embed">
            {embedUrl ? ( <iframe src={embedUrl} className="w-full h-[500px] rounded-lg border border-gray-200 bg-white" frameBorder="0" scrolling="no" allowFullScreen title="Instagram Embed" ></iframe> ) : ( <a href={block.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 p-3 bg-white border border-gray-200 rounded-lg hover:border-[#00A3AD] transition-colors group-hover/embed:shadow-md"> <div className="p-2 bg-[#00A3AD]/10 rounded-full text-[#00A3AD]"> {isInstagram ? <ImageIcon size={20}/> : <ExternalLink size={20}/>} </div> <div className="flex-1 min-w-0"> <div className="font-bold text-sm text-[#141E29] truncate">{block.url}</div> <div className="text-xs text-gray-500"> {isInstagram ? "Clique para abrir no Instagram (Link externo)" : "Clique para abrir link externo"} </div> </div> </a> )}
            <button onClick={() => removeBlock(index)} className="absolute -top-2 -right-2 bg-white p-1 rounded-full shadow-md text-red-500 opacity-0 group-hover/embed:opacity-100 transition-opacity"> <X size={14}/> </button>
          </div>
        )}
      </div>
    );
  }
  
  return (
    <div className="group flex items-start gap-2 relative pl-6">
       <div className="absolute left-0 top-1 opacity-0 group-hover:opacity-100 text-gray-300 cursor-grab hover:text-gray-600 p-1"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="9" cy="12" r="1" /><circle cx="9" cy="5" r="1" /><circle cx="9" cy="19" r="1" /><circle cx="15" cy="12" r="1" /><circle cx="15" cy="5" r="1" /><circle cx="15" cy="19" r="1" /></svg></div>
       {block.type === 'list' && <div className="mt-2 w-1.5 h-1.5 rounded-full bg-[#141E29] flex-shrink-0 mr-2" />}
       <Tag ref={contentRef} contentEditable suppressContentEditableWarning placeholder={block.type === 'h1' ? 'Título' : "Digite '/' para inserir blocos"} className={`${baseClasses} ${typeClasses}`} onInput={handleInput} onKeyDown={handleKeyDown} onMouseUp={handleMouseUp} onPaste={handlePaste} onClick={handleClick} onBlur={() => setSlash(null)} />
       {slash !== null && <SlashMenu activeIndex={slash} onPick={pickSlash} />}
       
       {/* Renderiza o menu de sugestão também para blocos normais (fora do toggle) */}
       {showSuggestionMenu && (
          <div className="absolute z-50 bg-white shadow-xl border border-gray-200 rounded-lg p-2 flex gap-2 animate-in fade-in zoom-in duration-150 items-center" 
                style={{ top: showSuggestionMenu.target.offsetTop + 30, left: showSuggestionMenu.target.offsetLeft }}>
              <span className="text-[10px] font-bold text-gray-500 uppercase mr-1">{showSuggestionMenu.type === 'DEL' ? 'Excluir?' : 'Inserir?'}</span>
              <button onClick={() => applySuggestion('accept')} className="p-1.5 bg-green-100 text-green-700 rounded hover:bg-green-200 transition-colors" title="Aceitar (OK)"><Check size={14}/></button>
              <button onClick={() => applySuggestion('reject')} className="p-1.5 bg-red-100 text-red-700 rounded hover:bg-red-200 transition-colors" title="Rejeitar (Cancelar)"><X size={14}/></button>
          </div>
       )}
    </div>
  );
};

// --- 6. EDITOR E COMENTÁRIOS (Continuação) ---

const NotionEditor = ({ blocks, onChange, onAddComment, assignees = [] }) => {
  const [toolbarPosition, setToolbarPosition] = useState(null);
  const [currentSelection, setCurrentSelection] = useState(null);
  const [isMentionMenuOpen, setIsMentionMenuOpen] = useState(false);
  const editorRef = useRef(null);

  useEffect(() => { const handleClickOutside = (event) => { if (editorRef.current && !editorRef.current.contains(event.target)) { setToolbarPosition(null); } }; document.addEventListener('mousedown', handleClickOutside); return () => document.removeEventListener('mousedown', handleClickOutside); }, []);
  const updateBlock = (index, fieldOrObj, value) => { const newBlocks = [...blocks]; if (typeof fieldOrObj === 'object') { newBlocks[index] = { ...newBlocks[index], ...fieldOrObj }; } else { newBlocks[index] = { ...newBlocks[index], [fieldOrObj]: value }; } onChange(newBlocks); };
  const addBlock = (type, content = '', index = blocks.length) => { const newBlocks = [...blocks]; newBlocks.splice(index, 0, { id: crypto.randomUUID(), type, content, isOpen: true }); onChange(newBlocks); };
  const removeBlock = (index) => { const newBlocks = blocks.filter((_, i) => i !== index); onChange(newBlocks); };
  const handleTextSelect = (rect, selection, blockIndex) => { if (!selection.toString().trim()) { setToolbarPosition(null); return; } setToolbarPosition({ top: rect.top - 50, left: rect.left + (rect.width / 2) - 40 }); setCurrentSelection({ selection, blockIndex }); };
  const executeHighlight = () => { if (!currentSelection) return; const commentId = crypto.randomUUID(); document.execCommand('styleWithCSS', false, true); document.execCommand('hiliteColor', false, '#fef08a'); const s = window.getSelection(); if (s.anchorNode.parentElement.tagName === 'SPAN' && s.anchorNode.parentElement.style.backgroundColor === 'rgb(254, 240, 138)') { s.anchorNode.parentElement.outerHTML = `<mark data-comment-id="${commentId}" class="bg-yellow-200 cursor-pointer hover:bg-yellow-300 transition-colors rounded px-0.5">${s.toString()}</mark>`; updateBlock(currentSelection.blockIndex, 'content', s.anchorNode.parentElement?.parentElement?.innerHTML || ''); } setToolbarPosition(null); onAddComment(commentId, currentSelection.selection.toString()); window.getSelection().removeAllRanges(); };
  const insertMention = (u) => { if (!currentSelection) return; const name = u.name || u.email.split('@')[0]; const sel = window.getSelection(); if(sel.rangeCount > 0) { document.execCommand('insertHTML', false, `<span class="text-[#00A3AD] font-bold">@${name}</span> `); updateBlock(currentSelection.blockIndex, 'content', sel.anchorNode.parentElement?.innerHTML || ''); } setIsMentionMenuOpen(false); setToolbarPosition(null); window.getSelection().removeAllRanges(); };
  const handleDrop = (e) => { e.preventDefault(); const file = e.dataTransfer.files[0]; if (file && file.type.startsWith('image/')) { const reader = new FileReader(); reader.onloadend = () => addBlock('image', reader.result); reader.readAsDataURL(file); } };
  
  const suggestDeletion = () => {
      if(!currentSelection) return;
      const range = currentSelection.selection.getRangeAt(0);
      const content = range.toString();
      if (content.length > 0) {
          const span = document.createElement('del');
          span.className = "bg-red-100 text-red-600 text-decoration-line-through cursor-pointer suggestion-del mx-0.5 px-0.5 rounded hover:bg-red-200 transition-colors";
          span.title = "Sugestão de Exclusão";
          span.textContent = content;
          range.deleteContents();
          range.insertNode(span);
          updateBlock(currentSelection.blockIndex, 'content', range.commonAncestorContainer.parentElement.innerHTML);
      }
      setToolbarPosition(null);
  }

  return (
    <div ref={editorRef} className="min-h-[300px] pb-20 relative" onDragOver={e => e.preventDefault()} onDrop={handleDrop}>
      {toolbarPosition && (<div className="fixed z-[100] bg-[#141E29] text-white rounded-lg shadow-xl flex items-center p-1 animate-in fade-in zoom-in duration-150" style={{ top: toolbarPosition.top, left: toolbarPosition.left }}>
          <button onClick={executeHighlight} className="flex items-center gap-1 px-3 py-1.5 hover:bg-white/10 rounded text-xs font-bold" title="Comentar"><MessageSquare size={14}/></button>
          <div className="w-px h-4 bg-white/20 mx-1"></div>
          <button onClick={suggestDeletion} className="flex items-center gap-1 px-3 py-1.5 hover:bg-white/10 rounded text-xs font-bold text-red-400" title="Sugerir Exclusão"><Eraser size={14}/></button>
          <div className="w-px h-4 bg-white/20 mx-1"></div>
          <div className="relative"><button onClick={() => setIsMentionMenuOpen(!isMentionMenuOpen)} className="flex items-center gap-1 px-3 py-1.5 hover:bg-white/10 rounded text-xs font-bold"><AtSign size={14}/></button>{isMentionMenuOpen && (<div className="absolute top-full mt-2 left-0 bg-white text-black shadow-lg rounded-lg w-40 py-1 border border-gray-200 overflow-hidden">{assignees.map((u, i) => (<button key={i} onClick={() => insertMention(u)} className="w-full text-left px-3 py-2 hover:bg-gray-50 text-xs truncate">{u.name}</button>))}</div>)}</div><button onClick={() => { setToolbarPosition(null); window.getSelection().removeAllRanges(); }} className="p-1.5 hover:bg-white/10 rounded text-gray-400 ml-1"><X size={14}/></button></div>)}
      
      {blocks.map((b, i) => <EditableBlock key={b.id} index={i} block={b} updateBlock={updateBlock} addBlock={addBlock} removeBlock={removeBlock} onSelectText={handleTextSelect} />)}
      
      <div className="h-24 cursor-text group flex items-center text-surface-muted/70 hover:text-surface-muted text-[14px] mt-4" onClick={() => addBlock('text')}><Plus size={16} className="mr-2"/> Clique para escrever, digite “/” para blocos ou arraste uma imagem</div>
      <div className="fixed bottom-20 left-0 right-0 flex justify-center z-40 pointer-events-none"><div className="bg-white border border-surface-line shadow-pop rounded-lg px-1.5 py-1 flex gap-0.5 pointer-events-auto"><button onClick={() => addBlock('text')} className="p-2 hover:bg-gray-100 rounded-full text-gray-600"><Type size={16}/></button><button onClick={() => addBlock('h1')} className="p-2 hover:bg-gray-100 rounded-full text-gray-600" title="Título"><Heading size={16}/></button><button onClick={() => addBlock('list')} className="p-2 hover:bg-gray-100 rounded-full text-gray-600"><List size={16}/></button><button onClick={() => addBlock('toggle')} className="p-2 hover:bg-gray-100 rounded-full text-gray-600" title="Sanfona/Toggle"><ChevronRight size={16}/></button><button onClick={() => addBlock('embed')} className="p-2 hover:bg-gray-100 rounded-full text-gray-600" title="Link/Embed"><LinkIcon size={16}/></button><label className="p-2 hover:bg-gray-100 rounded-full text-gray-600 cursor-pointer"><ImageIcon size={16}/><input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files[0]; if(f) { const r = new FileReader(); r.onloadend = () => addBlock('image', r.result); r.readAsDataURL(f); } }}/></label></div></div>
    </div>
  );
};

const CommentsSection = ({ pageId, taskId, user, selectedContext, onClearContext, assignees }) => {
  const [comments, setComments] = useState([]);
  const [text, setText] = useState('');
  const [replyingTo, setReplyingTo] = useState(null); 
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');

  useEffect(() => { if (!taskId) return; const q = query(collection(db, 'artifacts', appId, 'public', 'data', 'pages', pageId, 'tasks', taskId, 'comments'), orderBy('createdAt', 'desc')); return onSnapshot(q, s => setComments(s.docs.map(d => ({ id: d.id, ...d.data() })))); }, [pageId, taskId]);
  
  const send = async () => { 
      if (!text.trim() || !taskId) return; 
      const userName = user.displayName || user.email.split('@')[0]; 
      const payload = { text, userId: user.uid, userName, createdAt: serverTimestamp(), ...(replyingTo ? { parentId: replyingTo } : { context: selectedContext }) };
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'pages', pageId, 'tasks', taskId, 'comments'), payload); 
      if (text.includes('@')) { assignees.forEach(a => { if (text.includes(`@${a.name}`)) notifyUser(a.email, "Você foi mencionado", `${userName} te mencionou em um comentário.`); }); } 
      setText(''); setReplyingTo(null); onClearContext(); 
  };
  
  const deleteComment = async (e, id) => { 
      e.stopPropagation();
      if(window.confirm('Apagar comentário?')) { 
          await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'pages', pageId, 'tasks', taskId, 'comments', id)); 
      } 
  };

  const startEditing = (e, comment) => {
      e.stopPropagation();
      setEditingId(comment.id);
      setEditText(comment.text);
  };

  const saveEdit = async (e, commentId) => {
      e.stopPropagation();
      if (!editText.trim()) return;
      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'pages', pageId, 'tasks', taskId, 'comments', commentId), {
          text: editText,
          updatedAt: serverTimestamp()
      });
      setEditingId(null);
      setEditText('');
  };

  const cancelEdit = (e) => {
      e.stopPropagation();
      setEditingId(null);
      setEditText('');
  };

  const rootComments = comments.filter(c => !c.parentId);
  const getReplies = (parentId) => comments.filter(c => c.parentId === parentId).sort((a,b) => (a.createdAt?.seconds || 0) - (b.createdAt?.seconds || 0));

  return (
    <div className="mb-8 bg-[#f2f2f2]/50 p-4 rounded-xl border border-gray-100">
      <div className="flex items-center justify-between mb-4"><h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 flex items-center gap-2"><MessageSquare size={14}/> Comentários</h4><span className="text-xs text-gray-400">{comments.length}</span></div>
      <div className="flex gap-2 mb-4">
        <div className="w-8 h-8 rounded-full bg-[#141E29] text-white flex items-center justify-center text-xs font-bold flex-shrink-0">{(user.displayName?.[0] || 'U')}</div>
        <div className="flex-1 relative">
           {selectedContext && !replyingTo && <div className="absolute -top-8 left-0 right-0 bg-[#00A3AD] text-white text-xs p-1 px-2 rounded-t flex justify-between items-center"><span>Destacado: "{selectedContext.text.substring(0,20)}..."</span><button onClick={onClearContext}><X size={12}/></button></div>}
           {replyingTo && <div className="absolute -top-8 left-0 right-0 bg-gray-200 text-gray-600 text-xs p-1 px-2 rounded-t flex justify-between items-center"><span>Respondendo...</span><button onClick={() => setReplyingTo(null)}><X size={12}/></button></div>}
           <MentionInput className={`w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#00A3AD]/20 ${selectedContext || replyingTo ? 'rounded-t-none' : ''}`} placeholder={replyingTo ? "Escreva uma resposta..." : "Adicionar comentário... (Use @ para mencionar)"} value={text} onChange={setText} onEnter={e => e.key === 'Enter' && send()} assignees={assignees} />
           <button onClick={send} disabled={!text} className="absolute right-2 top-1.5 text-[#00A3AD] hover:text-[#141E29] disabled:opacity-30"><Send size={16}/></button>
        </div>
      </div>
      <div className="space-y-4 max-h-60 overflow-y-auto custom-scrollbar pr-2">
        {rootComments.map(c => (
          <div key={c.id}>
             <div className="flex gap-3 text-sm group relative">
                <div className="w-8 h-8 rounded-full bg-white border border-gray-200 flex items-center justify-center font-bold text-xs text-gray-500 flex-shrink-0">{(c.userName || 'U')[0].toUpperCase()}</div>
                <div className="flex-1">
                  <div className="flex items-baseline gap-2 justify-between">
                     <div className="flex items-center gap-2"><span className="font-bold text-[#141E29] text-xs">{c.userName}</span><span className="text-[10px] text-gray-400">{c.createdAt?.seconds ? new Date(c.createdAt.seconds*1000).toLocaleDateString() : ''}</span></div>
                     <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => setReplyingTo(c.id)} className="text-gray-400 hover:text-[#00A3AD] text-[10px] font-medium flex items-center gap-1"><CornerDownRight size={10}/> Responder</button>
                        {c.userId === user.uid && (
                            <>
                                <button onClick={(e) => startEditing(e, c)} className="text-gray-400 hover:text-[#00A3AD] p-1"><Edit2 size={12}/></button>
                                <button onClick={(e) => deleteComment(e, c.id)} className="text-gray-400 hover:text-red-500 p-1"><Trash2 size={12}/></button>
                            </>
                        )}
                     </div>
                  </div>
                  {c.context?.text && <div className="text-xs text-[#00A3AD] border-l-2 border-[#00A3AD] pl-2 my-1 italic bg-[#00A3AD]/5 p-1 rounded-r">"{c.context.text}"</div>}
                  {editingId === c.id ? (
                      <div className="mt-2">
                          <textarea className="w-full border p-2 rounded text-sm mb-2" value={editText} onChange={(e) => setEditText(e.target.value)} rows={2}/>
                          <div className="flex gap-2 justify-end">
                              <button onClick={(e) => cancelEdit(e)} className="text-xs text-gray-500 hover:text-gray-700">Cancelar</button>
                              <button onClick={(e) => saveEdit(e, c.id)} className="text-xs bg-[#00A3AD] text-white px-2 py-1 rounded">Salvar</button>
                          </div>
                      </div>
                  ) : (
                      <p className="text-gray-700 leading-relaxed">{safeString(c.text)}</p>
                  )}
                </div>
             </div>
             <div className="ml-11 mt-2 space-y-2 border-l-2 border-gray-100 pl-3">
                {getReplies(c.id).map(r => (
                    <div key={r.id} className="flex gap-2 text-xs group/reply">
                        <div className="w-6 h-6 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center font-bold text-[10px] flex-shrink-0">{(r.userName || 'U')[0].toUpperCase()}</div>
                        <div className="flex-1">
                            <div className="flex justify-between">
                                <span className="font-bold text-[#141E29]">{r.userName}</span>
                                {r.userId === user.uid && (
                                    <div className="opacity-0 group-hover/reply:opacity-100 flex gap-1">
                                        <button onClick={(e) => startEditing(e, r)} className="text-gray-300 hover:text-[#00A3AD]"><Edit2 size={10}/></button>
                                        <button onClick={(e) => deleteComment(e, r.id)} className="text-gray-300 hover:text-red-400"><Trash2 size={10}/></button>
                                    </div>
                                )}
                            </div>
                            {editingId === r.id ? (
                                <div className="mt-1">
                                    <textarea className="w-full border p-1 rounded text-xs mb-1" value={editText} onChange={(e) => setEditText(e.target.value)} rows={2}/>
                                    <div className="flex gap-2 justify-end">
                                        <button onClick={(e) => cancelEdit(e)} className="text-[10px] text-gray-500">Cancelar</button>
                                        <button onClick={(e) => saveEdit(e, r.id)} className="text-[10px] bg-[#00A3AD] text-white px-2 py-0.5 rounded">Salvar</button>
                                    </div>
                                </div>
                            ) : (
                                <p className="text-gray-600">{safeString(r.text)}</p>
                            )}
                        </div>
                    </div>
                ))}
             </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// --- 7. ESTRUTURA DAS BOARDS (Definição Antes do Uso) ---

const RoutineColumn = ({ day, tasks, onEdit, onNew, onDrop, onToggleCheck }) => {
  const [isCompletedOpen, setIsCompletedOpen] = useState(false);
  const safeTasks = Array.isArray(tasks) ? tasks : [];
  const activeTasks = safeTasks.filter(t => !t.isDone);
  const completedTasks = safeTasks.filter(t => t.isDone);

  return (
    <div className="w-72 flex-shrink-0 flex flex-col h-full rounded-xl border bg-white border-gray-200" onDragOver={e => e.preventDefault()} onDrop={e => onDrop(e, 'dayOfWeek', day)}>
      <div className="p-3 flex justify-between items-center border-b border-gray-100"><span className="font-bold text-sm text-[#141E29]">{day}</span><button onClick={() => onNew(null, { status: 'ideas', day: day })}><Plus size={16} className="text-gray-400 hover:text-[#141E29]"/></button></div>
      <div className="flex-1 overflow-y-auto p-2 custom-scrollbar">
        <div className="space-y-2">{activeTasks.map(t => (<div key={t.id} className="relative"><div className="absolute top-4 left-3 z-10 cursor-pointer w-5 h-5" onClick={(e) => { e.stopPropagation(); onToggleCheck(t); }}></div><RoutineCard key={t.id} task={t} onClick={() => onEdit(t)} onDragStart={(e, id) => e.dataTransfer.setData('id', id)} /></div>))}</div>
        {completedTasks.length > 0 && (
          <div className="mt-6">
             <button onClick={() => setIsCompletedOpen(!isCompletedOpen)} className="w-full flex items-center justify-between text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 px-1 border-b border-gray-100 pb-1 hover:text-gray-600 transition-colors"><div className="flex items-center gap-2"><CheckSquare size={12} /> Concluídos ({completedTasks.length})</div><ChevronDown size={14} className={`transform transition-transform duration-200 ${isCompletedOpen ? 'rotate-180' : ''}`} /></button>
             {isCompletedOpen && (<div className="space-y-2 opacity-60 grayscale-[0.5] hover:grayscale-0 transition-all animate-in slide-in-from-top-2 duration-200">{completedTasks.map(t => (<div key={t.id} className="relative"><div className="absolute top-4 left-3 z-10 cursor-pointer w-5 h-5" onClick={(e) => { e.stopPropagation(); onToggleCheck(t); }}></div><RoutineCard key={t.id} task={t} onClick={() => onEdit(t)} onDragStart={(e, id) => e.dataTransfer.setData('id', id)} /></div>))}</div>)}
          </div>
        )}
      </div>
    </div>
  );
};

const kanbanColumns = Object.keys(statusLabels).map(id => ({ id, label: statusLabels[id] }));

const KanbanBoard = ({ tasks, onEdit, onNew, onDrop }) => {
  const [dragOver, setDragOver] = useState(null);
  return (
    <div className="flex h-full gap-3 items-start pb-4">
      {kanbanColumns.map(col => {
        const colTasks = tasks.filter(t => t.status === col.id);
        return (
          <div key={col.id}
               className={`w-[272px] flex-shrink-0 flex flex-col max-h-full rounded-lg transition-colors ${dragOver === col.id ? 'bg-[#00A3AD]/[0.06]' : ''}`}
               onDragOver={e => { e.preventDefault(); setDragOver(col.id); }}
               onDragLeave={() => setDragOver(null)}
               onDrop={e => { setDragOver(null); onDrop(e, 'status', col.id); }}>
            <div className="px-1 py-2 flex justify-between items-center group/col">
              <div className="flex items-center gap-2">
                <span className={`px-2 py-0.5 rounded text-[12px] font-semibold ${statusPill[col.id]}`}>{col.label}</span>
                <span className="text-surface-muted text-xs tabular-nums">{colTasks.length}</span>
              </div>
              <button onClick={() => onNew(null, { status: col.id })} aria-label={`Novo card em ${col.label}`} className="p-1 rounded text-surface-muted hover:text-lumes-navy hover:bg-surface-hover opacity-0 group-hover/col:opacity-100 focus:opacity-100"><Plus size={15}/></button>
            </div>
            <div className="flex-1 overflow-y-auto space-y-2 custom-scrollbar px-0.5">
              {colTasks.map(t => <TaskCard key={t.id} task={t} onClick={() => onEdit(t)} onDragStart={(e, id) => e.dataTransfer.setData('id', id)} />)}
            </div>
            <button onClick={() => onNew(null, { status: col.id })} className="mt-1 px-2 py-1.5 text-[13px] text-surface-muted rounded-md hover:bg-surface-hover hover:text-lumes-navy flex items-center gap-1.5 transition-colors"><Plus size={14}/> Novo</button>
          </div>
        );
      })}
    </div>
  );
};

const GridBoard = ({ tasks, onEdit, onNew }) => {
  const [sort, setSort] = useState({ key: 'date', dir: 1 });
  const rows = useMemo(() => {
    const getVal = (t) => sort.key === 'status' ? Object.keys(statusLabels).indexOf(t.status) : (safeString(t[sort.key]) || '');
    return [...tasks].sort((a, b) => { const A = getVal(a), B = getVal(b); return (A > B ? 1 : A < B ? -1 : 0) * sort.dir; });
  }, [tasks, sort]);
  const headers = [
    { key: 'title', label: 'Título', icon: Type, w: 'min-w-[280px]' },
    { key: 'status', label: 'Status', icon: CheckSquare, w: 'w-40' },
    { key: 'contentType', label: 'Tipo', icon: Target, w: 'w-36' },
    { key: 'assignee', label: 'Responsável', icon: User, w: 'w-48' },
    { key: 'date', label: 'Período', icon: Calendar, w: 'w-40' },
  ];
  return (
    <div className="bg-white rounded-lg border border-surface-line overflow-x-auto">
      <table className="w-full text-[13px] border-collapse">
        <thead>
          <tr className="border-b border-surface-line text-surface-muted">
            {headers.map(h => (
              <th key={h.key} className={`${h.w} text-left font-medium px-3 py-2 border-r border-surface-line last:border-r-0`}>
                <button onClick={() => setSort(prev => ({ key: h.key, dir: prev.key === h.key ? -prev.dir : 1 }))} className="flex items-center gap-1.5 hover:text-lumes-navy">
                  <h.icon size={14}/> {h.label}{sort.key === h.key && (sort.dir === 1 ? <ArrowUp size={12}/> : <ArrowDown size={12}/>)}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(t => {
            const type = contentTypes[t.contentType] || contentTypes.default;
            return (
              <tr key={t.id} onClick={() => onEdit(t)} className="border-b border-surface-line hover:bg-[#FBFCFD] cursor-pointer">
                <td className="px-3 py-2 border-r border-surface-line font-semibold text-lumes-navy">{t.icon && <span className="mr-1">{t.icon}</span>}{safeString(t.title) || <span className="text-surface-muted font-normal">Sem título</span>}</td>
                <td className="px-3 py-2 border-r border-surface-line"><span className={`px-2 py-0.5 rounded text-[12px] font-semibold ${statusPill[t.status] || 'bg-slate-100'}`}>{statusLabels[t.status] || '—'}</span></td>
                <td className="px-3 py-2 border-r border-surface-line"><span className={`text-[12px] font-medium px-1.5 py-0.5 rounded border ${type.color}`}>{type.label}</span></td>
                <td className="px-3 py-2 border-r border-surface-line text-lumes-navy/80 truncate max-w-[12rem]">{t.assignee || <span className="text-surface-muted">—</span>}</td>
                <td className="px-3 py-2 text-lumes-navy/80 tabular-nums">{t.date ? `${formatDate(t.date)}${t.endDate && t.endDate !== t.date ? ` – ${formatDate(t.endDate)}` : ''}` : <span className="text-surface-muted">—</span>}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <button onClick={() => onNew(null, { status: 'ideas' })} className="w-full text-left px-3 py-2 text-[13px] text-surface-muted hover:bg-surface-hover hover:text-lumes-navy flex items-center gap-1.5"><Plus size={14}/> Nova linha</button>
    </div>
  );
};

const CalendarBoard = ({ tasks, onEdit, onDrop }) => {
  const [date, setDate] = useState(new Date());
  const daysInMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  const startDay = new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  
  // Sort tasks to ensure alignment across days
  const sortTasks = (a, b) => {
      // Sort by start date first
      if (a.date !== b.date) return (a.date || '').localeCompare(b.date || '');
      // Then by end date (longer tasks first might look better)
      const endA = a.endDate || a.date;
      const endB = b.endDate || b.date;
      if (endA !== endB) return (endB || '').localeCompare(endA || ''); 
      // Finally by title/id for stability
      return (a.title || '').localeCompare(b.title || '');
  };

  const getDayTasks = (d) => { 
      const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      return tasks.filter(t => {
         const start = t.date;
         const end = t.endDate || t.date;
         if (!start) return false;
         return dateStr >= start && dateStr <= end;
      }).sort(sortTasks); 
  };
  
  return (
    <div className="h-full bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col overflow-hidden">
      <div className="p-4 flex justify-between items-center border-b border-gray-100">
        <h2 className="font-bold text-lg capitalize text-[#141E29]">{meses[date.getMonth()]} {date.getFullYear()}</h2>
        <div className="flex gap-1"><button onClick={() => setDate(new Date(date.getFullYear(), date.getMonth() - 1, 1))} className="p-1 hover:bg-[#f2f2f2] rounded"><ChevronLeft/></button><button onClick={() => setDate(new Date(date.getFullYear(), date.getMonth() + 1, 1))} className="p-1 hover:bg-[#f2f2f2] rounded"><ChevronRight/></button></div>
      </div>
      <div className="grid grid-cols-7 text-center text-xs font-bold text-gray-400 py-3 border-b bg-[#f2f2f2]">{diasSemanaCalendario.map(d => <div key={d}>{d.slice(0, 3)}</div>)}</div>
      <div className="flex-1 grid grid-cols-7 auto-rows-fr overflow-y-auto bg-[#f2f2f2] gap-[1px] border-gray-200 custom-scrollbar">
        {Array.from({ length: startDay }).map((_, i) => <div key={`empty-${i}`} className="bg-white min-h-[100px]" />)}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const d = i + 1;
          const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
          const dayTasks = getDayTasks(d);
          const isToday = new Date().toISOString().split('T')[0] === dateStr;
          return (
            <div key={d} className={`bg-white p-1 min-h-[120px] hover:bg-[#00A3AD]/5 transition-colors ${isToday ? 'bg-[#00A3AD]/10' : ''} group/cell relative`} onDragOver={e => e.preventDefault()} onDrop={e => onDrop(e, 'date', dateStr)} onClick={() => onEdit(null, { date: dateStr, endDate: dateStr })} >
              <div className="flex justify-between items-start mb-1 px-1"><span className={`text-xs font-medium px-1.5 py-0.5 rounded-full ${isToday ? 'bg-[#00A3AD] text-white' : 'text-gray-400'}`}>{d}</span><button onClick={(e) => { e.stopPropagation(); onEdit(null, { date: dateStr, endDate: dateStr }); }} className="opacity-0 group-hover/cell:opacity-100 text-gray-400 hover:text-[#00A3AD] transition-opacity"><Plus size={14}/></button></div>
              <div className="space-y-1">
                {dayTasks.map(t => {
                  let dateFormatted = ''; try { dateFormatted = t.date ? new Date(t.date + 'T12:00:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' }) : ''; } catch (e) {}
                  const statusBorderColor = {'ideas': 'border-l-yellow-400', 'backlog': 'border-l-gray-400', 'production': 'border-l-blue-400', 'review': 'border-l-indigo-400', 'approve_copy': 'border-l-orange-400', 'approve_art': 'border-l-pink-400', 'approved': 'border-l-teal-400', 'posted': 'border-l-green-500'}[t.status] || 'border-l-gray-200';
                  const typeConfig = contentTypes[t.contentType] || contentTypes.default;
                  
                  // Visual Logic for Ranges (Improved for Continuous Box)
                  const isStart = t.date === dateStr;
                  const isEnd = (t.endDate || t.date) === dateStr;
                  const isRange = t.endDate && t.endDate !== t.date;
                  
                  // Style logic for continuous bar
                  // Increasing negative margin to cover the gap + padding
                  let rangeStyleClass = '';
                  if (isRange) {
                      if (isStart) {
                          rangeStyleClass = 'rounded-l-md rounded-r-none mr-[-0.5rem] pr-2 z-10 border-r-0 relative';
                      } else if (isEnd) {
                          rangeStyleClass = 'rounded-r-md rounded-l-none ml-[-0.5rem] pl-2 z-10 border-l-0 relative';
                      } else {
                          rangeStyleClass = 'rounded-none mx-[-0.5rem] px-2 z-10 border-x-0 relative';
                      }
                  }

                  // Use Solid Background for ranges
                  const rangeSolidBg = isRange ? (rangeColors[t.status] || 'bg-blue-200 text-blue-900') : 'bg-white text-[#141E29]';

                  return (
                    <div key={t.id} onClick={(e) => { e.stopPropagation(); onEdit(t); }} draggable onDragStart={(e) => e.dataTransfer.setData('id', t.id)} 
                         className={`
                            text-xs p-1.5 shadow-sm cursor-pointer transition-all flex flex-col gap-0.5 mb-1
                            ${rangeSolidBg}
                            ${!isRange ? `border bg-white hover:ring-1 hover:ring-[#00A3AD] border-l-4 ${statusBorderColor} rounded` : ''}
                            ${rangeStyleClass}
                         `}>
                      <div className={`font-bold text-[10px] truncate mb-0.5 ${isRange ? 'opacity-90' : ''}`}>
                          {t.icon && <span className="mr-1">{t.icon}</span>}{t.title}
                      </div>
                      {isStart && !isRange && <div className="text-[9px] text-gray-400 font-medium mb-0.5">{dateFormatted}</div>}
                      
                      {/* Show tags only on single items or start of range to avoid clutter */}
                      {(isStart || !isRange) && (
                         <div className="flex flex-wrap items-center gap-1 mt-0.5">
                            {!isRange && <span className="px-1.5 py-0.5 rounded text-[8px] font-bold bg-gray-100 text-gray-500 border border-gray-200 uppercase tracking-wider">{statusLabels[t.status]}</span>}
                            {!isRange && <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold border ${typeConfig.color}`}>{typeConfig.label}</span>}
                         </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const RoutineBoard = ({ tasks, onEdit, onNew, onDrop, onToggleCheck }) => {
  return (
    <div className="flex h-full gap-4 items-start pb-4">
      {diasSemanaRotina.map(day => {
          const dayTasks = tasks.filter(t => t.dayOfWeek === day).sort((a,b) => (priorityOrder[a.priority || 'medium'] || 99) - (priorityOrder[b.priority || 'medium'] || 99));
          return (<RoutineColumn key={day} day={day} tasks={dayTasks} onEdit={onEdit} onNew={onNew} onDrop={onDrop} onToggleCheck={onToggleCheck} />);
      })}
    </div>
  );
};

const StrategySection = ({ pageId, strategyData }) => {
  const defaultSections = [{ id: 'brand_persona', title: 'Personalidade da Marca', icon: 'Target' }, { id: 'archetype', title: 'Arquétipo', icon: 'Star' }, { id: 'target_audience', title: 'Público Alvo - Dores', icon: 'User' }, { id: 'voice_tone', title: 'Tom de voz', icon: 'MessageCircle' }, { id: 'content_strategy', title: 'Estratégia de Conteúdo', icon: 'Target' }, { id: 'ideas_box', title: 'Caixa de ideias', icon: 'Lightbulb' }];
  const sections = useMemo(() => { if (strategyData && Array.isArray(strategyData) && strategyData.length > 0) { return strategyData; } return defaultSections.map(def => ({ ...def, blocks: [], isOpen: false })); }, [strategyData]);
  const icons = { Target: Target, Star: Star, User: Users, MessageCircle: MessageCircle, Lightbulb: Lightbulb };
  const saveStrategy = async (newSections) => { await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'pages', pageId), { strategy: newSections }); };
  const updateSection = (index, newData) => { const newSections = [...sections]; newSections[index] = { ...newSections[index], ...newData }; saveStrategy(newSections); };
  const addBlock = (index, type) => { const newBlock = { id: crypto.randomUUID(), type, content: '' }; const newBlocks = [...(sections[index].blocks || []), newBlock]; updateSection(index, { blocks: newBlocks, isOpen: true }); };
  const addSection = () => { const newSec = { id: crypto.randomUUID(), title: 'Nova Seção', icon: 'Target', blocks: [], isOpen: true }; saveStrategy([...sections, newSec]); };
  const updateSectionTitle = (index, newTitle) => { updateSection(index, { title: newTitle }); };
  const deleteSection = (index) => { 
      const newSecs = sections.filter((_, i) => i !== index); 
      saveStrategy(newSecs); 
  };
  const moveSection = (index, direction, e) => { e.stopPropagation(); if ((direction === -1 && index === 0) || (direction === 1 && index === sections.length - 1)) return; const newSecs = [...sections]; const temp = newSecs[index]; newSecs[index] = newSecs[index + direction]; newSecs[index + direction] = temp; saveStrategy(newSecs); };

  return (
    <div className="mt-10 space-y-4 pb-20">
      <div className="flex items-center justify-between mb-3"><div className="flex items-center gap-2"><Target size={18} className="text-lumes-teal" /><h2 className="text-lg font-extrabold tracking-tight text-lumes-navy">Planejamento estratégico</h2></div><Button onClick={addSection} variant="secondary" icon={Plus} className="text-xs h-8">Nova Seção</Button></div>
      <div className="grid grid-cols-1 gap-2">
        {sections.map((section, index) => {
          const Icon = icons[section.icon] || Target;
          return (
            <div key={section.id} className="bg-white border border-surface-line rounded-lg overflow-hidden hover:border-[#00A3AD]/30 transition-colors group">
              <div className="bg-white hover:bg-[#FBFCFD] px-4 py-2.5 flex justify-between items-center cursor-pointer" onClick={() => updateSection(index, {isOpen: !section.isOpen})}>
                <div className="flex items-center gap-3 font-semibold text-sm text-[#141E29] flex-1" onClick={(e) => e.stopPropagation()}><ChevronDown size={16} className={`text-gray-400 transition-transform duration-200 cursor-pointer ${section.isOpen ? 'rotate-180' : ''}`} onClick={() => updateSection(index, {isOpen: !section.isOpen})} /><Icon size={16} className="text-[#00A3AD]" /><input className="bg-transparent outline-none border-b border-transparent hover:border-gray-300 focus:border-[#00A3AD] w-full transition-colors" value={section.title} onChange={(e) => updateSectionTitle(index, e.target.value)} onClick={(e) => e.stopPropagation()}/></div>
                <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}><button onClick={(e) => moveSection(index, -1, e)} disabled={index === 0} className="p-1 hover:bg-white rounded text-gray-400 hover:text-[#141E29] disabled:opacity-30"><ArrowUp size={14}/></button><button onClick={(e) => moveSection(index, 1, e)} disabled={index === sections.length - 1} className="p-1 hover:bg-white rounded text-gray-400 hover:text-[#141E29] disabled:opacity-30"><ArrowDown size={14}/></button><div className="w-px h-3 bg-gray-300 mx-1"></div><button onClick={() => addBlock(index, 'text')} className="p-1 hover:bg-white rounded text-gray-500 hover:text-[#00A3AD]" title="Adicionar Texto"><Type size={14}/></button><button onClick={() => addBlock(index, 'list')} className="p-1 hover:bg-white rounded text-gray-500 hover:text-[#00A3AD]" title="Adicionar Lista"><List size={14}/></button><button onClick={() => addBlock(index, 'toggle')} className="p-1 hover:bg-gray-100 rounded-full text-gray-600" title="Sanfona/Toggle"><ChevronRight size={14}/></button><button onClick={() => addBlock(index, 'embed')} className="p-1 hover:bg-gray-100 rounded-full text-gray-600" title="Embed"><LinkIcon size={14}/></button><div className="w-px h-3 bg-gray-300 mx-1"></div><button onClick={() => deleteSection(index)} className="p-1 hover:bg-white rounded text-gray-400 hover:text-red-500"><Trash2 size={14}/></button></div>
              </div>
              {section.isOpen && <div className="p-4 border-t border-gray-100">{(section.blocks || []).map((block, bIdx) => <NotionBlock key={block.id} block={block} onUpdate={(u) => { const nb = [...section.blocks]; nb[bIdx] = u; updateSection(index, {blocks: nb}); }} onDelete={() => { const nb = section.blocks.filter(b=>b.id!==block.id); updateSection(index, {blocks: nb}); }} />)}{(!section.blocks?.length) && <p className="text-xs text-gray-300 italic cursor-pointer" onClick={() => addBlock(index, 'text')}>Clique nos ícones acima para adicionar conteúdo...</p>}</div>}
            </div>
          );
        })}
      </div>
      {sections.length === 0 && (<div className="text-center py-8 border-2 border-dashed border-gray-200 rounded-xl"><p className="text-gray-400 text-sm mb-2">Nenhuma seção de planejamento criada.</p><Button onClick={addSection} variant="secondary">Criar Primeira Seção</Button></div>)}
    </div>
  );
};

// --- 8. MODAIS DEFINIDOS ANTES DA WORKSPACE VIEW ---

const RoutineModal = ({ task, onClose, pageId, suggestedAssignees = [] }) => {
  const [title, setTitle] = useState(task?.title || '');
  const [day, setDay] = useState(task?.dayOfWeek || 'Segunda');
  const [priority, setPriority] = useState(task?.priority || 'medium');
  const [isDone, setIsDone] = useState(task?.isDone || false);
  const [assignees, setAssignees] = useState(task?.assignees || []);
  const [newAssignee, setNewAssignee] = useState('');

  const handleAddAssignee = (e) => { if (e.key === 'Enter' && newAssignee.trim()) { e.preventDefault(); setAssignees([...assignees, newAssignee.trim()]); setNewAssignee(''); } };
  const removeAssignee = (index) => { setAssignees(assignees.filter((_, i) => i !== index)); };
  const handleSave = async () => { if (!title.trim()) return; const payload = { title, dayOfWeek: day, priority, isDone, assignees, updatedAt: serverTimestamp() }; if (task?.id) { await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'pages', pageId, 'tasks', task.id), payload); } else { await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'pages', pageId, 'tasks'), { ...payload, createdAt: serverTimestamp() }); } onClose(); };

  const filteredSuggestions = suggestedAssignees.filter(s => !assignees.includes(s));

  return (
    <Modal isOpen={true} onClose={onClose} title={task?.id ? "Editar Tarefa" : "Nova Tarefa"}>
      <div className="p-6 space-y-6">
        <div><label className="block text-xs font-bold text-gray-400 uppercase mb-1">O que precisa ser feito?</label><input className="w-full text-xl font-bold text-[#141E29] border-b-2 border-gray-200 focus:border-[#46B594] outline-none py-2 bg-transparent placeholder-gray-300" placeholder="Ex: Postar Stories do dia" value={title} onChange={e => setTitle(e.target.value)} autoFocus /></div>
        <div className="grid grid-cols-2 gap-4"><div><label className="block text-xs font-bold text-gray-400 uppercase mb-1">Dia da Semana</label><select className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none" value={day} onChange={e => setDay(e.target.value)}>{diasSemanaRotina.map(d => <option key={d} value={d}>{d}</option>)}</select></div><div><label className="block text-xs font-bold text-gray-400 uppercase mb-1">Prioridade</label><select className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none" value={priority} onChange={e => setPriority(e.target.value)}><option value="urgent">Urgente</option><option value="high">Alta</option><option value="medium">Média</option><option value="low">Baixa</option></select></div></div>
        <div>
           <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Para quem é?</label>
           <div className="flex flex-wrap gap-2 mb-2">{assignees.map((name, i) => (<span key={i} className={`px-2 py-1 rounded-full text-xs font-medium flex items-center gap-1 ${getTagColor(name)}`}>{name}<button onClick={() => removeAssignee(i)} className="hover:text-black"><X size={12}/></button></span>))}</div>
           <input className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none" placeholder="Digite o nome..." value={newAssignee} onChange={e => setNewAssignee(e.target.value)} onKeyDown={handleAddAssignee} />
           {filteredSuggestions.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                 <span className="text-[10px] text-gray-400 uppercase font-bold mr-1 self-center">Sugestões:</span>
                 {filteredSuggestions.map((s, i) => (
                    <button key={i} onClick={() => { setAssignees([...assignees, s]); }} className="text-xs bg-gray-100 hover:bg-gray-200 px-2 py-1 rounded-full transition-colors text-gray-600">
                       {s}
                    </button>
                 ))}
              </div>
           )}
        </div>
        <div className="flex items-center gap-2 pt-2 border-t border-gray-100"><input type="checkbox" id="taskDone" checked={isDone} onChange={e => setIsDone(e.target.checked)} className="w-5 h-5 text-[#46B594] rounded focus:ring-[#46B594]" /><label htmlFor="taskDone" className="text-sm font-medium text-gray-700">Marcar como concluído</label></div>
        <div className="flex justify-end gap-3 pt-4">{task?.id && <Button variant="danger" onClick={async () => { if(window.confirm("Excluir?")) { await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'pages', pageId, 'tasks', task.id)); onClose(); } }}>Excluir</Button>}<Button onClick={handleSave}>Salvar</Button></div>
      </div>
    </Modal>
  );
};

const TaskModal = ({ task, onClose, user, page, pageId }) => {
  const initialBlocks = useMemo(() => { if (task?.script && Array.isArray(task.script)) return task.script; if (typeof task?.script === 'string' && task.script) return [{type: 'text', content: task.script, id: '1'}]; return [{type: 'text', content: '', id: '1'}]; }, [task]);
  
  // Update state to include endDate
  const [data, setData] = useState({ 
      title: task?.title || '', 
      status: task?.status || 'ideas', 
      date: task?.date || '', 
      endDate: task?.endDate || task?.date || '', // Default to startDate if empty
      contentType: task?.contentType || 'reels', 
      assignee: task?.assignee || '', 
      caption: task?.caption || '', 
      content: initialBlocks, 
      icon: task?.icon || '' 
  });
  
  const [activeTab, setActiveTab] = useState('content');
  const [history, setHistory] = useState([]);
  const [replyText, setReplyText] = useState(''); 
  
  const [isCommentBoxOpen, setIsCommentBoxOpen] = useState(false); const [newCommentContext, setNewCommentContext] = useState(null); const [newCommentText, setNewCommentText] = useState(''); const [existingComments, setExistingComments] = useState([]); const [viewingComment, setViewingComment] = useState(null); const [pendingHighlightId, setPendingHighlightId] = useState(null); const [selectedContext, setSelectedContext] = useState(null); const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const assignees = useMemo(() => { const list = []; if (page?.creatorName) list.push({ name: page.creatorName, email: page.creatorEmail || 'criador' }); if (user.email && page?.creatorEmail !== user.email) list.push({ name: 'Eu', email: user.email }); if (page?.collaborators) page.collaborators.forEach(c => list.push(c)); return list.filter((v,i,a)=>a.findIndex(t=>(t.email === v.email))===i); }, [page, user]);
  
  // --- NEW STATE FOR EDITING IN THREAD VIEW ---
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editCommentText, setEditCommentText] = useState('');

  useEffect(() => { if (!task.id) return; const q = query(collection(db, 'artifacts', appId, 'public', 'data', 'pages', pageId, 'tasks', task.id, 'comments'), orderBy('createdAt', 'desc')); return onSnapshot(q, s => setExistingComments(s.docs.map(d => ({ id: d.id, ...d.data() })))); }, [pageId, task.id]);
  useEffect(() => { const timer = setTimeout(async () => { if (data.title && task.id) { await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'pages', pageId, 'tasks', task.id), { ...data, script: data.content, updatedAt: serverTimestamp() }); } }, 2000); return () => clearTimeout(timer); }, [data, task.id]);
  useEffect(() => { const handleOpenComment = (e) => { const comment = existingComments.find(c => c.highlightId === e.detail); if (comment) setViewingComment(comment); else setIsCommentBoxOpen(true); }; window.addEventListener('openComment', handleOpenComment); return () => window.removeEventListener('openComment', handleOpenComment); }, [existingComments]);

  useEffect(() => {
      if (!task.id) return;
      const q = query(collection(db, 'artifacts', appId, 'public', 'data', 'pages', pageId, 'tasks', task.id, 'history'), orderBy('savedAt', 'desc'));
      return onSnapshot(q, (s) => setHistory(s.docs.map(d => ({ id: d.id, ...d.data() }))));
  }, [pageId, task.id]);

  const captureSelection = (source) => { const text = window.getSelection().toString(); if (text) setSelectedContext({ text, source }); };
  const handleAddComment = async (targetId) => { if (!newCommentText.trim()) return; let currentTaskId = task.id; if (!currentTaskId) { const newTaskRef = await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'pages', pageId, 'tasks'), { ...data, script: data.content, createdAt: serverTimestamp() }); currentTaskId = newTaskRef.id; } if (currentTaskId) { await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'pages', pageId, 'tasks', currentTaskId, 'comments'), { text: newCommentText, context: { text: newCommentContext }, userId: user.uid, userName: user.displayName || 'User', createdAt: serverTimestamp(), highlightId: targetId }); } setNewCommentText(''); setPendingHighlightId(null); setIsCommentBoxOpen(false); };
  
  const handleSaveTask = async () => { 
      if (!data.title.trim()) return; 
      // Include endDate in payload
      const payload = { 
          title: data.title, 
          status: data.status, 
          date: data.date, 
          endDate: data.endDate,
          contentType: data.contentType, 
          assignee: data.assignee, 
          caption: data.caption, 
          script: data.content, 
          icon: data.icon, 
          updatedAt: serverTimestamp() 
      }; 
      
      if (task.id) { 
          await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'pages', pageId, 'tasks', task.id, 'history'), {
              ...payload,
              savedBy: user.displayName || user.email,
              savedAt: serverTimestamp()
          });
          await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'pages', pageId, 'tasks', task.id), payload); 
      } else { 
          await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'pages', page.id, 'tasks'), { ...payload, createdAt: serverTimestamp() }); 
      } 
      onClose(); 
  };

  const handleDeleteComment = async (commentId, isMain = false) => {
      if(!window.confirm("Excluir comentário?")) return;
      try {
          await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'pages', pageId, 'tasks', task.id, 'comments', commentId));
          if(isMain) setViewingComment(null);
      } catch (e) {
          console.error("Error deleting comment", e);
      }
  };

  const handleUpdateComment = async (commentId) => {
      if (!editCommentText.trim()) return;
      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'pages', pageId, 'tasks', task.id, 'comments', commentId), {
          text: editCommentText,
          updatedAt: serverTimestamp()
      });
      setEditingCommentId(null);
      setEditCommentText('');
      // If updating the main viewing comment, update the local view state as well to reflect immediately if needed
      if (viewingComment && viewingComment.id === commentId) {
          setViewingComment({ ...viewingComment, text: editCommentText });
      }
  };

  const startEditingComment = (comment) => {
      setEditingCommentId(comment.id);
      setEditCommentText(comment.text);
  };

  const handleSendReply = async () => {
    if (!replyText.trim() || !viewingComment) return;
    await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'pages', pageId, 'tasks', task.id, 'comments'), {
        text: replyText,
        userId: user.uid,
        userName: user.displayName || 'User',
        createdAt: serverTimestamp(),
        parentId: viewingComment.id
    });
    setReplyText('');
  };

  const restoreVersion = async (version) => {
      if(window.confirm("Restaurar para esta versão? O conteúdo atual será substituído.")) {
          setData({
              ...data,
              title: version.title || data.title,
              caption: version.caption || data.caption,
              content: version.script || data.content, 
              status: version.status || data.status
          });
          setActiveTab('content');
      }
  };

  const emojis = ['👍', '👀', '✅', '🔥', '❤️', '🚀', '⚠️', '📝', '✨', '🎉', '🐛', '📅', '💡', '🎨', '📷', '🎥', '💻', '📈', '💰', '🔴', '🟡', '🟢'];
  const currentReplies = viewingComment ? existingComments.filter(c => c.parentId === viewingComment.id).sort((a,b) => (a.createdAt?.seconds || 0) - (b.createdAt?.seconds || 0)) : [];

  return (
    <Modal isOpen={true} onClose={onClose} title="" size="lg">
      {(isCommentBoxOpen || viewingComment) && (
        <div className="fixed z-[70] bg-white shadow-2xl border border-gray-200 rounded-xl p-4 w-80 top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 animate-in fade-in zoom-in duration-200 flex flex-col max-h-[80vh]">
          {viewingComment ? (
            <>
              <div className="flex justify-between items-start mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-[#141E29] text-white flex items-center justify-center text-xs font-bold">
                    {(viewingComment.userName?.[0] || 'U').toUpperCase()}
                  </div>
                  <div>
                    <div className="font-bold text-sm text-[#141E29]">{viewingComment.userName}</div>
                    <div className="text-[10px] text-gray-400">
                      {viewingComment.createdAt?.seconds ? new Date(viewingComment.createdAt.seconds * 1000).toLocaleDateString() : 'Agora'}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                   {viewingComment.userId === user.uid && (
                      <>
                        <button onClick={() => startEditingComment(viewingComment)} className="text-gray-400 hover:text-[#00A3AD] p-1">
                            <Edit2 size={14}/>
                        </button>
                        <button onClick={() => handleDeleteComment(viewingComment.id, true)} className="text-gray-400 hover:text-red-500 p-1">
                            <Trash2 size={14}/>
                        </button>
                      </>
                   )}
                   <button onClick={() => { setViewingComment(null); setReplyText(''); setEditingCommentId(null); }}><X size={16}/></button>
                </div>
              </div>
              {viewingComment.context?.text && (
                <div className="text-xs text-gray-500 italic mb-2 border-l-2 border-[#46B594] pl-2 bg-gray-50 p-1 rounded">
                  "{viewingComment.context.text}"
                </div>
              )}
              
              {/* EDIT MODE FOR MAIN COMMENT */}
              {editingCommentId === viewingComment.id ? (
                  <div className="mb-4">
                      <textarea className="w-full border p-2 rounded text-sm mb-2" value={editCommentText} onChange={(e) => setEditCommentText(e.target.value)} rows={3} />
                      <div className="flex gap-2 justify-end">
                          <button onClick={() => setEditingCommentId(null)} className="text-xs text-gray-500">Cancelar</button>
                          <button onClick={() => handleUpdateComment(viewingComment.id)} className="text-xs bg-[#00A3AD] text-white px-2 py-1 rounded">Salvar</button>
                      </div>
                  </div>
              ) : (
                  <p className="text-sm text-gray-800 leading-relaxed mb-4">{viewingComment.text}</p>
              )}

              <div className="flex-1 overflow-y-auto mb-3 pr-1 custom-scrollbar border-t border-gray-100 pt-2">
                 {currentReplies.length > 0 && <div className="text-xs font-bold text-gray-400 mb-2">Respostas</div>}
                 {currentReplies.map(reply => (
                    <div key={reply.id} className="mb-2 pl-2 border-l-2 border-gray-200 group/modalreply">
                       <div className="flex items-center justify-between gap-1 mb-1">
                          <div className="flex items-center gap-1">
                             <span className="font-bold text-xs text-[#141E29]">{reply.userName}</span>
                             <span className="text-[9px] text-gray-400">{reply.createdAt?.seconds ? new Date(reply.createdAt.seconds * 1000).toLocaleDateString() : ''}</span>
                          </div>
                          {reply.userId === user.uid && (
                             <div className="flex gap-1 opacity-0 group-hover/modalreply:opacity-100 transition-opacity">
                                <button onClick={() => startEditingComment(reply)} className="text-gray-300 hover:text-[#00A3AD] p-1"><Edit2 size={12}/></button>
                                <button onClick={() => handleDeleteComment(reply.id)} className="text-gray-300 hover:text-red-500 p-1"><Trash2 size={12}/></button>
                             </div>
                          )}
                       </div>
                       
                       {/* EDIT MODE FOR REPLY */}
                       {editingCommentId === reply.id ? (
                           <div className="mt-1">
                               <textarea className="w-full border p-1 rounded text-xs mb-1" value={editCommentText} onChange={(e) => setEditCommentText(e.target.value)} rows={2} />
                               <div className="flex gap-2 justify-end">
                                   <button onClick={() => setEditingCommentId(null)} className="text-[10px] text-gray-500">Cancelar</button>
                                   <button onClick={() => handleUpdateComment(reply.id)} className="text-[10px] bg-[#00A3AD] text-white px-2 py-0.5 rounded">Salvar</button>
                               </div>
                           </div>
                       ) : (
                           <p className="text-xs text-gray-600">{reply.text}</p>
                       )}
                    </div>
                 ))}
              </div>
              <div className="mt-auto flex gap-2">
                  <input 
                      className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#00A3AD]" 
                      placeholder="Responder..." 
                      value={replyText}
                      onChange={e => setReplyText(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && handleSendReply()}
                  />
                  <button onClick={handleSendReply} disabled={!replyText.trim()} className="bg-[#00A3AD] text-white p-2 rounded-lg hover:bg-[#008c96] disabled:opacity-50">
                      <Send size={14}/>
                  </button>
              </div>
            </>
          ) : (
            <>
              <div className="flex justify-between items-center mb-2">
                  <h4 className="font-bold text-sm text-[#141E29]">💬 Novo Comentário</h4>
                  <button onClick={() => setIsCommentBoxOpen(false)}><X size={16} className="text-gray-400"/></button>
              </div>
              <div className="text-xs text-gray-500 italic mb-3 bg-gray-50 p-2 rounded border-l-4 border-[#46B594]">"{newCommentContext}"</div>
              <textarea autoFocus className="w-full border border-gray-300 rounded-lg p-3 text-sm mb-3 outline-none focus:border-[#00A3AD] focus:ring-1 focus:ring-[#00A3AD]" rows={3} placeholder="Escreva seu comentário..." value={newCommentText} onChange={e => setNewCommentText(e.target.value)} />
              <div className="flex justify-end gap-2">
                  <Button variant="ghost" onClick={() => setIsCommentBoxOpen(false)}>Cancelar</Button>
                  <Button onClick={() => handleAddComment(pendingHighlightId)}>Enviar</Button>
              </div>
            </>
          )}
        </div>
      )}
      <div className="max-w-5xl mx-auto px-8 pb-20 pt-8 relative">
        <div className="flex space-x-4 border-b border-gray-100 mb-6">
            <button onClick={() => setActiveTab('content')} className={`pb-2 text-sm font-medium transition-colors ${activeTab === 'content' ? 'border-b-2 border-[#00A3AD] text-[#00A3AD]' : 'text-gray-400'}`}>Conteúdo</button>
            <button onClick={() => setActiveTab('history')} className={`pb-2 text-sm font-medium transition-colors ${activeTab === 'history' ? 'border-b-2 border-[#00A3AD] text-[#00A3AD]' : 'text-gray-400'}`}>Histórico</button>
        </div>

        {activeTab === 'content' ? (
            <>
                <div className="absolute top-2 left-8 flex flex-col gap-1 z-30"><button onClick={() => setShowEmojiPicker(!showEmojiPicker)} className="text-xs flex items-center gap-2 text-gray-400 hover:text-gray-600 transition-colors py-1">{data.icon ? <span className="text-2xl">{data.icon}</span> : <><Smile size={16}/> Adicionar ícone</>}</button>{showEmojiPicker && (<div className="absolute top-full left-0 mt-2 bg-white border border-gray-200 shadow-xl rounded-lg p-2 grid grid-cols-5 gap-1 w-48">{emojis.map(e => <button key={e} onClick={() => { setData({...data, icon: e}); setShowEmojiPicker(false); }} className="hover:bg-gray-100 p-1 rounded text-xl">{e}</button>)}<button onClick={() => { setData({...data, icon: ''}); setShowEmojiPicker(false); }} className="col-span-5 text-xs text-red-500 hover:bg-red-50 p-1 rounded mt-1">Remover</button></div>)}</div>
                <div className="h-8"></div><input className="text-4xl font-bold text-[#141E29] w-full outline-none placeholder-gray-300 bg-transparent mb-6 mt-4" placeholder="Sem Título" value={data.title || ''} onChange={e => setData({...data, title: e.target.value})} />
                <div className="flex flex-wrap gap-x-8 gap-y-2 mb-8 p-4 bg-gray-50/50 rounded-xl border border-gray-100">
                    <div className="flex-1 min-w-[200px]">
                        <PropertyRow icon={CheckSquare} label="Status"><select className="bg-transparent hover:bg-gray-200 rounded px-2 py-1 outline-none cursor-pointer w-full text-sm text-[#141E29]" value={data.status} onChange={e => setData({...data, status: e.target.value})}>{Object.entries(statusLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></PropertyRow>
                        <PropertyRow icon={Target} label="Tipo"><select className="bg-transparent hover:bg-gray-200 rounded px-2 py-1 outline-none cursor-pointer w-full text-sm text-[#141E29]" value={data.contentType} onChange={e => setData({...data, contentType: e.target.value})}>{Object.entries(contentTypes).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></PropertyRow>
                    </div>
                    <div className="flex-1 min-w-[200px]">
                        <PropertyRow icon={User} label="Responsável"><select className="bg-transparent hover:bg-gray-200 rounded px-2 py-1 outline-none cursor-pointer w-full text-sm text-[#141E29]" value={data.assignee} onChange={e => setData({...data, assignee: e.target.value})}><option value="">Sem responsável</option>{assignees.map((p, i) => <option key={i} value={p.email}>{p.name}</option>)}</select></PropertyRow>
                        {/* UPDATE: Date Range Inputs */}
                        <PropertyRow icon={Calendar} label="Período">
                             <div className="flex items-center gap-2 w-full">
                                <input type="date" className="bg-transparent hover:bg-gray-200 rounded px-2 py-1 outline-none cursor-pointer text-sm text-[#141E29]" value={data.date || ''} onChange={e => setData({...data, date: e.target.value})} title="Data Início"/>
                                <span className="text-gray-400 text-xs">-</span>
                                <input type="date" className="bg-transparent hover:bg-gray-200 rounded px-2 py-1 outline-none cursor-pointer text-sm text-[#141E29]" value={data.endDate || ''} onChange={e => setData({...data, endDate: e.target.value})} title="Data Fim"/>
                             </div>
                        </PropertyRow>
                    </div>
                </div>
                <hr className="border-gray-100 mb-8"/>
                {task.id && <CommentsSection pageId={pageId} taskId={task.id} user={user} selectedContext={selectedContext} onClearContext={() => setSelectedContext(null)} assignees={assignees} />}
                <NotionEditor blocks={data.content} assignees={assignees} onChange={(newBlocks) => setData({...data, content: newBlocks})} onAddComment={(id, text) => { setNewCommentContext(text); setPendingHighlightId(id); setIsCommentBoxOpen(true); }} />
                <div className="mt-8 pt-6 border-t border-gray-100"><div className="flex justify-between items-center mb-2"><div className="flex items-center gap-2 text-gray-400 text-xs font-bold uppercase tracking-wider"><Type size={14}/> Legenda (Instagram/TikTok)</div><button onClick={() => captureSelection('Legenda')} className="text-xs text-blue-600 font-medium hover:bg-blue-50 px-2 py-1 rounded">Comentar Legenda</button></div><textarea className="w-full p-3 bg-gray-50 rounded-lg text-sm outline-none resize-y border border-transparent focus:border-gray-300 transition-all text-[#141E29]" placeholder="Escreva a legenda do post aqui..." rows={4} value={data.caption || ''} onChange={e => setData({...data, caption: e.target.value})} onMouseUp={() => captureSelection('Legenda')}/></div>
            </>
        ) : (
            <div className="space-y-4">
                <h3 className="font-bold text-gray-700 flex items-center gap-2"><History size={18}/> Versões Anteriores</h3>
                <p className="text-xs text-gray-500">O histórico é salvo sempre que você clica em "Salvar & Fechar".</p>
                {history.length === 0 && <div className="text-gray-400 text-sm italic py-4">Nenhum histórico encontrado.</div>}
                {history.map(h => (
                    <div key={h.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors flex justify-between items-center">
                        <div>
                            <div className="font-bold text-sm text-[#141E29]">{h.savedBy || 'Usuário'}</div>
                            <div className="text-xs text-gray-500">{h.savedAt?.seconds ? new Date(h.savedAt.seconds * 1000).toLocaleString() : 'Data desconhecida'}</div>
                            <div className="text-xs text-gray-400 mt-1">{h.title}</div>
                        </div>
                        <button onClick={() => restoreVersion(h)} className="flex items-center gap-1 text-xs font-bold text-[#00A3AD] border border-[#00A3AD] px-3 py-1.5 rounded-lg hover:bg-[#00A3AD] hover:text-white transition-all">
                            <RotateCcw size={12}/> Restaurar
                        </button>
                    </div>
                ))}
            </div>
        )}

        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 p-4 flex justify-between items-center z-40 md:pl-[30%] lg:pl-[30%]">
            <div className="text-xs text-gray-400 flex items-center gap-2"><CheckSquare size={12}/> Alterações salvas automaticamente (Rascunho)</div>
            <div className="flex gap-2 mr-8">
                {task.id && <Button variant="danger" onClick={async () => { if(window.confirm("Excluir?")) { await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'pages', pageId, 'tasks', task.id)); onClose(); } }}>Excluir</Button>}
                <Button onClick={handleSaveTask}>Salvar & Fechar</Button>
            </div>
        </div>
      </div>
    </Modal>
  );
};

// --- 8. BARRA SUPERIOR (BREADCRUMB) ---

const PageTypeIcon = ({ type, ...props }) => type === 'client' ? <Layout {...props}/> : type === 'routine' ? <Sun {...props}/> : <FileText {...props}/>;

const PresenceStack = ({ users, currentUid }) => {
  const others = users.filter(u => u.uid !== currentUid);
  if (!others.length) return null;
  return (
    <div className="flex -space-x-1.5">
      {others.map(u => (
        <div key={u.uid} className="w-7 h-7 rounded-full ring-2 ring-white bg-lumes-navy text-white flex items-center justify-center text-[11px] font-bold relative" title={`${u.name} está aqui`}>
          {(u.name?.[0] || 'U').toUpperCase()}
          <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-lumes-green rounded-full ring-2 ring-white"></span>
        </div>
      ))}
    </div>
  );
};

const PageTopBar = ({ page, children }) => {
  return (
    <header className="h-12 flex-shrink-0 flex items-center justify-between gap-3 px-4 pl-14 md:pl-4 md:group-[.collapsed]:pl-14 border-b border-surface-line bg-white">
      <nav aria-label="Caminho" className="flex items-center gap-1 text-[13px] min-w-0">
        <span className="text-surface-muted truncate max-w-[30vw]">{page.folder || 'Geral'}</span>
        <ChevronRight size={14} className="text-surface-muted flex-shrink-0"/>
        <span className="flex items-center gap-1.5 font-medium text-lumes-navy truncate">{page.icon ? <span>{page.icon}</span> : <PageTypeIcon type={page.type} size={14} className="flex-shrink-0"/>} <span className="truncate">{page.title}</span></span>
      </nav>
      <div className="flex items-center gap-2 flex-shrink-0">{children}</div>
    </header>
  );
};

// --- 8b. COMPONENTES DE PÁGINA DE DOCUMENTO ---

const ContentDocumentView = ({ page, user }) => {
  const [blocks, setBlocks] = useState(page.content || [{id: '1', type: 'text', content: ''}]);
  const [title, setTitle] = useState(page.title);
  const [saving, setSaving] = useState(false);
  const [activeUsers, setActiveUsers] = useState([]);

  useEffect(() => { setTitle(page.title); }, [page.title]);

  useEffect(() => {
    if (!user || !page) return;
    const presenceRef = doc(db, 'artifacts', appId, 'public', 'data', 'pages', page.id, 'presence', user.uid);
    const updatePresence = async () => { await setDoc(presenceRef, { uid: user.uid, name: user.displayName || user.email.split('@')[0], email: user.email, lastSeen: serverTimestamp(), photoURL: user.photoURL || null }, { merge: true }); };
    updatePresence();
    const interval = setInterval(updatePresence, 30000);
    return () => clearInterval(interval);
  }, [page.id, user.uid]);

  useEffect(() => {
    const q = query(collection(db, 'artifacts', appId, 'public', 'data', 'pages', page.id, 'presence'));
    return onSnapshot(q, (snapshot) => {
      const now = Date.now();
      const active = snapshot.docs.map(d => d.data()).filter(u => { if (!u.lastSeen) return false; const lastSeenDate = u.lastSeen.toDate ? u.lastSeen.toDate() : new Date(u.lastSeen); return (now - lastSeenDate.getTime()) < 2 * 60 * 1000; });
      setActiveUsers(active);
    });
  }, [page.id]);

  useEffect(() => {
    const timeout = setTimeout(async () => {
        await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'pages', page.id), {
            title,
            content: blocks,
            updatedAt: serverTimestamp()
        });
        setSaving(false);
    }, 2000);
    setSaving(true);
    return () => clearTimeout(timeout);
  }, [blocks, title, page.id]);

  return (
    <div className="h-full flex flex-col bg-white">
      <PageTopBar page={page}>
        <span className="text-xs text-surface-muted" aria-live="polite">{saving ? 'Salvando…' : 'Salvo'}</span>
        <PresenceStack users={activeUsers} currentUid={user.uid} />
      </PageTopBar>
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        <div className="max-w-3xl mx-auto pt-16 pb-12 px-6 md:px-10 relative">
            <FileText size={40} className="text-lumes-teal mb-4" strokeWidth={1.5} />
            <input className="text-[40px] leading-tight font-extrabold tracking-tight text-lumes-navy w-full outline-none placeholder-gray-300 bg-transparent mb-6" value={title} onChange={e => setTitle(e.target.value)} placeholder="Sem título" />
            <NotionEditor blocks={blocks} onChange={setBlocks} assignees={page.collaborators || []} onAddComment={() => {}} />
        </div>
      </div>
    </div>
  );
};

// --- 9. WORKSPACE VIEW (Junta tudo) ---

const WorkspaceView = ({ page, user }) => {
  const [viewMode, setViewMode] = useState('kanban');
  const [tasks, setTasks] = useState([]);
  const [editingTask, setEditingTask] = useState(null);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [registeredUsers, setRegisteredUsers] = useState([]);
  const [isRoutineModalOpen, setIsRoutineModalOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [activeUsers, setActiveUsers] = useState([]);

  // Memoize unique assignees from tasks for suggestions
  const uniqueAssignees = useMemo(() => {
      const set = new Set();
      tasks.forEach(t => {
          if (t.assignees && Array.isArray(t.assignees)) {
              t.assignees.forEach(a => set.add(a));
          }
      });
      return Array.from(set);
  }, [tasks]);

  useEffect(() => { if(user.email) { const q = query(collection(db, 'artifacts', appId, 'public', 'data', 'notifications')); return onSnapshot(q, (s) => { const all = s.docs.map(d => ({id: d.id, ...d.data()})); const my = all.filter(n => n.to === user.email).sort((a,b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)); setNotifications(my); }); } }, [user.email]);
  useEffect(() => { if (!page) return; return onSnapshot(query(collection(db, 'artifacts', appId, 'public', 'data', 'pages', page.id, 'tasks')), s => setTasks(s.docs.map(d => ({ id: d.id, ...d.data() })))); }, [page]);
  useEffect(() => { if(page) setViewMode(page.type === 'routine' ? 'routine' : 'kanban'); }, [page]);
  useEffect(() => { if (isShareModalOpen) { getDocs(query(collection(db, 'artifacts', appId, 'public', 'data', 'users'))).then(s => setRegisteredUsers(s.docs.map(d => d.data()))); } }, [isShareModalOpen]);
  
  // Presence Logic for Main Workspace
  useEffect(() => {
    if (!user || !page) return;
    const presenceRef = doc(db, 'artifacts', appId, 'public', 'data', 'pages', page.id, 'presence', user.uid);
    const updatePresence = async () => { await setDoc(presenceRef, { uid: user.uid, name: user.displayName || user.email.split('@')[0], email: user.email, lastSeen: serverTimestamp(), photoURL: user.photoURL || null }, { merge: true }); };
    updatePresence();
    const interval = setInterval(updatePresence, 30000);
    return () => clearInterval(interval);
  }, [page?.id, user?.uid]);

  useEffect(() => {
    if (!page) return;
    const q = query(collection(db, 'artifacts', appId, 'public', 'data', 'pages', page.id, 'presence'));
    return onSnapshot(q, (snapshot) => {
      const now = Date.now();
      const active = snapshot.docs.map(d => d.data()).filter(u => { if (!u.lastSeen) return false; const lastSeenDate = u.lastSeen.toDate ? u.lastSeen.toDate() : new Date(u.lastSeen); return (now - lastSeenDate.getTime()) < 2 * 60 * 1000; });
      setActiveUsers(active);
    });
  }, [page?.id]);

  const onDrop = async (e, field, value) => { const id = e.dataTransfer.getData('id'); if(!id) return; await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'pages', page.id, 'tasks', id), { [field]: value, updatedAt: serverTimestamp() }); };
  const inviteUser = async (u) => { const updated = [...(page.collaborators || []), { name: u.name, email: u.email, role: 'editor' }]; await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'pages', page.id), { collaborators: updated }); };
  const handleManualInvite = async () => { if (!inviteEmail) return; const updated = [...(page.collaborators || []), { name: inviteName || inviteEmail.split('@')[0], email: inviteEmail, role: 'editor' }]; await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'pages', page.id), { collaborators: updated }); setInviteEmail(''); setInviteName(''); };
  const openTask = (task, defaults = {}) => { setEditingTask(task || { ...defaults }); if(page.type === 'routine') { setIsRoutineModalOpen(true); } else { setIsRoutineModalOpen(false); } };

  if (!page) return null;

  // --- ROTA PARA PÁGINAS DE CONTEÚDO ---
  if (page.type === 'content') {
      return <ContentDocumentView page={page} user={user} />;
  }

  return (
    <div className="flex flex-col h-full bg-white">
      <PageTopBar page={page}>
        <PresenceStack users={activeUsers} currentUid={user.uid} />
        <Button variant="secondary" icon={UserPlus} onClick={() => setIsShareModalOpen(true)}><span className="hidden md:inline">Convidar</span></Button>
      </PageTopBar>
      <div className="px-6 md:px-12 pt-8 flex-shrink-0">
        <div className="flex items-center gap-3 mb-4">
          <PageTypeIcon type={page.type} size={30} strokeWidth={1.5} className="text-lumes-teal flex-shrink-0" />
          <h1 className="text-[32px] leading-tight font-extrabold tracking-tight text-lumes-navy truncate">{page.title}</h1>
        </div>
        <div className="flex items-end justify-between border-b border-surface-line">
          <div role="tablist" className="flex gap-1 -mb-px">
            {(page.type === 'client'
              ? [{ id: 'kanban', label: 'Quadro', icon: Layout }, { id: 'calendar', label: 'Calendário', icon: Calendar }, { id: 'grid', label: 'Grade', icon: TableIcon }]
              : [{ id: 'routine', label: 'Semana', icon: Sun }]
            ).map(v => (
              <button key={v.id} role="tab" aria-selected={viewMode === v.id} onClick={() => setViewMode(v.id)}
                className={`flex items-center gap-1.5 px-2.5 py-2 text-[13px] font-medium border-b-2 transition-colors ${viewMode === v.id ? 'border-lumes-teal text-lumes-navy' : 'border-transparent text-surface-muted hover:text-lumes-navy'}`}>
                <v.icon size={15}/> {v.label}
              </button>
            ))}
          </div>
          <div className="pb-2"><Button onClick={() => openTask(null, {})} icon={Plus}>Novo</Button></div>
        </div>
      </div>
      <div className="flex-1 overflow-hidden relative">
        <div className="absolute inset-0 overflow-auto px-6 md:px-12 py-5 custom-scrollbar">
          {viewMode === 'kanban' && <KanbanBoard tasks={tasks} onEdit={openTask} onNew={(s, d) => openTask(null, {status: d.status})} onDrop={onDrop} />}
          {viewMode === 'calendar' && <CalendarBoard tasks={tasks} onEdit={openTask} onDrop={onDrop} />}
          {viewMode === 'grid' && <GridBoard tasks={tasks} onEdit={openTask} onNew={(s, d) => openTask(null, {status: d.status})} />}
          {viewMode === 'routine' && <RoutineBoard tasks={tasks} onEdit={openTask} onNew={(s, d) => openTask(null, {dayOfWeek: d.day})} onDrop={onDrop} onToggleCheck={async (t) => await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'pages', page.id, 'tasks', t.id), { isDone: !t.isDone })} />}
          {page.type === 'client' && <StrategySection pageId={page.id} strategyData={page.strategy} />}
        </div>
      </div>
      {editingTask !== null && !isRoutineModalOpen && <TaskModal task={editingTask} onClose={() => setEditingTask(null)} user={user} pageId={page.id} page={page} />}
      {editingTask !== null && isRoutineModalOpen && <RoutineModal task={editingTask} onClose={() => { setEditingTask(null); setIsRoutineModalOpen(false); }} pageId={page.id} suggestedAssignees={uniqueAssignees} />}
      <Modal isOpen={isShareModalOpen} onClose={() => setIsShareModalOpen(false)} title="Convidar">
         <div className="p-6 space-y-4">
           {/* --- SEÇÃO DE PARTICIPANTES (NOVO) --- */}
           <div className="mb-4">
               <h4 className="text-xs font-bold text-gray-500 uppercase mb-2">Participantes</h4>
               <div className="space-y-1 border rounded-lg p-2 bg-gray-50 max-h-32 overflow-y-auto custom-scrollbar">
                  {!page.collaborators?.length && <p className="text-xs text-gray-400 italic p-2">Nenhum participante ainda.</p>}
                  {page.collaborators?.map((u, i) => (
                      <div key={i} className="flex items-center justify-between p-2 bg-white rounded shadow-sm">
                         <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-[#00A3AD] text-white flex items-center justify-center text-xs font-bold">{(u.name?.[0] || 'U').toUpperCase()}</div>
                            <div className="text-sm font-medium text-gray-700">{u.name}</div>
                         </div>
                         <div className="flex items-center gap-1 text-green-500 text-xs font-medium bg-green-50 px-2 py-1 rounded-full">
                            <Check size={12} /> <span>No Espaço</span>
                         </div>
                      </div>
                  ))}
               </div>
           </div>

           {/* --- SEÇÃO DE BUSCA (MODIFICADA) --- */}
           <div className="relative"><Search className="absolute left-3 top-3 text-gray-400" size={16} /><input className="w-full pl-10 p-2 border rounded-lg outline-none focus:ring-2 focus:ring-[#00A3AD]/20" placeholder="Buscar usuários para convidar..." /></div>
           <div className="max-h-48 overflow-y-auto border rounded-lg p-2 custom-scrollbar">
              {registeredUsers
                .filter(u => !page.collaborators?.some(c => c.email === u.email)) // Filtra quem JÁ está no espaço
                .map(u => (
                <div key={u.uid} className="flex justify-between items-center p-2 hover:bg-gray-50 rounded cursor-pointer transition-colors group">
                  <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-[#141E29] text-white flex items-center justify-center text-xs font-bold">{u.name?.[0] || 'U'}</div>
                      <div><div className="font-medium text-sm">{u.name}</div><div className="text-xs text-gray-500">{u.email}</div></div>
                  </div>
                  <Button variant="ghost" onClick={() => inviteUser(u)} className="text-[#00A3AD] hover:bg-[#00A3AD]/10 group-hover:bg-white"><Plus size={16}/></Button>
                </div>
              ))}
              {registeredUsers.filter(u => !page.collaborators?.some(c => c.email === u.email)).length === 0 && (
                 <p className="text-center text-xs text-gray-400 py-4">Nenhum usuário disponível para convidar.</p>
              )}
           </div>

           <div className="pt-2 border-t text-xs text-gray-500"><p className="mb-2">Ou convide manualmente:</p><div className="flex gap-2"><input className="flex-1 border p-2 rounded outline-none" placeholder="Nome" value={inviteName} onChange={e => setInviteName(e.target.value)} /><input className="flex-1 border p-2 rounded outline-none" placeholder="Email" value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} /><Button onClick={handleManualInvite}>Add</Button></div></div>
         </div>
      </Modal>
      {isNotificationsOpen && (<div className="fixed top-20 left-4 md:left-64 ml-2 w-80 bg-white shadow-pop rounded-xl border border-surface-line z-50 max-h-96 overflow-y-auto p-2 animate-in fade-in slide-in-from-top-5"><div className="flex justify-between items-center p-2 border-b border-gray-100 mb-2"><h3 className="font-bold text-sm text-[#141E29]">Notificações</h3><button onClick={() => setIsNotificationsOpen(false)}><X size={14} className="text-gray-400"/></button></div>{notifications.length === 0 && <p className="text-xs text-gray-400 text-center py-4">Nenhuma notificação.</p>}{notifications.map(n => (<div key={n.id} className="p-2 hover:bg-gray-50 rounded mb-1 border-b border-gray-50 last:border-0"><div className="font-bold text-xs text-[#00A3AD] mb-0.5">{n.title}</div><div className="text-xs text-gray-600 mb-1">{n.message}</div><div className="text-[10px] text-gray-300 text-right">{n.createdAt?.seconds ? new Date(n.createdAt.seconds * 1000).toLocaleDateString() : ''}</div></div>))}</div>)}
    </div>
  );
};

const LoginScreen = () => {
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [isRegistering, setIsRegistering] = useState(false); const [name, setName] = useState(''); const [error, setError] = useState(''); const [loading, setLoading] = useState(false);
  const handleSubmit = async (e) => { e.preventDefault(); setError(''); setLoading(true); try { if (isRegistering) { const cred = await createUserWithEmailAndPassword(auth, email, password); await updateProfile(cred.user, { displayName: name }); await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'users', cred.user.uid), { uid: cred.user.uid, name, email, createdAt: serverTimestamp() }); } else { await signInWithEmailAndPassword(auth, email, password); } } catch (e) { setError(isRegistering ? "Não foi possível criar a conta. Confira o email e use uma senha com 6+ caracteres." : "Email ou senha incorretos. Confira e tente de novo."); } finally { setLoading(false); } };
  return (
    <div className="min-h-screen grid md:grid-cols-2 bg-white">
      <div className="hidden md:flex flex-col justify-between bg-lumes-navy text-white p-12">
        <div className="flex items-center gap-2.5"><HubLumesLogo className="w-9 h-auto"/><span className="font-bold text-lg">Hub Lumes</span></div>
        <div>
          <p className="text-[40px] leading-[1.1] font-extrabold tracking-tight max-w-md">Projetos, rotinas e conteúdo num só lugar.</p>
          <div className="mt-8 flex gap-2" aria-hidden="true">
            <span className="h-1.5 w-16 rounded-full bg-lumes-teal"></span><span className="h-1.5 w-8 rounded-full bg-lumes-green"></span><span className="h-1.5 w-4 rounded-full bg-white/30"></span>
          </div>
        </div>
        <p className="text-[13px] text-white/50">Lumes</p>
      </div>
      <div className="flex items-center justify-center p-6">
        <form onSubmit={handleSubmit} className="w-full max-w-[340px]">
          <div className="md:hidden flex items-center gap-2 mb-8 text-lumes-navy"><HubLumesLogo className="w-8 h-auto"/><span className="font-bold">Hub Lumes</span></div>
          <h2 className="font-extrabold text-2xl tracking-tight mb-1">{isRegistering ? 'Criar conta' : 'Entrar'}</h2>
          <p className="text-[14px] text-surface-muted mb-6">{isRegistering ? 'Preencha seus dados para começar.' : 'Use seu email e senha da Lumes.'}</p>
          {error && <div role="alert" className="bg-red-50 text-red-700 border border-red-200 p-2.5 rounded-md text-[13px] mb-4">{error}</div>}
          {isRegistering && <><label className="block text-[13px] font-medium mb-1" htmlFor="login-name">Nome</label><input id="login-name" className="w-full h-10 border border-surface-line px-3 mb-3 rounded-md outline-none focus:border-lumes-teal focus:ring-2 focus:ring-[#00A3AD]/20" value={name} onChange={e=>setName(e.target.value)} required /></>}
          <label className="block text-[13px] font-medium mb-1" htmlFor="login-email">Email</label>
          <input id="login-email" type="email" autoComplete="email" className="w-full h-10 border border-surface-line px-3 mb-3 rounded-md outline-none focus:border-lumes-teal focus:ring-2 focus:ring-[#00A3AD]/20" value={email} onChange={e=>setEmail(e.target.value)} required />
          <label className="block text-[13px] font-medium mb-1" htmlFor="login-pass">Senha</label>
          <input id="login-pass" type="password" autoComplete={isRegistering ? 'new-password' : 'current-password'} className="w-full h-10 border border-surface-line px-3 mb-5 rounded-md outline-none focus:border-lumes-teal focus:ring-2 focus:ring-[#00A3AD]/20" value={password} onChange={e=>setPassword(e.target.value)} required />
          <Button className="w-full !h-10" loading={loading}>{isRegistering ? 'Criar conta' : 'Entrar'}</Button>
          <button type="button" onClick={() => setIsRegistering(!isRegistering)} className="block w-full text-center mt-5 text-[13px] text-surface-muted hover:text-lumes-teal">{isRegistering ? 'Já tem conta? Entrar' : 'Não tem conta? Criar conta'}</button>
        </form>
      </div>
    </div>
  );
};

// --- 10. APP PRINCIPAL ---

export default function App() {
  const [user, setUser] = useState(null);
  const [pages, setPages] = useState([]);
  const [activePageId, setActivePageId] = useState(null);
  const [isNewOpen, setIsNewOpen] = useState(false);
  const [newPageName, setNewPageName] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [openFolders, setOpenFolders] = useState({});
  const [draggedPageId, setDraggedPageId] = useState(null);
  const [customFolders, setCustomFolders] = useState([]);
  const [sidebarQuery, setSidebarQuery] = useState('');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  
  // --- NOVO: ESTADO PARA MODAL DE PASTAS ---
  const [inputModal, setInputModal] = useState({ isOpen: false, title: '', defaultValue: '', onConfirm: null });
  const [nameError, setNameError] = useState(false); // Para erro visual no modal de novo espaço

  useEffect(() => { return onAuthStateChanged(auth, setUser); }, []);
  useEffect(() => { 
    if (!user) return; 
    
    const qNotify = query(collection(db, 'artifacts', appId, 'public', 'data', 'notifications')); 
    const unsubNotify = onSnapshot(qNotify, (s) => { 
      const all = s.docs.map(d => ({id: d.id, ...d.data()})); 
      const my = all.filter(n => n.to === user.email).sort((a,b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)); 
      setNotifications(my); 
    }); 
    
    const qPages = query(collection(db, 'artifacts', appId, 'public', 'data', 'pages'), orderBy('createdAt', 'desc')); 
    const unsubPages = onSnapshot(qPages, s => { 
      const allPages = s.docs.map(d => ({id: d.id, ...d.data()})); 
      const myPages = allPages.filter(p => p.createdBy === user.uid || (p.collaborators && p.collaborators.some(c => c.email === user.email)) || user.email === ADMIN_EMAIL ); 
      setPages(myPages); 
    }); 

    const qFolders = query(collection(db, 'artifacts', appId, 'public', 'data', 'folders'), orderBy('name'));
    const unsubFolders = onSnapshot(qFolders, s => {
       setCustomFolders(s.docs.map(d => ({id: d.id, ...d.data()})));
    });

    return () => { unsubNotify(); unsubPages(); unsubFolders(); }; 
  }, [user]);

  const createPage = async (type) => { 
    if(!newPageName.trim()) {
        setNameError(true); // Feedback visual se estiver vazio
        return;
    }
    const ref = await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'pages'), { title: newPageName, type, folder: newCategory || 'Geral', createdBy: user.uid, creatorName: user.displayName, creatorEmail: user.email, collaborators: [], createdAt: serverTimestamp() }); setActivePageId(ref.id); setIsNewOpen(false); setNewPageName(''); setNewCategory(''); setIsMobileMenuOpen(false); setNameError(false);
  };
  const deletePage = async () => { if (deleteConfirm) { await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'pages', deleteConfirm.id)); if (activePageId === deleteConfirm.id) setActivePageId(null); setDeleteConfirm(null); } };
  const activePage = useMemo(() => pages.find(p => p.id === activePageId), [pages, activePageId]);

  // --- FUNÇÕES DE PASTA COM MODAL (SEM PROMPT) ---
  const handleCreateFolder = () => {
    setInputModal({
        isOpen: true,
        title: 'Nova Pasta',
        defaultValue: '',
        onConfirm: async (name) => {
            if (!name) return;
            if (customFolders.some(f => f.name === name)) return;
            await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'folders'), { name, createdBy: user.uid, createdAt: serverTimestamp() });
        }
    });
  };

  const handleRenameFolder = (e, oldName) => {
    e.stopPropagation();
    setInputModal({
        isOpen: true,
        title: 'Renomear Pasta',
        defaultValue: oldName,
        onConfirm: async (newName) => {
            if (!newName || newName === oldName) return;
            const pagesInFolder = groupedPages[oldName] || [];
            await Promise.all(pagesInFolder.map(p => updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'pages', p.id), { folder: newName })));
            const folderDoc = customFolders.find(f => f.name === oldName);
            if (folderDoc) { await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'folders', folderDoc.id), { name: newName }); }
            setOpenFolders(prev => { const newState = { ...prev }; if (newState[oldName]) { newState[newName] = newState[oldName]; delete newState[oldName]; } return newState; });
        }
    });
  };

  const groupedPages = useMemo(() => {
    const groups = {};
    customFolders.forEach(f => { if (!groups[f.name]) groups[f.name] = []; });
    pages.forEach(p => { const folder = p.folder || 'Geral'; if (!groups[folder]) groups[folder] = []; groups[folder].push(p); });
    return groups;
  }, [pages, customFolders]);

  const toggleFolder = (folderName) => { setOpenFolders(prev => ({ ...prev, [folderName]: !prev[folderName] })); };
  const handleDragStart = (e, pageId) => { setDraggedPageId(pageId); e.dataTransfer.effectAllowed = 'move'; };
  const handleDragOver = (e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; };
  const handleDrop = async (e, targetFolder) => { e.preventDefault(); if (!draggedPageId) return; try { await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'pages', draggedPageId), { folder: targetFolder, updatedAt: serverTimestamp() }); } catch (error) { console.error("Error moving page:", error); } setDraggedPageId(null); };

  useEffect(() => { if (Object.keys(openFolders).length === 0 && Object.keys(groupedPages).length > 0) { const initialOpen = {}; Object.keys(groupedPages).forEach(key => initialOpen[key] = true); setOpenFolders(initialOpen); } }, [groupedPages]); 

  if (!user) return <LoginScreen />;

  return (
    <div className="flex h-screen overflow-hidden bg-white font-sans text-lumes-navy">
      {isMobileMenuOpen && <div className="fixed inset-0 bg-lumes-navy/30 z-40 md:hidden" onClick={() => setIsMobileMenuOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-surface-sidebar border-r border-surface-line flex flex-col transition-[transform,margin] duration-200 md:relative md:translate-x-0 ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'} ${isSidebarCollapsed ? 'md:-ml-64' : ''}`}>
        <div className="h-12 px-3 flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-7 h-7 rounded-md bg-lumes-navy text-white flex items-center justify-center flex-shrink-0"><HubLumesLogo className="w-4 h-auto"/></span>
            <span className="font-bold text-[14px] truncate">Hub Lumes</span>
          </div>
          <button onClick={() => { setIsMobileMenuOpen(false); setIsSidebarCollapsed(true); }} className="p-1.5 rounded-md text-surface-muted hover:bg-surface-hover hover:text-lumes-navy" aria-label="Recolher barra lateral"><PanelLeft size={16}/></button>
        </div>

        <div className="px-2 space-y-0.5">
          <label className="flex items-center gap-2 px-2 h-8 rounded-md text-surface-muted hover:bg-surface-hover focus-within:bg-white focus-within:ring-1 focus-within:ring-surface-line cursor-text">
            <Search size={15}/>
            <input value={sidebarQuery} onChange={e => setSidebarQuery(e.target.value)} placeholder="Buscar páginas" className="bg-transparent outline-none text-[13px] text-lumes-navy placeholder:text-surface-muted w-full" />
            {sidebarQuery && <button onClick={() => setSidebarQuery('')} aria-label="Limpar busca"><X size={13}/></button>}
          </label>
          <button onClick={() => setIsNotificationsOpen(!isNotificationsOpen)} className={`w-full flex items-center gap-2 px-2 h-8 rounded-md text-[13px] font-medium transition-colors ${isNotificationsOpen ? 'bg-[#00A3AD]/10 text-lumes-teal' : 'text-lumes-navy/80 hover:bg-surface-hover'}`}><Bell size={15} /> Notificações {notifications.length > 0 && <span className="ml-auto bg-lumes-teal text-white text-[10px] font-bold min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center">{notifications.length}</span>}</button>
        </div>

        <div className="flex-1 px-2 pt-4 overflow-y-auto custom-scrollbar">
          <div className="flex items-center justify-between mb-1 px-2 group/head">
            <div className="text-[12px] font-semibold text-surface-muted">Espaços</div>
            <div className="flex items-center gap-0.5">
              <button onClick={handleCreateFolder} className="p-1 rounded text-surface-muted hover:text-lumes-navy hover:bg-surface-hover" title="Nova pasta" aria-label="Nova pasta"><FolderPlus size={14}/></button>
              <button onClick={() => { setIsNewOpen(true); setNameError(false); }} className="p-1 rounded text-surface-muted hover:text-lumes-navy hover:bg-surface-hover" title="Novo espaço" aria-label="Novo espaço"><Plus size={14}/></button>
            </div>
          </div>
          {Object.keys(groupedPages).sort().map(folder => {
            const q = sidebarQuery.trim().toLowerCase();
            const folderPages = q ? groupedPages[folder].filter(p => (p.title || '').toLowerCase().includes(q)) : groupedPages[folder];
            if (q && folderPages.length === 0) return null;
            const isOpen = q ? true : openFolders[folder];
            return (
            <div key={folder} className="mb-0.5">
              <div className="flex items-center justify-between px-1 h-8 rounded-md hover:bg-surface-hover cursor-pointer text-lumes-navy/80 group" onClick={() => toggleFolder(folder)} onDragOver={handleDragOver} onDrop={(e) => handleDrop(e, folder)}>
                <div className="flex items-center gap-1.5 text-[13px] font-medium min-w-0">
                  <ChevronRight size={14} className={`text-surface-muted transition-transform duration-150 flex-shrink-0 ${isOpen ? 'rotate-90' : ''}`}/>
                  {isOpen ? <FolderOpen size={15} className="text-lumes-teal flex-shrink-0"/> : <Folder size={15} className="text-surface-muted flex-shrink-0"/>}
                  <span className="truncate">{folder}</span>
                </div>
                <button onClick={(e) => handleRenameFolder(e, folder)} className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-white text-surface-muted hover:text-lumes-navy" title="Renomear pasta" aria-label={`Renomear ${folder}`}><Edit2 size={12}/></button>
              </div>
              {isOpen && (
                <div className="ml-3 pl-2 border-l border-surface-line space-y-0.5 py-0.5">
                  {folderPages.map(p => { const active = activePageId === p.id; return (
                    <div key={p.id} draggable onDragStart={(e) => handleDragStart(e, p.id)} onClick={() => { setActivePageId(p.id); setIsMobileMenuOpen(false); }}
                      className={`px-2 h-8 rounded-md cursor-pointer flex items-center justify-between gap-2 group text-[13px] ${active ? 'bg-[#00A3AD]/10 text-lumes-navy font-semibold' : 'hover:bg-surface-hover text-lumes-navy/80'}`}>
                      <div className="flex items-center gap-2 min-w-0"><PageTypeIcon type={p.type} size={14} className={active ? 'text-lumes-teal flex-shrink-0' : 'text-surface-muted flex-shrink-0'}/> <span className="truncate">{p.title}</span></div>
                      {(p.createdBy === user.uid || user.email === ADMIN_EMAIL) && <button onClick={(e) => { e.stopPropagation(); setDeleteConfirm(p); }} className="opacity-0 group-hover:opacity-100 p-0.5 rounded text-surface-muted hover:text-red-500" aria-label={`Excluir ${p.title}`}><Trash2 size={12}/></button>}
                    </div>
                  ); })}
                  {folderPages.length === 0 && (<div className="text-[12px] text-surface-muted px-2 py-1">Arraste páginas para cá</div>)}
                </div>
              )}
            </div>
          ); })}
          {sidebarQuery && !pages.some(p => (p.title || '').toLowerCase().includes(sidebarQuery.trim().toLowerCase())) && <p className="px-2 py-2 text-[12px] text-surface-muted">Nenhuma página com “{sidebarQuery}”.</p>}
          <button onClick={() => { setIsNewOpen(true); setNameError(false); }} className="w-full px-2 h-8 text-[13px] text-surface-muted hover:text-lumes-navy flex items-center gap-2 mt-2 hover:bg-surface-hover rounded-md"><Plus size={14}/> Novo espaço</button>
        </div>

        <div className="p-2 border-t border-surface-line">
          <div className="flex items-center gap-2.5 px-2 py-1.5 rounded-md hover:bg-surface-hover">
            <div className="w-7 h-7 rounded-full bg-lumes-green text-white flex items-center justify-center text-[12px] font-bold flex-shrink-0">{user.displayName ? user.displayName[0].toUpperCase() : (user.email ? user.email[0].toUpperCase() : 'U')}</div>
            <div className="flex-1 min-w-0"><div className="text-[13px] font-semibold truncate">{user.displayName || 'Usuário'}</div><div className="text-[11px] text-surface-muted truncate">{user.email}</div></div>
            <button onClick={() => signOut(auth)} className="p-1 rounded text-surface-muted hover:text-red-500" aria-label="Sair" title="Sair"><LogOut size={15}/></button>
          </div>
        </div>
      </aside>
      <main className={`group flex-1 min-w-0 relative flex flex-col h-full bg-white ${isSidebarCollapsed ? 'collapsed' : ''}`}>
        <button onClick={() => { setIsMobileMenuOpen(true); setIsSidebarCollapsed(false); }} className={`${isSidebarCollapsed ? '' : 'md:hidden'} absolute top-2 left-3 z-30 p-1.5 rounded-md text-surface-muted hover:bg-surface-hover hover:text-lumes-navy`} aria-label="Abrir barra lateral"><Menu size={18} /></button>
        {activePage ? (<WorkspaceView page={activePage} user={user} />) : (
          <div className="h-full flex items-center justify-center p-8">
            <div className="max-w-sm text-center">
              <span className="inline-flex w-14 h-14 rounded-xl bg-lumes-navy text-white items-center justify-center mb-5"><HubLumesLogo className="w-7 h-auto"/></span>
              <h2 className="text-xl font-extrabold tracking-tight mb-2">Olá, {(user.displayName || 'tudo bem').split(' ')[0]}</h2>
              <p className="text-[14px] text-surface-muted mb-6">{pages.length ? 'Escolha um espaço na barra lateral ou crie um novo projeto, rotina ou documento.' : 'Crie seu primeiro espaço para organizar projetos, rotinas e documentos.'}</p>
              <Button icon={Plus} className="mx-auto" onClick={() => { setIsNewOpen(true); setNameError(false); }}>Criar espaço</Button>
            </div>
          </div>
        )}
      </main>
      
      {/* --- MODAL DE NOVO ESPAÇO --- */}
      <Modal isOpen={isNewOpen} onClose={() => setIsNewOpen(false)} title="Novo Espaço">
        <div className="p-6">
          <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Nome do Espaço</label>
          <div className="relative mb-4">
             <input className={`w-full border p-2 rounded outline-none ${nameError ? 'border-red-500 bg-red-50' : 'focus:border-[#00A3AD]'}`} placeholder="Ex: Planejamento 2024" value={newPageName} onChange={e=>{setNewPageName(e.target.value); if(e.target.value) setNameError(false);}} autoFocus />
             {nameError && <div className="text-red-500 text-[10px] mt-1 flex items-center gap-1"><AlertCircle size={10}/> O nome é obrigatório</div>}
          </div>
          <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Pasta / Categoria</label>
          <input className="w-full border p-2 rounded mb-6 outline-none focus:border-[#00A3AD]" placeholder="Ex: Trabalho, Pessoal, Estudos..." list="folders-list" value={newCategory} onChange={e=>setNewCategory(e.target.value)} />
          <datalist id="folders-list">{Object.keys(groupedPages).map(f => <option key={f} value={f} />)}</datalist>
          <div className="flex gap-4">
            <button onClick={() => createPage('client')} className="flex-1 p-4 border rounded-xl flex flex-col items-center gap-2 hover:border-[#46B594] hover:bg-[#46B594]/5 transition-all group"><div className="p-3 rounded-full bg-[#f2f2f2] group-hover:bg-white"><Layout size={24} className="text-[#46B594]"/></div><span className="font-bold text-sm">Projeto</span></button>
            <button onClick={() => createPage('routine')} className="flex-1 p-4 border rounded-xl flex flex-col items-center gap-2 hover:border-[#00A3AD] hover:bg-[#00A3AD]/5 transition-all group"><div className="p-3 rounded-full bg-[#f2f2f2] group-hover:bg-white"><Sun size={24} className="text-[#00A3AD]"/></div><span className="font-bold text-sm">Rotina</span></button>
            <button onClick={() => createPage('content')} className="flex-1 p-4 border rounded-xl flex flex-col items-center gap-2 hover:border-[#141E29] hover:bg-[#141E29]/5 transition-all group"><div className="p-3 rounded-full bg-[#f2f2f2] group-hover:bg-white"><FileText size={24} className="text-[#141E29]"/></div><span className="font-bold text-sm">Conteúdo</span></button>
          </div>
        </div>
      </Modal>

      {/* --- MODAL GENÉRICO PARA INPUT (PASTAS) --- */}
      <Modal isOpen={inputModal.isOpen} onClose={() => setInputModal({ ...inputModal, isOpen: false })} title={inputModal.title}>
         <div className="p-6">
            <input className="w-full border p-2 rounded mb-4 outline-none focus:border-[#00A3AD]" placeholder="Digite o nome..." defaultValue={inputModal.defaultValue} autoFocus onKeyDown={(e) => { if(e.key === 'Enter') { inputModal.onConfirm(e.target.value); setInputModal({ ...inputModal, isOpen: false }); } }} id="modal-input-field" />
            <div className="flex justify-end gap-2">
               <Button variant="secondary" onClick={() => setInputModal({ ...inputModal, isOpen: false })}>Cancelar</Button>
               <Button onClick={() => { const val = document.getElementById('modal-input-field').value; inputModal.onConfirm(val); setInputModal({ ...inputModal, isOpen: false }); }}>Confirmar</Button>
            </div>
         </div>
      </Modal>

      <Modal isOpen={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} title="Excluir Espaço"><div className="p-6"><p className="mb-4 text-gray-600">Tem certeza que deseja excluir <strong>{deleteConfirm?.title}</strong>? Essa ação não pode ser desfeita.</p><div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setDeleteConfirm(null)}>Cancelar</Button><Button variant="danger" onClick={deletePage}>Excluir</Button></div></div></Modal>
      {isNotificationsOpen && (<div className="fixed top-20 left-4 md:left-64 ml-2 w-80 bg-white shadow-pop rounded-xl border border-surface-line z-50 max-h-96 overflow-y-auto p-2 animate-in fade-in slide-in-from-top-5"><div className="flex justify-between items-center p-2 border-b border-gray-100 mb-2"><h3 className="font-bold text-sm text-[#141E29]">Notificações</h3><button onClick={() => setIsNotificationsOpen(false)}><X size={14} className="text-gray-400"/></button></div>{notifications.length === 0 && <p className="text-xs text-gray-400 text-center py-4">Nenhuma notificação.</p>}{notifications.map(n => (<div key={n.id} className="p-2 hover:bg-gray-50 rounded mb-1 border-b border-gray-50 last:border-0"><div className="font-bold text-xs text-[#00A3AD] mb-0.5">{n.title}</div><div className="text-xs text-gray-600 mb-1">{n.message}</div><div className="text-[10px] text-gray-300 text-right">{n.createdAt?.seconds ? new Date(n.createdAt.seconds * 1000).toLocaleDateString() : ''}</div></div>))}</div>)}
    </div>
  );
}