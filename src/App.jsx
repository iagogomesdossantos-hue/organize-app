import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { initializeApp } from 'firebase/app';
import { 
  getFirestore, collection, doc, setDoc, onSnapshot, 
  addDoc, deleteDoc, updateDoc, query, orderBy, serverTimestamp, where, getDocs, getDoc 
} from 'firebase/firestore';
import { 
  getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, onAuthStateChanged, signOut, updateProfile, signInWithCustomToken, signInAnonymously,
  GoogleAuthProvider, signInWithPopup, linkWithPopup
} from 'firebase/auth';

// ==============================================
// 0. ESTILOS GLOBAIS & FONTS (Clean Flat Minimalista)
// ==============================================

const GlobalStyles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');
    
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
      background-color: var(--bg-primary);
      color: var(--text-primary);
      -webkit-font-smoothing: antialiased;
      transition: background-color 200ms ease, color 200ms ease;
    }

    /* Scrollbar Moderno */
    .custom-scrollbar::-webkit-scrollbar {
      width: 6px;
      height: 6px;
    }
    .custom-scrollbar::-webkit-scrollbar-track {
      background: transparent;
    }
    .custom-scrollbar::-webkit-scrollbar-thumb {
      background: var(--scrollbar-thumb);
      border-radius: 99px;
    }
    .custom-scrollbar::-webkit-scrollbar-thumb:hover {
      background: var(--scrollbar-thumb-hover);
    }

    /* Utilitários Dark Premium */
    .clean-border {
      border: 1px solid var(--border-primary);
    }
    
    .clean-card {
      background: var(--bg-card);
      border: 1px solid var(--border-primary);
      border-radius: 8px;
      box-shadow: 0 4px 12px var(--shadow-primary);
      transition: all 150ms ease;
    }
    .clean-card:hover {
      border-color: rgba(70, 181, 148, 0.2);
      box-shadow: 0 8px 20px var(--shadow-primary-hover), 0 0 12px rgba(70, 181, 148, 0.05);
    }

    .clean-input {
      background: var(--bg-input);
      border: 1px solid var(--border-input);
      border-radius: 6px;
      color: var(--text-primary);
      transition: all 150ms ease;
    }
    .clean-input:focus {
      outline: none;
      border-color: #46B594;
      box-shadow: 0 0 0 2px rgba(70, 181, 148, 0.2);
    }
    .clean-input::placeholder {
      color: var(--text-muted);
    }

    /* Badges de Status Modernos (Theme Adapted pastel Glow) */
    .status-badge-ideas { background-color: var(--status-ideas-bg); color: var(--status-ideas-text); border: 1px solid var(--status-ideas-border); }
    .status-badge-backlog { background-color: var(--status-backlog-bg); color: var(--status-backlog-text); border: 1px solid var(--status-backlog-border); }
    .status-badge-production { background-color: var(--status-production-bg); color: var(--status-production-text); border: 1px solid var(--status-production-border); }
    .status-badge-review { background-color: var(--status-review-bg); color: var(--status-review-text); border: 1px solid var(--status-review-border); }
    .status-badge-approve_copy { background-color: var(--status-copy-bg); color: var(--status-copy-text); border: 1px solid var(--status-copy-border); }
    .status-badge-approve_art { background-color: var(--status-art-bg); color: var(--status-art-text); border: 1px solid var(--status-art-border); }
    .status-badge-approved { background-color: var(--status-approved-bg); color: var(--status-approved-text); border: 1px solid var(--status-approved-border); }
    .status-badge-posted { background-color: var(--status-approved-bg); color: var(--status-approved-text); border: 1px solid var(--status-approved-border); }

    /* Editor: empty block placeholder */
    [contenteditable]:empty:before {
      content: attr(data-placeholder);
      color: var(--text-muted);
      pointer-events: none;
    }

    /* Slash menu and toolbar animation */
    @keyframes fadeInScale {
      from { opacity: 0; transform: scale(0.95) translateY(-4px); }
      to { opacity: 1; transform: scale(1) translateY(0); }
    }

    /* Drag-over visual feedback */
    [draggable]:active {
      cursor: grabbing !important;
    }

  `}</style>
);

// ==============================================
// 0. ÍCONES (Refinados - Stroke 1.5px)
// ==============================================

const IconBase = ({ size = 20, className = "", children, ...props }) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    width={size} 
    height={size} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="1.5" 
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
const ChevronUp = (props) => <IconBase {...props}><polyline points="18 15 12 9 6 15"></polyline></IconBase>;
const GripVertical = (props) => (
  <IconBase {...props}>
    <circle cx="9" cy="12" r="1.2" fill="currentColor"></circle>
    <circle cx="9" cy="5" r="1.2" fill="currentColor"></circle>
    <circle cx="9" cy="19" r="1.2" fill="currentColor"></circle>
    <circle cx="15" cy="12" r="1.2" fill="currentColor"></circle>
    <circle cx="15" cy="5" r="1.2" fill="currentColor"></circle>
    <circle cx="15" cy="19" r="1.2" fill="currentColor"></circle>
  </IconBase>
);
const Sun = (props) => <IconBase {...props}><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></IconBase>;
const Moon = (props) => <IconBase {...props}><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></IconBase>;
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
const Eraser = (props) => <IconBase {...props}><path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"></path><path d="M22 21H7"></path><path d="m5 11 9 9"></path></IconBase>;
const FileQuestion = (props) => <IconBase {...props}><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"></path><polyline points="14 2 14 8 20 8"></polyline><circle cx="10" cy="13" r="2"></circle><path d="M10 15v1.5"></path></IconBase>;
const Copy = (props) => <IconBase {...props}><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></IconBase>;
const BarChart2 = (props) => <IconBase {...props}><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></IconBase>;
const Eye = (props) => <IconBase {...props}><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></IconBase>;
const CheckCircle2 = (props) => <IconBase {...props}><circle cx="12" cy="12" r="10"></circle><path d="m9 12 2 2 4-4"></path></IconBase>;
const Sparkles = (props) => <IconBase {...props}><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3z"></path></IconBase>;
const Layers = (props) => <IconBase {...props}><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></IconBase>;
const Download = (props) => <IconBase {...props}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></IconBase>;
const FileSpreadsheet = (props) => <IconBase {...props}><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="3" y1="9" x2="21" y2="9"></line><line x1="3" y1="15" x2="21" y2="15"></line><line x1="9" y1="9" x2="9" y2="21"></line><line x1="15" y1="9" x2="15" y2="21"></line></IconBase>;
const Clock = (props) => <IconBase {...props}><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></IconBase>;
const Building = (props) => (
  <IconBase {...props}>
    <rect x="4" y="2" width="16" height="20" rx="2" ry="2"></rect>
    <path d="M9 22v-4h6v4"></path>
    <path d="M8 6h.01"></path>
    <path d="M16 6h.01"></path>
    <path d="M8 10h.01"></path>
    <path d="M16 10h.01"></path>
    <path d="M8 14h.01"></path>
    <path d="M16 14h.01"></path>
  </IconBase>
);
const Briefcase = (props) => (
  <IconBase {...props}>
    <rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect>
    <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path>
  </IconBase>
);

const companyColors = [
  { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/30', accent: '#10B981', ring: 'rgba(16, 185, 129, 0.25)', label: 'Emerald' },
  { bg: 'bg-indigo-500/10',  text: 'text-indigo-400',  border: 'border-indigo-500/30',  accent: '#6366F1', ring: 'rgba(99, 102, 241, 0.25)', label: 'Indigo' },
  { bg: 'bg-amber-500/10',   text: 'text-amber-400',   border: 'border-amber-500/30',   accent: '#F59E0B', ring: 'rgba(245, 158, 11, 0.25)', label: 'Amber' },
  { bg: 'bg-cyan-500/10',    text: 'text-cyan-400',    border: 'border-cyan-500/30',    accent: '#06B6D4', ring: 'rgba(6, 182, 212, 0.25)', label: 'Cyan' },
  { bg: 'bg-rose-500/10',    text: 'text-rose-400',    border: 'border-rose-500/30',    accent: '#F43F5E', ring: 'rgba(244, 63, 94, 0.25)', label: 'Rose' },
  { bg: 'bg-purple-500/10',  text: 'text-purple-400',  border: 'border-purple-500/30',  accent: '#A855F7', ring: 'rgba(168, 85, 247, 0.25)', label: 'Purple' },
  { bg: 'bg-orange-500/10',  text: 'text-orange-400',  border: 'border-orange-500/30',  accent: '#FB923C', ring: 'rgba(251, 146, 60, 0.25)', label: 'Orange' },
  { bg: 'bg-teal-500/10',    text: 'text-teal-400',    border: 'border-teal-500/30',    accent: '#14B8A6', ring: 'rgba(20, 184, 166, 0.25)', label: 'Teal' },
  { bg: 'bg-blue-500/10',    text: 'text-blue-400',    border: 'border-blue-500/30',    accent: '#3B82F6', ring: 'rgba(59, 130, 246, 0.25)', label: 'Blue' },
];

const getCompanyTheme = (name) => {
  if (!name || typeof name !== 'string' || !name.trim()) {
    return { bg: 'bg-slate-500/10', text: 'text-slate-400', border: 'border-slate-500/20', accent: '#64748B', ring: 'rgba(100, 116, 139, 0.2)', label: 'Slate' };
  }
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return companyColors[Math.abs(hash) % companyColors.length];
};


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

const diasSemanaRotina = ['Backlog', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
const diasSemanaCalendario = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const meses = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

const tagColors = [
  'bg-rose-500/10 text-rose-400 border border-rose-500/20',
  'bg-orange-500/10 text-orange-400 border border-orange-500/20',
  'bg-amber-500/10 text-amber-400 border border-amber-500/20',
  'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
  'bg-teal-500/10 text-teal-400 border border-teal-500/20',
  'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20',
  'bg-sky-500/10 text-sky-400 border border-sky-500/20',
  'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20',
  'bg-violet-500/10 text-violet-400 border border-violet-500/20',
  'bg-purple-500/10 text-purple-400 border border-purple-500/20',
  'bg-fuchsia-500/10 text-fuchsia-400 border border-fuchsia-500/20',
  'bg-pink-500/10 text-pink-400 border border-pink-500/20'
];

const priorityConfig = {
  'urgent': { label: 'Urgente', bg: 'bg-rose-500/10', text: 'text-rose-400', border: 'border-rose-500/20' },
  'high':   { label: 'Alta',    bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/20' },
  'medium': { label: 'Média',   bg: 'bg-sky-500/10', text: 'text-sky-400', border: 'border-sky-500/20' },
  'low':    { label: 'Baixa',   bg: 'bg-slate-500/10', text: 'text-slate-400', border: 'border-slate-500/20' }
};

const priorityOrder = { 'urgent': 1, 'high': 2, 'medium': 3, 'low': 4 };

// Temas de cores para centralização estética
const statusTheme = {
  'ideas': '#EAB308',        // Amarelo
  'backlog': '#64748B',      // Cinza
  'production': '#3B82F6',   // Azul
  'review': '#6366F1',       // Indigo
  'approve_copy': '#F97316', // Laranja
  'approve_art': '#EC4899',  // Rosa
  'approved': '#14B8A6',     // Teal
  'posted': '#22C55E'        // Verde
};

const rangeColors = {
  'ideas': 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20',
  'backlog': 'bg-slate-500/10 text-slate-300 border border-slate-500/20',
  'production': 'bg-blue-500/10 text-blue-400 border border-blue-500/20',
  'review': 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20',
  'approve_copy': 'bg-orange-500/10 text-orange-400 border border-orange-500/20',
  'approve_art': 'bg-pink-500/10 text-pink-400 border border-pink-500/20',
  'approved': 'bg-teal-500/10 text-teal-400 border border-teal-500/20',
  'posted': 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
};

const statusLabels = {
  'ideas': 'Ideias',
  'backlog': 'Backlog',
  'production': 'Em Produção',
  'review': 'Revisão',
  'approve_copy': 'Copy',
  'approve_art': 'Arte',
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

const getInitial = (userVal) => {
  if (!userVal) return '?';
  if (typeof userVal === 'string' && userVal.trim().length > 0) return userVal.trim()[0].toUpperCase();
  if (typeof userVal === 'object' && userVal !== null) {
    if (userVal.name && typeof userVal.name === 'string' && userVal.name.trim().length > 0) return userVal.name.trim()[0].toUpperCase();
    if (userVal.email && typeof userVal.email === 'string' && userVal.email.trim().length > 0) return userVal.email.trim()[0].toUpperCase();
  }
  return '?';
};

const getSpaceMembers = (page, user) => {
  const list = [];

  if (user) {
    const uName = user.displayName || (user.email ? user.email.split('@')[0] : 'Eu');
    const uEmail = user.email || 'usuario';
    list.push({ name: uName, email: uEmail });
  }

  if (page?.creatorEmail || page?.creatorName) {
    const cName = page.creatorName || (page.creatorEmail ? page.creatorEmail.split('@')[0] : 'Criador');
    const cEmail = page.creatorEmail || '';
    list.push({ name: cName, email: cEmail });
  }

  if (page?.collaborators && Array.isArray(page.collaborators)) {
    page.collaborators.forEach(c => {
      if (typeof c === 'string') {
        list.push({ name: c, email: c });
      } else if (c && typeof c === 'object') {
        const name = c.name || (c.email ? c.email.split('@')[0] : 'Colaborador');
        list.push({ name, email: c.email || '' });
      }
    });
  }

  const unique = [];
  const seen = new Set();
  list.forEach(item => {
    const key = (item.email || item.name).toLowerCase();
    if (key && !seen.has(key)) {
      seen.add(key);
      unique.push(item);
    }
  });

  return unique;
};

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center h-full p-8 text-center bg-[var(--bg-primary)] text-[var(--text-primary)]">
          <div className="w-16 h-16 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20 flex items-center justify-center mb-4">
            <AlertCircle size={32} />
          </div>
          <h2 className="text-xl font-bold mb-2">Erro ao carregar este espaço</h2>
          <p className="text-sm text-[var(--text-secondary)] mb-6 max-w-md">
            {this.state.error?.message || "Ocorreu uma falha ao renderizar os componentes."}
          </p>
          <Button onClick={() => this.setState({ hasError: false, error: null })}>
            Tentar Novamente
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}

// --- HELPERS: IMAGENS, TAMANHO E EDITOR ---
// O Firestore aceita no máximo 1 MB por documento: imagens são reduzidas antes de salvar.
const FIRESTORE_SAFE_SIZE = 900000;
const estimateSize = (obj) => { try { return new Blob([JSON.stringify(obj)]).size; } catch { return 0; } };
const readImageFile = (file, maxSide = 1600, quality = 0.82) => new Promise((resolve, reject) => {
  if (!file) { reject(new Error('Sem arquivo')); return; }
  const reader = new FileReader();
  reader.onerror = () => reject(reader.error);
  reader.onload = () => {
    const src = reader.result;
    if (file.type === 'image/gif' || file.type === 'image/svg+xml') { resolve(src); return; }
    const img = new Image();
    img.onerror = () => resolve(src);
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const out = canvas.toDataURL('image/jpeg', quality);
      resolve(out.length < src.length ? out : src);
    };
    img.src = src;
  };
  reader.readAsDataURL(file);
});
// HTML do bloco editável que contém o nó (para salvar o bloco inteiro, não só um pedaço)
const editableHtmlOf = (node) => {
  const el = node?.nodeType === 1 ? node : node?.parentElement;
  const editable = el?.closest?.('[contenteditable="true"]');
  return editable ? editable.innerHTML : null;
};
const addCollaboratorToPage = async (page, name, email) => {
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) { window.alert('Digite um e-mail válido.'); return false; }
  if ((page.collaborators || []).some(c => (c.email || '').toLowerCase() === cleanEmail)) { window.alert('Essa pessoa já está no espaço.'); return false; }
  const updated = [...(page.collaborators || []), { name: (name || '').trim() || cleanEmail.split('@')[0], email: cleanEmail, role: 'editor' }];
  try { await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'pages', page.id), { collaborators: updated }); return true; }
  catch (e) { console.error('Erro ao convidar:', e); window.alert('Não foi possível convidar. Tente de novo.'); return false; }
};
const toLocalDateStr = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// --- GESTOR DE NOTIFICAÇÕES REAL-TIME ---
const sendNotification = async ({ toEmail, title, message, pageId = null, taskId = null, type = 'general', fromUser = null }) => {
  if (!toEmail) return;
  if (fromUser && fromUser.email === toEmail) return; // Não envia para si próprio
  try {
    await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'notifications'), {
      to: toEmail,
      title,
      message,
      pageId: pageId || null,
      taskId: taskId || null,
      type,
      read: false,
      fromName: fromUser?.displayName || fromUser?.email?.split('@')[0] || 'Usuário',
      fromEmail: fromUser?.email || '',
      createdAt: serverTimestamp()
    });
  } catch (e) {
    console.error("Erro ao enviar notificação no Firestore:", e);
  }
};

// --- RENDERIZADOR DE TEXTO FORMATADO COM HYPERLINKS DE MENÇÕES @ ---
const FormattedText = ({ text, className = "" }) => {
  if (!text || typeof text !== 'string') return <span className={className}>{safeString(text)}</span>;
  
  const regex = /(@[a-zA-Z0-9_.À-ÿ-]+|@\[[^\]]+\])/g;
  const parts = text.split(regex);
  if (parts.length === 1) return <span className={className}>{text}</span>;

  return (
    <span className={className}>
      {parts.map((part, index) => {
        if (part.match(regex)) {
          const cleanName = part.startsWith('@[') && part.endsWith(']') ? part.slice(2, -1) : part.slice(1);
          return (
            <span key={index} className="mention-link cursor-pointer" title={`Mencionado: @${cleanName}`}>
              <AtSign size={11} className="inline mr-0.5" />
              {cleanName}
            </span>
          );
        }
        return part;
      })}
    </span>
  );
};

// --- 3. COMPONENTES UI ATOMS (Clean Flat) ---

const HubLumesLogo = () => (
  <svg viewBox="0 0 68.61 49.02" fill="currentColor" className="w-8 h-auto" xmlns="http://www.w3.org/2000/svg">
    <g>
      <polygon points="9.76 0 0 0 0 49.02 49.11 49.02 49.11 39.22 9.76 39.22 9.76 0"/>
      <polygon points="58.85 0 58.85 48.98 68.61 49.02 68.61 0 58.85 0"/>
      <polygon points="49.02 29.46 49.02 29.41 49.02 0 39.22 0 39.22 19.56 29.41 19.56 29.41 0 19.61 0 19.61 29.41 19.61 29.46 49.02 29.46"/>
    </g>
  </svg>
);

const Button = ({ children, onClick, variant = 'primary', className = '', icon: Icon, disabled, loading }) => {
  const variants = {
    primary: "bg-[#00A3AD] text-white hover:bg-[#008C96] clean-border border-[#008C96]", 
    secondary: "bg-[var(--bg-button-secondary)] text-[var(--text-button-secondary)] hover:bg-[var(--bg-button-secondary-hover)] border border-[var(--border-primary)]", 
    ghost: "text-slate-400 hover:text-[#00A3AD] hover:bg-[var(--bg-hover)]",
    danger: "text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20",
    ai: "bg-gradient-to-r from-[#00A3AD] to-[#46B594] text-white border-0"
  };
  
  return (
    <button onClick={onClick} disabled={disabled || loading} className={`flex items-center justify-center px-4 py-2 rounded-lg text-sm font-semibold transition-all focus:outline-none disabled:opacity-50 active:scale-95 ${variants[variant]} ${className}`}>
      {loading ? <Loader2 size={18} className="animate-spin mr-2" /> : (Icon && <Icon size={18} className={children ? "mr-2" : ""} />)}
      {children}
    </button>
  );
};

const Modal = ({ isOpen, onClose, title, children, size = 'md', zIndex = 'z-50' }) => {
  if (!isOpen) return null;
  const sizeClasses = size === 'lg' ? 'max-w-4xl' : 'max-w-md';
  return (
    <div className={`fixed inset-0 bg-black/60 backdrop-blur-md ${zIndex} flex items-center justify-center p-4 animate-in fade-in duration-200 overflow-y-auto`}>
      <div className={`bg-[var(--bg-modal)] rounded-xl border border-[var(--border-primary)] shadow-2xl w-full ${sizeClasses} flex flex-col my-8 relative max-h-[90vh]`}>
        <div className="px-6 py-5 border-b border-[var(--border-primary)] flex justify-between items-center bg-[var(--bg-modal-header)] rounded-t-xl sticky top-0 z-20">
          <h3 className="font-semibold text-lg text-[var(--text-primary)] truncate pr-4">{title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-[var(--text-primary)] p-1 rounded hover:bg-[var(--bg-hover)] transition-colors"><X size={20} /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-0 bg-[var(--bg-modal)] custom-scrollbar relative rounded-b-xl">
          {children}
        </div>
      </div>
    </div>
  );
};

const PropertyRow = ({ icon: Icon, label, children }) => (
  <div className="flex items-center py-2 px-3 rounded-lg hover:bg-[var(--bg-hover)] transition-colors group border border-transparent hover:border-[var(--border-primary)]">
    <div className="w-36 flex items-center gap-3 text-sm font-medium text-[var(--text-secondary)] flex-shrink-0">
      <div className="p-1.5 rounded-md bg-[var(--bg-hover)] text-[var(--text-secondary)]"><Icon size={16} /></div>
      <span>{label}</span>
    </div>
    <div className="flex-1 min-w-0 text-sm text-[var(--text-primary)]">
      {children}
    </div>
  </div>
);

const MentionInput = ({ value = '', onChange, onEnter, placeholder, assignees = [], autoFocus, className, rows }) => {
  const [showMentions, setShowMentions] = useState(false);
  const [mentionQuery, setMentionQuery] = useState('');
  const inputRef = useRef(null);

  const checkMentionTrigger = (val, cursorPos) => {
    if (!val) {
      setShowMentions(false);
      return;
    }
    const textBeforeCursor = val.slice(0, cursorPos !== undefined ? cursorPos : val.length);
    const match = textBeforeCursor.match(/(?:^|\s)@([a-zA-Z0-9_.À-ÿ-]*)$/);
    if (match) {
      setMentionQuery(match[1].toLowerCase());
      setShowMentions(true);
    } else {
      setShowMentions(false);
    }
  };

  const handleChange = (e) => {
    const val = e.target.value;
    onChange(val);
    checkMentionTrigger(val, e.target.selectionStart);
  };

  const handleKeyUp = (e) => {
    checkMentionTrigger(e.target.value, e.target.selectionStart);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      setShowMentions(false);
    }
    if (onEnter && e.key === 'Enter' && !showMentions) {
      onEnter(e);
    }
  };

  const filteredAssignees = useMemo(() => {
    const list = Array.isArray(assignees) ? assignees : [];
    if (!mentionQuery) return list;
    return list.filter(u => {
      const name = (typeof u === 'string' ? u : (u.name || u.email || '')).toLowerCase();
      const email = (typeof u === 'object' && u.email ? u.email : '').toLowerCase();
      return name.includes(mentionQuery) || email.includes(mentionQuery);
    });
  }, [assignees, mentionQuery]);

  const insertMention = (userObj) => {
    const name = typeof userObj === 'string' ? userObj : (userObj.name || (userObj.email ? userObj.email.split('@')[0] : 'User'));
    const inputEl = inputRef.current;
    const cursorPos = inputEl && inputEl.selectionStart !== undefined ? inputEl.selectionStart : value.length;
    const textBeforeCursor = value.slice(0, cursorPos);
    const textAfterCursor = value.slice(cursorPos);
    const newTextBefore = textBeforeCursor.replace(/(?:^|\s)@([a-zA-Z0-9_.À-ÿ-]*)$/, (fullMatch) => {
      const isStart = fullMatch.startsWith('@');
      return (isStart ? '' : ' ') + `@${name} `;
    });
    const newValue = newTextBefore + textAfterCursor;
    onChange(newValue);
    setShowMentions(false);
    if (inputEl) {
      setTimeout(() => inputEl.focus(), 50);
    }
  };

  const adjustHeight = () => {
    const el = inputRef.current;
    if (el && el.tagName === 'TEXTAREA') {
      el.style.height = 'auto';
      el.style.height = `${el.scrollHeight}px`;
    }
  };

  useEffect(() => {
    adjustHeight();
  }, [value]);

  return (
    <div className="relative w-full">
      {rows ? (
        <textarea ref={inputRef} className={`clean-input w-full p-3 text-sm resize-none overflow-y-hidden ${className}`} placeholder={placeholder} rows={rows} value={value} onChange={handleChange} onKeyUp={handleKeyUp} onKeyDown={handleKeyDown} autoFocus={autoFocus} />
      ) : (
        <input ref={inputRef} className={`clean-input w-full p-3 text-sm ${className}`} placeholder={placeholder} value={value} onChange={handleChange} onKeyUp={handleKeyUp} onKeyDown={handleKeyDown} autoFocus={autoFocus} />
      )}
      {showMentions && (
        <div className="absolute top-full left-0 mt-1.5 w-72 bg-[var(--bg-card)] shadow-2xl rounded-xl overflow-hidden z-[9999] border border-[#00A3AD]/50 max-h-56 overflow-y-auto custom-scrollbar animate-in fade-in zoom-in duration-100">
           <div className="bg-[var(--bg-modal-header)] px-3 py-2 text-[10px] text-[#00A3AD] font-bold uppercase tracking-wider border-b border-[var(--border-primary)] flex items-center gap-1.5">
             <AtSign size={12} /> Mencionar Pessoa no Espaço
           </div>
           {filteredAssignees.length === 0 ? (
             <div className="p-3 text-xs text-gray-400 italic text-center">Nenhum membro disponível no espaço.</div>
           ) : (
             filteredAssignees.map((u, i) => {
               const uName = typeof u === 'string' ? u : (u.name || u.email);
               const uEmail = typeof u === 'object' ? u.email : '';
               return (
                 <button key={i} type="button" className="w-full text-left px-3.5 py-2.5 hover:bg-[#00A3AD]/10 text-xs text-[var(--text-primary)] flex items-center gap-2.5 transition-colors border-b border-[var(--border-primary)]/40 last:border-0 group" onClick={() => insertMention(u)}>
                   <div className="w-7 h-7 bg-gradient-to-br from-[#46B594] to-[#00A3AD] text-black rounded-full flex items-center justify-center text-[11px] font-bold shadow-sm flex-shrink-0">{getInitial(uName)}</div>
                   <div className="flex-1 truncate">
                     <div className="font-semibold truncate group-hover:text-[#00A3AD] transition-colors">{uName}</div>
                     {uEmail && <div className="text-[9px] text-gray-400 truncate">{uEmail}</div>}
                   </div>
                 </button>
               );
             })
           )}
        </div>
      )}
    </div>
  );
};

// --- 4. COMPONENTES DE CARTÃO & BLOCOS (Clean Flat) ---

const RoutineCard = ({ task, onClick, onDragStart, showCompanyBadge = true }) => {
  const pConfig = priorityConfig[task.priority] || priorityConfig.medium;
  const companyTheme = task.company ? getCompanyTheme(task.company) : null;
  return (
    <div 
      draggable 
      onDragStart={e => onDragStart(e, task.id)} 
      onClick={onClick} 
      className={`clean-card p-3 mb-2 cursor-grab active:cursor-grabbing group flex flex-col gap-2 hover:-translate-y-0.5 hover:shadow-sm transition-all border border-[var(--border-primary)] bg-[var(--bg-card)] ${task.isDone ? 'opacity-60 grayscale bg-[var(--bg-hover)]' : ''}`}
    >
      <div className="flex items-start gap-2.5">
        <div className={`w-4.5 h-4.5 rounded border flex items-center justify-center transition-colors flex-shrink-0 mt-0.5 ${task.isDone ? 'bg-[#46B594] border-[#46B594] text-[#0B0D0F]' : 'border-[var(--border-input)] group-hover:border-[#46B594]'}`}>
          {task.isDone && <CheckSquare size={11} />}
        </div>
        <div className="flex-1 min-w-0">
          <div className={`text-xs font-semibold leading-snug truncate ${task.isDone ? 'text-[var(--text-secondary)] line-through' : 'text-[var(--text-primary)]'}`}>{task.title}</div>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-1.5 pl-6">
        {showCompanyBadge && task.company && (
          <span className={`text-[9px] px-1.5 py-0.5 rounded font-semibold flex items-center gap-1 border ${companyTheme.bg} ${companyTheme.text} ${companyTheme.border}`}>
            <Building size={9} />
            <span className="truncate max-w-[110px]">{task.company}</span>
          </span>
        )}
        {task.priority && <span className={`text-[9px] px-1.5 py-0.5 rounded font-medium border ${pConfig.bg} ${pConfig.text} ${pConfig.border}`}>{pConfig.label}</span>}
        {task.assignees?.map((name, i) => {
            const assigneeName = typeof name === 'string' ? name : (name.name || 'User');
            return <span key={i} className={`text-[9px] px-1.5 py-0.5 rounded font-medium ${getTagColor(assigneeName)}`}>{assigneeName}</span>
        })}
      </div>
    </div>
  );
};

const TaskCard = ({ task, onClick, onDragStart }) => {
  const type = contentTypes[task.contentType] || contentTypes.default;
  const Icon = type.icon || Layout; 
  const textPreview = safeString(task.script) || safeString(task.caption);
  const hasImage = Array.isArray(task.script) && task.script.some(b => b.type === 'image');
  
  const statusColorClass = {
     'ideas': 'status-badge-ideas', 'backlog': 'status-badge-backlog', 'production': 'status-badge-production',
     'review': 'status-badge-review', 'approve_copy': 'status-badge-approve_copy', 'approve_art': 'status-badge-approve_art',
     'approved': 'status-approved', 'posted': 'status-approved'
   }[task.status] || '';

  if (task.desc !== undefined) { 
    return (
      <div draggable onDragStart={e => onDragStart(e, task.id)} onClick={onClick} className={`clean-card p-3.5 cursor-grab group flex items-center gap-3 ${task.isDone ? 'opacity-60 bg-[var(--bg-hover)]' : ''}`}>
        <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${task.isDone ? 'bg-[#46B594] border-[#46B594] text-[#0B0D0F]' : 'border-[var(--border-input)]'}`}>{task.isDone && <Check size={10} />}</div>
        <div className="flex-1 min-w-0"><div className={`text-sm font-medium truncate ${task.isDone ? 'text-[var(--text-secondary)] line-through' : 'text-[var(--text-primary)]'}`}>{task.title}</div></div>
      </div>
    );
  }

  return (
    <div 
      draggable 
      onDragStart={e => onDragStart(e, task.id)} 
      onClick={onClick} 
      className={`clean-card p-3.5 cursor-grab active:cursor-grabbing group min-h-[110px] flex flex-col justify-between hover:-translate-y-0.5 hover:shadow-sm border border-[var(--border-primary)] bg-[var(--bg-card)]`}
    >
      <div className="flex justify-between items-center mb-2.5">
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded flex items-center gap-1 bg-[var(--bg-button-secondary)] text-[var(--text-secondary)] border border-[var(--border-primary)]"><Icon size={11}/> {type.label}</span>
        {task.date && <span className="text-[10px] text-[var(--text-secondary)] font-medium flex items-center gap-1"><Calendar size={11}/> {formatDate(task.date)}</span>}
      </div>
      <div className="text-sm font-semibold text-[var(--text-primary)] leading-snug mb-3 line-clamp-3">
         {task.icon && <span className="mr-1.5 text-base">{task.icon}</span>}{safeString(task.title)}
      </div>
      <div className="flex justify-between items-center pt-2.5 border-t border-[var(--border-primary)] mt-auto">
        <div className="flex items-center gap-1.5">
            {task.assignee ? <div className="w-5 h-5 rounded-full bg-gradient-to-br from-[#46B594] to-[#00A3AD] text-[#0B0D0F] text-[9px] flex items-center justify-center font-bold" title={typeof task.assignee === 'string' ? task.assignee : (task.assignee?.name || 'User')}>{getInitial(task.assignee)}</div> : <div className="w-5 h-5 rounded-full border border-dashed border-[var(--border-input)] flex items-center justify-center text-[var(--text-secondary)]"><User size={10}/></div>}
            <span className={`text-[9px] font-semibold px-1.5 py-0.5 rounded ${statusColorClass}`}>{statusLabels[task.status] || task.status}</span>
        </div>
        <div className="flex gap-1.5 text-[var(--text-secondary)]">{hasImage && <ImageIcon size={12} className="text-[#00A3AD]"/>}{textPreview && <FileText size={12}/>}</div>
      </div>
    </div>
  );
};

// --- 5. BLOCOS DO EDITOR ---

const NotionBlock = ({ block, onUpdate, onDelete, assignees = [] }) => {
  const [localContent, setLocalContent] = useState(block.content);
  const onUpdateRef = useRef(onUpdate);
  const blockRef = useRef(block);

  useEffect(() => {
    onUpdateRef.current = onUpdate;
    blockRef.current = block;
  }, [onUpdate, block]);

  useEffect(() => {
    if (block.content !== localContent) {
      setLocalContent(block.content);
    }
  }, [block.content]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (localContent !== blockRef.current.content) {
        onUpdateRef.current({ ...blockRef.current, content: localContent });
      }
    }, 800);
    return () => clearTimeout(timer);
  }, [localContent]);

  return (
    <div className="group flex items-start gap-2 mb-2 hover:bg-white/5 p-1 rounded -ml-1 transition-colors relative">
      <div className="mt-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
        <button onClick={onDelete} className="text-gray-400 hover:text-red-400"><Trash2 size={14}/></button>
      </div>
      {block.type === 'list' && <div className="mt-2 w-1.5 h-1.5 rounded-full bg-[#46B594] flex-shrink-0" />}
      {block.type === 'h1' && <div className="w-1 bg-[#46B594] self-stretch rounded-full flex-shrink-0 mr-2" />}
      <div className="flex-1 min-w-0">
        <MentionInput 
          value={localContent || ''} 
          onChange={(val) => setLocalContent(val)} 
          placeholder={block.type === 'h1' ? 'Título...' : 'Escreva algo... (@ para mencionar)'} 
          className={`w-full bg-transparent outline-none border-0 text-slate-100 placeholder-white/20 ${block.type === 'h1' ? 'text-xl font-semibold' : 'text-sm leading-relaxed'}`} 
          rows={1} 
          assignees={assignees}
        />
      </div>
    </div>
  );
};

const FormBlockCard = ({ block, updateBlock, removeBlock, pageId }) => {
  const [forms, setForms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!pageId) {
      setLoading(false);
      return;
    }
    const q = query(collection(db, 'artifacts', appId, 'public', 'data', 'pages', pageId, 'forms'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setForms(docs);
      setLoading(false);
    }, (err) => {
      console.warn("Erro ao buscar formulários para o bloco:", err);
      setLoading(false);
    });
    return () => unsub();
  }, [pageId]);

  const selectedForm = forms.find(f => f.id === block.formId);

  const copyLink = (formId) => {
    const link = `${window.location.origin}${window.location.pathname}?formId=${formId}&pageId=${pageId}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const openForm = (formId) => {
    const link = `${window.location.origin}${window.location.pathname}?formId=${formId}&pageId=${pageId}`;
    window.open(link, '_blank');
  };

  if (!block.formId || !selectedForm) {
    return (
      <div className="p-4 rounded-xl border border-dashed border-[var(--border-primary)] bg-[var(--bg-card)]/80 space-y-3 my-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
            <FileQuestion size={16} className="text-[#00A3AD]" />
            <span>Bloco de Formulário / Briefing</span>
          </div>
          <button onClick={removeBlock} className="text-gray-400 hover:text-rose-400 p-1 rounded transition-colors" title="Remover Bloco">
            <Trash2 size={14} />
          </button>
        </div>
        
        {loading ? (
          <div className="text-xs text-gray-400 py-1 flex items-center gap-2">
            <Loader2 size={13} className="animate-spin text-[#00A3AD]" /> Carregando formulários...
          </div>
        ) : forms.length === 0 ? (
          <div className="text-xs text-gray-400 py-1 space-y-1">
            <p>Nenhum formulário cadastrado nesta página ainda.</p>
            <p className="text-[11px] text-[var(--text-secondary)]">Acesse a aba <strong>Formulários</strong> no topo para criar briefings ou formulários.</p>
          </div>
        ) : (
          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold text-gray-400 uppercase">Selecione o formulário para exibir:</label>
            <select
              value={block.formId || ''}
              onChange={(e) => updateBlock({ formId: e.target.value })}
              className="w-full clean-input p-2.5 text-xs font-semibold"
            >
              <option value="">-- Selecione um Formulário --</option>
              {forms.map(f => (
                <option key={f.id} value={f.id}>
                  {f.emoji || '📋'} {f.title} ({f.questions?.length || 0} pergunta(s))
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="p-5 rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-card)] shadow-sm hover:border-[#00A3AD]/40 transition-all space-y-3 my-2 group/card">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="text-2xl p-2.5 bg-[var(--bg-primary)] rounded-xl border border-[var(--border-primary)] shadow-sm">
            {selectedForm.emoji || '📋'}
          </span>
          <div>
            <h4 className="font-bold text-sm text-[var(--text-primary)] group-hover/card:text-[#00A3AD] transition-colors">{selectedForm.title}</h4>
            <div className="flex items-center gap-2 mt-1">
              <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${selectedForm.status === 'active' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border-amber-500/20'}`}>
                {selectedForm.status === 'active' ? '🟢 Ativo' : '🟡 Rascunho'}
              </span>
              <span className="text-[11px] font-medium text-gray-400 flex items-center gap-1">
                <FileQuestion size={12} className="text-[#00A3AD]" /> {selectedForm.questions?.length || 0} Pergunta(s)
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button 
            onClick={() => updateBlock({ formId: '' })} 
            className="text-xs text-gray-400 hover:text-[var(--text-primary)] p-1.5 rounded hover:bg-[var(--bg-hover)] transition-colors"
            title="Trocar formulário selecionado"
          >
            <Edit2 size={13} />
          </button>
          <button 
            onClick={removeBlock} 
            className="text-xs text-gray-400 hover:text-rose-400 p-1.5 rounded hover:bg-[var(--bg-hover)] transition-colors"
            title="Remover este bloco"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      {selectedForm.description && (
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed font-medium">
          {selectedForm.description}
        </p>
      )}

      <div className="pt-2 border-t border-[var(--border-primary)]/60 flex items-center gap-2">
        <button
          onClick={() => openForm(selectedForm.id)}
          className="flex-1 py-2 px-3 rounded-lg text-xs font-semibold bg-[#00A3AD]/10 text-[#00A3AD] hover:bg-[#00A3AD] hover:text-white border border-[#00A3AD]/20 transition-all flex items-center justify-center gap-1.5"
        >
          <Eye size={13} /> Preencher Formulário
        </button>
        <button
          onClick={() => copyLink(selectedForm.id)}
          className="py-2 px-3 rounded-lg text-xs font-semibold bg-[var(--bg-hover)] text-[var(--text-primary)] hover:border-[#00A3AD] border border-[var(--border-primary)] transition-all flex items-center gap-1.5"
          title="Copiar Link para Compartilhar"
        >
          {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
          <span>{copied ? 'Link Copiado!' : 'Copiar Link'}</span>
        </button>
      </div>
    </div>
  );
};

const EditableBlock = React.forwardRef(({ block, updateBlock, addBlock, removeBlock, index, onSelectText, onDragStart, onDragOver, onDragEnd, onDrop, isDragOver, dragOverPosition, totalBlocks, onNavigate, onMergeWithPrevious, onSplitBlock, focusOnMount, isDragging, isAnyDragging, pageId, onMoveBlock }, ref) => {
  const contentRef = useRef(null);
  const [showSuggestionMenu, setShowSuggestionMenu] = useState(null);
  const [showSlashMenu, setShowSlashMenu] = useState(false);
  const [slashFilter, setSlashFilter] = useState('');
  const [slashMenuIndex, setSlashMenuIndex] = useState(0);
  const slashMenuRef = useRef(null);
  const blockContainerRef = useRef(null);

  // Expose focus method via ref
  React.useImperativeHandle(ref, () => ({
    focus: (position = 'end') => {
      const el = contentRef.current;
      if (!el) return;
      el.focus();
      try {
        const range = document.createRange();
        const sel = window.getSelection();
        if (position === 'end') {
          range.selectNodeContents(el);
          range.collapse(false);
        } else if (position === 'start') {
          range.selectNodeContents(el);
          range.collapse(true);
        }
        sel.removeAllRanges();
        sel.addRange(range);
      } catch (e) { /* empty element */ }
    },
    getElement: () => contentRef.current,
  }));

  // Sync content from props only when not focused
  useEffect(() => {
    if (contentRef.current && document.activeElement !== contentRef.current) {
      if (contentRef.current.innerHTML !== (block.content || '')) {
        contentRef.current.innerHTML = block.content || '';
      }
    }
  }, [block.content, block.isOpen]);

  // Auto-focus on mount if requested
  useEffect(() => {
    if (focusOnMount && contentRef.current) {
      setTimeout(() => {
        contentRef.current.focus();
        try {
          const range = document.createRange();
          const sel = window.getSelection();
          range.selectNodeContents(contentRef.current);
          range.collapse(false);
          sel.removeAllRanges();
          sel.addRange(range);
        } catch (e) { /* empty */ }
      }, 20);
    }
  }, [focusOnMount]);

  // Slash menu items
  const slashMenuItems = useMemo(() => {
    const items = [
      { type: 'text', label: 'Texto', desc: 'Parágrafo simples', icon: '📝' },
      { type: 'h1', label: 'Título 1', desc: 'Título grande', icon: '𝗛₁' },
      { type: 'h2', label: 'Título 2', desc: 'Título médio', icon: '𝗛₂' },
      { type: 'h3', label: 'Título 3', desc: 'Título pequeno', icon: '𝗛₃' },
      { type: 'list', label: 'Lista', desc: 'Lista com marcadores', icon: '•' },
      { type: 'checklist', label: 'Checklist', desc: 'Lista de tarefas', icon: '☑' },
      { type: 'toggle', label: 'Sanfona', desc: 'Bloco colapsável', icon: '▸' },
      { type: 'divider', label: 'Divisor', desc: 'Linha horizontal', icon: '─' },
      { type: 'callout', label: 'Callout', desc: 'Destaque colorido', icon: '💡' },
      { type: 'embed', label: 'Link/Embed', desc: 'Incorporar URL', icon: '🔗' },
      { type: 'image', label: 'Imagem', desc: 'Upload de imagem', icon: '🖼' },
      { type: 'form', label: 'Formulário', desc: 'Embutir briefing ou formulário', icon: '📋' },
    ];
    if (!slashFilter) return items;
    return items.filter(item => 
      item.label.toLowerCase().includes(slashFilter) || 
      item.desc.toLowerCase().includes(slashFilter) ||
      item.type.toLowerCase().includes(slashFilter)
    );
  }, [slashFilter]);

  // Close slash menu on click outside
  useEffect(() => {
    if (!showSlashMenu) return;
    const handler = (e) => {
      if (slashMenuRef.current && !slashMenuRef.current.contains(e.target)) {
        setShowSlashMenu(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [showSlashMenu]);

  // Scroll active slash menu item into view
  useEffect(() => {
    if (showSlashMenu && slashMenuRef.current) {
      const active = slashMenuRef.current.querySelector('[data-active="true"]');
      if (active) active.scrollIntoView({ block: 'nearest' });
    }
  }, [slashMenuIndex, showSlashMenu]);

  const handleInput = (e) => {
    const html = e.currentTarget.innerHTML;
    const text = e.currentTarget.textContent;
    updateBlock(index, 'content', html);

    // Check for slash command trigger
    if (text === '/') {
      setShowSlashMenu(true);
      setSlashFilter('');
      setSlashMenuIndex(0);
    } else if (showSlashMenu) {
      const match = text.match(/\/([^\s]*)$/);
      if (match) {
        setSlashFilter(match[1].toLowerCase());
        setSlashMenuIndex(0);
      } else {
        setShowSlashMenu(false);
      }
    }
  };

  const selectSlashItem = (item) => {
    // Clear the "/" text first
    if (contentRef.current) {
      contentRef.current.innerHTML = '';
      updateBlock(index, 'content', '');
    }
    setShowSlashMenu(false);
    
    if (item.type === 'image') {
      // Trigger file input
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = (e) => {
        const f = e.target.files[0];
        if (f) {
          readImageFile(f).then(src => updateBlock(index, { type: 'image', content: src })).catch(err => console.error('Erro ao ler imagem:', err));
        }
      };
      input.click();
    } else if (item.type === 'divider') {
      updateBlock(index, { type: 'divider', content: '' });
      addBlock('text', '', index + 1);
    } else if (item.type === 'callout') {
      updateBlock(index, { type: 'callout', content: '', calloutEmoji: '💡' });
    } else if (item.type === 'checklist') {
      updateBlock(index, { type: 'checklist', content: '', checked: false });
    } else {
      updateBlock(index, { type: item.type, content: '', isOpen: item.type === 'toggle' ? true : undefined });
    }
  };

  const handleMouseUp = () => {
    const selection = window.getSelection();
    if (!selection.isCollapsed && contentRef.current && contentRef.current.contains(selection.anchorNode)) {
      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      onSelectText(rect, selection, index);
    }
  };

  // Helper: get cursor offset from start
  const getCursorOffset = () => {
    const sel = window.getSelection();
    if (!sel.rangeCount || !contentRef.current) return -1;
    const range = sel.getRangeAt(0);
    const preRange = range.cloneRange();
    preRange.selectNodeContents(contentRef.current);
    preRange.setEnd(range.startContainer, range.startOffset);
    return preRange.toString().length;
  };

  // Helper: check if cursor is at end
  const isCursorAtEnd = () => {
    const sel = window.getSelection();
    if (!sel.rangeCount || !contentRef.current) return false;
    const range = sel.getRangeAt(0);
    const preRange = range.cloneRange();
    preRange.selectNodeContents(contentRef.current);
    preRange.setEnd(range.endContainer, range.endOffset);
    return preRange.toString().length >= (contentRef.current.textContent || '').length;
  };

  const handleKeyDown = (e) => {
    // Slash menu navigation
    if (showSlashMenu) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSlashMenuIndex(prev => Math.min(prev + 1, slashMenuItems.length - 1));
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSlashMenuIndex(prev => Math.max(prev - 1, 0));
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        if (slashMenuItems[slashMenuIndex]) {
          selectSlashItem(slashMenuItems[slashMenuIndex]);
        }
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setShowSlashMenu(false);
        return;
      }
    }

    // Inline formatting shortcuts
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey) {
      if (e.key === 'b') {
        e.preventDefault();
        document.execCommand('bold');
        updateBlock(index, 'content', contentRef.current.innerHTML);
        return;
      }
      if (e.key === 'i') {
        e.preventDefault();
        document.execCommand('italic');
        updateBlock(index, 'content', contentRef.current.innerHTML);
        return;
      }
      if (e.key === 'u') {
        e.preventDefault();
        document.execCommand('underline');
        updateBlock(index, 'content', contentRef.current.innerHTML);
        return;
      }
    }
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'S') {
      e.preventDefault();
      document.execCommand('strikethrough');
      updateBlock(index, 'content', contentRef.current.innerHTML);
      return;
    }

    // Enter: split block
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      
      const sel = window.getSelection();
      if (!sel.rangeCount) {
        addBlock('text', '', index + 1);
        return;
      }
      
      // Get HTML after cursor
      const range = sel.getRangeAt(0);
      const afterRange = range.cloneRange();
      afterRange.selectNodeContents(contentRef.current);
      afterRange.setStart(range.endContainer, range.endOffset);
      
      const fragment = afterRange.cloneContents();
      const tempDiv = document.createElement('div');
      tempDiv.appendChild(fragment);
      const afterHtml = tempDiv.innerHTML;
      
      // Truncate current block to before cursor
      afterRange.deleteContents();
      const currentHtml = contentRef.current.innerHTML;
      updateBlock(index, 'content', currentHtml);
      
      // Create new block with remaining content, preserving type for lists/checklists
      const newType = (block.type === 'list' || block.type === 'checklist') ? block.type : 'text';
      if (onSplitBlock) {
        onSplitBlock(index, afterHtml, newType);
      } else {
        addBlock(newType, afterHtml, index + 1);
      }
    }

    // Backspace at start: merge with previous block
    if (e.key === 'Backspace') {
      const offset = getCursorOffset();
      if (offset === 0 && index > 0) {
        e.preventDefault();
        if (onMergeWithPrevious) {
          onMergeWithPrevious(index);
        }
      }
    }

    // ArrowUp at start: navigate to previous block
    if (e.key === 'ArrowUp') {
      const offset = getCursorOffset();
      if (offset === 0 && index > 0) {
        e.preventDefault();
        if (onNavigate) onNavigate(index - 1, 'end');
      }
    }

    // ArrowDown at end: navigate to next block
    if (e.key === 'ArrowDown') {
      if (isCursorAtEnd() && index < totalBlocks - 1) {
        e.preventDefault();
        if (onNavigate) onNavigate(index + 1, 'start');
      }
    }

    // Tab: indent (for lists)
    if (e.key === 'Tab') {
      e.preventDefault();
      document.execCommand('insertText', false, '    ');
      updateBlock(index, 'content', contentRef.current.innerHTML);
    }
  };

  const handlePaste = (e) => {
    // Check for images first
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        e.preventDefault();
        const file = items[i].getAsFile();
        readImageFile(file).then(src => addBlock('image', src, index + 1)).catch(err => console.error('Erro ao colar imagem:', err));
        return;
      }
    }

    // Check for URL paste -> create embed
    const text = e.clipboardData.getData('text/plain');
    if (text && !contentRef.current.textContent) {
      try {
        new URL(text);
        // It's a valid URL, create embed block
        e.preventDefault();
        updateBlock(index, { type: 'embed', content: text, url: text });
        return;
      } catch { /* not a URL, continue normally */ }
    }

    // Smart multiline paste
    const plainText = e.clipboardData.getData('text/plain');
    if (plainText && plainText.includes('\n')) {
      e.preventDefault();
      const lines = plainText.split('\n').filter(l => l.trim());
      if (lines.length > 1) {
        // Insert first line into current block
        document.execCommand('insertText', false, lines[0]);
        updateBlock(index, 'content', contentRef.current.innerHTML);
        // Create new blocks for remaining lines
        lines.slice(1).forEach((line, i) => {
          addBlock('text', line, index + 1 + i);
        });
        return;
      }
      // Single line paste
      document.execCommand('insertText', false, plainText);
      updateBlock(index, 'content', contentRef.current.innerHTML);
      return;
    }
  };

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

  // Drag handle element with quick move buttons & grip
  const DragHandle = () => (
    <div className="absolute left-0 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 flex items-center gap-0.5 z-30 transition-opacity select-none bg-[var(--bg-card)]/90 backdrop-blur-sm p-0.5 rounded-lg border border-[var(--border-primary)] shadow-sm">
      <div className="flex flex-col -space-y-1">
        <button 
          type="button"
          disabled={index === 0}
          onClick={(e) => { e.stopPropagation(); onMoveBlock && onMoveBlock(index, index - 1); }}
          className="p-0.5 text-gray-400 hover:text-[#00A3AD] disabled:opacity-20 hover:bg-[var(--bg-hover)] rounded transition-colors"
          title="Mover para cima (Subir)"
        >
          <ChevronUp size={10} />
        </button>
        <button 
          type="button"
          disabled={index === totalBlocks - 1}
          onClick={(e) => { e.stopPropagation(); onMoveBlock && onMoveBlock(index, index + 1); }}
          className="p-0.5 text-gray-400 hover:text-[#00A3AD] disabled:opacity-20 hover:bg-[var(--bg-hover)] rounded transition-colors"
          title="Mover para baixo (Descer)"
        >
          <ChevronDown size={10} />
        </button>
      </div>

      <div
        draggable
        onDragStart={(e) => {
          e.stopPropagation();
          e.dataTransfer.setData('text/plain', String(index));
          e.dataTransfer.effectAllowed = 'move';
          onDragStart && onDragStart(e, index);
        }}
        onDragEnd={(e) => {
          e.stopPropagation();
          onDragEnd && onDragEnd(e);
        }}
        className="w-5 h-6 flex items-center justify-center text-gray-400 hover:text-[#00A3AD] cursor-grab active:cursor-grabbing hover:bg-[var(--bg-hover)] rounded transition-all"
        title="Arrastar para reordenar"
      >
        <GripVertical size={13} />
      </div>
    </div>
  );

  // Drop indicator line
  const DropIndicator = ({ position }) => (
    <div 
      className={`absolute left-0 right-0 h-[3px] bg-[#00A3AD] rounded-full z-30 pointer-events-none transition-all duration-150 shadow-[0_0_10px_rgba(0,163,173,0.85)] ${isDragOver ? 'opacity-100' : 'opacity-0'}`}
      style={{ [position === 'top' ? 'top' : 'bottom']: '-3px' }}
    >
      <div className="absolute left-0 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-[#00A3AD] -ml-1 shadow-[0_0_8px_rgba(0,163,173,1)]" />
    </div>
  );

  // === RENDER DIVIDER ===
  if (block.type === 'divider') {
    return (
      <div 
        ref={blockContainerRef}
        className={`group relative pl-8 my-4 ${isDragging ? 'opacity-30' : ''} ${isAnyDragging ? 'block-dragging-active' : ''}`}
        onDragOver={(e) => { e.preventDefault(); onDragOver && onDragOver(e, index); }}
        onDrop={(e) => { e.preventDefault(); onDrop && onDrop(e, index); }}
      >
        <DragHandle />
        {isDragOver && dragOverPosition === 'top' && <DropIndicator position="top" />}
        <div className="flex items-center gap-3">
          <hr className="flex-1 border-[var(--border-primary)]" />
          <button 
            onClick={() => removeBlock(index)} 
            className="opacity-0 group-hover:opacity-100 text-[var(--text-secondary)] hover:text-red-400 p-1 rounded transition-all"
          >
            <Trash2 size={14} />
          </button>
        </div>
        {isDragOver && dragOverPosition === 'bottom' && <DropIndicator position="bottom" />}
      </div>
    );
  }

  // === RENDER CALLOUT ===
  if (block.type === 'callout') {
    return (
      <div 
        ref={blockContainerRef}
        className={`group relative pl-8 my-3 ${isDragging ? 'opacity-30' : ''} ${isAnyDragging ? 'block-dragging-active' : ''}`}
        onDragOver={(e) => { e.preventDefault(); onDragOver && onDragOver(e, index); }}
        onDrop={(e) => { e.preventDefault(); onDrop && onDrop(e, index); }}
      >
        <DragHandle />
        {isDragOver && dragOverPosition === 'top' && <DropIndicator position="top" />}
        <div className="flex items-start gap-3 p-4 rounded-lg bg-[#00A3AD]/5 border border-[#00A3AD]/15">
          <button
            className="text-xl flex-shrink-0 mt-0.5 hover:scale-125 transition-transform cursor-pointer"
            onClick={() => {
              const emojis = ['💡', '⚠️', '📌', '✅', '🔥', '📝', '💬', '🎯', '❗', '🚀'];
              const currentIdx = emojis.indexOf(block.calloutEmoji || '💡');
              const nextEmoji = emojis[(currentIdx + 1) % emojis.length];
              updateBlock(index, { calloutEmoji: nextEmoji });
            }}
            title="Clique para trocar o ícone"
          >
            {block.calloutEmoji || '💡'}
          </button>
          <div
            ref={contentRef}
            contentEditable
            suppressContentEditableWarning
            className="flex-1 outline-none min-h-[24px] text-sm text-[var(--text-primary)] leading-relaxed empty:before:content-['Digite_aqui...'] empty:before:text-[var(--text-muted)]"
            onInput={handleInput}
            onKeyDown={handleKeyDown}
            onMouseUp={handleMouseUp}
            onPaste={handlePaste}
            onClick={handleClick}
          />
          <button onClick={() => removeBlock(index)} className="opacity-0 group-hover:opacity-100 text-[var(--text-secondary)] hover:text-red-400 p-1 rounded transition-all flex-shrink-0">
            <Trash2 size={14} />
          </button>
        </div>
        {isDragOver && dragOverPosition === 'bottom' && <DropIndicator position="bottom" />}
      </div>
    );
  }

  // === RENDER CHECKLIST ===
  if (block.type === 'checklist') {
    return (
      <div 
        ref={blockContainerRef}
        className={`group flex items-start gap-2 relative pl-8 my-0.5 ${isDragging ? 'opacity-30' : ''} ${isAnyDragging ? 'block-dragging-active' : ''}`}
        onDragOver={(e) => { e.preventDefault(); onDragOver && onDragOver(e, index); }}
        onDrop={(e) => { e.preventDefault(); onDrop && onDrop(e, index); }}
      >
        <DragHandle />
        {isDragOver && dragOverPosition === 'top' && <DropIndicator position="top" />}
        <button
          className={`mt-1 w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 transition-all duration-200 ${
            block.checked 
              ? 'bg-[#00A3AD] border-[#00A3AD] text-white' 
              : 'border-[var(--border-input)] hover:border-[#00A3AD]'
          }`}
          onClick={() => updateBlock(index, { checked: !block.checked })}
        >
          {block.checked && <Check size={10} />}
        </button>
        <div
          ref={contentRef}
          contentEditable
          suppressContentEditableWarning
          className={`flex-1 outline-none min-h-[24px] text-sm leading-relaxed cursor-text empty:before:content-['Tarefa...'] empty:before:text-[var(--text-muted)] transition-all ${
            block.checked ? 'text-[var(--text-secondary)] line-through opacity-60' : 'text-[var(--text-primary)]'
          }`}
          onInput={handleInput}
          onKeyDown={handleKeyDown}
          onMouseUp={handleMouseUp}
          onPaste={handlePaste}
          onClick={handleClick}
        />
        {isDragOver && dragOverPosition === 'bottom' && <DropIndicator position="bottom" />}
      </div>
    );
  }

  // === RENDER TOGGLE ===
  if (block.type === 'toggle') {
    return (
      <div 
        ref={blockContainerRef}
        className={`my-3 clean-card overflow-hidden group group/toggle transition-all relative ${isDragging ? 'opacity-30' : ''}`}
        onDragOver={(e) => { e.preventDefault(); onDragOver && onDragOver(e, index); }}
        onDrop={(e) => { e.preventDefault(); onDrop && onDrop(e, index); }}
      >
        {isDragOver && dragOverPosition === 'top' && <DropIndicator position="top" />}
        <div className="flex items-center px-4 py-3 bg-[var(--bg-hover)] cursor-pointer select-none" onClick={() => updateBlock(index, { isOpen: !block.isOpen })}>
          <div 
            draggable
            onDragStart={(e) => { e.stopPropagation(); onDragStart && onDragStart(e, index); }}
            className="mr-2 opacity-0 group-hover/toggle:opacity-100 text-[var(--text-secondary)] cursor-grab active:cursor-grabbing hover:text-[var(--text-primary)] p-0.5 rounded transition-all"
            onClick={(e) => e.stopPropagation()}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" stroke="none">
              <circle cx="9" cy="6" r="1.5" /><circle cx="9" cy="12" r="1.5" /><circle cx="9" cy="18" r="1.5" />
              <circle cx="15" cy="6" r="1.5" /><circle cx="15" cy="12" r="1.5" /><circle cx="15" cy="18" r="1.5" />
            </svg>
          </div>
          <div className={`mr-2 transform transition-transform duration-200 ${block.isOpen ? 'rotate-90' : ''}`}>
            <ChevronRight size={18} className="text-[var(--text-secondary)]" />
          </div>
          <input
            className="bg-transparent outline-none flex-1 font-semibold text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)]"
            placeholder="Título da seção..."
            value={block.summary || ''}
            onChange={(e) => updateBlock(index, { summary: e.target.value })}
            onClick={(e) => e.stopPropagation()}
          />
          <button onClick={(e) => { e.stopPropagation(); removeBlock(index); }} className="text-[var(--text-secondary)] hover:text-red-400 opacity-0 group-hover/toggle:opacity-100 transition-opacity ml-2"><Trash2 size={16}/></button>
        </div>
        {block.isOpen && (
          <div className="p-5 border-t border-[var(--border-primary)] bg-[var(--bg-modal)] relative">
            {showSuggestionMenu && (
              <div className="absolute z-50 bg-[var(--bg-card)] shadow-2xl border border-[var(--border-primary)] rounded-lg p-2 flex gap-2 animate-in fade-in zoom-in duration-150 items-center"
                style={{ top: showSuggestionMenu.target.offsetTop + 30, left: showSuggestionMenu.target.offsetLeft }}>
                <span className="text-[10px] font-semibold text-[var(--text-secondary)] uppercase mr-1">{showSuggestionMenu.type === 'DEL' ? 'Excluir?' : 'Inserir?'}</span>
                <button onClick={() => applySuggestion('accept')} className="p-1.5 bg-green-500/10 text-green-400 rounded hover:bg-green-500/20 transition-colors" title="Aceitar (OK)"><Check size={14}/></button>
                <button onClick={() => applySuggestion('reject')} className="p-1.5 bg-red-500/10 text-red-400 rounded hover:bg-red-500/20 transition-colors" title="Rejeitar (Cancelar)"><X size={14}/></button>
              </div>
            )}
            <div
              ref={contentRef}
              contentEditable
              suppressContentEditableWarning
              className="outline-none min-h-[60px] text-[var(--text-primary)] leading-relaxed empty:before:content-['Digite_o_conteúdo_aqui...'] empty:before:text-[var(--text-muted)]"
              onInput={handleInput}
              onKeyDown={handleKeyDown}
              onMouseUp={handleMouseUp}
              onPaste={handlePaste}
              onClick={handleClick}
            />
          </div>
        )}
        {isDragOver && dragOverPosition === 'bottom' && <DropIndicator position="bottom" />}
      </div>
    );
  }

  // === RENDER IMAGE ===
  if (block.type === 'image') {
    return (
      <div 
        ref={blockContainerRef}
        className={`group relative my-6 pl-8 ${isDragging ? 'opacity-30' : ''} ${isAnyDragging ? 'block-dragging-active' : ''}`}
        onDragOver={(e) => { e.preventDefault(); onDragOver && onDragOver(e, index); }}
        onDrop={(e) => { e.preventDefault(); onDrop && onDrop(e, index); }}
      >
        <DragHandle />
        {isDragOver && dragOverPosition === 'top' && <DropIndicator position="top" />}
        <img src={block.content} draggable="false" alt="Content" className="rounded-lg max-h-[500px] w-auto border border-[var(--border-primary)]" />
        <button onClick={() => removeBlock(index)} className="absolute top-4 right-4 bg-[var(--bg-card)]/90 p-2 rounded-full shadow border border-[var(--border-primary)] text-[var(--text-secondary)] opacity-0 group-hover:opacity-100 hover:text-red-400 transition-all"><Trash2 size={18}/></button>
        {isDragOver && dragOverPosition === 'bottom' && <DropIndicator position="bottom" />}
      </div>
    );
  }

  // === RENDER EMBED ===
  if (block.type === 'embed') {
    let embedUrl = null;
    let isInstagram = block.url && block.url.includes('instagram.com');
    if (isInstagram) { try { const urlObj = new URL(block.url); if (urlObj.pathname.includes('/p/') || urlObj.pathname.includes('/reel/') || urlObj.pathname.includes('/tv/')) { let path = urlObj.pathname; if (!path.endsWith('/')) path += '/'; embedUrl = `${urlObj.origin}${path}embed`; } } catch (e) { console.error("Erro ao processar URL do Instagram", e); } }
    return (
      <div 
        ref={blockContainerRef}
        className={`my-6 relative group pl-8 ${isDragging ? 'opacity-30' : ''} ${isAnyDragging ? 'block-dragging-active' : ''}`}
        onDragOver={(e) => { e.preventDefault(); onDragOver && onDragOver(e, index); }}
        onDrop={(e) => { e.preventDefault(); onDrop && onDrop(e, index); }}
      >
        <DragHandle />
        {isDragOver && dragOverPosition === 'top' && <DropIndicator position="top" />}
        <div className="p-4 clean-card rounded-lg bg-[var(--bg-card)]">
          {!block.url ? (
            <input autoFocus className="w-full bg-transparent outline-none text-sm p-2 text-[var(--text-primary)] placeholder-[var(--text-muted)]" placeholder="Cole o link aqui e aperte Enter..." onKeyDown={(e) => { if(e.key === 'Enter') { e.preventDefault(); updateBlock(index, { url: e.target.value, content: e.target.value }); } if(e.key === 'Backspace' && !e.target.value) removeBlock(index); }} />
          ) : (
            <div className="relative group/embed">
              {embedUrl ? ( <iframe src={embedUrl} className="w-full h-[500px] rounded-lg border border-[var(--border-primary)] bg-[var(--bg-modal)]" frameBorder="0" scrolling="no" allowFullScreen title="Instagram Embed" ></iframe> ) : ( <a href={block.url} draggable="false" target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 p-4 bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-lg hover:border-[#00A3AD]/20 transition-all group-hover/embed:shadow-lg text-[var(--text-secondary)]"> <div className="p-3 bg-[#00A3AD]/10 rounded-full text-[#00A3AD]"> {isInstagram ? <ImageIcon size={24}/> : <ExternalLink size={24}/>} </div> <div className="flex-1 min-w-0"> <div className="font-semibold text-sm text-[var(--text-primary)] truncate">{block.url}</div> <div className="text-xs text-[var(--text-secondary)]"> {isInstagram ? "Clique para abrir no Instagram (Link externo)" : "Clique para abrir link externo"} </div> </div> </a> )}
              <button onClick={() => removeBlock(index)} className="absolute -top-3 -right-3 bg-[var(--bg-card)] p-1.5 rounded-full shadow border border-[var(--border-primary)] text-red-400 opacity-0 group-hover/embed:opacity-100 transition-opacity"> <X size={16}/> </button>
            </div>
          )}
        </div>
        {isDragOver && dragOverPosition === 'bottom' && <DropIndicator position="bottom" />}
      </div>
    );
  }

  // === RENDER FORM BLOCK ===
  if (block.type === 'form') {
    return (
      <div 
        ref={blockContainerRef}
        className={`group relative pl-8 my-3 ${isDragging ? 'opacity-30' : ''} ${isAnyDragging ? 'block-dragging-active' : ''}`}
        onDragOver={(e) => { e.preventDefault(); onDragOver && onDragOver(e, index); }}
        onDrop={(e) => { e.preventDefault(); onDrop && onDrop(e, index); }}
      >
        <DragHandle />
        {isDragOver && dragOverPosition === 'top' && <DropIndicator position="top" />}
        <FormBlockCard 
          block={block} 
          updateBlock={(updates) => updateBlock(index, updates)} 
          removeBlock={() => removeBlock(index)}
          pageId={pageId}
        />
        {isDragOver && dragOverPosition === 'bottom' && <DropIndicator position="bottom" />}
      </div>
    );
  }

  // === RENDER TEXT/H1/H2/H3/LIST ===
  const Tag = block.type === 'h1' ? 'h1' : block.type === 'h2' ? 'h2' : block.type === 'h3' ? 'h3' : 'div';
  const typeClasses = {
    'h1': 'text-3xl font-semibold text-[var(--text-primary)] mb-4 mt-6 tracking-tight',
    'h2': 'text-2xl font-semibold text-[var(--text-primary)] mb-3 mt-5 tracking-tight',
    'h3': 'text-lg font-semibold text-[var(--text-primary)] mb-2 mt-4',
    'list': 'text-base text-[var(--text-primary)] leading-relaxed mb-1',
    'text': 'text-base text-[var(--text-primary)] leading-relaxed mb-1',
  }[block.type] || 'text-base text-[var(--text-primary)] leading-relaxed mb-1';

  const placeholders = {
    'h1': 'Título 1',
    'h2': 'Título 2',
    'h3': 'Título 3',
    'list': 'Item da lista',
    'text': "Digite '/' para comandos...",
  };

  return (
    <div 
      ref={blockContainerRef}
      className={`group flex items-start gap-1 relative pl-8 my-0.5 ${isDragging ? 'opacity-30' : ''} ${isAnyDragging ? 'block-dragging-active' : ''}`}
      onDragOver={(e) => { e.preventDefault(); onDragOver && onDragOver(e, index); }}
      onDrop={(e) => { e.preventDefault(); onDrop && onDrop(e, index); }}
    >
      <DragHandle />
      {isDragOver && dragOverPosition === 'top' && <DropIndicator position="top" />}
      
      {block.type === 'list' && <div className="mt-2.5 w-1.5 h-1.5 rounded-full bg-[#00A3AD] flex-shrink-0 mr-2" />}
      
      <Tag
        ref={contentRef}
        contentEditable
        suppressContentEditableWarning
        className={`flex-1 outline-none min-h-[24px] cursor-text ${typeClasses}`}
        data-placeholder={placeholders[block.type] || "Digite '/' para comandos..."}
        style={{ '--tw-empty-content': `'${placeholders[block.type] || "Digite '/' para comandos..."}'` }}
        onInput={handleInput}
        onKeyDown={handleKeyDown}
        onMouseUp={handleMouseUp}
        onPaste={handlePaste}
        onClick={handleClick}
      />

      {/* Slash Menu */}
      {showSlashMenu && (
        <div 
          ref={slashMenuRef}
          className="absolute left-8 top-full mt-1 w-72 bg-[var(--bg-card)] shadow-2xl rounded-xl overflow-hidden z-[9999] border border-[var(--border-primary)] max-h-80 overflow-y-auto custom-scrollbar"
          style={{ animation: 'fadeInScale 150ms ease-out' }}
        >
          <div className="bg-[var(--bg-modal-header)] px-3 py-2 text-[10px] text-[#00A3AD] font-bold uppercase tracking-wider border-b border-[var(--border-primary)] flex items-center gap-1.5 sticky top-0">
            <Type size={12} /> Tipo de bloco
          </div>
          {slashMenuItems.length === 0 ? (
            <div className="p-3 text-xs text-[var(--text-secondary)] italic text-center">Nenhum resultado</div>
          ) : (
            slashMenuItems.map((item, i) => (
              <button
                key={item.type}
                data-active={i === slashMenuIndex}
                className={`w-full text-left px-3.5 py-2.5 flex items-center gap-3 transition-colors text-sm border-b border-[var(--border-primary)]/30 last:border-0 ${
                  i === slashMenuIndex ? 'bg-[#00A3AD]/10 text-[#00A3AD]' : 'text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                }`}
                onClick={() => selectSlashItem(item)}
                onMouseEnter={() => setSlashMenuIndex(i)}
              >
                <span className="w-8 h-8 rounded-lg bg-[var(--bg-hover)] border border-[var(--border-primary)] flex items-center justify-center text-base flex-shrink-0">{item.icon}</span>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm">{item.label}</div>
                  <div className="text-[11px] text-[var(--text-secondary)]">{item.desc}</div>
                </div>
              </button>
            ))
          )}
        </div>
      )}

      {/* Suggestion accept/reject popover */}
      {showSuggestionMenu && (
        <div className="absolute z-50 bg-[var(--bg-card)] shadow-2xl border border-[var(--border-primary)] rounded-lg p-2 flex gap-2 items-center"
          style={{ top: showSuggestionMenu.target.offsetTop + 30, left: showSuggestionMenu.target.offsetLeft }}>
          <span className="text-[10px] font-semibold text-[var(--text-secondary)] uppercase mr-1">{showSuggestionMenu.type === 'DEL' ? 'Excluir?' : 'Inserir?'}</span>
          <button onClick={() => applySuggestion('accept')} className="p-1.5 bg-green-500/10 text-green-400 rounded hover:bg-green-500/20 transition-colors" title="Aceitar (OK)"><Check size={14}/></button>
          <button onClick={() => applySuggestion('reject')} className="p-1.5 bg-red-500/10 text-red-400 rounded hover:bg-red-500/20 transition-colors" title="Rejeitar (Cancelar)"><X size={14}/></button>
        </div>
      )}
      
      {isDragOver && dragOverPosition === 'bottom' && <DropIndicator position="bottom" />}
    </div>
  );
});

// --- 6. EDITOR E COMENTÁRIOS ---

const NotionEditor = ({ blocks, onChange, onAddComment, assignees = [], pageId }) => {
  const [toolbarPosition, setToolbarPosition] = useState(null);
  const [currentSelection, setCurrentSelection] = useState(null);
  const [isMentionMenuOpen, setIsMentionMenuOpen] = useState(false);
  const [dragState, setDragState] = useState({ isDragging: false, dragIndex: -1, overIndex: -1, position: 'bottom' });
  const [focusRequest, setFocusRequest] = useState(null); // { index, position }
  const editorRef = useRef(null);
  const blockRefs = useRef([]);

  // Ensure blockRefs array matches blocks length
  useEffect(() => {
    blockRefs.current = blockRefs.current.slice(0, blocks.length);
    while (blockRefs.current.length < blocks.length) {
      blockRefs.current.push(null);
    }
  }, [blocks.length]);

  // Handle focus requests
  useEffect(() => {
    if (focusRequest !== null) {
      const { index, position } = focusRequest;
      setTimeout(() => {
        const blockRef = blockRefs.current[index];
        if (blockRef && blockRef.focus) {
          blockRef.focus(position || 'end');
        }
        setFocusRequest(null);
      }, 30);
    }
  }, [focusRequest, blocks]);

  useEffect(() => { const handleClickOutside = (event) => { if (editorRef.current && !editorRef.current.contains(event.target)) { setToolbarPosition(null); } }; document.addEventListener('mousedown', handleClickOutside); return () => document.removeEventListener('mousedown', handleClickOutside); }, []);

  const updateBlock = useCallback((index, fieldOrObj, value) => {
    const newBlocks = [...blocks];
    if (typeof fieldOrObj === 'object') {
      newBlocks[index] = { ...newBlocks[index], ...fieldOrObj };
    } else {
      newBlocks[index] = { ...newBlocks[index], [fieldOrObj]: value };
    }
    onChange(newBlocks);
  }, [blocks, onChange]);

  const addBlock = useCallback((type, content = '', insertIndex = blocks.length) => {
    const newBlocks = [...blocks];
    const newBlock = { id: crypto.randomUUID(), type, content, isOpen: type === 'toggle' ? true : undefined };
    if (type === 'checklist') newBlock.checked = false;
    if (type === 'callout') newBlock.calloutEmoji = '💡';
    newBlocks.splice(insertIndex, 0, newBlock);
    onChange(newBlocks);
    // Focus the new block
    setFocusRequest({ index: insertIndex, position: 'start' });
  }, [blocks, onChange]);

  const removeBlock = useCallback((index) => {
    if (blocks.length <= 1) return; // Keep at least one block
    const newBlocks = blocks.filter((_, i) => i !== index);
    onChange(newBlocks);
    // Focus previous block
    if (index > 0) {
      setFocusRequest({ index: index - 1, position: 'end' });
    }
  }, [blocks, onChange]);

  const handleSplitBlock = useCallback((index, afterHtml, newType = 'text') => {
    const newBlocks = [...blocks];
    const newBlock = { id: crypto.randomUUID(), type: newType, content: afterHtml, isOpen: true };
    if (newType === 'checklist') newBlock.checked = false;
    newBlocks.splice(index + 1, 0, newBlock);
    onChange(newBlocks);
    setFocusRequest({ index: index + 1, position: 'start' });
  }, [blocks, onChange]);

  const handleMergeWithPrevious = useCallback((index) => {
    if (index <= 0) return;
    const newBlocks = [...blocks];
    const prevContent = newBlocks[index - 1].content || '';
    const currentContent = newBlocks[index].content || '';
    
    // For special block types like divider, just remove
    if (blocks[index].type === 'divider' || blocks[index].type === 'image' || blocks[index].type === 'form') {
      newBlocks.splice(index, 1);
      onChange(newBlocks);
      setFocusRequest({ index: index - 1, position: 'end' });
      return;
    }
    
    const mergedContent = prevContent + currentContent;
    newBlocks[index - 1] = { ...newBlocks[index - 1], content: mergedContent };
    newBlocks.splice(index, 1);
    onChange(newBlocks);
    
    // Focus at the merge point (end of previous content)
    setTimeout(() => {
      const blockRef = blockRefs.current[index - 1];
      if (blockRef && blockRef.getElement) {
        const el = blockRef.getElement();
        if (el) {
          el.focus();
          try {
            const range = document.createRange();
            const sel = window.getSelection();
            const textLen = (new DOMParser().parseFromString(prevContent || '<br>', 'text/html').body.textContent || '').length;
            let currentLen = 0;
            const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
            let node = walker.nextNode();
            while (node) {
              if (currentLen + node.length >= textLen) {
                range.setStart(node, textLen - currentLen);
                range.collapse(true);
                sel.removeAllRanges();
                sel.addRange(range);
                break;
              }
              currentLen += node.length;
              node = walker.nextNode();
            }
          } catch(e) {
            blockRef.focus('end');
          }
        }
      }
    }, 50);
  }, [blocks, onChange]);

  const handleNavigate = useCallback((targetIndex, position) => {
    setFocusRequest({ index: targetIndex, position });
  }, []);

  const moveBlock = useCallback((fromIndex, toIndex) => {
    if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return;
    const newBlocks = [...blocks];
    const [moved] = newBlocks.splice(fromIndex, 1);
    if (!moved) return;
    newBlocks.splice(toIndex, 0, moved);
    onChange(newBlocks);
  }, [blocks, onChange]);

  const draggedIndexRef = useRef(null);

  // Drag handlers
  const handleBlockDragStart = useCallback((e, index) => {
    draggedIndexRef.current = index;
    setDragState({ isDragging: true, dragIndex: index, overIndex: -1, position: 'bottom' });
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(index));
  }, []);

  const handleBlockDragOver = useCallback((e, index) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (draggedIndexRef.current === index) return;
    
    const rect = e.currentTarget.getBoundingClientRect();
    const midY = rect.top + (rect.height / 2);
    const position = e.clientY < midY ? 'top' : 'bottom';
    
    setDragState(prev => {
      if (prev.overIndex === index && prev.position === position) return prev;
      return { isDragging: true, dragIndex: draggedIndexRef.current ?? prev.dragIndex, overIndex: index, position };
    });
  }, []);

  const handleBlockDrop = useCallback((e, dropIndex) => {
    e.preventDefault();
    e.stopPropagation();
    
    let fromIndex = draggedIndexRef.current;
    if (fromIndex === null || fromIndex === undefined || fromIndex === -1) {
      const raw = e.dataTransfer.getData('text/plain');
      fromIndex = raw !== '' ? parseInt(raw, 10) : -1;
    }
    
    draggedIndexRef.current = null;
    
    if (fromIndex === -1 || isNaN(fromIndex) || fromIndex === dropIndex) {
      setDragState({ isDragging: false, dragIndex: -1, overIndex: -1, position: 'bottom' });
      return;
    }
    
    let targetIndex = dropIndex;
    if (dragState.position === 'bottom') targetIndex = dropIndex + 1;
    if (targetIndex > fromIndex) targetIndex--;
    
    moveBlock(fromIndex, Math.max(0, Math.min(blocks.length - 1, targetIndex)));
    setDragState({ isDragging: false, dragIndex: -1, overIndex: -1, position: 'bottom' });
  }, [dragState.position, moveBlock, blocks.length]);

  const handleDragEnd = useCallback(() => {
    draggedIndexRef.current = null;
    setDragState({ isDragging: false, dragIndex: -1, overIndex: -1, position: 'bottom' });
  }, []);

  // Add dragend listener globally to clean up if dropped outside
  useEffect(() => {
    const handler = () => {
      draggedIndexRef.current = null;
      setDragState({ isDragging: false, dragIndex: -1, overIndex: -1, position: 'bottom' });
    };
    document.addEventListener('dragend', handler);
    return () => document.removeEventListener('dragend', handler);
  }, []);

  const handleTextSelect = (rect, selection, blockIndex) => { if (!selection.toString().trim()) { setToolbarPosition(null); return; } setToolbarPosition({ top: rect.top - 50, left: rect.left + (rect.width / 2) - 40 }); setCurrentSelection({ selection, blockIndex, text: selection.toString(), range: selection.rangeCount ? selection.getRangeAt(0).cloneRange() : null }); };
  const restoreSelection = () => { const sel = window.getSelection(); if (currentSelection?.range) { sel.removeAllRanges(); sel.addRange(currentSelection.range); } return sel; };
  
  const executeHighlight = () => {
    if (!currentSelection) return;
    const sel = restoreSelection();
    if (!sel.rangeCount) return;
    const range = sel.getRangeAt(0);
    const text = range.toString();
    if (!text.trim()) { setToolbarPosition(null); return; }
    const commentId = crypto.randomUUID();
    const mark = document.createElement('mark');
    mark.setAttribute('data-comment-id', commentId);
    mark.className = 'bg-yellow-200 cursor-pointer hover:bg-yellow-300 transition-colors rounded px-0.5';
    try { mark.appendChild(range.extractContents()); range.insertNode(mark); } catch (err) { console.error('Erro ao destacar:', err); return; }
    const html = editableHtmlOf(mark);
    if (html !== null) updateBlock(currentSelection.blockIndex, 'content', html);
    setToolbarPosition(null);
    if (onAddComment) onAddComment(commentId, text);
    window.getSelection().removeAllRanges();
  };
  
  const insertMention = (u) => {
    if (!currentSelection) return;
    const name = u.name || (u.email || '').split('@')[0];
    const sel = restoreSelection();
    if (sel.rangeCount > 0) {
      const range = sel.getRangeAt(0);
      range.collapse(false);
      const span = document.createElement('span');
      span.className = 'text-[#00A3AD] font-semibold';
      span.textContent = `@${name}`;
      const space = document.createTextNode('\u00a0');
      range.insertNode(space);
      range.insertNode(span);
      const html = editableHtmlOf(span);
      if (html !== null) updateBlock(currentSelection.blockIndex, 'content', html);
    }
    setIsMentionMenuOpen(false); setToolbarPosition(null); window.getSelection().removeAllRanges();
  };
  
  const handleEditorDrop = (e) => { 
    if (dragState.isDragging && (draggedIndexRef.current !== null || dragState.dragIndex !== -1)) {
      e.preventDefault();
      const idx = draggedIndexRef.current ?? dragState.dragIndex;
      if (idx !== -1 && idx !== null) {
        moveBlock(idx, blocks.length - 1);
      }
      draggedIndexRef.current = null;
      setDragState({ isDragging: false, dragIndex: -1, overIndex: -1, position: 'bottom' });
      return;
    }
    e.preventDefault(); 
    const file = e.dataTransfer.files[0]; 
    if (file && file.type.startsWith('image/')) { 
      readImageFile(file).then(src => addBlock('image', src)).catch(err => console.error('Erro ao soltar imagem:', err)); 
    } 
  };

  const suggestDeletion = () => {
    if(!currentSelection) return;
    const sel = restoreSelection();
    if (!sel.rangeCount) return;
    const range = sel.getRangeAt(0);
    const content = range.toString();
    if (content.length > 0) {
      const span = document.createElement('del');
      span.className = "bg-red-100 text-red-600 text-decoration-line-through cursor-pointer suggestion-del mx-0.5 px-0.5 rounded hover:bg-red-200 transition-colors";
      span.title = "Sugestão de Exclusão";
      span.textContent = content;
      range.deleteContents();
      range.insertNode(span);
      const html = editableHtmlOf(span);
      if (html !== null) updateBlock(currentSelection.blockIndex, 'content', html);
    }
    setToolbarPosition(null);
  };

  // Format buttons for toolbar
  const applyFormat = (command) => {
    document.execCommand(command);
    if (currentSelection) {
      updateBlock(currentSelection.blockIndex, 'content', blockRefs.current[currentSelection.blockIndex]?.getElement()?.innerHTML || '');
    }
  };

  return (
    <div ref={editorRef} className="min-h-[300px] pb-32 relative" onDragOver={e => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; }} onDrop={handleEditorDrop}>
      {/* Floating formatting toolbar */}
      {toolbarPosition && (
        <div onMouseDown={e => e.preventDefault()} className="fixed z-[100] bg-[var(--bg-modal)] text-[var(--text-primary)] border border-[var(--border-primary)] rounded-lg shadow-xl flex items-center p-1 gap-0.5" 
          style={{ top: toolbarPosition.top, left: toolbarPosition.left, animation: 'fadeInScale 150ms ease-out' }}>
          <button onClick={() => applyFormat('bold')} className="p-1.5 hover:bg-[var(--bg-hover)] rounded text-xs font-bold transition-colors w-7 h-7 flex items-center justify-center" title="Negrito (Ctrl+B)">B</button>
          <button onClick={() => applyFormat('italic')} className="p-1.5 hover:bg-[var(--bg-hover)] rounded text-xs italic transition-colors w-7 h-7 flex items-center justify-center" title="Itálico (Ctrl+I)">I</button>
          <button onClick={() => applyFormat('underline')} className="p-1.5 hover:bg-[var(--bg-hover)] rounded text-xs underline transition-colors w-7 h-7 flex items-center justify-center" title="Sublinhado (Ctrl+U)">U</button>
          <button onClick={() => applyFormat('strikethrough')} className="p-1.5 hover:bg-[var(--bg-hover)] rounded text-xs line-through transition-colors w-7 h-7 flex items-center justify-center" title="Tachado (Ctrl+Shift+S)">S</button>
          <div className="w-px h-5 bg-[var(--border-primary)] mx-0.5"></div>
          {onAddComment && <button onClick={executeHighlight} className="p-1.5 hover:bg-[var(--bg-hover)] rounded transition-colors" title="Comentar"><MessageSquare size={14}/></button>}
          <button onClick={suggestDeletion} className="p-1.5 hover:bg-[var(--bg-hover)] rounded text-red-400 transition-colors" title="Sugerir Exclusão"><Eraser size={14}/></button>
          <div className="w-px h-5 bg-[var(--border-primary)] mx-0.5"></div>
          <div className="relative">
            <button onClick={() => setIsMentionMenuOpen(!isMentionMenuOpen)} className="p-1.5 hover:bg-[var(--bg-hover)] rounded transition-colors"><AtSign size={14}/></button>
            {isMentionMenuOpen && (
              <div className="absolute top-full mt-2 left-0 bg-[var(--bg-card)] shadow-lg rounded-lg w-40 py-1 border border-[var(--border-primary)] overflow-hidden">
                {assignees.length === 0 && <div className="px-3 py-2 text-xs text-[var(--text-secondary)]">Ninguém para mencionar. Convide membros primeiro.</div>}
                {assignees.map((u, i) => (
                  <button key={i} onClick={() => insertMention(u)} className="w-full text-left px-3 py-2 hover:bg-[var(--bg-hover)] text-xs truncate font-semibold text-[var(--text-primary)]">{u.name}</button>
                ))}
              </div>
            )}
          </div>
          <button onClick={() => { setToolbarPosition(null); window.getSelection().removeAllRanges(); }} className="p-1.5 hover:bg-[var(--bg-hover)] rounded text-[var(--text-secondary)] ml-0.5"><X size={14}/></button>
        </div>
      )}

      {/* Blocks */}
      {blocks.map((b, i) => (
        <EditableBlock
          key={b.id}
          ref={el => { blockRefs.current[i] = el; }}
          index={i}
          block={b}
          updateBlock={updateBlock}
          addBlock={addBlock}
          removeBlock={removeBlock}
          onSelectText={handleTextSelect}
          onDragStart={handleBlockDragStart}
          onDragOver={handleBlockDragOver}
          onDragEnd={handleDragEnd}
          onDrop={handleBlockDrop}
          isDragOver={dragState.overIndex === i && dragState.dragIndex !== i}
          dragOverPosition={dragState.position}
          totalBlocks={blocks.length}
          onNavigate={handleNavigate}
          onMergeWithPrevious={handleMergeWithPrevious}
          onSplitBlock={handleSplitBlock}
          focusOnMount={focusRequest?.index === i}
          isDragging={dragState.dragIndex === i}
          isAnyDragging={dragState.isDragging}
          pageId={pageId}
          onMoveBlock={moveBlock}
        />
      ))}

      {/* Click area to add new block */}
      <div 
        className="h-24 cursor-text group flex items-center text-[var(--text-secondary)] hover:text-[#00A3AD] text-sm mt-4 transition-colors rounded-lg hover:bg-[var(--bg-hover)]/50 px-8" 
        onClick={() => addBlock('text')}
      >
        <Plus size={18} className="mr-2"/>
        <span>Clique para adicionar ou digite <kbd className="px-1.5 py-0.5 text-[10px] font-semibold bg-[var(--bg-hover)] border border-[var(--border-primary)] rounded">/</kbd> para comandos</span>
      </div>

      {/* Floating action bar */}
      <div className="fixed bottom-24 left-0 right-0 flex justify-center z-40 pointer-events-none">
        <div className="bg-[var(--bg-card)]/80 backdrop-blur-md border border-[var(--border-primary)] shadow-lg rounded-full px-4 py-2.5 flex gap-1 pointer-events-auto transition-all hover:shadow-xl">
          <button onClick={() => addBlock('text')} className="p-2 hover:bg-[var(--bg-hover)] rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors" title="Texto"><Type size={17}/></button>
          <button onClick={() => addBlock('h1')} className="p-2 hover:bg-[var(--bg-hover)] rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors" title="Título H1"><span className="text-xs font-bold">H1</span></button>
          <button onClick={() => addBlock('h2')} className="p-2 hover:bg-[var(--bg-hover)] rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors" title="Título H2"><span className="text-xs font-bold">H2</span></button>
          <button onClick={() => addBlock('list')} className="p-2 hover:bg-[var(--bg-hover)] rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors" title="Lista"><List size={17}/></button>
          <button onClick={() => addBlock('checklist')} className="p-2 hover:bg-[var(--bg-hover)] rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors" title="Checklist"><CheckSquare size={17}/></button>
          <button onClick={() => addBlock('toggle')} className="p-2 hover:bg-[var(--bg-hover)] rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors" title="Sanfona/Toggle"><ChevronRight size={17}/></button>
          <button onClick={() => addBlock('callout')} className="p-2 hover:bg-[var(--bg-hover)] rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors" title="Callout"><Lightbulb size={17}/></button>
          <button onClick={() => addBlock('divider')} className="p-2 hover:bg-[var(--bg-hover)] rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors" title="Divisor"><span className="text-xs font-bold">—</span></button>
          <button onClick={() => addBlock('form')} className="p-2 hover:bg-[var(--bg-hover)] rounded-full text-[var(--text-secondary)] hover:text-[#00A3AD] transition-colors" title="Formulário / Briefing"><FileQuestion size={17}/></button>
          <button onClick={() => addBlock('embed')} className="p-2 hover:bg-[var(--bg-hover)] rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors" title="Link/Embed"><LinkIcon size={17}/></button>
          <label className="p-2 hover:bg-[var(--bg-hover)] rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition-colors" title="Imagem"><ImageIcon size={17}/><input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files[0]; if(f) { readImageFile(f).then(src => addBlock('image', src)).catch(err => console.error('Erro ao ler imagem:', err)); } e.target.value = ''; }}/></label>
        </div>
      </div>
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
      
      // Notificar usuários mencionados via @
      if (text.includes('@')) { 
        assignees.forEach(a => { 
          const aName = typeof a === 'string' ? a : a.name;
          const aEmail = typeof a === 'string' ? a : a.email;
          if (aName && aEmail && text.toLowerCase().includes(`@${aName.toLowerCase()}`)) { 
            sendNotification({
              toEmail: aEmail,
              title: "Você foi mencionado",
              message: `${userName} te mencionou: "${text.substring(0, 60)}..."`,
              pageId,
              taskId,
              type: 'mention',
              fromUser: user
            });
          } 
        }); 
      } 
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
    <div className="mb-8 clean-card p-6 rounded-xl bg-[var(--bg-card)]">
      <div className="flex items-center justify-between mb-6"><h4 className="text-xs font-semibold text-slate-400 flex items-center gap-2"><MessageSquare size={16}/> Comentários</h4><span className="text-xs font-semibold text-slate-300 bg-[var(--bg-hover)] border border-[var(--border-primary)] px-2 py-1 rounded-md">{comments.length}</span></div>
      <div className="flex gap-3 mb-6">
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#46B594] to-[#00A3AD] text-black flex items-center justify-center text-sm font-semibold flex-shrink-0">{(user.displayName?.[0] || 'U')}</div>
        <div className="flex-1 relative">
           {selectedContext && !replyingTo && <div className="absolute -top-10 left-0 right-0 bg-[#008C96] text-white text-xs p-2 px-3 rounded-t-lg shadow-sm flex justify-between items-center"><span>Destacado: "{selectedContext.text.substring(0,25)}..."</span><button onClick={onClearContext}><X size={14}/></button></div>}
           {replyingTo && <div className="absolute -top-10 left-0 right-0 bg-[var(--bg-modal)] text-[var(--text-secondary)] border border-[var(--border-primary)] text-xs p-2 px-3 rounded-t-lg shadow-sm flex justify-between items-center"><span>Respondendo...</span><button onClick={() => setReplyingTo(null)}><X size={14}/></button></div>}
           <MentionInput className={`w-full ${selectedContext || replyingTo ? 'rounded-t-none' : ''}`} placeholder={replyingTo ? "Escreva uma resposta..." : "Adicionar comentário... (@ para mencionar)"} value={text} onChange={setText} onEnter={e => e.key === 'Enter' && send()} assignees={assignees} />
           <button onClick={send} disabled={!text} className="absolute right-3 top-2.5 text-[#00A3AD] hover:scale-110 transition-transform disabled:opacity-30"><Send size={18}/></button>
        </div>
      </div>
      <div className="space-y-6 max-h-80 overflow-y-auto custom-scrollbar pr-2">
        {rootComments.map(c => (
          <div key={c.id}>
             <div className="flex gap-4 text-sm group relative">
                <div className="w-8 h-8 rounded-full bg-[var(--bg-hover)] border border-[var(--border-primary)] flex items-center justify-center font-semibold text-xs text-[var(--text-secondary)] flex-shrink-0">{(c.userName || 'U')[0].toUpperCase()}</div>
                <div className="flex-1">
                   <div className="flex items-baseline gap-2 justify-between">
                      <div className="flex items-center gap-2"><span className="font-semibold text-[var(--text-primary)] text-sm">{c.userName}</span><span className="text-[10px] text-slate-400 font-medium">{c.createdAt?.seconds ? new Date(c.createdAt.seconds*1000).toLocaleDateString() : ''}</span></div>
                      <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                         <button onClick={() => setReplyingTo(c.id)} className="text-slate-400 hover:text-[#00A3AD] text-[10px] font-semibold flex items-center gap-1"><CornerDownRight size={12}/> Responder</button>
                         {c.userId === user.uid && (
                             <>
                                 <button onClick={(e) => startEditing(e, c)} className="text-slate-400 hover:text-[#00A3AD] p-1"><Edit2 size={12}/></button>
                                 <button onClick={(e) => deleteComment(e, c.id)} className="text-slate-400 hover:text-red-400 p-1"><Trash2 size={12}/></button>
                             </>
                         )}
                      </div>
                   </div>
                   {c.context?.text && <div className="text-xs text-[#00A3AD] border-l-2 border-[#00A3AD] pl-3 my-2 italic bg-[#00A3AD]/5 p-2 rounded-r-lg">"{c.context.text}"</div>}
                   {editingId === c.id ? (
                       <div className="mt-2">
                           <textarea className="clean-input w-full p-2 text-sm mb-2" value={editText} onChange={(e) => setEditText(e.target.value)} rows={2}/>
                           <div className="flex gap-2 justify-end">
                               <button onClick={(e) => cancelEdit(e)} className="text-xs text-slate-500 font-semibold hover:text-slate-300">Cancelar</button>
                               <button onClick={(e) => saveEdit(e, c.id)} className="text-xs bg-[#00A3AD] text-white px-3 py-1 rounded-lg">Salvar</button>
                           </div>
                       </div>
                   ) : (
                       <p className="text-slate-200 leading-relaxed font-medium"><FormattedText text={safeString(c.text)} /></p>
                   )}
                </div>
             </div>
             <div className="ml-12 mt-3 space-y-3 border-l-2 border-[var(--border-primary)] pl-4">
                {getReplies(c.id).map(r => (
                    <div key={r.id} className="flex gap-3 text-xs group/reply">
                        <div className="w-6 h-6 rounded-full bg-[var(--bg-hover)] text-[var(--text-secondary)] flex items-center justify-center font-semibold text-[10px] flex-shrink-0 border border-[var(--border-primary)]">{(r.userName || 'U')[0].toUpperCase()}</div>
                        <div className="flex-1">
                            <div className="flex justify-between">
                                <span className="font-semibold text-[var(--text-primary)]">{r.userName}</span>
                                {r.userId === user.uid && (
                                    <div className="opacity-0 group-hover/reply:opacity-100 flex gap-1">
                                        <button onClick={(e) => startEditing(e, r)} className="text-slate-400 hover:text-[#00A3AD]"><Edit2 size={10}/></button>
                                        <button onClick={(e) => deleteComment(e, r.id)} className="text-slate-400 hover:text-red-400"><Trash2 size={10}/></button>
                                    </div>
                                )}
                            </div>
                            {editingId === r.id ? (
                                <div className="mt-1">
                                    <textarea className="clean-input w-full p-2 rounded text-xs mb-1" value={editText} onChange={(e) => setEditText(e.target.value)} rows={2}/>
                                    <div className="flex gap-2 justify-end">
                                        <button onClick={(e) => cancelEdit(e)} className="text-[10px] text-slate-500 font-semibold">Cancelar</button>
                                        <button onClick={(e) => saveEdit(e, r.id)} className="text-[10px] bg-[#00A3AD] text-white px-2 py-0.5 rounded">Salvar</button>
                                    </div>
                                </div>
                            ) : (
                                <p className="text-slate-300 font-medium"><FormattedText text={safeString(r.text)} /></p>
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

// --- 7. ESTRUTURA DAS BOARDS ---

const RoutineGroupBox = ({ 
  day, 
  companyName, 
  isUngrouped = false, 
  tasks = [], 
  onEdit, 
  onNew, 
  onDrop, 
  onToggleCheck,
  onRemoveCompany
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const companyTheme = isUngrouped 
    ? { bg: 'bg-slate-500/10', text: 'text-slate-400', border: 'border-slate-500/20', accent: '#64748B', ring: 'rgba(100, 116, 139, 0.25)', label: 'Geral' } 
    : getCompanyTheme(companyName);

  return (
    <div 
      onDragOver={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        setIsDragOver(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(false);
        onDrop(e, { dayOfWeek: day, company: isUngrouped ? '' : companyName });
      }}
      className={`rounded-xl border transition-all duration-200 overflow-hidden ${
        isDragOver 
          ? 'ring-2 shadow-lg bg-[var(--bg-hover)]' 
          : 'border-[var(--border-primary)] bg-[var(--bg-card)]/70 hover:border-gray-600'
      }`}
      style={{
        borderColor: isDragOver ? companyTheme.accent : undefined,
        boxShadow: isDragOver ? `0 0 16px ${companyTheme.ring}` : undefined
      }}
    >
      {/* Cabeçalho do Box de Agrupamento */}
      <div 
        onClick={() => setIsCollapsed(!isCollapsed)}
        className="px-3 py-2 flex items-center justify-between cursor-pointer select-none bg-[var(--bg-card)] border-b border-[var(--border-primary)]/60 hover:bg-[var(--bg-hover)] transition-colors group/header"
      >
        <div className="flex items-center gap-2 min-w-0">
          <div 
            className="w-2.5 h-2.5 rounded-full flex-shrink-0 shadow-sm"
            style={{ backgroundColor: companyTheme.accent }}
          />
          <div className="flex items-center gap-1.5 min-w-0">
            {isUngrouped ? <Folder size={12} className="text-gray-400 flex-shrink-0" /> : <Building size={12} className="text-gray-400 flex-shrink-0" />}
            <span className="text-xs font-bold text-[var(--text-primary)] truncate max-w-[120px]">
              {isUngrouped ? 'Geral' : companyName}
            </span>
          </div>
          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-[var(--bg-hover)] text-[var(--text-secondary)] border border-[var(--border-primary)]">
            {tasks.length}
          </span>
        </div>

        <div className="flex items-center gap-1">
          {/* Botão de excluir box vazio se for empresa customizada */}
          {!isUngrouped && tasks.length === 0 && onRemoveCompany && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (window.confirm(`Remover o box "${companyName}" de todos os dias?`)) {
                  onRemoveCompany(companyName);
                }
              }}
              title="Remover este box de empresa"
              className="p-1 rounded opacity-0 group-hover/header:opacity-100 hover:bg-rose-500/10 text-gray-400 hover:text-rose-400 transition-all"
            >
              <Trash2 size={11} />
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onNew(null, { day: day, company: isUngrouped ? '' : companyName });
            }}
            title={`Adicionar item em ${isUngrouped ? 'Geral' : companyName}`}
            className="p-1 rounded hover:bg-[var(--bg-hover)] text-gray-400 hover:text-[#46B594] transition-colors"
          >
            <Plus size={13} />
          </button>
          <ChevronDown 
            size={13} 
            className={`text-gray-400 transition-transform duration-200 ${isCollapsed ? '-rotate-90' : ''}`}
          />
        </div>
      </div>

      {/* Conteúdo do Box (Lista de Tarefas) */}
      {!isCollapsed && (
        <div className="p-2 space-y-2">
          {tasks.length === 0 ? (
            <div 
              onClick={() => onNew(null, { day: day, company: isUngrouped ? '' : companyName })}
              className={`p-2 rounded-lg border border-dashed text-center text-[10px] cursor-pointer transition-all flex items-center justify-center gap-1.5 ${
                isDragOver 
                  ? 'border-[#46B594] bg-[#46B594]/10 text-[#46B594] font-medium' 
                  : 'border-[var(--border-primary)] text-gray-400 hover:text-[var(--text-primary)] hover:border-gray-500 bg-[var(--bg-modal)]/40'
              }`}
            >
              <Plus size={11} /> 
              <span>{isDragOver ? 'Soltar aqui' : 'Novo item'}</span>
            </div>
          ) : (
            tasks.map(t => (
              <div key={t.id} className="relative group">
                <div 
                  className="absolute top-4 left-3 z-10 cursor-pointer w-5 h-5 opacity-0 group-hover:opacity-100 transition-opacity" 
                  onClick={(e) => { e.stopPropagation(); onToggleCheck(t); }} 
                />
                <RoutineCard 
                  task={t} 
                  showCompanyBadge={isUngrouped} 
                  onClick={() => onEdit(t)} 
                  onDragStart={(e, id) => e.dataTransfer.setData('text/plain', id)} 
                />
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

const RoutineColumn = ({ 
  day, 
  tasks = [], 
  allCompanies = [], 
  groupByCompany = true, 
  onEdit, 
  onNew, 
  onDrop, 
  onToggleCheck,
  onOpenManageGroups,
  onAddCompany,
  onRemoveCompany
}) => {
  const [isCompletedOpen, setIsCompletedOpen] = useState(false);
  const [isAddingBox, setIsAddingBox] = useState(false);
  const [newBoxName, setNewBoxName] = useState('');

  const safeTasks = Array.isArray(tasks) ? tasks : [];
  const activeTasks = safeTasks.filter(t => !t.isDone);
  const completedTasks = safeTasks.filter(t => t.isDone);

  // Lista consolidada de todas as empresas
  const companiesInDay = useMemo(() => {
    const set = new Set(allCompanies);
    activeTasks.forEach(t => {
      if (t.company && t.company.trim()) set.add(t.company.trim());
    });
    return Array.from(set);
  }, [allCompanies, activeTasks]);

  const ungroupedTasks = activeTasks.filter(t => !t.company || !t.company.trim());

  const handleCreateNewBox = (e) => {
    if (e) e.preventDefault();
    if (!newBoxName.trim()) return;
    const name = newBoxName.trim();
    if (onAddCompany) {
      onAddCompany(name);
    }
    setNewBoxName('');
    setIsAddingBox(false);
  };

  return (
    <div 
      className="w-72 flex-shrink-0 flex flex-col h-full rounded-2xl bg-[var(--bg-modal)] border border-[var(--border-primary)] shadow-sm overflow-hidden" 
      onDragOver={e => e.preventDefault()} 
      onDrop={e => onDrop(e, 'dayOfWeek', day)}
    >
      {/* Cabeçalho do Dia */}
      <div className="px-4 py-3.5 flex justify-between items-center border-b border-[var(--border-primary)] bg-[var(--bg-modal-header)]">
        <div className="flex items-center gap-2">
          <span className="font-bold text-xs text-[var(--text-primary)] tracking-wide">{day}</span>
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[var(--bg-hover)] text-gray-400">
            {activeTasks.length}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button 
            type="button"
            onClick={() => onNew(null, { status: 'ideas', day: day })} 
            title="Nova Tarefa"
            className="p-1 rounded-md hover:bg-[var(--bg-hover)] text-gray-400 hover:text-[#46B594] transition-colors"
          >
            <Plus size={15}/>
          </button>
        </div>
      </div>

      {/* Corpo da Coluna */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar">
        {groupByCompany ? (
          <>
            {/* Boxes de Agrupamento de Cada Empresa */}
            {companiesInDay.map(comp => {
              const compTasks = activeTasks.filter(t => (t.company || '').trim().toLowerCase() === comp.trim().toLowerCase());
              return (
                <RoutineGroupBox
                  key={comp}
                  day={day}
                  companyName={comp}
                  tasks={compTasks}
                  onEdit={onEdit}
                  onNew={onNew}
                  onDrop={onDrop}
                  onToggleCheck={onToggleCheck}
                  onRemoveCompany={onRemoveCompany}
                />
              );
            })}

            {/* Box Geral / Sem Empresa (sempre visível se existirem itens gerais ou se nenhuma empresa estiver cadastrada ainda) */}
            {(ungroupedTasks.length > 0 || companiesInDay.length === 0) && (
              <RoutineGroupBox
                day={day}
                isUngrouped={true}
                companyName="Geral"
                tasks={ungroupedTasks}
                onEdit={onEdit}
                onNew={onNew}
                onDrop={onDrop}
                onToggleCheck={onToggleCheck}
              />
            )}

            {/* Formulário Inline / Botão para Adicionar Novo Box de Empresa */}
            {isAddingBox ? (
              <form onSubmit={handleCreateNewBox} className="p-2.5 rounded-xl border border-[#46B594]/40 bg-[var(--bg-card)] space-y-2 shadow-md">
                <div className="text-[11px] font-bold text-[#46B594] flex items-center gap-1.5">
                  <Building size={12} />
                  <span>Novo Box de Empresa</span>
                </div>
                <input 
                  type="text"
                  className="clean-input w-full p-2 text-xs font-medium"
                  placeholder="Nome da empresa (ex: Acme Corp)..."
                  value={newBoxName}
                  onChange={(e) => setNewBoxName(e.target.value)}
                  autoFocus
                />
                <div className="flex gap-1.5 justify-end">
                  <button 
                    type="button" 
                    onClick={() => { setIsAddingBox(false); setNewBoxName(''); }}
                    className="px-2.5 py-1 text-[10px] text-gray-400 hover:text-[var(--text-primary)] rounded"
                  >
                    Cancelar
                  </button>
                  <button 
                    type="submit" 
                    className="px-3 py-1 bg-[#46B594] hover:bg-[#3ca081] text-black font-bold text-[10px] rounded transition-all"
                  >
                    Criar Box
                  </button>
                </div>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setIsAddingBox(true)}
                className="w-full py-2 px-3 rounded-xl border border-dashed border-[var(--border-primary)] hover:border-[#46B594]/60 bg-[var(--bg-card)]/40 hover:bg-[#46B594]/5 text-gray-400 hover:text-[#46B594] text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shadow-sm group"
              >
                <Plus size={13} className="group-hover:scale-125 transition-transform" />
                <span>Adicionar Box de Empresa</span>
              </button>
            )}
          </>
        ) : (
          /* Visualização Simples (Sem Agrupamento) */
          <div className="space-y-2">
            {activeTasks.map(t => (
              <div key={t.id} className="relative group">
                <div 
                  className="absolute top-4 left-3 z-10 cursor-pointer w-5 h-5 opacity-0 group-hover:opacity-100 transition-opacity" 
                  onClick={(e) => { e.stopPropagation(); onToggleCheck(t); }} 
                />
                <RoutineCard 
                  task={t} 
                  onClick={() => onEdit(t)} 
                  onDragStart={(e, id) => e.dataTransfer.setData('text/plain', id)} 
                />
              </div>
            ))}
          </div>
        )}

        {/* Tarefas Concluídas */}
        {completedTasks.length > 0 && (
          <div className="mt-4 pt-3 border-t border-[var(--border-primary)]">
            <button 
              onClick={() => setIsCompletedOpen(!isCompletedOpen)} 
              className="w-full flex items-center justify-between text-xs font-semibold text-gray-500 tracking-wider mb-2.5 px-1 hover:text-[var(--text-primary)] transition-colors"
            >
              <div className="flex items-center gap-2">
                <CheckSquare size={13} /> Concluídos ({completedTasks.length})
              </div>
              <ChevronDown size={13} className={`transform transition-transform duration-200 ${isCompletedOpen ? 'rotate-180' : ''}`} />
            </button>
            {isCompletedOpen && (
              <div className="space-y-2 opacity-55 grayscale hover:grayscale-0 transition-all animate-in slide-in-from-top-2 duration-200">
                {completedTasks.map(t => (
                  <div key={t.id} className="relative">
                    <div 
                      className="absolute top-4 left-3 z-10 cursor-pointer w-5 h-5" 
                      onClick={(e) => { e.stopPropagation(); onToggleCheck(t); }} 
                    />
                    <RoutineCard 
                      task={t} 
                      onClick={() => onEdit(t)} 
                      onDragStart={(e, id) => e.dataTransfer.setData('text/plain', id)} 
                    />
                  </div>
                ))}
              </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

const KanbanBoard = ({ tasks, onEdit, onNew, onDrop }) => {
  const cols = [
    { id: 'ideas', label: 'Ideias' }, { id: 'backlog', label: 'Backlog' }, { id: 'production', label: 'Em Produção' },
    { id: 'review', label: 'Revisão' }, { id: 'approve_copy', label: 'Copy' }, { id: 'approve_art', label: 'Arte' },
    { id: 'approved', label: 'Aprovado' }, { id: 'posted', label: 'Postado' }
  ];
  return (
    <div className="flex h-full gap-5 items-start pb-4">
      {cols.map(col => {
        const statusColorClass = {
           'ideas': 'status-badge-ideas', 'backlog': 'status-badge-backlog', 'production': 'status-badge-production',
           'review': 'status-badge-review', 'approve_copy': 'status-badge-approve_copy', 'approve_art': 'status-badge-approve_art',
           'approved': 'status-badge-approved', 'posted': 'status-badge-posted'
         }[col.id] || '';
        return (
          <div 
            key={col.id} 
            onDragOver={e => e.preventDefault()} 
            onDrop={e => onDrop(e, 'status', col.id)}
            className="w-64 flex-shrink-0 flex flex-col max-h-full transition-all bg-transparent rounded-lg" 
          >
            <div className="p-2 flex justify-between items-center z-10 mb-1">
              <div className="flex items-center gap-2">
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded ${statusColorClass}`}>{col.label}</span> 
                  <span className="text-gray-400 text-xs font-medium">{tasks.filter(t => t.status === col.id).length}</span>
              </div>
              <button onClick={() => onNew(null, { status: col.id })} className="p-1 rounded hover:bg-[var(--bg-hover)] text-gray-400 hover:text-[var(--text-primary)] transition-colors"><Plus size={14}/></button>
            </div>
            <div className="flex-1 overflow-y-auto px-1.5 pb-2 space-y-2.5 custom-scrollbar max-h-[70vh]">
              {tasks.filter(t => t.status === col.id).map(t => <TaskCard key={t.id} task={t} onClick={() => onEdit(t)} onDragStart={(e, id) => e.dataTransfer.setData('text/plain', id)} />)}
            </div>
            <button 
              onClick={() => onNew(null, { status: col.id })} 
              className="mx-1.5 mt-1 mb-4 py-1.5 text-xs font-medium text-gray-400 hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] rounded-md transition-all flex items-center justify-center gap-1"
            >
              <Plus size={12}/> Novo Item
            </button>
          </div>
        );
      })}
    </div>
  );
};

const CalendarBoard = ({ tasks, onEdit, onDrop }) => {
  const [date, setDate] = useState(new Date());
  const daysInMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  const startDay = new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  
  const prevMonthDate = new Date(date.getFullYear(), date.getMonth(), 0);
  const prevMonthDaysCount = prevMonthDate.getDate();
  const prevMonthYear = prevMonthDate.getFullYear();
  const prevMonth = prevMonthDate.getMonth() + 1;
  
  const nextMonthYear = date.getMonth() === 11 ? date.getFullYear() + 1 : date.getFullYear();
  const nextMonth = date.getMonth() === 11 ? 1 : date.getMonth() + 2;
  const totalCells = startDay + daysInMonth;
  const remainingCells = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
  
  const sortTasks = (a, b) => {
      if (a.date !== b.date) return (a.date || '').localeCompare(b.date || '');
      const endA = a.endDate || a.date;
      const endB = b.endDate || b.date;
      if (endA !== endB) return (endB || '').localeCompare(endA || ''); 
      return (a.title || '').localeCompare(b.title || '');
  };

  const getDayTasks = (d) => { 
      const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      return tasks.filter(t => {
         const start = t.date;
         const end = (t.endDate && t.endDate >= t.date) ? t.endDate : t.date;
         if (!start) return false;
         return dateStr >= start && dateStr <= end;
      }).sort(sortTasks); 
  };
  
  const handleCellDrop = (e, targetDateStr) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain');
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    let updates = { date: targetDateStr };
    if (task.date && task.endDate) {
        const start = new Date(task.date + 'T12:00:00');
        const end = new Date(task.endDate + 'T12:00:00');
        const diffTime = end.getTime() - start.getTime(); 
        const newStart = new Date(targetDateStr + 'T12:00:00');
        const newEnd = new Date(newStart.getTime() + diffTime);
        updates.endDate = newEnd.toISOString().split('T')[0];
    } else {
        updates.endDate = targetDateStr;
    }
    onDrop(e, updates);
  };

  return (
    <div className="clean-card flex flex-col bg-[var(--bg-card)] border border-[var(--border-primary)]">
      <div className="p-6 flex justify-between items-center border-b border-[var(--border-primary)]">
        <h2 className="font-semibold text-xl capitalize text-[var(--text-primary)] flex items-center gap-2"><Calendar size={24} className="text-[#00A3AD]"/> {meses[date.getMonth()]} <span className="text-slate-400 font-light">{date.getFullYear()}</span></h2>
        <div className="flex gap-2"><button onClick={() => setDate(new Date(date.getFullYear(), date.getMonth() - 1, 1))} className="clean-button p-2 rounded-lg hover:text-[#00A3AD] transition-colors text-slate-400 hover:bg-[var(--bg-hover)]"><ChevronLeft/></button><button onClick={() => setDate(new Date(date.getFullYear(), date.getMonth() + 1, 1))} className="clean-button p-2 rounded-lg hover:text-[#00A3AD] transition-colors text-slate-400 hover:bg-[var(--bg-hover)]"><ChevronRight/></button></div>
      </div>
      <div className="grid grid-cols-7 text-center text-xs font-semibold text-slate-400 py-4 border-b border-[var(--border-primary)] bg-[var(--bg-modal)]">{diasSemanaCalendario.map(d => <div key={d} className="tracking-widest">{d.slice(0, 3)}</div>)}</div>
      <div className="grid grid-cols-7 auto-rows-min bg-[var(--bg-modal)] gap-[1px] border-[var(--border-primary)]">
        {/* Dias do mês anterior */}
        {Array.from({ length: startDay }).map((_, i) => {
          const d = prevMonthDaysCount - startDay + 1 + i;
          const dateStr = `${prevMonthYear}-${String(prevMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
          const dayTasks = tasks.filter(t => {
             const start = t.date;
             const end = (t.endDate && t.endDate >= t.date) ? t.endDate : t.date;
             if (!start) return false;
             return dateStr >= start && dateStr <= end;
          }).sort(sortTasks);
          return (
            <div key={`prev-${d}`} className="bg-[var(--bg-card)] p-1.5 min-h-[140px] hover:bg-[var(--bg-hover)] transition-colors border border-transparent hover:border-[var(--border-primary)] group/cell relative flex flex-col h-full opacity-35" onDragOver={e => e.preventDefault()} onDrop={e => handleCellDrop(e, dateStr)} onClick={() => onEdit(null, { date: dateStr, endDate: dateStr })} >
              <div className="flex justify-between items-center mb-2 px-1">
                <span className="text-xs font-semibold w-6 h-6 flex items-center justify-center rounded-full text-slate-500">{d}</span>
                <button onClick={(e) => { e.stopPropagation(); onEdit(null, { date: dateStr, endDate: dateStr }); }} className="opacity-0 group-hover/cell:opacity-100 text-slate-400 hover:text-[#00A3AD] transition-opacity p-1"><Plus size={14}/></button>
              </div>
              <div className="space-y-1 flex-1 h-full flex flex-col pb-2">
                {dayTasks.map(t => {
                  return (
                    <div key={t.id} onClick={(e) => { e.stopPropagation(); onEdit(t); }} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', t.id)} className="text-[10px] p-2 cursor-pointer transition-all flex flex-col gap-0.5 bg-[var(--bg-modal)] border border-[var(--border-primary)] border-l-4 rounded-lg hover:-translate-y-0.5 hover:shadow-sm border-l-slate-600">
                      <div className="font-semibold truncate text-slate-400">
                          {t.icon && <span className="mr-1">{t.icon}</span>}{t.title}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}

        {/* Dias do mês atual */}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const d = i + 1;
          const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
          const dayTasks = getDayTasks(d);
          const _now = new Date(); const isToday = `${_now.getFullYear()}-${String(_now.getMonth() + 1).padStart(2, '0')}-${String(_now.getDate()).padStart(2, '0')}` === dateStr;
          return (
            <div key={d} className={`bg-[var(--bg-card)] p-1.5 min-h-[140px] hover:bg-[var(--bg-hover)] transition-colors border border-transparent hover:border-[var(--border-primary)] group/cell relative flex flex-col h-full ${isToday ? 'bg-[#00A3AD]/10 border-[#00A3AD]/30' : ''}`} onDragOver={e => e.preventDefault()} onDrop={e => handleCellDrop(e, dateStr)} onClick={() => onEdit(null, { date: dateStr, endDate: dateStr })} >
              <div className="flex justify-between items-center mb-2 px-1"><span className={`text-xs font-semibold w-6 h-6 flex items-center justify-center rounded-full ${isToday ? 'bg-[#00A3AD] text-white shadow-[0_0_10px_rgba(0,163,173,0.3)]' : 'text-slate-400'}`}>{d}</span><button onClick={(e) => { e.stopPropagation(); onEdit(null, { date: dateStr, endDate: dateStr }); }} className="opacity-0 group-hover/cell:opacity-100 text-slate-400 hover:text-[#00A3AD] transition-opacity p-1"><Plus size={14}/></button></div>
              <div className="space-y-1 flex-1 h-full flex flex-col pb-2">
                {dayTasks.map(t => {
                  const statusBorderColor = {'ideas': 'border-l-yellow-400', 'backlog': 'border-l-gray-400', 'production': 'border-l-blue-400', 'review': 'border-l-indigo-400', 'approve_copy': 'border-l-orange-400', 'approve_art': 'border-l-pink-400', 'approved': 'border-l-teal-400', 'posted': 'border-l-green-500'}[t.status] || 'border-l-gray-200';
                  const statusColorClass = { 'ideas': 'status-badge-ideas', 'backlog': 'status-badge-backlog', 'production': 'status-badge-production', 'review': 'status-badge-review', 'approve_copy': 'status-badge-approve_copy', 'approve_art': 'status-badge-approve_art', 'approved': 'status-badge-approved', 'posted': 'status-badge-posted' }[t.status] || '';
                  const isRange = t.endDate && t.endDate > t.date;
                  const isStart = t.date === dateStr;
                  
                  let rangeStyleClass = '';
                  if (isRange) {
                      if (isStart) rangeStyleClass = 'rounded-l-lg rounded-r-none mr-[-0.5rem] pr-2 z-10 border-r-0 relative';
                      else if (t.endDate === dateStr) rangeStyleClass = 'rounded-r-lg rounded-l-none ml-[-0.5rem] pl-2 z-10 border-l-0 relative';
                      else rangeStyleClass = 'rounded-none mx-[-0.5rem] px-2 z-10 border-x-0 relative bg-opacity-90';
                  }
                  const rangeSolidBg = isRange ? (rangeColors[t.status] || 'bg-blue-500/10 text-blue-400 border border-blue-500/20') : 'bg-[var(--bg-modal)] text-[var(--text-primary)]';

                  return (
                    <div key={t.id} onClick={(e) => { e.stopPropagation(); onEdit(t); }} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', t.id)} 
                         className={`
                            text-[10px] p-2 cursor-pointer transition-all flex flex-col gap-0.5
                            ${rangeSolidBg}
                            ${!isRange ? `border border-[var(--border-primary)] border-l-4 ${statusBorderColor} rounded-lg hover:-translate-y-0.5 hover:shadow-sm` : ''}
                            ${rangeStyleClass}
                            flex-shrink-0
                         `}>
                      <div className={`font-semibold truncate ${isRange ? 'opacity-90' : ''}`}>
                          {t.icon && <span className="mr-1">{t.icon}</span>}{t.title}
                      </div>
                      
                      {!isRange && (
                         <div className="flex flex-wrap gap-1 mt-1">
                            <span className={`text-[8px] font-semibold px-1 rounded-sm ${statusColorClass}`}>{statusLabels[t.status]}</span>
                            {contentTypes[t.contentType] && <span className={`text-[8px] font-semibold px-1 rounded-sm border ${contentTypes[t.contentType].color}`}>{contentTypes[t.contentType].label}</span>}
                         </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}

        {/* Dias do próximo mês */}
        {Array.from({ length: remainingCells }).map((_, i) => {
          const d = i + 1;
          const dateStr = `${nextMonthYear}-${String(nextMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
          const dayTasks = tasks.filter(t => {
             const start = t.date;
             const end = (t.endDate && t.endDate >= t.date) ? t.endDate : t.date;
             if (!start) return false;
             return dateStr >= start && dateStr <= end;
          }).sort(sortTasks);
          return (
            <div key={`next-${d}`} className="bg-[var(--bg-card)] p-1.5 min-h-[140px] hover:bg-[var(--bg-hover)] transition-colors border border-transparent hover:border-[var(--border-primary)] group/cell relative flex flex-col h-full opacity-35" onDragOver={e => e.preventDefault()} onDrop={e => handleCellDrop(e, dateStr)} onClick={() => onEdit(null, { date: dateStr, endDate: dateStr })} >
              <div className="flex justify-between items-center mb-2 px-1">
                <span className="text-xs font-semibold w-6 h-6 flex items-center justify-center rounded-full text-slate-500">{d}</span>
                <button onClick={(e) => { e.stopPropagation(); onEdit(null, { date: dateStr, endDate: dateStr }); }} className="opacity-0 group-hover/cell:opacity-100 text-slate-400 hover:text-[#00A3AD] transition-opacity p-1"><Plus size={14}/></button>
              </div>
              <div className="space-y-1 flex-1 h-full flex flex-col pb-2">
                {dayTasks.map(t => {
                  return (
                    <div key={t.id} onClick={(e) => { e.stopPropagation(); onEdit(t); }} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', t.id)} className="text-[10px] p-2 cursor-pointer transition-all flex flex-col gap-0.5 bg-[var(--bg-modal)] border border-[var(--border-primary)] border-l-4 rounded-lg hover:-translate-y-0.5 hover:shadow-sm border-l-slate-600">
                      <div className="font-semibold truncate text-slate-400">
                          {t.icon && <span className="mr-1">{t.icon}</span>}{t.title}
                      </div>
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

const RoutineGroupsModal = ({ isOpen, onClose, page, onSaveGroups }) => {
  const [groups, setGroups] = useState(page?.routineGroups || []);
  const [newGroupName, setNewGroupName] = useState('');
  const [editingIndex, setEditingIndex] = useState(null);
  const [editingValue, setEditingValue] = useState('');

  useEffect(() => {
    setGroups(page?.routineGroups || []);
  }, [page?.routineGroups, isOpen]);

  const handleAdd = (e) => {
    if (e) e.preventDefault();
    if (!newGroupName.trim()) return;
    const name = newGroupName.trim();
    if (!groups.includes(name)) {
      const updated = [...groups, name];
      setGroups(updated);
      onSaveGroups(updated);
    }
    setNewGroupName('');
  };

  const handleRemove = (index) => {
    const updated = groups.filter((_, i) => i !== index);
    setGroups(updated);
    onSaveGroups(updated);
  };

  const handleStartEdit = (index, value) => {
    setEditingIndex(index);
    setEditingValue(value);
  };

  const handleSaveEdit = (index) => {
    if (!editingValue.trim()) return;
    const updated = [...groups];
    updated[index] = editingValue.trim();
    setGroups(updated);
    onSaveGroups(updated);
    setEditingIndex(null);
  };

  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Gerenciar Caixas de Empresas / Grupos">
      <div className="p-6 space-y-6">
        <div>
          <label className="block text-xs font-semibold text-slate-400 mb-2 tracking-wider">
            Adicionar Nova Empresa / Agrupamento
          </label>
          <form onSubmit={handleAdd} className="flex gap-2">
            <input 
              className="clean-input flex-1 p-3 text-sm font-medium" 
              placeholder="Ex: Acme Corp, Empresa Alpha, Marketing..."
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              autoFocus
            />
            <Button type="submit" variant="primary">
              <Plus size={16} className="mr-1" /> Adicionar
            </Button>
          </form>
          <p className="text-[11px] text-gray-500 mt-2">
            Cada empresa criada terá uma caixa visual dedicada dentro de cada dia da semana na sua rotina.
          </p>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-400 mb-3 tracking-wider">
            Empresas Cadastradas ({groups.length})
          </label>
          {groups.length === 0 ? (
            <div className="text-center py-8 border-2 border-dashed border-[var(--border-primary)] rounded-xl bg-[var(--bg-modal)] text-gray-400 text-xs">
              Nenhuma empresa cadastrada ainda. Adicione acima para organizar seus dias!
            </div>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto custom-scrollbar pr-1">
              {groups.map((group, index) => {
                const theme = getCompanyTheme(group);
                const isEditing = editingIndex === index;

                return (
                  <div 
                    key={index}
                    className="clean-card p-3 flex items-center justify-between gap-3 bg-[var(--bg-card)] border-[var(--border-primary)]"
                  >
                    {isEditing ? (
                      <div className="flex-1 flex gap-2">
                        <input 
                          className="clean-input flex-1 p-1.5 text-xs font-medium"
                          value={editingValue}
                          onChange={(e) => setEditingValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSaveEdit(index);
                            if (e.key === 'Escape') setEditingIndex(null);
                          }}
                          autoFocus
                        />
                        <Button size="sm" onClick={() => handleSaveEdit(index)}>Salvar</Button>
                        <button 
                          onClick={() => setEditingIndex(null)}
                          className="text-xs text-gray-400 hover:text-[var(--text-primary)] px-2"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div 
                            className="w-3 h-3 rounded-full flex-shrink-0"
                            style={{ backgroundColor: theme.accent }}
                          />
                          <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                            {group}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleStartEdit(index, group)}
                            className="p-1.5 rounded hover:bg-[var(--bg-hover)] text-gray-400 hover:text-[var(--text-primary)] transition-colors"
                            title="Renomear"
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            onClick={() => handleRemove(index)}
                            className="p-1.5 rounded hover:bg-rose-500/10 text-gray-400 hover:text-rose-400 transition-colors"
                            title="Excluir agrupamento"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex justify-end pt-4 border-t border-[var(--border-primary)]">
          <Button onClick={onClose}>Concluído</Button>
        </div>
      </div>
    </Modal>
  );
};

const RoutineBoard = ({ tasks = [], onEdit, onNew, onDrop, onToggleCheck, page }) => {
  const [selectedCompanyFilter, setSelectedCompanyFilter] = useState('all');
  const [isManageGroupsOpen, setIsManageGroupsOpen] = useState(false);
  const [groupByCompany, setGroupByCompany] = useState(true);
  const [customGroups, setCustomGroups] = useState(page?.routineGroups || []);
  const [isTopAddingCompany, setIsTopAddingCompany] = useState(false);
  const [topNewCompanyName, setTopNewCompanyName] = useState('');

  useEffect(() => {
    if (page?.routineGroups) {
      setCustomGroups(page.routineGroups);
    }
  }, [page?.routineGroups]);

  // Obter lista consolidada de todas as empresas
  const allCompanies = useMemo(() => {
    const set = new Set(customGroups);
    tasks.forEach(t => {
      if (t.company && t.company.trim()) set.add(t.company.trim());
    });
    return Array.from(set);
  }, [customGroups, tasks]);

  // Contagem de tarefas por empresa
  const companyCounts = useMemo(() => {
    const counts = { all: tasks.filter(t => !t.isDone).length, __ungrouped__: 0 };
    allCompanies.forEach(c => { counts[c] = 0; });
    tasks.forEach(t => {
      if (!t.isDone) {
        if (t.company && t.company.trim()) {
          const comp = t.company.trim();
          counts[comp] = (counts[comp] || 0) + 1;
        } else {
          counts.__ungrouped__ = (counts.__ungrouped__ || 0) + 1;
        }
      }
    });
    return counts;
  }, [allCompanies, tasks]);

  // Tarefas filtradas pelo filtro superior
  const filteredTasks = useMemo(() => {
    if (selectedCompanyFilter === 'all') return tasks;
    if (selectedCompanyFilter === '__ungrouped__') {
      return tasks.filter(t => !t.company || !t.company.trim());
    }
    return tasks.filter(t => (t.company || '').trim().toLowerCase() === selectedCompanyFilter.trim().toLowerCase());
  }, [tasks, selectedCompanyFilter]);

  const handleSaveGroups = async (newGroups) => {
    setCustomGroups(newGroups);
    if (!page?.id) return;
    try {
      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'pages', page.id), {
        routineGroups: newGroups,
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      console.error("Erro ao salvar grupos de rotina no Firestore:", err);
      const localPages = JSON.parse(localStorage.getItem('local_pages') || '[]');
      const pIdx = localPages.findIndex(p => p.id === page.id);
      if (pIdx > -1) {
        localPages[pIdx] = { ...localPages[pIdx], routineGroups: newGroups };
        localStorage.setItem('local_pages', JSON.stringify(localPages));
      }
    }
  };

  const handleAddCompany = (name) => {
    if (!name || !name.trim()) return;
    const clean = name.trim();
    if (!customGroups.includes(clean)) {
      const updated = [...customGroups, clean];
      handleSaveGroups(updated);
    }
  };

  const handleRemoveCompany = (name) => {
    const updated = customGroups.filter(c => c.trim().toLowerCase() !== name.trim().toLowerCase());
    handleSaveGroups(updated);
    if (selectedCompanyFilter.trim().toLowerCase() === name.trim().toLowerCase()) {
      setSelectedCompanyFilter('all');
    }
  };

  const handleTopAddSubmit = (e) => {
    if (e) e.preventDefault();
    if (!topNewCompanyName.trim()) return;
    handleAddCompany(topNewCompanyName);
    setTopNewCompanyName('');
    setIsTopAddingCompany(false);
  };

  return (
    <div className="flex flex-col h-full gap-4 pb-4">
      {/* Barra de Filtro e Gestão de Agrupamentos */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1 py-1">
        {/* Filtros por Empresa */}
        <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar py-1">
          <button
            type="button"
            onClick={() => setSelectedCompanyFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
              selectedCompanyFilter === 'all'
                ? 'bg-[#46B594] text-black shadow-[0_0_12px_rgba(70,181,148,0.3)]'
                : 'bg-[var(--bg-card)] text-gray-400 hover:text-[var(--text-primary)] border border-[var(--border-primary)]'
            }`}
          >
            <Layers size={13} />
            <span>Todas</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
              selectedCompanyFilter === 'all' ? 'bg-black/20 text-black font-bold' : 'bg-[var(--bg-hover)] text-gray-400'
            }`}>
              {companyCounts.all}
            </span>
          </button>

          {allCompanies.map(company => {
            const theme = getCompanyTheme(company);
            const isSelected = selectedCompanyFilter === company;
            const count = companyCounts[company] || 0;

            return (
              <button
                key={company}
                type="button"
                onClick={() => setSelectedCompanyFilter(isSelected ? 'all' : company)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all border ${
                  isSelected
                    ? `${theme.bg} ${theme.text} ${theme.border} ring-1 shadow-sm`
                    : 'bg-[var(--bg-card)] text-gray-400 hover:text-[var(--text-primary)] border-[var(--border-primary)]'
                }`}
                style={{ borderColor: isSelected ? theme.accent : undefined }}
              >
                <div 
                  className="w-2 h-2 rounded-full flex-shrink-0"
                  style={{ backgroundColor: theme.accent }}
                />
                <span className="truncate max-w-[120px]">{company}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                  isSelected ? 'bg-white/10 text-white font-bold' : 'bg-[var(--bg-hover)] text-gray-400'
                }`}>
                  {count}
                </span>
              </button>
            );
          })}

          {companyCounts.__ungrouped__ > 0 && (
            <button
              type="button"
              onClick={() => setSelectedCompanyFilter(selectedCompanyFilter === '__ungrouped__' ? 'all' : '__ungrouped__')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all border ${
                selectedCompanyFilter === '__ungrouped__'
                  ? 'bg-slate-700 text-white border-slate-500'
                  : 'bg-[var(--bg-card)] text-gray-400 hover:text-[var(--text-primary)] border-[var(--border-primary)]'
              }`}
            >
              <Folder size={12} />
              <span>Geral</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-[var(--bg-hover)] text-gray-400">
                {companyCounts.__ungrouped__}
              </span>
            </button>
          )}
        </div>

        {/* Botões de Ação Direita */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {isTopAddingCompany ? (
            <form onSubmit={handleTopAddSubmit} className="flex items-center gap-1.5 bg-[var(--bg-card)] p-1 rounded-lg border border-[#46B594]/50 shadow-sm">
              <input 
                type="text" 
                className="clean-input px-2.5 py-1 text-xs font-medium w-44" 
                placeholder="Nome da empresa..." 
                value={topNewCompanyName}
                onChange={(e) => setTopNewCompanyName(e.target.value)}
                autoFocus
              />
              <button type="submit" className="px-2.5 py-1 bg-[#46B594] text-black font-bold text-xs rounded hover:bg-[#3ca081] transition-all">
                Criar
              </button>
              <button type="button" onClick={() => { setIsTopAddingCompany(false); setTopNewCompanyName(''); }} className="px-2 py-1 text-xs text-gray-400 hover:text-[var(--text-primary)]">
                <X size={12} />
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setIsTopAddingCompany(true)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#46B594] hover:bg-[#3ca081] text-black flex items-center gap-1.5 transition-all shadow-[0_0_10px_rgba(70,181,148,0.25)]"
            >
              <Plus size={14} strokeWidth={2.5} />
              <span>Nova Empresa</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsManageGroupsOpen(true)}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-primary)] flex items-center gap-1.5 transition-all shadow-sm"
          >
            <Building size={13} className="text-[#46B594]" />
            <span>Gerenciar</span>
          </button>
        </div>
      </div>

      {/* Colunas dos Dias da Semana */}
      <div className="flex-1 flex gap-5 items-start overflow-x-auto custom-scrollbar pb-2">
        {diasSemanaRotina.map(day => {
          const dayTasks = filteredTasks
            .filter(t => t.dayOfWeek === day)
            .sort((a, b) => (priorityOrder[a.priority || 'medium'] || 99) - (priorityOrder[b.priority || 'medium'] || 99));

          return (
            <RoutineColumn 
              key={day} 
              day={day} 
              tasks={dayTasks} 
              allCompanies={selectedCompanyFilter === 'all' ? allCompanies : (selectedCompanyFilter === '__ungrouped__' ? [] : [selectedCompanyFilter])}
              groupByCompany={groupByCompany}
              onEdit={onEdit} 
              onNew={onNew} 
              onDrop={onDrop} 
              onToggleCheck={onToggleCheck}
              onOpenManageGroups={() => setIsManageGroupsOpen(true)}
              onAddCompany={handleAddCompany}
              onRemoveCompany={handleRemoveCompany}
            />
          );
        })}
      </div>

      {/* Modal para Gerenciar Caixas de Empresas */}
      <RoutineGroupsModal
        isOpen={isManageGroupsOpen}
        onClose={() => setIsManageGroupsOpen(false)}
        page={page}
        onSaveGroups={handleSaveGroups}
      />
    </div>
  );
};

const DailyRoutineBoard = ({ tasks, onEdit, onNew, onToggleCheck }) => {
  const sortedTasks = useMemo(() => {
    return [...tasks].sort((a, b) => {
      const timeA = a.startTime || '00:00';
      const timeB = b.startTime || '00:00';
      return timeA.localeCompare(timeB);
    });
  }, [tasks]);

  const activeTasks = sortedTasks.filter(t => !t.isDone);
  const completedTasks = sortedTasks.filter(t => t.isDone);
  const totalTasks = sortedTasks.length;
  const completedCount = completedTasks.length;
  const percentComplete = totalTasks > 0 ? Math.round((completedCount / totalTasks) * 100) : 0;

  const totalMinutes = useMemo(() => {
    let mins = 0;
    sortedTasks.forEach(t => {
      if (t.duration) {
        const num = parseInt(t.duration, 10);
        if (!isNaN(num)) {
          if (String(t.duration).toLowerCase().includes('h')) {
            const hrs = parseFloat(t.duration);
            if (!isNaN(hrs)) mins += Math.round(hrs * 60);
          } else {
            mins += num;
          }
        }
      } else if (t.startTime && t.endTime) {
        const [sh, sm] = t.startTime.split(':').map(Number);
        const [eh, em] = t.endTime.split(':').map(Number);
        if (!isNaN(sh) && !isNaN(sm) && !isNaN(eh) && !isNaN(em)) {
          const diff = (eh * 60 + em) - (sh * 60 + sm);
          if (diff > 0) mins += diff;
        }
      }
    });
    return mins;
  }, [sortedTasks]);

  const formatTotalTime = (mins) => {
    if (mins <= 0) return '0 min';
    const hrs = Math.floor(mins / 60);
    const remainingMins = mins % 60;
    if (hrs > 0 && remainingMins > 0) return `${hrs}h ${remainingMins}m`;
    if (hrs > 0) return `${hrs}h`;
    return `${mins} min`;
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-24">
      {/* Resumo Estético */}
      <div className="clean-card p-6 flex flex-col md:flex-row items-center gap-6 justify-between bg-gradient-to-br from-[var(--bg-card)] to-[var(--bg-primary)] border-[var(--border-primary)] shadow-md">
        <div className="flex-1 w-full space-y-2">
          <h3 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
            <Sparkles className="text-amber-400" size={18} />
            <span>Resumo da Rotina Diária</span>
          </h3>
          <p className="text-xs text-[var(--text-secondary)]">
            {totalTasks > 0 
              ? `Você concluiu ${completedCount} de ${totalTasks} tarefas planejadas para hoje (${percentComplete}%).`
              : 'Defina os horários e tarefas da sua rotina diária para começar.'
            }
          </p>
          {totalTasks > 0 && (
            <div className="w-full bg-[var(--bg-hover)] rounded-full h-2 overflow-hidden border border-[var(--border-primary)] mt-2">
              <div 
                className="bg-gradient-to-r from-[#46B594] to-[#00A3AD] h-full transition-all duration-500 ease-out" 
                style={{ width: `${percentComplete}%` }}
              />
            </div>
          )}
        </div>
        <div className="flex gap-4 flex-shrink-0 w-full md:w-auto">
          <div className="flex-1 md:flex-initial clean-card p-3 text-center bg-[var(--bg-modal)] min-w-[100px]">
            <div className="text-xl font-extrabold text-[#00A3AD]">{formatTotalTime(totalMinutes)}</div>
            <div className="text-[9px] font-bold text-gray-500 uppercase tracking-wider">Tempo Total</div>
          </div>
          <div className="flex-1 md:flex-initial clean-card p-3 text-center bg-[var(--bg-modal)] min-w-[100px]">
            <div className="text-xl font-extrabold text-[#46B594]">{completedCount} / {totalTasks}</div>
            <div className="text-[9px] font-bold text-gray-500 uppercase tracking-wider">Concluídas</div>
          </div>
        </div>
      </div>

      {/* Timeline Principal */}
      <div className="relative">
        {sortedTasks.length === 0 ? (
          <div className="text-center py-16 border-2 border-dashed border-[var(--border-primary)] rounded-xl bg-[var(--bg-card)]/50 flex flex-col items-center justify-center">
            <div className="p-4 rounded-full bg-[var(--bg-hover)] text-slate-500 mb-3"><Clock size={36} /></div>
            <p className="text-[var(--text-secondary)] font-medium text-sm mb-4">Nenhum item agendado na sua rotina diária.</p>
            <Button onClick={() => onNew(null, { startTime: '08:00', endTime: '09:00' })} variant="primary">
              Adicionar Primeiro Bloco
            </Button>
          </div>
        ) : (
          <div className="relative border-l border-[var(--border-primary)] ml-4 md:ml-36 pl-8 md:pl-10 space-y-6 py-2">
            {sortedTasks.map((t) => {
              const pConfig = priorityConfig[t.priority] || priorityConfig.medium;
              const isDone = !!t.isDone;

              return (
                <div key={t.id} className="relative group animate-in fade-in duration-200">
                  {/* Left Side (Time slot) - Absolute on Desktop, inline on Mobile */}
                  <div className="hidden md:flex absolute right-full mr-8 top-1 flex-col items-end w-28 text-right">
                    <span className={`text-sm font-bold ${isDone ? 'text-gray-500 line-through' : 'text-[var(--text-primary)]'}`}>
                      {t.startTime || '00:00'}
                    </span>
                    <span className="text-xs text-[var(--text-secondary)] mt-0.5">
                      {t.endTime ? `Até ${t.endTime}` : ''}
                    </span>
                    {t.duration && (
                      <span className="text-[9px] font-semibold text-[#00A3AD] bg-[#00A3AD]/10 px-2 py-0.5 rounded border border-[#00A3AD]/25 mt-1.5 inline-block">
                        ⏱️ {t.duration}
                      </span>
                    )}
                  </div>

                  {/* Timeline node */}
                  <div className={`absolute -left-[37px] md:-left-[45px] top-1.5 w-3.5 h-3.5 rounded-full border-2 transition-all duration-300 flex items-center justify-center z-10 ${
                    isDone 
                      ? 'bg-[#46B594] border-[#46B594] text-[#0B0D0F]' 
                      : 'bg-[var(--bg-primary)] border-gray-600 group-hover:border-[#00A3AD] group-hover:scale-110'
                  }`}>
                    {isDone && <Check size={8} strokeWidth={3} />}
                  </div>

                  {/* Task Card */}
                  <div 
                    onClick={() => onEdit(t)}
                    className={`clean-card p-4 cursor-pointer flex flex-col gap-2.5 transition-all relative ${
                      isDone 
                        ? 'opacity-65 bg-[var(--bg-hover)]' 
                        : 'hover:shadow-sm'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      {/* Title & Checkbox */}
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <div 
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleCheck(t);
                          }}
                          className={`w-4.5 h-4.5 rounded border flex items-center justify-center mt-0.5 transition-colors cursor-pointer flex-shrink-0 ${
                            isDone 
                              ? 'bg-[#46B594] border-[#46B594] text-[#0B0D0F]' 
                              : 'border-[var(--border-input)] hover:border-[#00A3AD]'
                          }`}
                        >
                          {isDone && <Check size={10} strokeWidth={3} />}
                        </div>
                        <div className="min-w-0">
                          <h4 className={`text-sm font-semibold truncate leading-snug ${
                            isDone ? 'text-[var(--text-secondary)] line-through' : 'text-[var(--text-primary)]'
                          }`}>
                            {t.title}
                          </h4>
                          {/* Mobile-only time slots */}
                          <div className="flex flex-wrap gap-2 mt-1 md:hidden text-xs text-[var(--text-secondary)] font-medium">
                            <span>{t.startTime || '00:00'}{t.endTime ? ` - ${t.endTime}` : ''}</span>
                            {t.duration && <span className="text-[#00A3AD]">• ⏱️ {t.duration}</span>}
                          </div>
                        </div>
                      </div>

                      {/* Priority and metadata */}
                      <div className="flex items-center gap-2 self-start sm:self-center flex-shrink-0">
                        <span className={`text-[9px] font-semibold px-2 py-0.5 rounded border uppercase tracking-wider ${pConfig.bg} ${pConfig.text} ${pConfig.border}`}>
                          {pConfig.label}
                        </span>
                      </div>
                    </div>

                    {/* Assignees */}
                    {t.assignees && t.assignees.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pl-7 border-t border-[var(--border-primary)]/40 pt-2.5 mt-0.5">
                        {t.assignees.map((name, i) => {
                          const assigneeName = typeof name === 'string' ? name : (name.name || 'User');
                          return (
                            <span key={i} className={`text-[9px] px-2 py-0.5 rounded font-medium flex items-center gap-1 border border-transparent ${getTagColor(assigneeName)}`}>
                              <span className="w-1 h-1 rounded-full bg-current opacity-75"></span>
                              {assigneeName}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Floating Add Button */}
      {sortedTasks.length > 0 && (
        <div className="flex justify-center">
          <Button 
            onClick={() => onNew(null, { startTime: '08:00', endTime: '09:00' })} 
            variant="secondary" 
            icon={Plus}
            className="shadow-sm border-[var(--border-primary)] hover:border-[#00A3AD]/50 text-xs px-4"
          >
            Adicionar Bloco de Horário
          </Button>
        </div>
      )}
    </div>
  );
};


const StrategySection = ({ pageId, strategyData, page, user }) => {
  const defaultSections = [{ id: 'brand_persona', title: 'Personalidade da Marca', icon: 'Target' }, { id: 'archetype', title: 'Arquétipo', icon: 'Star' }, { id: 'target_audience', title: 'Público Alvo - Dores', icon: 'User' }, { id: 'voice_tone', title: 'Tom de voz', icon: 'MessageCircle' }, { id: 'content_strategy', title: 'Estratégia de Conteúdo', icon: 'Target' }, { id: 'ideas_box', title: 'Caixa de ideias', icon: 'Lightbulb' }];
  const sections = useMemo(() => { if (strategyData && Array.isArray(strategyData) && strategyData.length > 0) { return strategyData; } return defaultSections.map(def => ({ ...def, blocks: [], isOpen: false })); }, [strategyData]);
  const icons = { Target: Target, Star: Star, User: Users, MessageCircle: MessageCircle, Lightbulb: Lightbulb };
  const spaceMembers = useMemo(() => getSpaceMembers(page, user), [page, user]);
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
    <div className="mt-8 space-y-6 pb-24">
      <div className="flex items-center justify-between mb-2"><div className="flex items-center gap-3"><Layout size={24} className="text-[#00A3AD]" /><h2 className="text-2xl font-semibold text-[var(--text-primary)] tracking-tight">Planejamento Estratégico</h2></div><Button onClick={addSection} variant="secondary" icon={Plus} className="text-xs h-10 px-4">Nova Seção</Button></div>
      <div className="grid grid-cols-1 gap-5">
        {sections.map((section, index) => {
          const Icon = icons[section.icon] || Target;
          return (
            <div key={section.id} className={`clean-card group transition-all duration-300 ${section.isOpen ? 'ring-1 ring-[#00A3AD]/30 shadow-[0_0_15px_rgba(0,163,173,0.15)]' : ''}`}>
              <div className="px-6 py-4 flex justify-between items-center cursor-pointer" onClick={() => updateSection(index, {isOpen: !section.isOpen})}>
                <div className="flex items-center gap-4 font-semibold text-base text-[var(--text-primary)] flex-1" onClick={(e) => e.stopPropagation()}><div className="bg-[var(--bg-hover)] p-2 rounded-lg text-[#00A3AD]"><Icon size={18}/></div><input className="bg-transparent outline-none border-b border-transparent hover:border-[var(--border-primary)] focus:border-[#00A3AD] w-full transition-colors py-1 text-[var(--text-primary)]" value={section.title} onChange={(e) => updateSectionTitle(index, e.target.value)} onClick={(e) => e.stopPropagation()}/></div>
                <div className="flex items-center gap-3 ml-4" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center gap-3 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                        {section.isOpen && (
                            <div className="flex gap-2 mr-4 border-r border-[var(--border-primary)] pr-4">
                                <button onClick={() => addBlock(index, 'text')} className="p-2 hover:bg-[var(--bg-hover)] rounded-lg text-slate-400 hover:text-[#00A3AD] transition-colors" title="Adicionar Texto"><Type size={16}/></button>
                                <button onClick={() => addBlock(index, 'list')} className="p-2 hover:bg-[var(--bg-hover)] rounded-lg text-slate-400 hover:text-[#00A3AD] transition-colors" title="Adicionar Lista"><List size={16}/></button>
                                <button onClick={() => addBlock(index, 'toggle')} className="p-2 hover:bg-[var(--bg-hover)] rounded-lg text-slate-400 hover:text-[#00A3AD] transition-colors" title="Sanfona"><ChevronRight size={16}/></button>
                            </div>
                        )}
                        <button onClick={(e) => moveSection(index, -1, e)} disabled={index === 0} className="p-2 clean-button rounded-lg disabled:opacity-30 text-slate-400 hover:text-white"><ArrowUp size={14}/></button>
                        <button onClick={(e) => moveSection(index, 1, e)} disabled={index === sections.length - 1} className="p-2 clean-button rounded-lg disabled:opacity-30 text-slate-400 hover:text-white"><ArrowDown size={14}/></button>
                        <button onClick={() => deleteSection(index)} className="p-2 clean-button rounded-lg text-red-400 hover:text-red-500"><Trash2 size={14}/></button>
                    </div>
                    <div onClick={() => updateSection(index, {isOpen: !section.isOpen})} className="p-2 cursor-pointer hover:bg-[var(--bg-hover)] rounded-full transition-colors"><ChevronDown size={20} className={`transform transition-transform duration-300 ${section.isOpen ? 'rotate-180 text-[#00A3AD]' : 'text-slate-400'}`} /></div>
                </div>
              </div>
              {section.isOpen && <div className="px-6 pb-6 pt-2 border-t border-[var(--border-primary)]">{(section.blocks || []).map((block, bIdx) => <NotionBlock key={block.id} block={block} assignees={spaceMembers} onUpdate={(u) => { const nb = [...section.blocks]; nb[bIdx] = u; updateSection(index, {blocks: nb}); }} onDelete={() => { const nb = section.blocks.filter(b=>b.id!==block.id); updateSection(index, {blocks: nb}); }} />)}{(!section.blocks?.length) && <div className="text-center py-8 border-2 border-dashed border-[var(--border-primary)] rounded-xl cursor-pointer hover:bg-[var(--bg-hover)] transition-colors" onClick={() => addBlock(index, 'text')}><p className="text-sm font-medium text-slate-400">Clique para adicionar conteúdo</p></div>}</div>}
            </div>
          );
        })}
      </div>
      {sections.length === 0 && (<div className="text-center py-12 border-2 border-dashed border-[var(--border-primary)] rounded-xl"><p className="text-slate-400 font-medium mb-4">Comece seu planejamento estratégico agora.</p><Button onClick={addSection} variant="primary">Criar Primeira Seção</Button></div>)}
    </div>
  );
};

// --- 8. MODAIS ---

const RoutineModal = ({ task, onClose, pageId, pageType, suggestedAssignees = [], suggestedCompanies = [] }) => {
  const [title, setTitle] = useState(task?.title || '');
  const [day, setDay] = useState(task?.dayOfWeek || 'Segunda');
  const [company, setCompany] = useState(task?.company || '');
  const [startTime, setStartTime] = useState(task?.startTime || '08:00');
  const [endTime, setEndTime] = useState(task?.endTime || '09:00');
  const [duration, setDuration] = useState(task?.duration || '');
  const [priority, setPriority] = useState(task?.priority || 'medium');
  const [isDone, setIsDone] = useState(task?.isDone || false);
  const [assignees, setAssignees] = useState(task?.assignees || []);
  const [newAssignee, setNewAssignee] = useState('');

  useEffect(() => {
    if (pageType === 'daily_routine' && startTime && endTime) {
      const [sh, sm] = startTime.split(':').map(Number);
      const [eh, em] = endTime.split(':').map(Number);
      if (!isNaN(sh) && !isNaN(sm) && !isNaN(eh) && !isNaN(em)) {
        const diff = (eh * 60 + em) - (sh * 60 + sm);
        if (diff > 0) {
          const hrs = Math.floor(diff / 60);
          const mins = diff % 60;
          if (hrs > 0 && mins > 0) setDuration(`${hrs}h ${mins}min`);
          else if (hrs > 0) setDuration(`${hrs}h`);
          else setDuration(`${diff} min`);
        }
      }
    }
  }, [startTime, endTime, pageType]);

  const handleAddAssignee = (e) => { if (e.key === 'Enter' && newAssignee.trim()) { e.preventDefault(); setAssignees([...assignees, newAssignee.trim()]); setNewAssignee(''); } };
  const removeAssignee = (index) => { setAssignees(assignees.filter((_, i) => i !== index)); };
  
  const handleSave = async () => { 
    if (!title.trim()) return; 
    const payload = { 
      title, 
      priority, 
      isDone, 
      assignees,
      company: (company || '').trim(),
      updatedAt: serverTimestamp() 
    }; 
    if (pageType === 'daily_routine') {
      payload.startTime = startTime;
      payload.endTime = endTime;
      payload.duration = duration;
    } else {
      payload.dayOfWeek = day;
    }
    try {
      if (task?.id) { 
        await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'pages', pageId, 'tasks', task.id), payload); 
      } else { 
        await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'pages', pageId, 'tasks'), { ...payload, createdAt: serverTimestamp() }); 
      } 
    } catch (err) {
      console.error("Erro ao salvar tarefa da rotina:", err);
      window.alert("Não foi possível salvar a tarefa. Verifique a conexão e tente de novo.");
      return;
    }
    onClose(); 
  };

  const filteredSuggestions = suggestedAssignees
    .filter(s => !assignees.includes(typeof s === 'string' ? s : s.name))
    .map(s => typeof s === 'string' ? s : (s.name || 'User'));

  return (
    <Modal isOpen={true} onClose={onClose} title={task?.id ? "Editar Tarefa" : "Nova Tarefa"}>
      <div className="p-6 space-y-6">
        <div>
          <label className="block text-xs font-semibold text-slate-400 mb-2 tracking-wider">O que precisa ser feito?</label>
          <MentionInput className="w-full text-2xl font-semibold text-[var(--text-primary)] border-b border-[var(--border-primary)] focus:border-[#46B594] outline-none py-2 bg-transparent placeholder-[var(--text-muted)] transition-colors" placeholder="Ex: Stories do dia (@ para mencionar)" value={title} onChange={setTitle} assignees={suggestedAssignees} autoFocus />
        </div>

        {/* Campo de Empresa / Agrupamento */}
        <div>
          <label className="block text-xs font-semibold text-slate-400 mb-2 tracking-wider">Empresa / Agrupamento</label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
              <Building size={16} />
            </div>
            <input 
              type="text" 
              list="companies-datalist"
              className="clean-input w-full pl-10 pr-3 py-3 font-medium text-sm" 
              placeholder="Digite ou escolha a empresa (ex: Acme Corp)..." 
              value={company} 
              onChange={e => setCompany(e.target.value)} 
            />
            <datalist id="companies-datalist">
              {suggestedCompanies.map(c => <option key={c} value={c} />)}
            </datalist>
          </div>
          {suggestedCompanies.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5 items-center">
              <span className="text-[10px] text-slate-400 font-semibold mr-1">Sugestões:</span>
              {suggestedCompanies.map((c, i) => {
                const theme = getCompanyTheme(c);
                const isSelected = company.trim().toLowerCase() === c.trim().toLowerCase();
                return (
                  <button 
                    type="button"
                    key={i} 
                    onClick={() => setCompany(isSelected ? '' : c)} 
                    className={`text-xs px-2.5 py-1 rounded-md font-semibold transition-all flex items-center gap-1.5 border ${
                      isSelected ? `${theme.bg} ${theme.text} ${theme.border} ring-1` : 'bg-[var(--bg-button-secondary)] text-[var(--text-button-secondary)] border-[var(--border-primary)] hover:border-gray-500'
                    }`}
                  >
                    <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: theme.accent }} />
                    {c}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {pageType === 'daily_routine' ? (
          <>
            <div className="grid grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-2 tracking-wider">Horário de Início</label>
                <input 
                  type="time" 
                  className="clean-input w-full p-3 font-medium cursor-pointer" 
                  value={startTime} 
                  onChange={e => setStartTime(e.target.value)} 
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-2 tracking-wider">Horário de Fim</label>
                <input 
                  type="time" 
                  className="clean-input w-full p-3 font-medium cursor-pointer" 
                  value={endTime} 
                  onChange={e => setEndTime(e.target.value)} 
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-2 tracking-wider">Duração Estimada</label>
                <input 
                  type="text" 
                  className="clean-input w-full p-3 font-medium" 
                  placeholder="Ex: 60 min" 
                  value={duration} 
                  onChange={e => setDuration(e.target.value)} 
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-2 tracking-wider">Prioridade</label>
                <select className="clean-input w-full p-3 font-medium cursor-pointer" value={priority} onChange={e => setPriority(e.target.value)}><option value="urgent" className="bg-[var(--bg-card)] text-[var(--text-primary)]">Urgente</option><option value="high" className="bg-[var(--bg-card)] text-[var(--text-primary)]">Alta</option><option value="medium" className="bg-[var(--bg-card)] text-[var(--text-primary)]">Média</option><option value="low" className="bg-[var(--bg-card)] text-[var(--text-primary)]">Baixa</option></select>
              </div>
            </div>
          </>
        ) : (
          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-2 tracking-wider">Dia da Semana</label>
              <select className="clean-input w-full p-3 font-medium cursor-pointer" value={day} onChange={e => setDay(e.target.value)}>{diasSemanaRotina.map(d => <option key={d} value={d} className="bg-[var(--bg-card)] text-[var(--text-primary)]">{d}</option>)}</select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-2 tracking-wider">Prioridade</label>
              <select className="clean-input w-full p-3 font-medium cursor-pointer" value={priority} onChange={e => setPriority(e.target.value)}><option value="urgent" className="bg-[var(--bg-card)] text-[var(--text-primary)]">Urgente</option><option value="high" className="bg-[var(--bg-card)] text-[var(--text-primary)]">Alta</option><option value="medium" className="bg-[var(--bg-card)] text-[var(--text-primary)]">Média</option><option value="low" className="bg-[var(--bg-card)] text-[var(--text-primary)]">Baixa</option></select>
            </div>
          </div>
        )}
        <div>
           <label className="block text-xs font-semibold text-slate-400 mb-2 tracking-wider">Para quem é?</label>
           <div className="flex flex-wrap gap-2 mb-3">{assignees.map((name, i) => (<span key={i} className={`px-3 py-1 rounded text-xs font-semibold flex items-center gap-2 border border-[var(--border-primary)] ${getTagColor(typeof name === 'string' ? name : 'User')}`}>{typeof name === 'string' ? name : 'User'}<button onClick={() => removeAssignee(i)} className="hover:text-bold bg-bold/10 rounded-full p-0.5"><X size={10}/></button></span>))}</div>
           <input className="clean-input w-full p-3" placeholder="Digite o nome..." value={newAssignee} onChange={e => setNewAssignee(e.target.value)} onKeyDown={handleAddAssignee} />
           {filteredSuggestions.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                 <span className="text-[10px] text-slate-400 font-semibold mr-1 self-center">Sugestões:</span>
                 {filteredSuggestions.map((s, i) => (
                    <button key={i} onClick={() => { setAssignees([...assignees, s]); }} className="text-xs bg-[var(--bg-button-secondary)] hover:bg-[var(--bg-button-secondary-hover)] px-3 py-1 rounded transition-colors text-[var(--text-button-secondary)] font-medium border border-[var(--border-primary)]">
                       {s}
                    </button>
                 ))}
              </div>
           )}
        </div>
        <div className="flex items-center gap-3 pt-4 border-t border-[var(--border-primary)]"><input type="checkbox" id="taskDone" checked={isDone} onChange={e => setIsDone(e.target.checked)} className="w-5 h-5 text-[#46B594] rounded focus:ring-[#46B594] border-[var(--border-input)] bg-[var(--bg-input)]" /><label htmlFor="taskDone" className="text-sm font-semibold text-slate-300 cursor-pointer select-none">Marcar como concluído</label></div>
        <div className="flex justify-end gap-3 pt-4 border-t border-[var(--border-primary)]">{task?.id && <Button variant="danger" onClick={async () => { if(window.confirm("Excluir?")) { await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'pages', pageId, 'tasks', task.id)); onClose(); } }}>Excluir</Button>}<Button onClick={handleSave}>Salvar</Button></div>
      </div>
    </Modal>
  );
};

const TaskModal = ({ task, onClose, user, page, pageId }) => {
  const initialBlocks = useMemo(() => { if (task?.script && Array.isArray(task.script)) return task.script; if (typeof task?.script === 'string' && task.script) return [{type: 'text', content: task.script, id: '1'}]; return [{type: 'text', content: '', id: '1'}]; }, [task]);
  
  const [data, setData] = useState({ 
      title: task?.title || '', 
      status: task?.status || 'ideas', 
      date: task?.date || '', 
      endDate: task?.endDate || task?.date || '',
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
  const assignees = useMemo(() => getSpaceMembers(page, user), [page, user]);
  
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editCommentText, setEditCommentText] = useState('');
  const [saveState, setSaveState] = useState('idle'); // idle | saving | error | toobig | notitle
  const initialDataRef = useRef(JSON.stringify(data));
  const isDirty = () => JSON.stringify(data) !== initialDataRef.current;

  const setStartDate = (val) => setData(prev => ({ ...prev, date: val, endDate: (!prev.endDate || (val && prev.endDate < val)) ? val : prev.endDate }));
  const setEndDate = (val) => setData(prev => ({ ...prev, endDate: (val && prev.date && val < prev.date) ? prev.date : val }));

  useEffect(() => { if (!task.id) return; const q = query(collection(db, 'artifacts', appId, 'public', 'data', 'pages', pageId, 'tasks', task.id, 'comments'), orderBy('createdAt', 'desc')); return onSnapshot(q, s => setExistingComments(s.docs.map(d => ({ id: d.id, ...d.data() })))); }, [pageId, task.id]);
  useEffect(() => { const handleOpenComment = (e) => { const comment = existingComments.find(c => c.highlightId === e.detail); if (comment) setViewingComment(comment); else setIsCommentBoxOpen(true); }; window.addEventListener('openComment', handleOpenComment); return () => window.removeEventListener('openComment', handleOpenComment); }, [existingComments]);

  useEffect(() => {
      if (!task.id) return;
      const q = query(collection(db, 'artifacts', appId, 'public', 'data', 'pages', pageId, 'tasks', task.id, 'history'), orderBy('savedAt', 'desc'));
      return onSnapshot(q, (s) => setHistory(s.docs.map(d => ({ id: d.id, ...d.data() }))));
  }, [pageId, task.id]);

  const captureSelection = (source) => { const text = window.getSelection().toString(); if (text) setSelectedContext({ text, source }); };
  
  const handleSaveTask = async () => { 
      if (saveState === 'saving') return;
      if (!data.title.trim()) { setSaveState('notitle'); return; } 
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
      if (estimateSize(payload) > FIRESTORE_SAFE_SIZE) { setSaveState('toobig'); return; }
      setSaveState('saving');
      
      let targetTaskId = task.id;

      try {
      if (task.id) { 
          await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'pages', pageId, 'tasks', task.id, 'history'), {
              ...payload,
              savedBy: user.displayName || user.email,
              savedAt: serverTimestamp()
          });
          await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'pages', pageId, 'tasks', task.id), payload); 
      } else { 
          const docRef = await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'pages', pageId || page.id, 'tasks'), { ...payload, createdAt: serverTimestamp() }); 
          targetTaskId = docRef.id;
      }
      } catch (err) {
          console.error("Erro ao salvar tarefa:", err);
          setSaveState('error');
          return;
      }
      initialDataRef.current = JSON.stringify(data);

      const senderName = user.displayName || user.email.split('@')[0];

      // Notificar alteração de responsável
      if (data.assignee && data.assignee !== task?.assignee) {
          sendNotification({
              toEmail: data.assignee,
              title: "Você é responsável por uma tarefa",
              message: `${senderName} te definiu como responsável pela tarefa "${data.title}".`,
              pageId: pageId || page?.id,
              taskId: targetTaskId,
              type: 'assignment',
              fromUser: user
          });
      }

      // Notificar alteração de status
      if (task?.id && data.status !== task?.status) {
          const newStatusName = statusLabels[data.status] || data.status;
          const statusMsg = `${senderName} alterou o status da tarefa "${data.title}" para "${newStatusName}".`;
          if (data.assignee && data.assignee !== user.email) {
              sendNotification({
                  toEmail: data.assignee,
                  title: "Status de tarefa alterado",
                  message: statusMsg,
                  pageId: pageId || page?.id,
                  taskId: targetTaskId,
                  type: 'status_change',
                  fromUser: user
              });
          }
          if (page?.creatorEmail && page.creatorEmail !== user.email && page.creatorEmail !== data.assignee) {
              sendNotification({
                  toEmail: page.creatorEmail,
                  title: "Status de tarefa alterado",
                  message: statusMsg,
                  pageId: pageId || page?.id,
                  taskId: targetTaskId,
                  type: 'status_change',
                  fromUser: user
              });
          }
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

  // Fechar pelo X, Esc ou clicando fora: não perde o que foi editado
  const handleClose = async () => {
      if (!isDirty()) { onClose(); return; }
      if (!data.title.trim()) {
          if (window.confirm("Este item está sem título e não pode ser salvo. Descartar as alterações?")) onClose();
          else setSaveState('notitle');
          return;
      }
      await handleSaveTask();
  };

  const emojis = ['👍', '👀', '✅', '🔥', '❤️', '🚀', '⚠️', '📝', '✨', '🎉', '🐛', '📅', '💡', '🎨', '📷', '🎥', '💻', '📈', '💰', '🔴', '🟡', '🟢'];
  const currentReplies = viewingComment ? existingComments.filter(c => c.parentId === viewingComment.id).sort((a,b) => (a.createdAt?.seconds || 0) - (b.createdAt?.seconds || 0)) : [];

  return (
    <Modal isOpen={true} onClose={handleClose} title="" size="lg">
      <div className="max-w-6xl mx-auto px-8 pb-24 pt-8 relative">
        <div className="flex space-x-6 border-b border-[var(--border-primary)] mb-8">
            <button onClick={() => setActiveTab('content')} className={`pb-3 text-sm font-semibold transition-all ${activeTab === 'content' ? 'border-b-2 border-[#00A3AD] text-[#00A3AD]' : 'text-slate-400 hover:text-[var(--text-primary)]'}`}>Conteúdo</button>
            <button onClick={() => setActiveTab('history')} className={`pb-3 text-sm font-semibold transition-all ${activeTab === 'history' ? 'border-b-2 border-[#00A3AD] text-[#00A3AD]' : 'text-slate-400 hover:text-[var(--text-primary)]'}`}>Histórico</button>
        </div>

        {activeTab === 'content' ? (
            <>
                <div className="absolute top-2 left-0 flex flex-col gap-1 z-30"><button onClick={() => setShowEmojiPicker(!showEmojiPicker)} className="text-xs flex items-center gap-2 text-slate-400 hover:text-[var(--text-primary)] transition-colors py-1 clean-button px-3 rounded-full border-[var(--border-primary)]">{data.icon ? <span className="text-2xl">{data.icon}</span> : <><Smile size={16}/> Ícone</>}</button>{showEmojiPicker && (<div className="absolute top-full left-0 mt-2 bg-[var(--bg-card)] border border-[var(--border-primary)] shadow-2xl rounded-xl p-3 grid grid-cols-5 gap-2 w-56 animate-in fade-in zoom-in">{emojis.map(e => <button key={e} onClick={() => { setData({...data, icon: e}); setShowEmojiPicker(false); }} className="hover:bg-[var(--bg-hover)] p-2 rounded-lg text-xl transition-colors">{e}</button>)}<button onClick={() => { setData({...data, icon: ''}); setShowEmojiPicker(false); }} className="col-span-5 text-xs text-red-400 hover:bg-red-500/10 p-2 rounded-lg mt-1 font-semibold">Remover</button></div>)}</div>
                <div className="h-12"></div><MentionInput className="text-5xl font-semibold text-[var(--text-primary)] w-full outline-none placeholder-[var(--text-muted)] bg-transparent mb-10 mt-2 tracking-tight" placeholder="Sem Título (@ para mencionar)" value={data.title || ''} onChange={val => setData({...data, title: val})} assignees={assignees} />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10 clean-surface bg-[var(--bg-card)] border border-[var(--border-primary)] p-6 rounded-xl">
                    <div className="space-y-2">
                        <PropertyRow icon={CheckSquare} label="Status"><select className="bg-transparent hover:bg-[var(--bg-hover)] rounded-lg px-3 py-1.5 outline-none cursor-pointer w-full text-sm font-semibold text-[var(--text-primary)] transition-colors" value={data.status} onChange={e => setData({...data, status: e.target.value})}>{Object.entries(statusLabels).map(([k, v]) => <option key={k} value={k} className="bg-[var(--bg-card)] text-[var(--text-primary)]">{v}</option>)}</select></PropertyRow>
                        <PropertyRow icon={Target} label="Tipo"><select className="bg-transparent hover:bg-[var(--bg-hover)] rounded-lg px-3 py-1.5 outline-none cursor-pointer w-full text-sm font-semibold text-[var(--text-primary)] transition-colors" value={data.contentType} onChange={e => setData({...data, contentType: e.target.value})}>{Object.entries(contentTypes).map(([k, v]) => <option key={k} value={k} className="bg-[var(--bg-card)] text-[var(--text-primary)]">{v.label}</option>)}</select></PropertyRow>
                    </div>
                    <div className="space-y-2">
                        <PropertyRow icon={User} label="Responsável"><select className="bg-transparent hover:bg-[var(--bg-hover)] rounded-lg px-3 py-1.5 outline-none cursor-pointer w-full text-sm font-semibold text-[var(--text-primary)] transition-colors" value={data.assignee} onChange={e => setData({...data, assignee: e.target.value})}><option value="" className="bg-[var(--bg-card)] text-[var(--text-primary)]">Sem responsável</option>{assignees.map((p, i) => <option key={i} value={p.email} className="bg-[var(--bg-card)] text-[var(--text-primary)]">{p.name}</option>)}</select></PropertyRow>
                        <PropertyRow icon={Calendar} label="Período">
                             <div className="flex flex-wrap items-center gap-1.5 w-full">
                                <input type="date" className="bg-transparent hover:bg-[var(--bg-hover)] rounded border border-[var(--border-input)] px-2 py-1 outline-none cursor-pointer text-xs font-semibold text-[var(--text-primary)] transition-colors w-[115px] focus:border-[#46B594] focus:ring-1 focus:ring-[#46B594]" value={data.date || ''} onChange={e => setStartDate(e.target.value)} title="Data Início"/>
                                <span className="text-slate-400 text-[10px] font-bold tracking-wider px-1">ATÉ</span>
                                <input type="date" className="bg-transparent hover:bg-[var(--bg-hover)] rounded border border-[var(--border-input)] px-2 py-1 outline-none cursor-pointer text-xs font-semibold text-[var(--text-primary)] transition-colors w-[115px] focus:border-[#46B594] focus:ring-1 focus:ring-[#46B594]" value={data.endDate || ''} min={data.date || undefined} onChange={e => setEndDate(e.target.value)} title="Data Fim"/>
                             </div>
                        </PropertyRow>
                    </div>
                </div>
                <hr className="border-[var(--border-primary)] mb-10"/>
                {task.id && <CommentsSection pageId={pageId} taskId={task.id} user={user} selectedContext={selectedContext} onClearContext={() => setSelectedContext(null)} assignees={assignees} />}
                <NotionEditor blocks={data.content} assignees={assignees} onChange={(newBlocks) => setData(prev => ({...prev, content: newBlocks}))} onAddComment={task.id ? (id, text) => setSelectedContext({ text, source: 'Roteiro', highlightId: id }) : undefined} pageId={pageId} />
                <div className="mt-12 pt-8 border-t border-[var(--border-primary)]"><div className="flex justify-between items-center mb-4"><div className="flex items-center gap-3 text-slate-400 text-xs font-semibold tracking-widest"><Type size={16}/> Legenda (Instagram/TikTok)</div><button onClick={() => captureSelection('Legenda')} className="text-xs font-semibold text-[#00A3AD] bg-[#00A3AD]/10 px-3 py-1.5 rounded-lg hover:bg-[#00A3AD] hover:text-white transition-all">Comentar Legenda</button></div><MentionInput className="w-full p-6 text-sm resize-y text-[var(--text-primary)] leading-relaxed bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-xl" placeholder="Escreva a legenda do post aqui... (@ para mencionar)" rows={6} value={data.caption || ''} onChange={val => setData({...data, caption: val})} assignees={assignees} /></div>
            </>
        ) : (
            <div className="space-y-6">
                <h3 className="font-semibold text-[var(--text-primary)] flex items-center gap-3 text-lg"><History size={20}/> Versões Anteriores</h3>
                <p className="text-sm text-slate-400">O histórico é salvo automaticamente a cada salvamento manual.</p>
                {history.length === 0 && <div className="text-slate-400 text-sm italic py-8 text-center clean-card rounded-xl bg-[var(--bg-card)] border border-[var(--border-primary)]">Nenhum histórico encontrado.</div>}
                {history.map(h => (
                    <div key={h.id} className="clean-card rounded-xl p-5 flex justify-between items-center group hover:bg-[var(--bg-hover)] transition-colors bg-[var(--bg-card)] border border-[var(--border-primary)]">
                        <div>
                            <div className="font-semibold text-sm text-[var(--text-primary)] mb-1">{h.savedBy || 'Usuário'}</div>
                            <div className="text-xs text-slate-400 font-medium">{h.savedAt?.seconds ? new Date(h.savedAt.seconds * 1000).toLocaleString() : 'Data desconhecida'}</div>
                            <div className="text-xs text-slate-300 mt-2 font-light italic">{h.title}</div>
                        </div>
                        <button onClick={() => restoreVersion(h)} className="flex items-center gap-2 text-xs font-semibold text-[#00A3AD] border border-[#00A3AD] px-4 py-2 rounded-lg hover:bg-[#00A3AD] hover:text-white transition-all">
                            <RotateCcw size={14}/> Restaurar
                        </button>
                    </div>
                ))}
            </div>
        )}

        <div className="fixed bottom-0 left-0 right-0 bg-[var(--bg-sidebar)]/90 backdrop-blur-md border-t border-[var(--border-primary)] p-6 flex justify-between items-center z-40 md:pl-[30%] lg:pl-[35%]">
            <div className={`text-xs font-semibold flex items-center gap-2 ${saveState === 'error' || saveState === 'toobig' || saveState === 'notitle' ? 'text-rose-400' : 'text-slate-400'}`}><CheckSquare size={14}/> {{
                saving: 'Salvando...',
                error: 'Não foi possível salvar. Verifique a conexão e tente de novo.',
                toobig: 'O item ficou grande demais (limite de 1 MB). Remova ou reduza alguma imagem.',
                notitle: 'Dê um título ao item para salvar.',
            }[saveState] || 'As alterações são salvas ao clicar em Salvar ou ao fechar.'}</div>
            <div className="flex gap-4 mr-8">
                {task.id && <Button variant="danger" onClick={async () => { if(window.confirm("Excluir?")) { await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'pages', pageId, 'tasks', task.id)); onClose(); } }}>Excluir</Button>}
                <Button onClick={handleSaveTask} disabled={saveState === 'saving'}>{saveState === 'saving' ? 'Salvando...' : 'Salvar & Fechar'}</Button>
            </div>
        </div>
      </div>
    </Modal>
  );
};

// --- 8. COMPONENTES DE PÁGINA DE DOCUMENTO ---

const ContentDocumentView = ({ page, user, onEditPage }) => {
  const [activeTab, setActiveTab] = useState('doc'); // 'doc' | 'forms'
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [registeredUsers, setRegisteredUsers] = useState([]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');

  const [blocks, setBlocks] = useState(() => {
    return page.content || [{ id: '1', type: 'text', content: '' }];
  });
  const [title, setTitle] = useState(() => {
    return page.title || '';
  });

  const [syncStatus, setSyncStatus] = useState('saved'); // 'saved' | 'saving' | 'error'
  const [activeUsers, setActiveUsers] = useState([]);

  const lastSavedContentRef = useRef(JSON.stringify(page.content || [{ id: '1', type: 'text', content: '' }]));
  const lastSavedTitleRef = useRef(page.title || '');
  const isTypingRef = useRef(false);
  const typingTimerRef = useRef(null);
  const currentPageIdRef = useRef(page.id);

  // Troca de página: inicializa os dados
  useEffect(() => {
    if (page.id !== currentPageIdRef.current) {
      currentPageIdRef.current = page.id;
      const initialBlocks = page.content || [{ id: '1', type: 'text', content: '' }];
      const initialTitle = page.title || '';
      setBlocks(initialBlocks);
      setTitle(initialTitle);
      lastSavedContentRef.current = JSON.stringify(initialBlocks);
      lastSavedTitleRef.current = initialTitle;
      isTypingRef.current = false;
      setSyncStatus('saved');
    }
  }, [page.id, page.content, page.title]);

  // Atualização remota de outros usuários (sem conflitar com digitação local)
  useEffect(() => {
    if (page.id === currentPageIdRef.current && !isTypingRef.current) {
      const remoteContentStr = JSON.stringify(page.content || []);
      if (page.content && remoteContentStr !== lastSavedContentRef.current) {
        lastSavedContentRef.current = remoteContentStr;
        setBlocks(page.content);
      }
      if (page.title !== undefined && page.title !== lastSavedTitleRef.current) {
        lastSavedTitleRef.current = page.title;
        setTitle(page.title);
      }
    }
  }, [page.content, page.title, page.id]);

  useEffect(() => {
    if (!user || !page) return;
    const presenceRef = doc(db, 'artifacts', appId, 'public', 'data', 'pages', page.id, 'presence', user.uid);
    const updatePresence = async () => { 
      try {
        await setDoc(presenceRef, { uid: user.uid, name: user.displayName || user.email.split('@')[0], email: user.email, lastSeen: serverTimestamp(), photoURL: user.photoURL || null }, { merge: true }); 
      } catch (e) {
        console.warn("Falha ao atualizar presença:", e);
      }
    };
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
    }, (error) => console.warn("Falha ao monitorar presença:", error));
  }, [page.id]);

  useEffect(() => {
    if (isShareModalOpen) {
      getDocs(query(collection(db, 'artifacts', appId, 'public', 'data', 'users'))).then(s => setRegisteredUsers(s.docs.map(d => d.data()))).catch(e => console.warn("Erro ao buscar usuários:", e));
    }
  }, [isShareModalOpen]);

  // Salvar alterações com debounce
  const handleBlocksChange = useCallback((newBlocks) => {
    setBlocks(newBlocks);
    isTypingRef.current = true;
    setSyncStatus('saving');
  }, []);

  const handleTitleChange = useCallback((e) => {
    const newTitle = e.target.value;
    setTitle(newTitle);
    isTypingRef.current = true;
    setSyncStatus('saving');
  }, []);

  // Guarda o estado mais recente para salvar ao sair da página antes do salvamento automático
  const pendingRef = useRef(null);
  useEffect(() => {
    return () => {
      const pending = pendingRef.current;
      if (pending) {
        updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'pages', pending.pageId), { title: pending.title, content: pending.blocks, updatedAt: serverTimestamp() })
          .catch(e => console.error("Erro ao salvar documento ao sair:", e));
      }
    };
  }, []);

  useEffect(() => {
    const currentBlocksStr = JSON.stringify(blocks);
    const hasContentChanged = currentBlocksStr !== lastSavedContentRef.current;
    const hasTitleChanged = title !== lastSavedTitleRef.current;

    if (!hasContentChanged && !hasTitleChanged) {
      return;
    }

    if (page.id !== currentPageIdRef.current) return;
    if (estimateSize({ title, content: blocks }) > FIRESTORE_SAFE_SIZE) { pendingRef.current = null; setSyncStatus('toobig'); return; }

    setSyncStatus('saving');
    isTypingRef.current = true;
    pendingRef.current = { pageId: page.id, title, blocks };

    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);

    typingTimerRef.current = setTimeout(async () => {
      pendingRef.current = null;
      try {
        await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'pages', page.id), {
          title,
          content: blocks,
          updatedAt: serverTimestamp()
        });
        lastSavedContentRef.current = currentBlocksStr;
        lastSavedTitleRef.current = title;
        setSyncStatus('saved');
      } catch (e) {
        console.error("Erro ao salvar documento no Firestore:", e);
        setSyncStatus('error');
      } finally {
        isTypingRef.current = false;
      }
    }, 1200);

    return () => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    };
  }, [blocks, title, page.id]);

  const inviteUser = async (u) => { await addCollaboratorToPage(page, u.name, u.email); };

  const handleManualInvite = async () => {
    const ok = await addCollaboratorToPage(page, inviteName, inviteEmail);
    if (ok) { setInviteEmail(''); setInviteName(''); }
  };

  return (
    <div className="flex flex-col h-full bg-[var(--bg-primary)]">
      {/* Top bar header */}
      <div className="px-8 py-4 border-b border-[var(--border-primary)] bg-[var(--bg-sidebar)] flex justify-between items-center sticky top-0 z-20">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2.5">
            {page.imageIcon ? (
              <img src={page.imageIcon} className="w-7 h-7 rounded-md object-cover border border-[var(--border-primary)] shadow-sm" alt="" />
            ) : (
              <span className="text-2xl leading-none">{page.emoji || '📝'}</span>
            )}
            <h1 className="font-semibold text-lg text-[var(--text-primary)] tracking-tight truncate max-w-xs md:max-w-md">
              {title || page.title || 'Sem título'}
            </h1>
            {(page.createdBy === user.uid || user.email === ADMIN_EMAIL) && onEditPage && (
              <button onClick={onEditPage} className="p-1 rounded text-gray-400 hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors ml-1" title="Editar Espaço">
                <Edit2 size={13} />
              </button>
            )}
          </div>

          <div className="flex -space-x-1.5 ml-2">
            {activeUsers.filter(u => u.uid !== user.uid).map(u => (
              <div key={u.uid} className="w-7 h-7 rounded-full border border-[var(--presence-border)] bg-[var(--presence-bg)] text-[var(--text-primary)] flex items-center justify-center text-[9px] font-semibold relative shadow-sm z-10" title={`${u.name} (Online)`}>
                {(u.name?.[0] || 'U').toUpperCase()}
                <span className="absolute bottom-0 right-0 w-2 h-2 bg-green-500 rounded-full border border-[var(--presence-border)]"></span>
              </div>
            ))}
          </div>

          <button onClick={() => setIsShareModalOpen(true)} className="px-2.5 py-1.5 rounded-md flex items-center gap-1.5 text-xs font-semibold text-gray-300 transition-all hover:bg-[var(--bg-hover)] border border-[var(--border-input)] bg-transparent" title="Convidar Membros">
            <UserPlus size={14} /> <span className="hidden md:inline">Convidar</span>
          </button>
        </div>

        <div className="flex gap-4 items-center">
          {/* Navegação por Abas: Documento / Formulários */}
          <div className="flex bg-[var(--bg-hover)] p-0.5 rounded-md border border-[var(--border-primary)] gap-0.5">
            <button
              type="button"
              onClick={() => setActiveTab('doc')}
              className={`px-3 py-1 rounded-md transition-all text-xs font-semibold flex items-center gap-1.5 ${activeTab === 'doc' ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm' : 'text-gray-400 hover:text-[var(--text-primary)]'}`}
            >
              <FileText size={13} />
              <span>Documento</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('forms')}
              className={`px-3 py-1 rounded-md transition-all text-xs font-semibold flex items-center gap-1.5 ${activeTab === 'forms' ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm' : 'text-gray-400 hover:text-[var(--text-primary)]'}`}
            >
              <FileQuestion size={13} />
              <span>Formulários</span>
            </button>
          </div>

          <div className="text-xs font-semibold text-[var(--text-secondary)] bg-[var(--bg-card)] px-3 py-1.5 rounded-full shadow-sm border border-[var(--border-primary)] hidden sm:flex items-center gap-1.5">
            {syncStatus === 'saving' ? (
              <>
                <Loader2 size={12} className="animate-spin text-[#00A3AD]" />
                <span>Salvando...</span>
              </>
            ) : syncStatus === 'error' ? (
              <span className="text-rose-400">Erro ao salvar</span>
            ) : syncStatus === 'toobig' ? (
              <span className="text-rose-400">Documento grande demais (limite 1 MB): reduza imagens</span>
            ) : (
              <span>Todas as alterações salvas ☁️</span>
            )}
          </div>
        </div>
      </div>

      {/* Main Body */}
      <div className="flex-1 overflow-y-auto custom-scrollbar bg-[var(--bg-primary)] p-6 md:p-10">
        {activeTab === 'doc' ? (
          <div className="max-w-4xl mx-auto relative min-h-[70vh]">
            <input 
              className="text-4xl md:text-5xl font-bold text-[var(--text-primary)] w-full outline-none placeholder-[var(--text-muted)] bg-transparent mb-10 tracking-tight" 
              value={title} 
              onChange={handleTitleChange} 
              placeholder="Título do Documento" 
            />
            <NotionEditor 
              blocks={blocks} 
              onChange={handleBlocksChange} 
              assignees={page.collaborators || []} 
              pageId={page.id}
            />
          </div>
        ) : (
          <div className="max-w-6xl mx-auto">
            <FormsSection page={page} user={user} />
          </div>
        )}
      </div>

      {/* Modal de Convidar Membros */}
      <Modal isOpen={isShareModalOpen} onClose={() => setIsShareModalOpen(false)} title="Convidar Membros para o Documento">
        <div className="p-6 space-y-6">
          <div className="mb-4">
            <h4 className="text-xs font-semibold text-gray-400 mb-3 tracking-widest uppercase">Participantes Atuais</h4>
            <div className="space-y-2 bg-[var(--bg-primary)] border border-[var(--border-primary)] rounded-lg p-3 max-h-40 overflow-y-auto custom-scrollbar">
              {!page.collaborators?.length && <p className="text-xs text-gray-400 italic p-2 text-center">Nenhum participante adicional ainda.</p>}
              {page.collaborators?.map((u, i) => (
                <div key={i} className="flex items-center justify-between p-3 bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-lg shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#00A3AD] to-[#46B594] text-white flex items-center justify-center text-xs font-semibold">{(u.name?.[0] || 'U').toUpperCase()}</div>
                    <div>
                      <div className="text-sm font-semibold text-[var(--text-primary)]">{u.name}</div>
                      <div className="text-xs text-gray-500">{u.email}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-[#46B594] text-[10px] font-semibold bg-[#46B594]/10 px-3 py-1 rounded-full border border-[#46B594]/20">
                    <Check size={12} /> <span>No Espaço</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-[var(--border-primary)]">
            <h4 className="text-xs font-semibold text-gray-400 tracking-widest uppercase">Convidar por E-mail</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input 
                className="clean-input p-2.5 text-xs font-medium" 
                placeholder="Nome do membro" 
                value={inviteName} 
                onChange={e => setInviteName(e.target.value)} 
              />
              <input 
                className="clean-input p-2.5 text-xs font-medium" 
                placeholder="E-mail" 
                type="email" 
                value={inviteEmail} 
                onChange={e => setInviteEmail(e.target.value)} 
              />
            </div>
            <Button onClick={handleManualInvite} className="w-full text-xs">
              <Plus size={14} className="mr-1" /> Adicionar Membro
            </Button>
          </div>

          <div className="space-y-2 pt-2 border-t border-[var(--border-primary)]">
            <h4 className="text-xs font-semibold text-gray-400 tracking-widest uppercase">Usuários Cadastrados</h4>
            <div className="max-h-48 overflow-y-auto bg-[var(--bg-primary)] border border-[var(--border-primary)] rounded-lg p-2 custom-scrollbar space-y-1.5">
              {registeredUsers
                .filter(u => !page.collaborators?.some(c => c.email === u.email) && u.email !== user.email)
                .map(u => (
                  <div key={u.uid || u.email} className="flex justify-between items-center p-2.5 bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-lg hover:border-[#00A3AD] transition-all">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#46B594] to-[#00A3AD] text-black flex items-center justify-center text-xs font-semibold">{(u.name?.[0] || 'U').toUpperCase()}</div>
                      <div>
                        <div className="font-semibold text-xs text-[var(--text-primary)]">{u.name}</div>
                        <div className="text-[11px] text-gray-500">{u.email}</div>
                      </div>
                    </div>
                    <button onClick={() => inviteUser(u)} className="p-1.5 rounded-md text-[#00A3AD] hover:bg-[var(--bg-hover)] transition-colors" title="Convidar">
                      <Plus size={16} />
                    </button>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};

// --- 8.5 COMPONENTES DO MÓDULO DE FORMULÁRIOS ---

const FormBuilderModal = ({ isOpen, onClose, pageId, formToEdit = null, user }) => {
  const [title, setTitle] = useState(formToEdit?.title || 'Formulário de Briefing');
  const [description, setDescription] = useState(formToEdit?.description || 'Por favor, responda às perguntas abaixo para iniciarmos o projeto.');
  const [emoji, setEmoji] = useState(formToEdit?.emoji || '📋');
  const [status, setStatus] = useState(formToEdit?.status || 'active');
  const [saving, setSaving] = useState(false);
  const [saveAsTemplate, setSaveAsTemplate] = useState(false);
  const [templates, setTemplates] = useState([]);
  const [showTemplates, setShowTemplates] = useState(false);
  const [questions, setQuestions] = useState(formToEdit?.questions || [
    {
      id: 'q_1',
      title: 'Qual é o objetivo principal do projeto?',
      type: 'paragraph',
      required: true,
      options: [],
      optionsBranching: {},
      conditionEnabled: false,
      conditionQuestionId: '',
      conditionValue: ''
    },
    {
      id: 'q_2',
      title: 'Qual o público-alvo principal?',
      type: 'short_text',
      required: true,
      options: [],
      optionsBranching: {},
      conditionEnabled: false,
      conditionQuestionId: '',
      conditionValue: ''
    },
    {
      id: 'q_3',
      title: 'Qual é a urgência de entrega?',
      type: 'radio',
      required: false,
      options: ['Alta (1 a 2 semanas)', 'Média (1 mês)', 'Baixa (Sem prazo rígido)'],
      optionsBranching: {},
      conditionEnabled: false,
      conditionQuestionId: '',
      conditionValue: ''
    }
  ]);

  useEffect(() => {
    if (formToEdit) {
      setTitle(formToEdit.title || '');
      setDescription(formToEdit.description || '');
      setEmoji(formToEdit.emoji || '📋');
      setStatus(formToEdit.status || 'active');
      setQuestions(formToEdit.questions || []);
    } else {
      setTitle('Formulário de Briefing');
      setDescription('Por favor, responda às perguntas abaixo para iniciarmos o projeto.');
      setEmoji('📋');
      setStatus('active');
      setQuestions([
        { id: 'q_1', title: 'Qual é o objetivo principal do projeto?', type: 'paragraph', required: true, options: [], optionsBranching: {}, conditionEnabled: false, conditionQuestionId: '', conditionValue: '' },
        { id: 'q_2', title: 'Qual o público-alvo principal?', type: 'short_text', required: true, options: [], optionsBranching: {}, conditionEnabled: false, conditionQuestionId: '', conditionValue: '' },
        { id: 'q_3', title: 'Qual é a urgência de entrega?', type: 'radio', required: false, options: ['Alta (1 a 2 semanas)', 'Média (1 mês)', 'Baixa (Sem prazo rígido)'], optionsBranching: {}, conditionEnabled: false, conditionQuestionId: '', conditionValue: '' }
      ]);
    }
    setSaveAsTemplate(false);
    setShowTemplates(false);
  }, [formToEdit, isOpen]);

  // Load global templates
  useEffect(() => {
    if (!isOpen) return;
    const q = query(
      collection(db, 'artifacts', appId, 'public', 'data', 'form_templates'),
      orderBy('createdAt', 'desc')
    );
    const unsub = onSnapshot(q, (snap) => {
      setTemplates(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, () => {});
    return () => unsub();
  }, [isOpen]);

  const loadTemplate = (tpl) => {
    setTitle(tpl.title || '');
    setDescription(tpl.description || '');
    setEmoji(tpl.emoji || '📋');
    setQuestions((tpl.questions || []).map(q => ({ ...q, id: 'q_' + Date.now() + '_' + Math.random().toString(36).slice(2) })));
    setShowTemplates(false);
  };

  const addQuestion = (afterIndex = null) => {
    const newQ = {
      id: 'q_' + Date.now(),
      title: '',
      type: 'short_text',
      required: false,
      options: ['Opção 1', 'Opção 2'],
      optionsBranching: {},
      conditionEnabled: false,
      conditionQuestionId: '',
      conditionValue: ''
    };
    if (afterIndex === null || afterIndex === undefined) {
      setQuestions(prev => [...prev, newQ]);
    } else {
      setQuestions(prev => {
        const updated = [...prev];
        updated.splice(afterIndex + 1, 0, newQ);
        return updated;
      });
    }
  };

  const updateQuestion = (index, field, value) => {
    const updated = [...questions];
    updated[index] = { ...updated[index], [field]: value };
    setQuestions(updated);
  };

  const removeQuestion = (index) => {
    setQuestions(questions.filter((_, i) => i !== index));
  };

  const moveQuestion = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= questions.length) return;
    const updated = [...questions];
    const [moved] = updated.splice(index, 1);
    updated.splice(targetIndex, 0, moved);
    setQuestions(updated);
  };

  const addOption = (qIndex) => {
    const updated = [...questions];
    const opts = updated[qIndex].options || [];
    updated[qIndex].options = [...opts, `Opção ${opts.length + 1}`];
    setQuestions(updated);
  };

  const updateOption = (qIndex, optIndex, value) => {
    const updated = [...questions];
    updated[qIndex].options[optIndex] = value;
    setQuestions(updated);
  };

  const removeOption = (qIndex, optIndex) => {
    const updated = [...questions];
    updated[qIndex].options = updated[qIndex].options.filter((_, i) => i !== optIndex);
    if (updated[qIndex].optionsBranching) {
      const newBranching = { ...updated[qIndex].optionsBranching };
      delete newBranching[optIndex];
      updated[qIndex].optionsBranching = newBranching;
    }
    setQuestions(updated);
  };

  const handleSave = async () => {
    if (!title.trim()) return alert('Insira um título para o formulário.');
    if (questions.length === 0) return alert('Adicione pelo menos uma pergunta.');

    setSaving(true);
    try {
      const data = {
        title,
        description,
        emoji,
        status,
        questions,
        updatedAt: serverTimestamp()
      };

      if (formToEdit?.id) {
        await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'pages', pageId, 'forms', formToEdit.id), data);
      } else {
        await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'pages', pageId, 'forms'), {
          ...data,
          createdBy: user.uid,
          creatorName: user.displayName || user.email?.split('@')[0],
          createdAt: serverTimestamp()
        });
      }

      // Save as global template if requested
      if (saveAsTemplate) {
        await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'form_templates'), {
          title,
          description,
          emoji,
          questions,
          createdBy: user.uid,
          creatorName: user.displayName || user.email?.split('@')[0],
          createdAt: serverTimestamp()
        });
      }

      onClose();
    } catch (e) {
      console.error("Erro ao salvar formulário:", e);
      alert("Erro ao salvar formulário. Tente novamente.");
    } finally {
      setSaving(false);
    }
  };

  const questionTypes = [
    { id: 'short_text', label: 'Texto Curto' },
    { id: 'paragraph', label: 'Texto Longo (Parágrafo)' },
    { id: 'radio', label: 'Escolha Única' },
    { id: 'checkbox', label: 'Múltipla Escolha' },
    { id: 'dropdown', label: 'Lista Suspensa' },
    { id: 'rating', label: 'Avaliação (1-5 ⭐)' },
    { id: 'date', label: 'Data' },
    { id: 'link', label: 'Link / URL' }
  ];

  const quickEmojis = ['📋', '📝', '⚡', '🎯', '🚀', '💡', '💬', '⭐', '📊', '🔍'];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={formToEdit ? "Editar Formulário" : "Criar Novo Formulário"} size="lg">
      <div className="p-6 space-y-6">

        {/* Template picker — only when creating new */}
        {!formToEdit && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setShowTemplates(prev => !prev)}
              className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl border text-xs font-semibold transition-all ${
                showTemplates
                  ? 'bg-[#00A3AD]/10 border-[#00A3AD]/40 text-[#00A3AD]'
                  : 'bg-[var(--bg-hover)] border-[var(--border-primary)] text-[var(--text-secondary)] hover:border-[#00A3AD]/30 hover:text-[#00A3AD]'
              }`}
            >
              <span className="flex items-center gap-2">
                <Layers size={14} />
                Carregar Modelo Padrão
                {templates.length > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-[#00A3AD]/15 text-[#00A3AD] text-[10px] font-bold">{templates.length}</span>
                )}
              </span>
              <ChevronDown size={14} className={`transition-transform ${showTemplates ? 'rotate-180' : ''}`} />
            </button>

            {showTemplates && (
              <div className="rounded-xl border border-[#00A3AD]/20 overflow-hidden bg-[var(--bg-card)] animate-in fade-in slide-in-from-top-2 duration-150">
                {templates.length === 0 ? (
                  <div className="p-6 text-center text-xs text-gray-400">
                    <Layers size={24} className="mx-auto mb-2 opacity-40" />
                    <p>Nenhum modelo salvo ainda.</p>
                    <p className="text-[11px] mt-1 opacity-70">Salve um formulário como modelo para reutilizá-lo aqui.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-[var(--border-primary)]/50 max-h-64 overflow-y-auto custom-scrollbar">
                    {templates.map(tpl => (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => loadTemplate(tpl)}
                        className="w-full text-left px-4 py-3 hover:bg-[#00A3AD]/5 transition-colors flex items-center gap-3 group"
                      >
                        <span className="text-xl flex-shrink-0">{tpl.emoji || '📋'}</span>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-[#00A3AD] transition-colors truncate">{tpl.title}</div>
                          <div className="text-[11px] text-gray-400 truncate">{tpl.questions?.length || 0} pergunta(s) · por {tpl.creatorName || 'Anônimo'}</div>
                        </div>
                        <span className="flex-shrink-0 text-xs font-semibold text-[#00A3AD] opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                          <Download size={12} /> Usar
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <div className="clean-card p-5 bg-gradient-to-r from-[#00A3AD]/10 via-[var(--bg-card)] to-[var(--bg-card)] border border-[#00A3AD]/30 rounded-xl space-y-4">
          <div className="flex items-center gap-3">
            <div className="relative group">
              <span className="text-3xl p-2 bg-[var(--bg-hover)] rounded-lg cursor-pointer inline-block">{emoji}</span>
              <div className="absolute top-full left-0 mt-2 bg-[var(--bg-card)] border border-[var(--border-primary)] shadow-2xl rounded-xl p-2 grid grid-cols-5 gap-1.5 z-50 hidden group-hover:grid">
                {quickEmojis.map(e => <button key={e} onClick={() => setEmoji(e)} className="hover:bg-[var(--bg-hover)] p-1.5 rounded text-xl">{e}</button>)}
              </div>
            </div>
            <div className="flex-1">
              <input
                className="clean-input w-full text-xl font-bold bg-transparent border-b border-[var(--border-input)] px-2 py-1 focus:border-[#00A3AD]"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="Título do Formulário..."
              />
            </div>
            <select
              value={status}
              onChange={e => setStatus(e.target.value)}
              className="bg-[var(--bg-hover)] border border-[var(--border-input)] text-xs font-semibold px-3 py-1.5 rounded-lg text-[var(--text-primary)] cursor-pointer"
            >
              <option value="active">🟢 Ativo</option>
              <option value="draft">🟡 Rascunho</option>
            </select>
          </div>
          <textarea
            className="clean-input w-full text-xs text-[var(--text-secondary)] bg-transparent border border-[var(--border-input)] p-2.5 rounded-lg resize-y focus:border-[#00A3AD]"
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="Descrição ou orientações para o cliente..."
            rows={2}
          />
        </div>

        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-2">
              <FileQuestion size={14} className="text-[#00A3AD]" /> Perguntas ({questions.length})
            </h4>
            <Button variant="ghost" onClick={() => addQuestion()} className="text-xs text-[#00A3AD] hover:bg-[#00A3AD]/10">
              <Plus size={14} className="mr-1" /> Adicionar Pergunta
            </Button>
          </div>

          {questions.map((q, qIndex) => (
            <div key={q.id || qIndex} className="clean-card p-4 rounded-xl border border-[var(--border-primary)] space-y-3 relative group hover:border-[#00A3AD]/40 transition-all">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-[#00A3AD]/10 text-[#00A3AD] text-xs font-bold flex items-center justify-center">
                    {qIndex + 1}
                  </span>
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">Tipo:</span>
                  <select
                    value={q.type}
                    onChange={e => updateQuestion(qIndex, 'type', e.target.value)}
                    className="bg-[var(--bg-hover)] border border-[var(--border-input)] text-xs font-medium px-2.5 py-1 rounded-md text-[var(--text-primary)] cursor-pointer focus:border-[#00A3AD]"
                  >
                    {questionTypes.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
                  </select>
                </div>

                <div className="flex items-center gap-1">
                  <button onClick={() => moveQuestion(qIndex, -1)} disabled={qIndex === 0} className="p-1 text-gray-400 hover:text-[var(--text-primary)] disabled:opacity-30">
                    <ArrowUp size={14} />
                  </button>
                  <button onClick={() => moveQuestion(qIndex, 1)} disabled={qIndex === questions.length - 1} className="p-1 text-gray-400 hover:text-[var(--text-primary)] disabled:opacity-30">
                    <ArrowDown size={14} />
                  </button>
                  <button onClick={() => removeQuestion(qIndex)} className="p-1 text-gray-400 hover:text-rose-400">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              <input
                className="clean-input w-full p-2.5 text-sm font-semibold"
                placeholder="Escreva a sua pergunta aqui..."
                value={q.title}
                onChange={e => updateQuestion(qIndex, 'title', e.target.value)}
              />

              {['radio', 'dropdown'].includes(q.type) && (
                <div className="pl-4 space-y-2 border-l-2 border-[#00A3AD]/30 my-2">
                  <div className="text-[11px] font-semibold text-gray-400 flex justify-between items-center">
                    <span>Opções & Desvio de Fluxo:</span>
                  </div>
                  {(q.options || []).map((opt, optIndex) => (
                    <div key={optIndex} className="flex flex-wrap items-center gap-2">
                      <div className="w-3 h-3 rounded-full border border-[var(--border-input)] flex-shrink-0" />
                      <input
                        className="clean-input flex-1 p-1.5 text-xs font-medium min-w-[130px]"
                        value={opt}
                        onChange={e => updateOption(qIndex, optIndex, e.target.value)}
                        placeholder={`Opção ${optIndex + 1}`}
                      />
                      <div className="flex items-center gap-1 text-[11px]">
                        <span className="text-gray-500 font-medium">Ir para:</span>
                        <select
                          value={q.optionsBranching?.[optIndex] || 'next'}
                          onChange={e => {
                            const updatedBranching = { ...(q.optionsBranching || {}), [optIndex]: e.target.value };
                            updateQuestion(qIndex, 'optionsBranching', updatedBranching);
                          }}
                          className="clean-input p-1 text-[11px] font-semibold bg-[var(--bg-card)] text-[#00A3AD] max-w-[150px]"
                        >
                          <option value="next">Próxima pergunta</option>
                          {questions.slice(qIndex + 1).map((nextQ, nIdx) => (
                            <option key={nextQ.id || nIdx} value={nextQ.id}>
                              P{qIndex + nIdx + 2}: {nextQ.title ? (nextQ.title.length > 18 ? nextQ.title.substring(0, 18) + '...' : nextQ.title) : 'Sem título'}
                            </option>
                          ))}
                          <option value="submit">🏁 Finalizar Formulário</option>
                        </select>
                      </div>
                      <button onClick={() => removeOption(qIndex, optIndex)} className="text-gray-400 hover:text-rose-400 p-1">
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                  <button onClick={() => addOption(qIndex)} className="text-xs text-[#00A3AD] font-semibold hover:underline flex items-center gap-1 mt-1">
                    <Plus size={12} /> Adicionar Opção
                  </button>
                </div>
              )}

              {q.type === 'checkbox' && (
                <div className="pl-4 space-y-2 border-l-2 border-[#00A3AD]/30 my-2">
                  <div className="text-[11px] font-semibold text-gray-400">Opções de Resposta:</div>
                  {(q.options || []).map((opt, optIndex) => (
                    <div key={optIndex} className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-md border border-[var(--border-input)] flex-shrink-0" />
                      <input
                        className="clean-input flex-1 p-1.5 text-xs font-medium"
                        value={opt}
                        onChange={e => updateOption(qIndex, optIndex, e.target.value)}
                        placeholder={`Opção ${optIndex + 1}`}
                      />
                      <button onClick={() => removeOption(qIndex, optIndex)} className="text-gray-400 hover:text-rose-400 p-1">
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                  <button onClick={() => addOption(qIndex)} className="text-xs text-[#00A3AD] font-semibold hover:underline flex items-center gap-1 mt-1">
                    <Plus size={12} /> Adicionar Opção
                  </button>
                </div>
              )}

              {q.conditionEnabled && (
                <div className="p-3 bg-[var(--bg-primary)] rounded-xl border border-[#00A3AD]/30 space-y-2 animate-in fade-in">
                  <div className="text-[11px] font-bold text-[#00A3AD] flex items-center gap-1.5 uppercase tracking-wider">
                    <Sparkles size={13} /> Regra de Exibição Condicional
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-gray-400">Exibir apenas se a pergunta:</span>
                    <select
                      value={q.conditionQuestionId || ''}
                      onChange={e => updateQuestion(qIndex, 'conditionQuestionId', e.target.value)}
                      className="clean-input p-1.5 text-xs font-semibold bg-[var(--bg-card)] max-w-xs"
                    >
                      <option value="">Selecione pergunta anterior...</option>
                      {questions.slice(0, qIndex).map((prevQ, idx) => (
                        <option key={prevQ.id || idx} value={prevQ.id}>
                          P{idx + 1}: {prevQ.title || 'Sem título'}
                        </option>
                      ))}
                    </select>
                    <span className="text-gray-400">for igual a:</span>
                    <input
                      type="text"
                      placeholder="Valor / Opção exata..."
                      value={q.conditionValue || ''}
                      onChange={e => updateQuestion(qIndex, 'conditionValue', e.target.value)}
                      className="clean-input p-1.5 text-xs font-semibold flex-1 min-w-[130px]"
                    />
                  </div>
                </div>
              )}

              <div className="flex flex-wrap justify-between items-center pt-3 border-t border-[var(--border-primary)]/40 text-xs gap-3">
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 cursor-pointer text-gray-400 hover:text-[var(--text-primary)] font-medium">
                    <input
                      type="checkbox"
                      checked={q.required || false}
                      onChange={e => updateQuestion(qIndex, 'required', e.target.checked)}
                      className="rounded border-[var(--border-input)] text-[#00A3AD] focus:ring-[#00A3AD]"
                    />
                    <span>Obrigatória</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer text-gray-400 hover:text-[#00A3AD] font-medium">
                    <input
                      type="checkbox"
                      checked={q.conditionEnabled || false}
                      onChange={e => updateQuestion(qIndex, 'conditionEnabled', e.target.checked)}
                      className="rounded border-[var(--border-input)] text-[#00A3AD] focus:ring-[#00A3AD]"
                    />
                    <span className="flex items-center gap-1"><Sparkles size={13} /> Lógica Condicional</span>
                  </label>
                </div>

                <button
                  type="button"
                  onClick={() => addQuestion(qIndex)}
                  className="text-xs font-semibold text-[#00A3AD] hover:bg-[#00A3AD]/10 px-2.5 py-1 rounded-lg border border-[#00A3AD]/30 flex items-center gap-1 transition-all"
                >
                  <Plus size={12} /> Adicionar abaixo
                </button>
              </div>
            </div>
          ))}

          {questions.length === 0 ? (
            <div className="p-8 text-center clean-card border border-dashed border-[var(--border-primary)] rounded-xl text-gray-400 text-xs">
              Nenhuma pergunta adicionada ainda. Clique no botão abaixo para adicionar.
            </div>
          ) : (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => addQuestion()}
                className="w-full py-3.5 rounded-xl border-2 border-dashed border-[#00A3AD]/40 hover:border-[#00A3AD] bg-[#00A3AD]/5 hover:bg-[#00A3AD]/10 text-[#00A3AD] font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-sm group"
              >
                <Plus size={18} className="group-hover:scale-125 transition-transform" />
                <span>Adicionar Pergunta debaixo da última</span>
              </button>
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-[var(--border-primary)] space-y-3">
          {/* Save as template toggle */}
          <label className="flex items-center gap-3 cursor-pointer group px-1">
            <div
              onClick={() => setSaveAsTemplate(prev => !prev)}
              className={`relative w-10 h-5 rounded-full transition-colors flex-shrink-0 ${
                saveAsTemplate ? 'bg-[#00A3AD]' : 'bg-[var(--bg-hover)] border border-[var(--border-input)]'
              }`}
            >
              <div className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${
                saveAsTemplate ? 'translate-x-5' : 'translate-x-0'
              }`} />
            </div>
            <div className="flex flex-col">
              <span className={`text-xs font-semibold transition-colors ${
                saveAsTemplate ? 'text-[#00A3AD]' : 'text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]'
              }`}>
                <Layers size={12} className="inline mr-1" />
                Salvar como Modelo Padrão
              </span>
              <span className="text-[11px] text-gray-500">
                Disponibiliza este formulário como modelo reutilizável para novos projetos
              </span>
            </div>
          </label>

          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={onClose}>Cancelar</Button>
            <Button onClick={handleSave} loading={saving}>Salvar Formulário</Button>
          </div>
        </div>
      </div>
    </Modal>
  );
};

// Non-recursive visibility: compute a flat visibility array in one pass
const computeVisibleQuestions = (questions, answers) => {
  if (!questions || questions.length === 0) return [];
  // visibility[i] = true/false
  const visible = new Array(questions.length).fill(true);

  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    if (!q) { visible[i] = false; continue; }

    // Condition-based visibility
    if (q.conditionEnabled && q.conditionQuestionId) {
      const parentAnswer = answers[q.conditionQuestionId];
      if (parentAnswer === undefined || parentAnswer === null) {
        visible[i] = false;
        continue;
      }
      if (Array.isArray(parentAnswer)) {
        if (!parentAnswer.includes(q.conditionValue)) { visible[i] = false; continue; }
      } else {
        if (String(parentAnswer).trim().toLowerCase() !== String(q.conditionValue).trim().toLowerCase()) {
          visible[i] = false; continue;
        }
      }
    }

    // Branching: if a previous visible question branches past this one, hide it
    for (let j = 0; j < i; j++) {
      if (!visible[j]) continue;
      const prevQ = questions[j];
      const prevAns = answers[prevQ?.id];
      if (prevAns && ['radio', 'dropdown'].includes(prevQ?.type)) {
        const optIndex = (prevQ.options || []).indexOf(prevAns);
        if (optIndex !== -1 && prevQ.optionsBranching?.[optIndex]) {
          const targetAction = prevQ.optionsBranching[optIndex];
          if (targetAction === 'submit') {
            visible[i] = false; break;
          } else if (targetAction !== 'next' && targetAction) {
            const targetIdx = questions.findIndex(item => item.id === targetAction);
            if (targetIdx !== -1 && i > j && i < targetIdx) {
              visible[i] = false; break;
            }
          }
        }
      }
    }
  }

  return questions.filter((_, i) => visible[i]);
};

const ClientFormViewerModal = ({ isOpen, onClose, form, page, user }) => {
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setAnswers({});
    setIsSubmitted(false);
    setErrorMsg('');
  }, [form, isOpen]);

  const questions = useMemo(() => form?.questions || [], [form]);

  const visibleQuestions = useMemo(
    () => computeVisibleQuestions(questions, answers),
    [questions, answers]
  );

  const requiredQuestions = useMemo(
    () => visibleQuestions.filter(q => q.required),
    [visibleQuestions]
  );

  const progressPercent = useMemo(() => {
    if (requiredQuestions.length === 0) return 100;
    const completed = requiredQuestions.filter(q => {
      const val = answers[q.id];
      if (Array.isArray(val)) return val.length > 0;
      return val !== undefined && val !== null && String(val).trim() !== '';
    }).length;
    return Math.round((completed / requiredQuestions.length) * 100);
  }, [requiredQuestions, answers]);

  if (!isOpen || !form) return null;

  const handleAnswerChange = (qId, value) => {
    setAnswers(prev => ({ ...prev, [qId]: value }));
    if (errorMsg) setErrorMsg('');
  };

  const handleCheckboxChange = (qId, option, checked) => {
    const current = answers[qId] || [];
    let updated = [];
    if (checked) {
      updated = [...current, option];
    } else {
      updated = current.filter(o => o !== option);
    }
    handleAnswerChange(qId, updated);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const missing = requiredQuestions.filter(q => {
      const val = answers[q.id];
      if (Array.isArray(val)) return val.length === 0;
      return val === undefined || val === null || String(val).trim() === '';
    });

    if (missing.length > 0) {
      setErrorMsg(`Por favor, responda a pergunta obrigatória: "${missing[0].title || 'Pergunta sem título'}"`);
      return;
    }

    setSubmitting(true);
    try {
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'pages', page.id, 'forms', form.id, 'responses'), {
        answers,
        submittedAt: serverTimestamp(),
        formTitle: form.title,
        clientName: user?.displayName || 'Cliente',
        clientEmail: user?.email || 'cliente@exemplo.com'
      });

      if (page.creatorEmail) {
        sendNotification({
          toEmail: page.creatorEmail,
          title: "Formulário Respondido",
          message: `O cliente respondeu ao formulário "${form.title}" no espaço "${page.title}".`,
          pageId: page.id,
          type: 'form_response',
          fromUser: user
        });
      }

      setIsSubmitted(true);
    } catch (e) {
      console.error("Erro ao enviar resposta:", e);
      setErrorMsg("Erro ao enviar a resposta. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={form.title || "Formulário"} size="lg">
      <div className="p-6 max-w-3xl mx-auto space-y-6">
        {!isSubmitted ? (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="bg-gradient-to-r from-[#00A3AD]/20 via-[#46B594]/10 to-[var(--bg-card)] p-6 rounded-2xl border border-[#00A3AD]/30 shadow-lg space-y-3 relative overflow-hidden">
              <div className="flex items-center gap-3">
                <span className="text-4xl p-2.5 bg-[var(--bg-card)] rounded-xl border border-[var(--border-primary)] shadow-sm">{form.emoji || '📋'}</span>
                <div>
                  <h2 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">{form.title}</h2>
                  <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">{form.description}</p>
                </div>
              </div>

              {requiredQuestions.length > 0 && (
                <div className="pt-3 border-t border-[var(--border-primary)]">
                  <div className="flex justify-between items-center text-[10px] font-bold text-gray-400 mb-1">
                    <span>Progresso dos campos obrigatórios</span>
                    <span className="text-[#00A3AD]">{progressPercent}%</span>
                  </div>
                  <div className="w-full bg-[var(--bg-primary)] h-1.5 rounded-full overflow-hidden border border-[var(--border-primary)]">
                    <div className="bg-gradient-to-r from-[#00A3AD] to-[#46B594] h-full transition-all duration-300" style={{ width: `${progressPercent}%` }} />
                  </div>
                </div>
              )}
            </div>

            {errorMsg && (
              <div className="bg-rose-500/10 text-rose-400 p-3.5 rounded-xl text-xs font-semibold border border-rose-500/20 flex items-center gap-2 animate-in fade-in">
                <AlertCircle size={16} />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="space-y-5">
              {visibleQuestions.map((q, index) => (
                <div key={q.id || index} className="clean-card p-5 rounded-2xl border border-[var(--border-primary)] space-y-3 bg-[var(--bg-card)] hover:border-[#00A3AD]/30 transition-all shadow-sm animate-in fade-in">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[var(--text-primary)] leading-snug">
                      <span className="text-[#00A3AD] mr-1.5 font-bold">{index + 1}.</span>
                      {q.title || 'Pergunta sem título'}
                      {q.required && <span className="text-rose-400 ml-1 font-bold" title="Campo obrigatório">*</span>}
                    </h3>
                  </div>

                  {q.type === 'short_text' && (
                    <input
                      type="text"
                      className="clean-input w-full p-3 text-sm font-medium"
                      placeholder="Sua resposta..."
                      value={answers[q.id] || ''}
                      onChange={e => handleAnswerChange(q.id, e.target.value)}
                    />
                  )}

                  {q.type === 'paragraph' && (
                    <textarea
                      className="clean-input w-full p-3 text-sm font-medium resize-y"
                      placeholder="Sua resposta detalhada..."
                      rows={4}
                      value={answers[q.id] || ''}
                      onChange={e => handleAnswerChange(q.id, e.target.value)}
                    />
                  )}

                  {q.type === 'radio' && (
                    <div className="space-y-2 pt-1">
                      {(q.options || []).map((opt, oIdx) => (
                        <label key={oIdx} className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all text-xs font-medium ${answers[q.id] === opt ? 'bg-[#00A3AD]/10 border-[#00A3AD] text-[#00A3AD]' : 'bg-[var(--bg-primary)] border-[var(--border-primary)] hover:border-[var(--border-input)] text-[var(--text-primary)]'}`}>
                          <input
                            type="radio"
                            name={q.id}
                            checked={answers[q.id] === opt}
                            onChange={() => handleAnswerChange(q.id, opt)}
                            className="text-[#00A3AD] focus:ring-[#00A3AD]"
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  )}

                  {q.type === 'checkbox' && (
                    <div className="space-y-2 pt-1">
                      {(q.options || []).map((opt, oIdx) => {
                        const isChecked = (answers[q.id] || []).includes(opt);
                        return (
                          <label key={oIdx} className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all text-xs font-medium ${isChecked ? 'bg-[#46B594]/10 border-[#46B594] text-[#46B594]' : 'bg-[var(--bg-primary)] border-[var(--border-primary)] hover:border-[var(--border-input)] text-[var(--text-primary)]'}`}>
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={e => handleCheckboxChange(q.id, opt, e.target.checked)}
                              className="rounded text-[#46B594] focus:ring-[#46B594]"
                            />
                            <span>{opt}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}

                  {q.type === 'dropdown' && (
                    <select
                      className="clean-input w-full p-3 text-sm font-medium bg-[var(--bg-primary)] text-[var(--text-primary)] cursor-pointer"
                      value={answers[q.id] || ''}
                      onChange={e => handleAnswerChange(q.id, e.target.value)}
                    >
                      <option value="">Selecione uma opção...</option>
                      {(q.options || []).map((opt, oIdx) => <option key={oIdx} value={opt}>{opt}</option>)}
                    </select>
                  )}

                  {q.type === 'rating' && (
                    <div className="flex gap-2 py-2">
                      {[1, 2, 3, 4, 5].map(star => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => handleAnswerChange(q.id, star)}
                          className={`p-2 rounded-xl border transition-all flex items-center justify-center ${answers[q.id] >= star ? 'bg-amber-500/10 border-amber-500/30 text-amber-400 scale-105' : 'bg-[var(--bg-primary)] border-[var(--border-primary)] text-gray-500 hover:text-amber-300'}`}
                        >
                          <Star size={24} fill={answers[q.id] >= star ? "currentColor" : "none"} />
                        </button>
                      ))}
                    </div>
                  )}

                  {q.type === 'date' && (
                    <input
                      type="date"
                      className="clean-input w-full p-3 text-sm font-medium"
                      value={answers[q.id] || ''}
                      onChange={e => handleAnswerChange(q.id, e.target.value)}
                    />
                  )}

                  {q.type === 'link' && (
                    <input
                      type="url"
                      className="clean-input w-full p-3 text-sm font-medium"
                      placeholder="https://exemplo.com/seu-link"
                      value={answers[q.id] || ''}
                      onChange={e => handleAnswerChange(q.id, e.target.value)}
                    />
                  )}
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-[var(--border-primary)] flex justify-end gap-3">
              <Button variant="secondary" onClick={onClose}>Cancelar</Button>
              <Button type="submit" loading={submitting} icon={Send}>Enviar Formulário</Button>
            </div>
          </form>
        ) : (
          <div className="py-12 px-6 text-center space-y-6 animate-in zoom-in duration-200">
            <div className="w-20 h-20 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mx-auto shadow-xl">
              <CheckCircle2 size={44} />
            </div>
            <div className="space-y-2 max-w-md mx-auto">
              <h3 className="text-2xl font-bold text-[var(--text-primary)]">Resposta Enviada com Sucesso!</h3>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Suas informações foram registradas no projeto com sucesso. Agradecemos pelo seu preenchimento.
              </p>
            </div>
            <Button onClick={onClose} className="mx-auto px-8 py-2.5">Concluído</Button>
          </div>
        )}
      </div>
    </Modal>
  );
};

const FormResponsesModal = ({ isOpen, onClose, form, pageId }) => {
  const [responses, setResponses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('summary');
  const [individualIndex, setIndividualIndex] = useState(0);
  const [exportingToSheets, setExportingToSheets] = useState(false);
  const [sheetError, setSheetError] = useState(null);
  const [createdSheetUrl, setCreatedSheetUrl] = useState(null);

  useEffect(() => {
    setCreatedSheetUrl(null);
    setSheetError(null);
  }, [isOpen, form?.id]);

  useEffect(() => {
    if (!form?.id || !pageId) return;
    const q = query(collection(db, 'artifacts', appId, 'public', 'data', 'pages', pageId, 'forms', form.id, 'responses'), orderBy('submittedAt', 'desc'));
    const unsub = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setResponses(docs);
      setLoading(false);
    });
    return () => unsub();
  }, [form?.id, pageId]);

  if (!isOpen || !form) return null;

  const questions = form.questions || [];

  const handleExportCSV = () => {
    if (!form || !responses || responses.length === 0) return;
    
    const headers = [
      'Data de Envio',
      'Cliente',
      'E-mail',
      ...questions.map(q => q.title || 'Pergunta sem título')
    ];
    
    const rows = responses.map(resp => {
      const dateStr = resp.submittedAt?.seconds
        ? new Date(resp.submittedAt.seconds * 1000).toLocaleString('pt-BR')
        : 'Data recente';
      
      const clientName = resp.clientName || 'Anônimo';
      const clientEmail = resp.clientEmail || '-';
      
      const answers = questions.map(q => {
        const val = resp.answers?.[q.id];
        if (Array.isArray(val)) return val.join(', ');
        if (val !== undefined && val !== null) return String(val);
        return '';
      });
      
      return [dateStr, clientName, clientEmail, ...answers];
    });
    
    const escapeCSV = (field) => {
      const text = String(field).replace(/"/g, '""');
      if (text.includes(',') || text.includes('\n') || text.includes('"') || text.includes(';')) {
        return `"${text}"`;
      }
      return text;
    };
    
    const csvContent = [
      headers.map(escapeCSV).join(','),
      ...rows.map(row => row.map(escapeCSV).join(','))
    ].join('\n');
    
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Respostas_${form.title.replace(/[\s/\\?%*:|"<>\s]+/g, '_')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportToSheets = async () => {
    setExportingToSheets(true);
    setSheetError(null);
    let tempApp = null;
    let userEmail = null;
    try {
      const provider = new GoogleAuthProvider();
      provider.addScope('https://www.googleapis.com/auth/spreadsheets');
      provider.addScope('https://www.googleapis.com/auth/drive.file');
      
      // Initialize a temporary app context and auth instance to request the token
      // without modifying the user's active session in the main application.
      const tempAppName = `temp-export-${Date.now()}`;
      tempApp = initializeApp(firebaseConfig, tempAppName);
      const tempAuth = getAuth(tempApp);
      
      const result = await signInWithPopup(tempAuth, provider);
      userEmail = result?.user?.email;
      const credential = GoogleAuthProvider.credentialFromResult(result);
      const token = credential?.accessToken;
      
      if (!token) {
        throw new Error("Não foi possível obter a permissão de acesso da sua conta Google.");
      }

      const createResponse = await fetch('https://sheets.googleapis.com/v1/spreadsheets', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          properties: {
            title: `Organize - Respostas: ${form.title}`
          }
        })
      });

      if (!createResponse.ok) {
        let errMsg = "Falha ao criar a planilha no Google Drive. Verifique suas permissões.";
        try {
          const errJson = JSON.parse(await createResponse.clone().text());
          if (errJson?.error?.message) {
            errMsg = `Erro Google: ${errJson.error.message}`;
          }
        } catch (_) {
          try {
            const errText = await createResponse.text();
            if (errText) errMsg = `Erro: ${errText}`;
          } catch (__) {}
        }
        console.error("Failed to create sheet:", errMsg);
        throw new Error(errMsg);
      }

      const sheetData = await createResponse.json();
      const spreadsheetId = sheetData.spreadsheetId;
      const spreadsheetUrl = sheetData.spreadsheetUrl;

      const headers = [
        'Data de Envio',
        'Cliente',
        'E-mail',
        ...questions.map(q => q.title || 'Pergunta sem título')
      ];

      const rows = responses.map(resp => {
        const dateStr = resp.submittedAt?.seconds
          ? new Date(resp.submittedAt.seconds * 1000).toLocaleString('pt-BR')
          : 'Data recente';
        
        const clientName = resp.clientName || 'Anônimo';
        const clientEmail = resp.clientEmail || '-';
        
        const answers = questions.map(q => {
          const val = resp.answers?.[q.id];
          if (Array.isArray(val)) return val.join(', ');
          if (val !== undefined && val !== null) return String(val);
          return '';
        });
        
        return [dateStr, clientName, clientEmail, ...answers];
      });

      const appendResponse = await fetch(`https://sheets.googleapis.com/v1/spreadsheets/${spreadsheetId}/values/A1:append?valueInputOption=USER_ENTERED`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          range: 'A1',
          majorDimension: 'ROWS',
          values: [headers, ...rows]
        })
      });

      if (!appendResponse.ok) {
        let errMsg = "Falha ao inserir os dados das respostas na planilha.";
        try {
          const errJson = JSON.parse(await appendResponse.clone().text());
          if (errJson?.error?.message) {
            errMsg = `Erro Google: ${errJson.error.message}`;
          }
        } catch (_) {
          try {
            const errText = await appendResponse.text();
            if (errText) errMsg = `Erro: ${errText}`;
          } catch (__) {}
        }
        console.error("Failed to append to sheet:", errMsg);
        throw new Error(errMsg);
      }

      await fetch(`https://sheets.googleapis.com/v1/spreadsheets/${spreadsheetId}:batchUpdate`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          requests: [
            {
              updateSheetProperties: {
                properties: {
                  sheetId: 0,
                  gridProperties: {
                    frozenRowCount: 1
                  }
                },
                fields: 'gridProperties.frozenRowCount'
              }
            },
            {
              repeatCell: {
                range: {
                  sheetId: 0,
                  startRowIndex: 0,
                  endRowIndex: 1
                },
                cell: {
                  userEnteredFormat: {
                    backgroundColor: {
                      red: 0.0,
                      green: 0.64,
                      blue: 0.68
                    },
                    textFormat: {
                      foregroundColor: {
                        red: 1.0,
                        green: 1.0,
                        blue: 1.0
                      },
                      bold: true,
                      fontSize: 11
                    }
                  }
                },
                fields: 'userEnteredFormat(backgroundColor,textFormat)'
              }
            }
          ]
        })
      });

      setCreatedSheetUrl(spreadsheetUrl);
      let redirectUrl = spreadsheetUrl;
      if (userEmail) {
        redirectUrl += `?authuser=${encodeURIComponent(userEmail)}`;
      }
      window.open(redirectUrl, '_blank');

    } catch (err) {
      console.error("Export to Sheets error:", err);
      let msg = err.message || "Erro desconhecido ao exportar para o Google Sheets.";
      if (err.message === 'Failed to fetch' || (err.name === 'TypeError' && err.message.includes('fetch'))) {
        msg = `Bloqueio de rede (CORS). Acesse o Google Cloud Console do projeto e certifique-se de que a origem '${window.location.origin}' está cadastrada em 'Origens JavaScript autorizadas' (sem barra no final).`;
      } else if (err.code === 'auth/popup-closed-by-user') {
        msg = "A janela de autorização do Google foi fechada antes de concluir.";
      } else if (err.code === 'auth/operation-not-allowed') {
        msg = "O provedor do Google não está ativo no Firebase Auth. Para habilitar: acesse seu Firebase Console > Authentication > Sign-in method > Adicionar Provedor > Google, ative e salve.";
      }
      setSheetError(msg);
    } finally {
      if (tempApp) {
        try {
          await tempApp.delete();
        } catch (e) {
          console.error("Error deleting tempApp:", e);
        }
      }
      setExportingToSheets(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Respostas: ${form.title}`} size="lg">
      <div className="p-6 space-y-6">
        {sheetError && (
          <div className="bg-rose-500/10 text-rose-400 p-3.5 rounded-xl text-xs font-semibold border border-rose-500/20 flex justify-between items-center animate-in fade-in">
            <div className="flex items-center gap-2">
              <AlertCircle size={16} />
              <span>{sheetError}</span>
            </div>
            <button 
              onClick={() => setSheetError(null)}
              className="text-gray-400 hover:text-rose-400 p-1 hover:bg-[var(--bg-hover)] rounded transition-colors animate-all"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {createdSheetUrl && (
          <div className="bg-emerald-500/10 text-emerald-400 p-4 rounded-xl border border-emerald-500/20 space-y-3 animate-in fade-in">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold text-xs">
                <CheckCircle2 size={16} className="text-emerald-400" />
                <span>Planilha criada com sucesso no seu Google Drive!</span>
              </div>
              <button 
                onClick={() => setCreatedSheetUrl(null)}
                className="text-gray-400 hover:text-emerald-400 p-1 hover:bg-[var(--bg-hover)] rounded transition-colors"
              >
                <X size={14} />
              </button>
            </div>
            
            <p className="text-[11px] text-gray-300 leading-relaxed">
              Caso o Google exiba "Não foi possível abrir o arquivo", isso significa que você está logado em múltiplas contas no navegador. Você pode clicar no botão abaixo para abrir, ou copiar o link para abrir em uma janela anônima ou na conta correta.
            </p>
            
            <div className="flex gap-2 pt-1">
              <a 
                href={createdSheetUrl} 
                target="_blank" 
                rel="noreferrer" 
                className="px-3 py-1.5 rounded bg-[#00A3AD] text-white text-xs font-semibold hover:bg-[#008C96] transition-all flex items-center gap-1"
              >
                <ExternalLink size={12} /> Abrir Planilha
              </a>
              <button 
                onClick={() => {
                  navigator.clipboard.writeText(createdSheetUrl);
                  alert("Link da planilha copiado para a área de transferência!");
                }}
                className="px-3 py-1.5 rounded bg-[var(--bg-hover)] border border-[var(--border-primary)] text-[var(--text-primary)] text-xs font-semibold hover:border-emerald-500/30 transition-all flex items-center gap-1 cursor-pointer"
              >
                <Copy size={12} /> Copiar Link
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-primary)] pb-4">
          <div className="flex items-center gap-3">
            <span className="text-2xl">{form.emoji || '📋'}</span>
            <div>
              <h3 className="font-bold text-base text-[var(--text-primary)]">{form.title}</h3>
              <p className="text-xs text-[var(--text-secondary)]">{responses.length} resposta(s) recebida(s)</p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex bg-[var(--bg-hover)] p-0.5 rounded-lg border border-[var(--border-primary)]">
              <button
                onClick={() => setActiveTab('summary')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${activeTab === 'summary' ? 'bg-[var(--bg-card)] text-[#00A3AD] shadow-sm' : 'text-gray-400 hover:text-[var(--text-primary)]'}`}
              >
                Resumo Geral
              </button>
              <button
                onClick={() => setActiveTab('individual')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${activeTab === 'individual' ? 'bg-[var(--bg-card)] text-[#00A3AD] shadow-sm' : 'text-gray-400 hover:text-[var(--text-primary)]'}`}
              >
                Individuais ({responses.length})
              </button>
            </div>

            {responses.length > 0 && (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleExportCSV}
                  className="px-2.5 py-1.5 rounded-md flex items-center gap-1.5 text-xs font-semibold text-gray-300 transition-all hover:bg-[var(--bg-hover)] border border-[var(--border-input)] bg-transparent cursor-pointer"
                  title="Baixar CSV"
                >
                  <Download size={14} />
                  <span>CSV</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportToSheets}
                  disabled={exportingToSheets}
                  className="px-2.5 py-1.5 rounded-md flex items-center gap-1.5 text-xs font-semibold text-white transition-all bg-[#00A3AD] hover:bg-[#008C96] border border-[#008C96] disabled:opacity-50 cursor-pointer animate-all"
                  title="Exportar para o Google Sheets"
                >
                  {exportingToSheets ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>Exportando...</span>
                    </>
                  ) : (
                    <>
                      <FileSpreadsheet size={14} />
                      <span>Google Sheets</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center text-gray-400 text-xs flex items-center justify-center gap-2">
            <Loader2 size={18} className="animate-spin text-[#00A3AD]" /> Carregando respostas...
          </div>
        ) : responses.length === 0 ? (
          <div className="py-12 text-center clean-card border border-dashed border-[var(--border-primary)] rounded-xl text-gray-400 text-xs">
            Nenhuma resposta recebida para este formulário ainda.
          </div>
        ) : activeTab === 'summary' ? (
          <div className="space-y-6">
            {questions.map((q, qIdx) => {
              const allAnswersForQ = responses.map(r => r.answers?.[q.id]).filter(a => a !== undefined && a !== null && a !== '');

              return (
                <div key={q.id || qIdx} className="clean-card p-5 rounded-xl border border-[var(--border-primary)] space-y-3 bg-[var(--bg-card)]">
                  <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                    <span className="text-[#00A3AD] mr-1.5">{qIdx + 1}.</span> {q.title}
                    <span className="text-xs text-[var(--text-secondary)] font-normal ml-2">({allAnswersForQ.length} respostas)</span>
                  </h4>

                  {['radio', 'dropdown'].includes(q.type) && (
                    <div className="space-y-2 pt-1">
                      {(q.options || []).map((opt, oIdx) => {
                        const count = allAnswersForQ.filter(a => a === opt).length;
                        const pct = allAnswersForQ.length > 0 ? Math.round((count / allAnswersForQ.length) * 100) : 0;
                        return (
                          <div key={oIdx} className="space-y-1">
                            <div className="flex justify-between text-xs font-medium text-[var(--text-primary)]">
                              <span>{opt}</span>
                              <span className="text-gray-400">{count} ({pct}%)</span>
                            </div>
                            <div className="w-full bg-[var(--bg-primary)] h-2 rounded-full overflow-hidden border border-[var(--border-primary)]">
                              <div className="bg-[#00A3AD] h-full transition-all duration-300" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {q.type === 'checkbox' && (
                    <div className="space-y-2 pt-1">
                      {(q.options || []).map((opt, oIdx) => {
                        const count = allAnswersForQ.filter(arr => Array.isArray(arr) && arr.includes(opt)).length;
                        const pct = allAnswersForQ.length > 0 ? Math.round((count / allAnswersForQ.length) * 100) : 0;
                        return (
                          <div key={oIdx} className="space-y-1">
                            <div className="flex justify-between text-xs font-medium text-[var(--text-primary)]">
                              <span>{opt}</span>
                              <span className="text-gray-400">{count} ({pct}%)</span>
                            </div>
                            <div className="w-full bg-[var(--bg-primary)] h-2 rounded-full overflow-hidden border border-[var(--border-primary)]">
                              <div className="bg-[#46B594] h-full transition-all duration-300" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {q.type === 'rating' && (
                    <div className="flex items-center gap-4 p-3 bg-[var(--bg-primary)] rounded-lg border border-[var(--border-primary)]">
                      <div className="text-2xl font-bold text-amber-400 flex items-center gap-1">
                        {(allAnswersForQ.reduce((acc, curr) => acc + (Number(curr) || 0), 0) / (allAnswersForQ.length || 1)).toFixed(1)}
                        <Star size={20} fill="currentColor" />
                      </div>
                      <div className="text-xs text-[var(--text-secondary)]">Média de avaliação de 5 estrelas</div>
                    </div>
                  )}

                  {['short_text', 'paragraph', 'date', 'link'].includes(q.type) && (
                    <div className="space-y-2 max-h-48 overflow-y-auto custom-scrollbar pt-1">
                      {allAnswersForQ.length === 0 ? (
                        <div className="text-xs text-gray-500 italic">Sem respostas.</div>
                      ) : (
                        allAnswersForQ.map((ans, aIdx) => (
                          <div key={aIdx} className="p-2.5 bg-[var(--bg-primary)] rounded-lg text-xs text-[var(--text-primary)] border border-[var(--border-primary)]">
                            {q.type === 'link' ? (
                              <a href={ans} target="_blank" rel="noreferrer" className="text-[#00A3AD] underline break-all flex items-center gap-1">
                                {ans} <ExternalLink size={12} />
                              </a>
                            ) : (
                              <span>{String(ans)}</span>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-[var(--bg-hover)] rounded-xl border border-[var(--border-primary)]">
              <div className="text-xs font-semibold text-[var(--text-primary)]">
                Resposta {individualIndex + 1} de {responses.length} &bull;{' '}
                <span className="text-gray-400 font-normal">
                  {responses[individualIndex]?.submittedAt?.seconds
                    ? new Date(responses[individualIndex].submittedAt.seconds * 1000).toLocaleString()
                    : 'Data recente'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIndividualIndex(prev => Math.max(0, prev - 1))}
                  disabled={individualIndex === 0}
                  className="p-1 rounded bg-[var(--bg-card)] border border-[var(--border-input)] disabled:opacity-30 text-xs font-semibold flex items-center gap-1"
                >
                  <ChevronLeft size={14} /> Anter.
                </button>
                <button
                  onClick={() => setIndividualIndex(prev => Math.min(responses.length - 1, prev + 1))}
                  disabled={individualIndex === responses.length - 1}
                  className="p-1 rounded bg-[var(--bg-card)] border border-[var(--border-input)] disabled:opacity-30 text-xs font-semibold flex items-center gap-1"
                >
                  Próx. <ChevronRight size={14} />
                </button>
              </div>
            </div>

            {responses[individualIndex] && (
              <div className="space-y-4">
                {questions.map((q, qIdx) => {
                  const val = responses[individualIndex].answers?.[q.id];
                  const formattedVal = Array.isArray(val) ? val.join(', ') : (val !== undefined && val !== null ? String(val) : 'Sem resposta');

                  return (
                    <div key={q.id || qIdx} className="clean-card p-4 rounded-xl border border-[var(--border-primary)] space-y-1.5 bg-[var(--bg-card)]">
                      <div className="text-xs font-semibold text-gray-400">{qIdx + 1}. {q.title}</div>
                      <div className="text-sm font-semibold text-[var(--text-primary)] bg-[var(--bg-primary)] p-3 rounded-lg border border-[var(--border-primary)]">
                        {q.type === 'link' && val ? (
                          <a href={val} target="_blank" rel="noreferrer" className="text-[#00A3AD] underline break-all inline-flex items-center gap-1">
                            {val} <ExternalLink size={14} />
                          </a>
                        ) : q.type === 'rating' && val ? (
                          <div className="flex items-center gap-1 text-amber-400">
                            {[1, 2, 3, 4, 5].map(s => <Star key={s} size={16} fill={val >= s ? "currentColor" : "none"} />)}
                            <span className="text-xs font-bold ml-2 text-[var(--text-primary)]">({val} / 5)</span>
                          </div>
                        ) : (
                          formattedVal
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
};

const FormsSection = ({ page, user }) => {
  const [forms, setForms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const [editingForm, setEditingForm] = useState(null);
  const [clientViewerForm, setClientViewerForm] = useState(null);
  const [responsesForm, setResponsesForm] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => {
    if (!page?.id) return;
    const q = query(collection(db, 'artifacts', appId, 'public', 'data', 'pages', page.id, 'forms'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setForms(docs);
      setLoading(false);
    });
    return () => unsub();
  }, [page?.id]);

  const handleDeleteForm = async (formId) => {
    if (window.confirm("Deseja realmente excluir este formulário e suas respostas?")) {
      await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'pages', page.id, 'forms', formId));
    }
  };

  const copyShareLink = (form) => {
    const link = `${window.location.origin}${window.location.pathname}?formId=${form.id}&pageId=${page.id}`;
    navigator.clipboard.writeText(link);
    setCopiedId(form.id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 bg-gradient-to-r from-[var(--bg-card)] via-[var(--bg-card)] to-[#00A3AD]/10 rounded-2xl border border-[var(--border-primary)] shadow-sm">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-[var(--text-primary)] flex items-center gap-2 tracking-tight">
            <FileQuestion className="text-[#00A3AD]" size={22} />
            Formulários de Projeto
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Crie formulários e briefings fluidos para enviar aos seus clientes e acompanhe as respostas em tempo real.
          </p>
        </div>
        <Button
          onClick={() => { setEditingForm(null); setIsBuilderOpen(true); }}
          className="shadow-[0_0_15px_rgba(0,163,173,0.25)]"
        >
          <Plus size={16} className="mr-1.5" /> Criar Formulário
        </Button>
      </div>

      {loading ? (
        <div className="py-16 text-center text-gray-400 text-xs flex items-center justify-center gap-2">
          <Loader2 size={20} className="animate-spin text-[#00A3AD]" /> Carregando formulários...
        </div>
      ) : forms.length === 0 ? (
        <div className="p-12 text-center clean-card border border-dashed border-[var(--border-primary)] rounded-2xl space-y-4">
          <div className="w-16 h-16 bg-[#00A3AD]/10 text-[#00A3AD] rounded-full flex items-center justify-center mx-auto border border-[#00A3AD]/20">
            <FileQuestion size={32} />
          </div>
          <div className="space-y-1 max-w-sm mx-auto">
            <h3 className="font-bold text-base text-[var(--text-primary)]">Nenhum formulário criado</h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Adicione perguntas e crie formulários dinâmicos de briefing para enviar aos seus clientes.
            </p>
          </div>
          <Button onClick={() => { setEditingForm(null); setIsBuilderOpen(true); }}>
            <Plus size={14} className="mr-1" /> Criar Primeiro Formulário
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {forms.map(form => (
            <div key={form.id} className="clean-card p-5 rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-card)] flex flex-col justify-between hover:border-[#00A3AD]/40 transition-all shadow-sm group">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl p-2 bg-[var(--bg-primary)] rounded-xl border border-[var(--border-primary)] shadow-sm">{form.emoji || '📋'}</span>
                    <div>
                      <h3 className="font-bold text-sm text-[var(--text-primary)] group-hover:text-[#00A3AD] transition-colors line-clamp-1">{form.title}</h3>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full inline-block mt-0.5 border ${form.status === 'active' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border-amber-500/20'}`}>
                        {form.status === 'active' ? '🟢 Ativo' : '🟡 Rascunho'}
                      </span>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-[var(--text-secondary)] line-clamp-2 leading-relaxed font-medium">
                  {form.description || 'Sem descrição.'}
                </p>

                <div className="flex items-center gap-4 text-[11px] font-semibold text-gray-400 pt-2 border-t border-[var(--border-primary)]/50">
                  <span className="flex items-center gap-1"><FileQuestion size={13} className="text-[#00A3AD]" /> {form.questions?.length || 0} Pergunta(s)</span>
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-[var(--border-primary)] space-y-2">
                <div className="flex gap-2">
                  <button
                    onClick={() => setClientViewerForm(form)}
                    className="flex-1 py-2 px-3 rounded-lg text-xs font-semibold bg-[#00A3AD]/10 text-[#00A3AD] hover:bg-[#00A3AD] hover:text-white border border-[#00A3AD]/20 transition-all flex items-center justify-center gap-1.5"
                  >
                    <Eye size={14} /> Preencher
                  </button>

                  <button
                    onClick={() => setResponsesForm(form)}
                    className="flex-1 py-2 px-3 rounded-lg text-xs font-semibold bg-[var(--bg-hover)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] hover:border-[#00A3AD] border border-[var(--border-primary)] transition-all flex items-center justify-center gap-1.5"
                  >
                    <BarChart2 size={14} className="text-[#46B594]" /> Respostas
                  </button>
                </div>

                <div className="flex items-center justify-between text-xs pt-1">
                  <button
                    onClick={() => copyShareLink(form)}
                    className="text-gray-400 hover:text-[#00A3AD] font-semibold flex items-center gap-1 transition-colors"
                    title="Copiar Link para Cliente"
                  >
                    {copiedId === form.id ? (
                      <span className="text-emerald-400 flex items-center gap-1"><Check size={12} /> Link Copiado!</span>
                    ) : (
                      <span className="flex items-center gap-1"><Copy size={12} /> Copiar Link</span>
                    )}
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => { setEditingForm(form); setIsBuilderOpen(true); }}
                      className="text-gray-400 hover:text-[var(--text-primary)] transition-colors p-1"
                      title="Editar"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button
                      onClick={() => handleDeleteForm(form.id)}
                      className="text-gray-400 hover:text-rose-400 transition-colors p-1"
                      title="Excluir"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {isBuilderOpen && (
        <FormBuilderModal
          isOpen={isBuilderOpen}
          onClose={() => { setIsBuilderOpen(false); setEditingForm(null); }}
          pageId={page.id}
          formToEdit={editingForm}
          user={user}
        />
      )}

      {clientViewerForm && (
        <ClientFormViewerModal
          isOpen={!!clientViewerForm}
          onClose={() => setClientViewerForm(null)}
          form={clientViewerForm}
          page={page}
          user={user}
        />
      )}

      {responsesForm && (
        <FormResponsesModal
          isOpen={!!responsesForm}
          onClose={() => setResponsesForm(null)}
          form={responsesForm}
          pageId={page.id}
        />
      )}
    </div>
  );
};

// --- 9. WORKSPACE VIEW ---

const WorkspaceView = ({ page, user, pendingTaskToOpen, onClearPendingTask, onEditPage }) => {
  const [viewMode, setViewMode] = useState('kanban');
  const [tasks, setTasks] = useState([]);
  const [editingTask, setEditingTask] = useState(null);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [registeredUsers, setRegisteredUsers] = useState([]);
  const [isRoutineModalOpen, setIsRoutineModalOpen] = useState(false);
  const [activeUsers, setActiveUsers] = useState([]);

  useEffect(() => {
    if (pendingTaskToOpen) {
      setEditingTask(pendingTaskToOpen);
      if (page.type === 'routine' || page.type === 'daily_routine') {
        setIsRoutineModalOpen(true);
      } else {
        setIsRoutineModalOpen(false);
      }
      if (onClearPendingTask) onClearPendingTask();
    }
  }, [pendingTaskToOpen]);

  const uniqueAssignees = useMemo(() => {
      const set = new Set();
      tasks.forEach(t => {
          if (t.assignees && Array.isArray(t.assignees)) {
              t.assignees.forEach(a => {
                  if (typeof a === 'string') set.add(a); 
              });
          }
      });
      return Array.from(set);
  }, [tasks]);

  const allCompanies = useMemo(() => {
      const set = new Set(page?.routineGroups || []);
      tasks.forEach(t => {
          if (t.company && t.company.trim()) set.add(t.company.trim());
      });
      return Array.from(set);
  }, [page?.routineGroups, tasks]);

  useEffect(() => { 
    if (!page) return; 
    const qTasks = query(collection(db, 'artifacts', appId, 'public', 'data', 'pages', page.id, 'tasks'));
    return onSnapshot(qTasks, s => {
      const dbTasks = s.docs.map(d => ({ id: d.id, ...d.data() }));
      const localTasks = JSON.parse(localStorage.getItem(`local_tasks_${page.id}`) || '[]');
      const localTasksFiltered = localTasks.filter(lt => !dbTasks.some(dt => dt.title === lt.title));
      setTasks([...localTasksFiltered, ...dbTasks]);
    }, (error) => {
      console.error("Erro ao carregar tarefas do Firestore:", error);
      const localTasks = JSON.parse(localStorage.getItem(`local_tasks_${page.id}`) || '[]');
      setTasks(localTasks);
    }); 
  }, [page?.id]);
  useEffect(() => { if(page) setViewMode(page.type === 'routine' ? 'routine' : page.type === 'daily_routine' ? 'daily_routine' : 'kanban'); }, [page?.id, page?.type]);
  useEffect(() => { if (isShareModalOpen) { getDocs(query(collection(db, 'artifacts', appId, 'public', 'data', 'users'))).then(s => setRegisteredUsers(s.docs.map(d => d.data()))); } }, [isShareModalOpen]);
  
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

  const onDrop = async (e, fieldOrUpdates, value) => { 
    const id = e.dataTransfer.getData('text/plain'); 
    if(!id) return; 
    let updates = {};
    if (typeof fieldOrUpdates === 'object') { updates = fieldOrUpdates; } else { updates = { [fieldOrUpdates]: value }; }
    
    // Atualização otimista local imediata
    setTasks(prev => prev.map(t => t.id === id ? { ...t, ...updates } : t));

    try {
      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'pages', page.id, 'tasks', id), { ...updates, updatedAt: serverTimestamp() }); 
    } catch (error) {
      console.error("Erro ao mover tarefa no Firestore, salvando localmente:", error);
      const localTasks = JSON.parse(localStorage.getItem(`local_tasks_${page.id}`) || '[]');
      const taskIndex = localTasks.findIndex(t => t.id === id);
      if (taskIndex > -1) {
        localTasks[taskIndex] = { ...localTasks[taskIndex], ...updates };
      } else {
        const dbTask = tasks.find(t => t.id === id);
        if (dbTask) localTasks.push({ ...dbTask, ...updates });
      }
      localStorage.setItem(`local_tasks_${page.id}`, JSON.stringify(localTasks));
    }
    
    const taskObj = tasks.find(t => t.id === id);
    if (taskObj && updates.status && updates.status !== taskObj.status) {
      const newStatusLabel = statusLabels[updates.status] || updates.status;
      const senderName = user.displayName || user.email.split('@')[0];
      const title = "Status Alterado";
      const message = `${senderName} alterou o status da tarefa "${taskObj.title}" para "${newStatusLabel}".`;
      
      try {
        if (taskObj.assignee && taskObj.assignee !== user.email) {
          sendNotification({ toEmail: taskObj.assignee, title, message, pageId: page.id, taskId: taskObj.id, type: 'status_change', fromUser: user });
        }
        if (page.creatorEmail && page.creatorEmail !== user.email && page.creatorEmail !== taskObj.assignee) {
          sendNotification({ toEmail: page.creatorEmail, title, message, pageId: page.id, taskId: taskObj.id, type: 'status_change', fromUser: user });
        }
      } catch (err) {
        console.warn("Falha ao enviar notificação de status:", err);
      }
    }
  };
  const [userSearch, setUserSearch] = useState('');
  const inviteUser = async (u) => { await addCollaboratorToPage(page, u.name, u.email); };
  const handleManualInvite = async () => { const ok = await addCollaboratorToPage(page, inviteName, inviteEmail); if (ok) { setInviteEmail(''); setInviteName(''); } };
  const openTask = (task, defaults = {}) => { setEditingTask(task || { ...defaults }); if(page.type === 'routine' || page.type === 'daily_routine') { setIsRoutineModalOpen(true); } else { setIsRoutineModalOpen(false); } };

  if (!page) return null;

  if (page.type === 'content') {
      return <ContentDocumentView key={page.id} page={page} user={user} onEditPage={onEditPage} />;
  }

  return (
    <div className="flex flex-col h-full bg-[var(--bg-primary)]">
      <div className="px-8 py-4 border-b border-[var(--border-primary)] bg-[var(--bg-sidebar)] flex justify-between items-center sticky top-0 z-20">
        <div className="flex items-center gap-4">
           <div className="flex items-center gap-2.5">
                {page.imageIcon ? (
                  <img src={page.imageIcon} className="w-7 h-7 rounded-md object-cover border border-[var(--border-primary)] shadow-sm" alt="" />
                ) : (
                  <span className="text-2xl leading-none">{page.emoji || (page.type === 'client' ? '🚀' : page.type === 'routine' ? '☀️' : page.type === 'daily_routine' ? '📅' : '📝')}</span>
                )}
                <h1 className="font-semibold text-lg text-[var(--text-primary)] tracking-tight">{page.title}</h1>
                {(page.createdBy === user.uid || user.email === ADMIN_EMAIL) && onEditPage && (
                  <button onClick={onEditPage} className="p-1 rounded text-gray-400 hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors ml-1" title="Editar Espaço">
                    <Edit2 size={13} />
                  </button>
                )}
             </div>
           <div className="flex -space-x-1.5 ml-2">
              {activeUsers.filter(u => u.uid !== user.uid).map(u => (
                 <div key={u.uid} className="w-7 h-7 rounded-full border border-[var(--presence-border)] bg-[var(--presence-bg)] text-[var(--text-primary)] flex items-center justify-center text-[9px] font-semibold relative shadow-sm z-10" title={`${u.name} está aqui`}>
                    {(u.name?.[0] || 'U').toUpperCase()}
                    <span className="absolute bottom-0 right-0 w-2 h-2 bg-green-500 rounded-full border border-[var(--presence-border)]"></span>
                 </div>
              ))}
           </div>
           <button onClick={() => setIsShareModalOpen(true)} className="px-2.5 py-1.5 rounded-md flex items-center gap-1.5 text-xs font-semibold text-gray-300 transition-all hover:bg-[var(--bg-hover)] border border-[var(--border-input)] bg-transparent" title="Convidar"><UserPlus size={14} /> <span className="hidden md:inline">Convidar</span></button>
        </div>
        <div className="flex gap-4 items-center">
            {page.type === 'client' && (
                <div className="flex bg-[var(--bg-hover)] p-0.5 rounded-md border border-[var(--border-primary)] gap-0.5">
                    <button type="button" onClick={()=>setViewMode('kanban')} className={`px-3 py-1 rounded-md transition-all text-xs font-semibold flex items-center gap-1.5 ${viewMode === 'kanban' ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm' : 'text-gray-400 hover:text-[var(--text-primary)]'}`}><Layout size={13}/>Quadro</button>
                    <button type="button" onClick={()=>setViewMode('calendar')} className={`px-3 py-1 rounded-md transition-all text-xs font-semibold flex items-center gap-1.5 ${viewMode === 'calendar' ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm' : 'text-gray-400 hover:text-[var(--text-primary)]'}`}><Calendar size={13}/>Calendário</button>
                    <button type="button" onClick={()=>setViewMode('forms')} className={`px-3 py-1 rounded-md transition-all text-xs font-semibold flex items-center gap-1.5 ${viewMode === 'forms' ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm' : 'text-gray-400 hover:text-[var(--text-primary)]'}`}><FileQuestion size={13}/>Formulários</button>
                </div>
            )}
            <button 
              type="button" 
              onClick={() => openTask(null, {})} 
              className="flex items-center justify-center px-4 py-1.5 rounded bg-[#46B594] hover:bg-[#3ca081] text-black text-xs font-semibold transition-all active:scale-95 shadow-[0_0_10px_rgba(70,181,148,0.2)]"
            >
              <Plus size={14} className="mr-1" /> Novo Item
            </button>
        </div>
      </div>
      <div className="flex-1 overflow-hidden relative bg-[var(--bg-primary)]">
        <div className="absolute inset-0 overflow-auto p-8 custom-scrollbar bg-[var(--bg-primary)]">
          {viewMode === 'kanban' && <KanbanBoard tasks={tasks} onEdit={openTask} onNew={(s, d) => openTask(null, {status: d.status})} onDrop={onDrop} />}
          {viewMode === 'calendar' && <CalendarBoard tasks={tasks} onEdit={openTask} onDrop={onDrop} />}
          {viewMode === 'forms' && <FormsSection page={page} user={user} />}
          {viewMode === 'routine' && <RoutineBoard tasks={tasks} page={page} onEdit={openTask} onNew={(s, d) => openTask(null, {dayOfWeek: d.day, company: d.company})} onDrop={onDrop} onToggleCheck={async (t) => await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'pages', page.id, 'tasks', t.id), { isDone: !t.isDone })} />}
          {viewMode === 'daily_routine' && <DailyRoutineBoard tasks={tasks} onEdit={openTask} onNew={(s, d) => openTask(null, {startTime: d.startTime, endTime: d.endTime})} onToggleCheck={async (t) => await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'pages', page.id, 'tasks', t.id), { isDone: !t.isDone })} />}
          {page.type === 'client' && viewMode !== 'forms' && <StrategySection pageId={page.id} strategyData={page.strategy} page={page} user={user} />}
        </div>
      </div>
      {editingTask !== null && !isRoutineModalOpen && <TaskModal task={editingTask} onClose={() => setEditingTask(null)} user={user} pageId={page.id} page={page} />}
      {editingTask !== null && isRoutineModalOpen && <RoutineModal task={editingTask} pageType={page.type} onClose={() => { setEditingTask(null); setIsRoutineModalOpen(false); }} pageId={page.id} page={page} suggestedAssignees={uniqueAssignees} suggestedCompanies={allCompanies} />}
      <Modal isOpen={isShareModalOpen} onClose={() => setIsShareModalOpen(false)} title="Convidar Membros">
         <div className="p-6 space-y-6">
           <div className="mb-4">
               <h4 className="text-xs font-semibold text-gray-400 mb-3 tracking-widest">Participantes Atuais</h4>
               <div className="space-y-2 bg-[var(--bg-primary)] border border-[var(--border-primary)] rounded-lg p-3 max-h-40 overflow-y-auto custom-scrollbar">
                  {!page.collaborators?.length && <p className="text-xs text-gray-400 italic p-2 text-center">Nenhum participante ainda.</p>}
                  {page.collaborators?.map((u, i) => (
                      <div key={i} className="flex items-center justify-between p-3 bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-lg shadow-sm">
                         <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#00A3AD] to-[#46B594] text-white flex items-center justify-center text-xs font-semibold">{(u.name?.[0] || 'U').toUpperCase()}</div>
                            <div className="text-sm font-semibold text-[var(--text-primary)]">{u.name}</div>
                         </div>
                         <div className="flex items-center gap-1 text-[#46B594] text-[10px] font-semibold bg-[#46B594]/10 px-3 py-1 rounded-full border border-[#46B594]/20">
                            <Check size={12} /> <span>No Espaço</span>
                         </div>
                      </div>
                  ))}
               </div>
           </div>

           <div className="relative">
               <Search className="absolute left-4 top-3.5 text-gray-400" size={18} />
               <input className="clean-input w-full pl-12 p-3 text-sm font-medium" placeholder="Buscar usuários para convidar..." value={userSearch} onChange={e => setUserSearch(e.target.value)} />
           </div>
           <div className="max-h-56 overflow-y-auto bg-[var(--bg-primary)] border border-[var(--border-primary)] rounded-lg p-3 custom-scrollbar">
              {registeredUsers
                .filter(u => !page.collaborators?.some(c => c.email === u.email)) 
                .filter(u => { const q = userSearch.trim().toLowerCase(); return !q || (u.name || '').toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q); })
                .map(u => (
                <div key={u.uid} className="flex justify-between items-center p-3 mb-2 bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-lg cursor-pointer hover:border-[#00A3AD] transition-all group">
                  <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#46B594] to-[#00A3AD] text-black flex items-center justify-center text-xs font-semibold">{u.name?.[0] || 'U'}</div>
                      <div><div className="font-semibold text-sm text-[var(--text-primary)]">{u.name}</div><div className="text-xs text-gray-500 font-medium">{u.email}</div></div>
                  </div>
                  <button onClick={() => inviteUser(u)} className="clean-button p-2 rounded-lg text-[#00A3AD] hover:bg-[var(--bg-hover)]"><Plus size={18}/></button>
                </div>
              ))}
              {registeredUsers.filter(u => !page.collaborators?.some(c => c.email === u.email)).filter(u => { const q = userSearch.trim().toLowerCase(); return !q || (u.name || '').toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q); }).length === 0 && (
                 <p className="text-center text-xs text-gray-400 py-6 font-medium">Nenhum usuário disponível para convidar.</p>
              )}
           </div>

           <div className="pt-4 border-t border-[var(--border-primary)] text-xs font-semibold text-[var(--text-secondary)] tracking-widest"><p className="mb-3">Ou convite manual:</p><div className="flex gap-3"><input className="flex-1 clean-input p-3" placeholder="Nome" value={inviteName} onChange={e => setInviteName(e.target.value)} /><input className="flex-1 clean-input p-3" placeholder="Email" value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} /><Button onClick={handleManualInvite} className="h-full px-4">Add</Button></div></div>
         </div>
      </Modal>
    </div>
  );
};

const LoginScreen = () => {
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [isRegistering, setIsRegistering] = useState(false); const [name, setName] = useState(''); const [error, setError] = useState(''); const [loading, setLoading] = useState(false);
  const handleSubmit = async (e) => { e.preventDefault(); setError(''); setLoading(true); try { if (isRegistering) { const cred = await createUserWithEmailAndPassword(auth, email, password); await updateProfile(cred.user, { displayName: name }); await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'users', cred.user.uid), { uid: cred.user.uid, name, email, createdAt: serverTimestamp() }); } else { await signInWithEmailAndPassword(auth, email, password); } } catch (e) { setError("Erro de autenticação. Verifique os dados."); } finally { setLoading(false); } };
  return (
    <div className="h-screen flex items-center justify-center bg-[var(--bg-primary)] font-sans">
      <GlobalStyles />
      <form onSubmit={handleSubmit} className="bg-[var(--bg-sidebar)] p-10 rounded-2xl w-96 shadow-2xl border border-[var(--border-primary)] flex flex-col items-center">
        <div className="mb-6 text-[var(--text-primary)] drop-shadow-sm scale-125"><HubLumesLogo/></div>
        <h2 className="text-center font-semibold text-2xl mb-8 text-[var(--text-primary)] tracking-tight">{isRegistering ? 'Criar Conta' : 'Bem-vindo de volta'}</h2>
        {error && <div className="bg-rose-500/10 text-rose-400 p-3 rounded-lg text-xs font-semibold mb-4 w-full text-center border border-rose-500/20">{error}</div>}
        {isRegistering && <input className="clean-input w-full p-4 mb-4" placeholder="Nome Completo" value={name} onChange={e=>setName(e.target.value)} required />}
        <input className="clean-input w-full p-4 mb-4" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} required />
        <input className="clean-input w-full p-4 mb-8" type="password" placeholder="Senha" value={password} onChange={e=>setPassword(e.target.value)} required />
        <Button className="w-full h-12 text-base" loading={loading}>{isRegistering ? 'Cadastrar' : 'Entrar'}</Button>
        <button type="button" onClick={() => setIsRegistering(!isRegistering)} className="block w-full text-center mt-6 text-xs font-semibold text-[var(--text-secondary)] hover:text-[#46B594] tracking-wide transition-colors">{isRegistering ? 'Já tem conta? Entrar' : 'Não tem conta? Criar'}</button>
      </form>
    </div>
  );
};

// ==============================================
// POMODORO TIMER COMPONENT
// ==============================================
const PomodoroTimer = () => {
  const [mode, setMode] = useState('focus'); // focus, shortBreak, longBreak
  const [minutes, setMinutes] = useState(25);
  const [seconds, setSeconds] = useState(0);
  const [isActive, setIsActive] = useState(false);
  
  const [customDurations, setCustomDurations] = useState(() => {
    const saved = localStorage.getItem('pomodoro_durations');
    return saved ? JSON.parse(saved) : { focus: 25, shortBreak: 5, longBreak: 15 };
  });

  const [showSettings, setShowSettings] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    setMinutes(customDurations[mode]);
    setSeconds(0);
    setIsActive(false);
  }, [mode, customDurations]);

  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  useEffect(() => {
    const defaultTitle = 'Hub Lumes';
    if (isActive) {
      document.title = `(${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}) ${defaultTitle}`;
    } else {
      document.title = defaultTitle;
    }
    return () => {
      document.title = defaultTitle;
    };
  }, [minutes, seconds, isActive]);

  const playAlarmSound = () => {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const now = audioCtx.currentTime;
      
      const playTone = (freq, startTime, duration, gainValue = 0.15, type = 'sine') => {
        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, startTime);
        
        gainNode.gain.setValueAtTime(gainValue, startTime);
        gainNode.gain.exponentialRampToValueAtTime(0.00001, startTime + duration);
        
        osc.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        
        osc.start(startTime);
        osc.stop(startTime + duration);
      };
      
      // Elegant bell-like chime sequence: C5 (523Hz) -> E5 (659Hz) -> G5 (784Hz) -> C6 (1046Hz)
      playTone(523.25, now, 0.6, 0.18, 'sine');
      playTone(659.25, now + 0.12, 0.6, 0.15, 'sine');
      playTone(783.99, now + 0.24, 0.6, 0.12, 'sine');
      playTone(1046.50, now + 0.36, 1.2, 0.1, 'triangle');
    } catch (e) {
      console.error("Audio Context playback error", e);
    }
  };

  const triggerNotification = () => {
    if ('Notification' in window && Notification.permission === 'granted') {
      const messages = {
        focus: 'Hora de focar concluída! Faça uma pausa para recarregar.',
        shortBreak: 'Pausa curta concluída! Vamos voltar ao foco.',
        longBreak: 'Pausa longa concluída! Pronto para outra sessão?'
      };
      new Notification('Pomodoro Hub Lumes', {
        body: messages[mode] || 'Ciclo de tempo concluído!',
        silent: true // sound handled manually by Web Audio API
      });
    }
  };

  useEffect(() => {
    if (isActive) {
      timerRef.current = setInterval(() => {
        if (seconds > 0) {
          setSeconds(seconds - 1);
        } else if (seconds === 0) {
          if (minutes > 0) {
            setMinutes(minutes - 1);
            setSeconds(59);
          } else {
            setIsActive(false);
            clearInterval(timerRef.current);
            playAlarmSound();
            triggerNotification();
            
            if (mode === 'focus') {
              setMode('shortBreak');
            } else {
              setMode('focus');
            }
          }
        }
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [isActive, minutes, seconds, mode]);

  const toggleStart = () => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
    setIsActive(!isActive);
  };

  const resetTimer = () => {
    setIsActive(false);
    setMinutes(customDurations[mode]);
    setSeconds(0);
  };

  const saveSettings = (e) => {
    e.preventDefault();
    const f = parseInt(e.target.focus.value) || 25;
    const s = parseInt(e.target.shortBreak.value) || 5;
    const l = parseInt(e.target.longBreak.value) || 15;
    
    const newD = { focus: f, shortBreak: s, longBreak: l };
    setCustomDurations(newD);
    localStorage.setItem('pomodoro_durations', JSON.stringify(newD));
    setShowSettings(false);
  };

  return (
    <div className="pomodoro-container my-3 select-none text-[var(--text-primary)]">
      <div className="flex justify-between items-center mb-2 pb-1 border-b border-[var(--border-primary)]">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
          <svg className={`text-[#46B594] ${isActive ? 'animate-pulse' : ''}`} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
          <span className="tracking-wide">Timer Pomodoro</span>
        </div>
        <button 
          onClick={() => setShowSettings(!showSettings)} 
          className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors p-1"
          title="Configurações"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        </button>
      </div>

      {!showSettings ? (
        <>
          <div className="flex gap-1 justify-between mb-3 bg-[var(--bg-primary)] p-0.5 rounded-md border border-[var(--border-primary)]">
            <button 
              type="button"
              onClick={() => setMode('focus')} 
              className={`flex-1 text-center py-1 rounded text-[10px] font-semibold transition-all ${mode === 'focus' ? 'bg-[var(--bg-card)] text-[#46B594] shadow-sm' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
            >
              Foco
            </button>
            <button 
              type="button"
              onClick={() => setMode('shortBreak')} 
              className={`flex-1 text-center py-1 rounded text-[10px] font-semibold transition-all ${mode === 'shortBreak' ? 'bg-[var(--bg-card)] text-[#46B594] shadow-sm' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
            >
              Pausa C.
            </button>
            <button 
              type="button"
              onClick={() => setMode('longBreak')} 
              className={`flex-1 text-center py-1 rounded text-[10px] font-semibold transition-all ${mode === 'longBreak' ? 'bg-[var(--bg-card)] text-[#46B594] shadow-sm' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
            >
              Pausa L.
            </button>
          </div>

          <div className="flex flex-col items-center justify-center py-1 mb-2">
            <span className="text-3xl font-bold font-mono tracking-tight text-[var(--text-primary)]">
              {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
            </span>
            <span className="text-[9px] uppercase tracking-wider font-semibold text-[var(--text-secondary)] mt-1">
              {mode === 'focus' ? 'Foco Produtivo' : 'Intervalo'}
            </span>
          </div>

          <div className="flex gap-2 justify-center">
            <button 
              type="button"
              onClick={toggleStart} 
              className={`px-4 py-1.5 rounded text-xs font-semibold shadow-sm transition-all flex items-center justify-center gap-1.5 pomodoro-play-btn ${isActive ? 'bg-amber-500 hover:bg-amber-600 text-white' : 'bg-rose-500 hover:bg-rose-600 text-white'}`}
            >
              {isActive ? (
                <>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                    <rect x="6" y="4" width="4" height="16" />
                    <rect x="14" y="4" width="4" height="16" />
                  </svg>
                  <span>Pausar</span>
                </>
              ) : (
                <>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                    <polygon points="5 3 19 12 5 21 5 3" />
                  </svg>
                  <span>Iniciar</span>
                </>
              )}
            </button>
            <button 
              type="button"
              onClick={resetTimer} 
              className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] rounded transition-all"
              title="Reiniciar"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
              </svg>
            </button>
          </div>
        </>
      ) : (
        <form onSubmit={saveSettings} className="text-xs space-y-2.5 p-1 animate-in fade-in duration-150">
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[9px] font-semibold text-[var(--text-secondary)] uppercase mb-1">Foco (m)</label>
              <input name="focus" type="number" min="1" max="180" defaultValue={customDurations.focus} className="w-full p-1.5 border border-[var(--border-input)] bg-[var(--bg-input)] text-[var(--text-primary)] focus:outline-none focus:border-[#46B594] rounded text-center text-xs font-semibold" />
            </div>
            <div>
              <label className="block text-[9px] font-semibold text-[var(--text-secondary)] uppercase mb-1">Curta (m)</label>
              <input name="shortBreak" type="number" min="1" max="60" defaultValue={customDurations.shortBreak} className="w-full p-1.5 border border-[var(--border-input)] bg-[var(--bg-input)] text-[var(--text-primary)] focus:outline-none focus:border-[#46B594] rounded text-center text-xs font-semibold" />
            </div>
            <div>
              <label className="block text-[9px] font-semibold text-[var(--text-secondary)] uppercase mb-1">Longa (m)</label>
              <input name="longBreak" type="number" min="1" max="60" defaultValue={customDurations.longBreak} className="w-full p-1.5 border border-[var(--border-input)] bg-[var(--bg-input)] text-[var(--text-primary)] focus:outline-none focus:border-[#46B594] rounded text-center text-xs font-semibold" />
            </div>
          </div>
          <div className="flex gap-2 pt-1">
            <button type="button" onClick={() => setShowSettings(false)} className="flex-1 py-1 rounded border border-[var(--border-input)] text-[var(--text-secondary)] font-semibold text-[10px] hover:bg-[var(--bg-hover)]">
              Cancelar
            </button>
            <button type="submit" className="flex-1 py-1 rounded bg-[#00A3AD] hover:bg-[#008C96] text-white font-semibold text-[10px]">
              Salvar
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

const getPublicFormUrlParams = () => {
  const searchParams = new URLSearchParams(window.location.search);
  let formId = searchParams.get('formId');
  let pageId = searchParams.get('pageId');

  if ((!formId || !pageId) && window.location.hash.includes('formId')) {
    const hashPart = window.location.hash.includes('?') ? window.location.hash.split('?')[1] : window.location.hash.replace('#', '');
    const hashParams = new URLSearchParams(hashPart);
    formId = formId || hashParams.get('formId');
    pageId = pageId || hashParams.get('pageId');
  }

  return { formId, pageId };
};

const PublicFormView = ({ formId, pageId, user }) => {
  const [form, setForm] = useState(null);
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const questions = useMemo(() => form?.questions || [], [form]);
  const visibleQuestions = useMemo(
    () => computeVisibleQuestions(questions, answers),
    [questions, answers]
  );
  const requiredQuestions = useMemo(
    () => visibleQuestions.filter(q => q.required),
    [visibleQuestions]
  );
  const progressPercent = useMemo(() => {
    if (requiredQuestions.length === 0) return 100;
    const completed = requiredQuestions.filter(q => {
      const val = answers[q.id];
      if (Array.isArray(val)) return val.length > 0;
      return val !== undefined && val !== null && String(val).trim() !== '';
    }).length;
    return Math.round((completed / requiredQuestions.length) * 100);
  }, [requiredQuestions, answers]);

  useEffect(() => {
    if (!formId || !pageId) return;

    let unsubForm;
    let unsubPage;

    const setupPublicListener = async () => {
      if (!auth.currentUser) {
        try {
          if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
            await signInWithCustomToken(auth, __initial_auth_token);
          } else {
            await signInAnonymously(auth);
          }
        } catch (e) {
          console.warn("Auth anônima pública:", e);
        }
      }

      const formRef = doc(db, 'artifacts', appId, 'public', 'data', 'pages', pageId, 'forms', formId);
      const pageRef = doc(db, 'artifacts', appId, 'public', 'data', 'pages', pageId);

      unsubForm = onSnapshot(formRef, (snap) => {
        if (snap.exists()) {
          setForm({ id: snap.id, ...snap.data() });
        } else {
          setForm(null);
        }
        setLoading(false);
      }, (e) => {
        console.error("Erro ao carregar formulário público:", e);
        setLoading(false);
      });

      unsubPage = onSnapshot(pageRef, (snap) => {
        if (snap.exists()) {
          setPage({ id: snap.id, ...snap.data() });
        }
      }, (e) => console.error("Erro ao carregar página do formulário:", e));
    };

    setupPublicListener();

    return () => {
      if (unsubForm) unsubForm();
      if (unsubPage) unsubPage();
    };
  }, [formId, pageId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B0D0F] flex flex-col items-center justify-center text-white p-4">
        <GlobalStyles />
        <Loader2 size={32} className="animate-spin text-[#00A3AD] mb-3" />
        <p className="text-sm font-medium text-slate-400">Carregando formulário...</p>
      </div>
    );
  }

  if (!form || form.status === 'draft') {
    return (
      <div className="min-h-screen bg-[#0B0D0F] flex flex-col items-center justify-center text-white p-6 text-center">
        <GlobalStyles />
        <div className="w-16 h-16 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-full flex items-center justify-center mb-4">
          <AlertCircle size={32} />
        </div>
        <h2 className="text-xl font-bold mb-2">Formulário Indisponível</h2>
        <p className="text-sm text-slate-400 max-w-md mb-6">
          Este formulário não foi encontrado ou não está aceitando respostas no momento.
        </p>
      </div>
    );
  }

  const handleAnswerChange = (qId, value) => {
    setAnswers(prev => ({ ...prev, [qId]: value }));
    if (errorMsg) setErrorMsg('');
  };

  const handleCheckboxChange = (qId, option, checked) => {
    const current = answers[qId] || [];
    let updated = [];
    if (checked) {
      updated = [...current, option];
    } else {
      updated = current.filter(o => o !== option);
    }
    handleAnswerChange(qId, updated);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const missing = requiredQuestions.filter(q => {
      const val = answers[q.id];
      if (Array.isArray(val)) return val.length === 0;
      return val === undefined || val === null || String(val).trim() === '';
    });

    if (missing.length > 0) {
      setErrorMsg(`Por favor, responda a pergunta obrigatória: "${missing[0].title || 'Pergunta sem título'}"`);
      return;
    }

    setSubmitting(true);
    try {
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'pages', pageId, 'forms', form.id, 'responses'), {
        answers,
        submittedAt: serverTimestamp(),
        formTitle: form.title,
        clientName: user?.displayName || 'Cliente (Visitante)',
        clientEmail: user?.email || 'visitante@exemplo.com'
      });

      if (page?.creatorEmail) {
        sendNotification({
          toEmail: page.creatorEmail,
          title: "Formulário Respondido pelo Cliente",
          message: `Um cliente enviou uma resposta no formulário "${form.title}".`,
          pageId: pageId,
          type: 'form_response',
          fromUser: user
        });
      }

      setIsSubmitted(true);
    } catch (e) {
      console.error("Erro ao enviar formulário público:", e);
      setErrorMsg("Erro ao enviar resposta. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0D0F] text-[#F1F5F9] font-sans py-8 px-4 sm:px-6 custom-scrollbar">
      <GlobalStyles />
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-center gap-2 mb-2 opacity-80">
          <HubLumesLogo />
          <span className="font-semibold text-sm tracking-tight text-slate-300">Hub Lumes Forms</span>
        </div>

        {!isSubmitted ? (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="bg-gradient-to-r from-[#00A3AD]/20 via-[#46B594]/10 to-[#1A1D21] p-6 sm:p-8 rounded-3xl border border-[#00A3AD]/30 shadow-2xl space-y-4 relative overflow-hidden">
              <div className="flex items-center gap-4">
                <span className="text-4xl sm:text-5xl p-3 bg-[#1A1D21] rounded-2xl border border-white/10 shadow-md">{form.emoji || '📋'}</span>
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight leading-tight">{form.title}</h1>
                  <p className="text-xs sm:text-sm text-slate-300 mt-1 leading-relaxed font-medium">{form.description}</p>
                </div>
              </div>

              {requiredQuestions.length > 0 && (
                <div className="pt-4 border-t border-white/10">
                  <div className="flex justify-between items-center text-xs font-bold text-slate-400 mb-1.5">
                    <span>Progresso dos campos obrigatórios</span>
                    <span className="text-[#00A3AD]">{progressPercent}%</span>
                  </div>
                  <div className="w-full bg-[#0B0D0F] h-2 rounded-full overflow-hidden border border-white/10">
                    <div className="bg-gradient-to-r from-[#00A3AD] to-[#46B594] h-full transition-all duration-300" style={{ width: `${progressPercent}%` }} />
                  </div>
                </div>
              )}
            </div>

            {errorMsg && (
              <div className="bg-rose-500/10 text-rose-400 p-4 rounded-2xl text-xs sm:text-sm font-semibold border border-rose-500/20 flex items-center gap-2.5 animate-in fade-in">
                <AlertCircle size={18} />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="space-y-5">
              {visibleQuestions.map((q, index) => (
                <div key={q.id || index} className="clean-card p-6 rounded-3xl border border-white/10 space-y-4 bg-[#1A1D21] hover:border-[#00A3AD]/40 transition-all shadow-lg animate-in fade-in">
                  <h3 className="text-base font-semibold text-white leading-snug">
                    <span className="text-[#00A3AD] mr-2 font-bold">{index + 1}.</span>
                    {q.title || 'Pergunta sem título'}
                    {q.required && <span className="text-rose-400 ml-1 font-bold" title="Campo obrigatório">*</span>}
                  </h3>

                  {q.type === 'short_text' && (
                    <input
                      type="text"
                      className="clean-input w-full p-3.5 text-sm font-medium"
                      placeholder="Sua resposta..."
                      value={answers[q.id] || ''}
                      onChange={e => handleAnswerChange(q.id, e.target.value)}
                    />
                  )}

                  {q.type === 'paragraph' && (
                    <textarea
                      className="clean-input w-full p-3.5 text-sm font-medium resize-y"
                      placeholder="Sua resposta detalhada..."
                      rows={4}
                      value={answers[q.id] || ''}
                      onChange={e => handleAnswerChange(q.id, e.target.value)}
                    />
                  )}

                  {q.type === 'radio' && (
                    <div className="space-y-2.5 pt-1">
                      {(q.options || []).map((opt, oIdx) => (
                        <label key={oIdx} className={`flex items-center gap-3.5 p-3.5 rounded-2xl border cursor-pointer transition-all text-xs sm:text-sm font-medium ${answers[q.id] === opt ? 'bg-[#00A3AD]/10 border-[#00A3AD] text-[#00A3AD]' : 'bg-[#0B0D0F] border-white/10 hover:border-white/20 text-slate-200'}`}>
                          <input
                            type="radio"
                            name={q.id}
                            checked={answers[q.id] === opt}
                            onChange={() => handleAnswerChange(q.id, opt)}
                            className="text-[#00A3AD] focus:ring-[#00A3AD]"
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  )}

                  {q.type === 'checkbox' && (
                    <div className="space-y-2.5 pt-1">
                      {(q.options || []).map((opt, oIdx) => {
                        const isChecked = (answers[q.id] || []).includes(opt);
                        return (
                          <label key={oIdx} className={`flex items-center gap-3.5 p-3.5 rounded-2xl border cursor-pointer transition-all text-xs sm:text-sm font-medium ${isChecked ? 'bg-[#46B594]/10 border-[#46B594] text-[#46B594]' : 'bg-[#0B0D0F] border-white/10 hover:border-white/20 text-slate-200'}`}>
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={e => handleCheckboxChange(q.id, opt, e.target.checked)}
                              className="rounded text-[#46B594] focus:ring-[#46B594]"
                            />
                            <span>{opt}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}

                  {q.type === 'dropdown' && (
                    <select
                      className="clean-input w-full p-3.5 text-sm font-medium bg-[#0B0D0F] text-slate-200 cursor-pointer"
                      value={answers[q.id] || ''}
                      onChange={e => handleAnswerChange(q.id, e.target.value)}
                    >
                      <option value="">Selecione uma opção...</option>
                      {(q.options || []).map((opt, oIdx) => <option key={oIdx} value={opt}>{opt}</option>)}
                    </select>
                  )}

                  {q.type === 'rating' && (
                    <div className="flex gap-2.5 py-2">
                      {[1, 2, 3, 4, 5].map(star => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => handleAnswerChange(q.id, star)}
                          className={`p-3 rounded-2xl border transition-all flex items-center justify-center ${answers[q.id] >= star ? 'bg-amber-500/10 border-amber-500/30 text-amber-400 scale-105' : 'bg-[#0B0D0F] border-white/10 text-slate-500 hover:text-amber-300'}`}
                        >
                          <Star size={28} fill={answers[q.id] >= star ? "currentColor" : "none"} />
                        </button>
                      ))}
                    </div>
                  )}

                  {q.type === 'date' && (
                    <input
                      type="date"
                      className="clean-input w-full p-3.5 text-sm font-medium"
                      value={answers[q.id] || ''}
                      onChange={e => handleAnswerChange(q.id, e.target.value)}
                    />
                  )}

                  {q.type === 'link' && (
                    <input
                      type="url"
                      className="clean-input w-full p-3.5 text-sm font-medium"
                      placeholder="https://exemplo.com/seu-link"
                      value={answers[q.id] || ''}
                      onChange={e => handleAnswerChange(q.id, e.target.value)}
                    />
                  )}
                </div>
              ))}
            </div>

            <div className="pt-4 flex justify-end">
              <Button type="submit" loading={submitting} icon={Send} className="w-full sm:w-auto px-8 py-3 text-base shadow-[0_0_20px_rgba(0,163,173,0.3)]">
                Enviar Formulário
              </Button>
            </div>
          </form>
        ) : (
          <div className="py-16 px-6 text-center space-y-6 bg-[#1A1D21] border border-white/10 rounded-3xl shadow-2xl animate-in zoom-in duration-200">
            <div className="w-24 h-24 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mx-auto shadow-2xl">
              <CheckCircle2 size={56} />
            </div>
            <div className="space-y-2 max-w-md mx-auto">
              <h2 className="text-2xl sm:text-3xl font-bold text-white">Resposta Enviada com Sucesso!</h2>
              <p className="text-sm text-slate-400 leading-relaxed font-medium">
                Suas informações foram registradas no projeto com sucesso. Obrigado pelo preenchimento!
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// --- 10. APP PRINCIPAL ---

export default function App() {
  const [user, setUser] = useState(null);
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('theme');
    return saved ? saved : 'dark';
  });
  const [pages, setPages] = useState([]);
  const [activePageId, setActivePageId] = useState(null);
  const [isNewOpen, setIsNewOpen] = useState(false);
  const [newPageName, setNewPageName] = useState('');

  useEffect(() => {
    if (theme === 'light') {
      document.documentElement.classList.add('light');
    } else {
      document.documentElement.classList.remove('light');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };
  const [newPageEmoji, setNewPageEmoji] = useState('🚀'); 
  const [newPageIconType, setNewPageIconType] = useState('emoji'); 
  const [newPageImageIcon, setNewPageImageIcon] = useState(null); 
  const [isEditPageOpen, setIsEditPageOpen] = useState(false);
  const [editPageName, setEditPageName] = useState('');
  const [editPageIconType, setEditPageIconType] = useState('emoji');
  const [editPageEmoji, setEditPageEmoji] = useState('🚀');
  const [editPageImageIcon, setEditPageImageIcon] = useState(null);

  const openEditPageModal = () => {
    if (!activePage) return;
    setEditPageName(activePage.title || '');
    setEditPageIconType(activePage.imageIcon ? 'png' : 'emoji');
    setEditPageEmoji(activePage.emoji || '🚀');
    setEditPageImageIcon(activePage.imageIcon || null);
    setIsEditPageOpen(true);
  };

  const savePageSettings = async () => {
    if (!activePage) return;
    if (!editPageName.trim()) return;

    const payload = {
      title: editPageName,
      emoji: editPageIconType === 'emoji' ? editPageEmoji : null,
      imageIcon: editPageIconType === 'png' ? editPageImageIcon : null,
      updatedAt: serverTimestamp()
    };

    await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'pages', activePage.id), payload);
    setIsEditPageOpen(false);
  };

  const handleFileChange = (e, isEdit) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (isEdit) {
          setEditPageImageIcon(reader.result);
        } else {
          setNewPageImageIcon(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  }; 
  const [notifications, setNotifications] = useState([]);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [pendingTaskToOpen, setPendingTaskToOpen] = useState(null);
  const [newCategory, setNewCategory] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [openFolders, setOpenFolders] = useState(() => {
    const saved = localStorage.getItem('open_folders');
    return saved ? JSON.parse(saved) : {};
  });
  const [draggedPageId, setDraggedPageId] = useState(null);
  const [customFolders, setCustomFolders] = useState([]);
  
  const [inputModal, setInputModal] = useState({ isOpen: false, title: '', defaultValue: '', onConfirm: null });
  const [nameError, setNameError] = useState(false);

  const quickEmojis = ['🚀', '☀️', '📝', '💼', '🎨', '💻', '📈', '🏠', '🎓', '✈️', '💡', '🔥'];

  const unreadNotificationsCount = useMemo(() => notifications.filter(n => !n.read).length, [notifications]);

  const handleNotificationClick = async (n) => {
    if (!n.read) {
      try {
        await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'notifications', n.id), { read: true });
      } catch (e) {
        console.error("Erro ao marcar notificação como lida:", e);
      }
    }

    if (n.pageId) {
      setActivePageId(n.pageId);

      if (n.taskId) {
        try {
          const taskDoc = await getDoc(doc(db, 'artifacts', appId, 'public', 'data', 'pages', n.pageId, 'tasks', n.taskId));
          if (taskDoc.exists()) {
            setPendingTaskToOpen({ id: taskDoc.id, ...taskDoc.data() });
          }
        } catch (e) {
          console.error("Erro ao carregar tarefa da notificação:", e);
        }
      }
    }

    setIsNotificationsOpen(false);
  };

  const markAllNotificationsAsRead = async () => {
    const unread = notifications.filter(n => !n.read);
    await Promise.all(unread.map(n => updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'notifications', n.id), { read: true })));
  };

  const clearAllNotifications = async () => {
    if (window.confirm("Deseja apagar todas as notificações?")) {
      await Promise.all(notifications.map(n => deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'notifications', n.id))));
    }
  };

  // Manter autenticação inicializada conforme regra 3
  useEffect(() => { 
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (error) {
        console.warn("Falha na autenticação anônima inicial:", error);
      }
    };
    initAuth();
    return onAuthStateChanged(auth, setUser); 
  }, []);

  useEffect(() => { 
    if (!user) return; 
    
    // Notificações - Públicas
    const qNotify = query(collection(db, 'artifacts', appId, 'public', 'data', 'notifications'), where('to', '==', user.email)); 
    const unsubNotify = onSnapshot(qNotify, (s) => { 
      const all = s.docs.map(d => ({id: d.id, ...d.data()})); 
      const my = all.filter(n => n.to === user.email).sort((a,b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)); 
      setNotifications(my); 
    }, (error) => console.error("Erro ao carregar notificações:", error)); 
    
    // Páginas - Públicas (filtradas por acesso)
    const qPages = query(collection(db, 'artifacts', appId, 'public', 'data', 'pages'), orderBy('createdAt', 'desc')); 
    const unsubPages = onSnapshot(qPages, s => { 
      const allPages = s.docs.map(d => ({id: d.id, ...d.data()})); 
      const myPages = allPages.filter(p => p.createdBy === user.uid || (p.collaborators && p.collaborators.some(c => c.email === user.email)) || user.email === ADMIN_EMAIL ); 
      const localPages = JSON.parse(localStorage.getItem('local_pages') || '[]');
      const localPagesFiltered = localPages.filter(lp => !myPages.some(mp => mp.title === lp.title && mp.type === lp.type));
      setPages([...localPagesFiltered, ...myPages]); 
    }, (error) => {
      console.error("Erro ao carregar páginas do Firestore, usando local:", error);
      const localPages = JSON.parse(localStorage.getItem('local_pages') || '[]');
      setPages(localPages);
    }); 

    // AJUSTE DE PRIVACIDADE: Pastas movidas para o diretório privado do utilizador (Regra 1)
    const qFolders = query(collection(db, 'artifacts', appId, 'users', user.uid, 'folders'), orderBy('name'));
    const unsubFolders = onSnapshot(qFolders, s => {
       setCustomFolders(s.docs.map(d => ({id: d.id, ...d.data()})));
    }, (error) => console.error("Erro ao carregar pastas:", error));

    return () => { unsubNotify(); unsubPages(); unsubFolders(); }; 
  }, [user]);

  const createPage = async (type) => { 
    if(!newPageName.trim()) {
        setNameError(true); 
        return;
    }
    const finalEmoji = newPageEmoji || (type === 'client' ? '🚀' : type === 'routine' ? '☀️' : type === 'daily_routine' ? '📅' : '📝');
    
    const pageData = {
        title: newPageName, 
        emoji: newPageIconType === 'emoji' ? finalEmoji : null,
        imageIcon: newPageIconType === 'png' ? newPageImageIcon : null,
        type, 
        folder: newCategory || 'Geral', 
        createdBy: user?.uid || 'local', 
        creatorName: user?.displayName || 'Local User', 
        creatorEmail: user?.email || 'local@example.com', 
        collaborators: [], 
        createdAt: new Date().toISOString()
    };

    let newId = 'local_' + crypto.randomUUID();

    try {
      const ref = await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'pages'), { 
          ...pageData,
          createdAt: serverTimestamp() 
      }); 
      newId = ref.id;
    } catch (error) {
      console.error("Erro ao criar espaço no Firestore, salvando localmente:", error);
      const localPages = JSON.parse(localStorage.getItem('local_pages') || '[]');
      localPages.push({ id: newId, ...pageData });
      localStorage.setItem('local_pages', JSON.stringify(localPages));
      setPages(prev => [{ id: newId, ...pageData }, ...prev]);
    }
    
    setActivePageId(newId); 
    setIsNewOpen(false); 
    setNewPageName(''); 
    setNewCategory(''); 
    setNewPageEmoji('🚀'); 
    setNewPageIconType('emoji');
    setNewPageImageIcon(null);
    setIsMobileMenuOpen(false); 
    setNameError(false);
  };
  
  const deletePage = async () => { if (deleteConfirm) { await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'pages', deleteConfirm.id)); if (activePageId === deleteConfirm.id) setActivePageId(null); setDeleteConfirm(null); } };
  const activePage = useMemo(() => pages.find(p => p.id === activePageId), [pages, activePageId]);

  const handleCreateFolder = () => {
    setInputModal({
        isOpen: true,
        title: 'Nova Pasta',
        defaultValue: '',
        onConfirm: async (name) => {
            if (!name || !user) return;
            if (customFolders.some(f => f.name === name)) return;
            // AJUSTE: Salvar no diretório privado do usuário
            await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'folders'), { 
              name, 
              createdBy: user.uid, 
              createdAt: serverTimestamp() 
            });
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
            if (!newName || newName === oldName || !user) return;
            
            // Atualizar metadado folder nas páginas (que são públicas)
            const pagesInFolder = groupedPages[oldName] || [];
            await Promise.all(pagesInFolder.map(p => updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'pages', p.id), { folder: newName })));
            
            // Atualizar o documento da pasta no diretório privado
            const folderDoc = customFolders.find(f => f.name === oldName);
            if (folderDoc) { 
              await updateDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'folders', folderDoc.id), { 
                name: newName 
              }); 
            }
            
            setOpenFolders(prev => { 
              const newState = { ...prev }; 
              if (newState[oldName]) { 
                newState[newName] = newState[oldName]; 
                delete newState[oldName]; 
              } 
              return newState; 
            });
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
  const handleDragOver = (handleDragOver) => { handleDragOver.preventDefault(); handleDragOver.dataTransfer.dropEffect = 'move'; };
  const handleDrop = async (e, targetFolder) => { e.preventDefault(); if (!draggedPageId) return; try { await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'pages', draggedPageId), { folder: targetFolder, updatedAt: serverTimestamp() }); } catch (error) { console.error("Error moving page:", error); } setDraggedPageId(null); };

  useEffect(() => {
    localStorage.setItem('open_folders', JSON.stringify(openFolders));
  }, [openFolders]);

  const { formId: publicFormId, pageId: publicPageId } = getPublicFormUrlParams();

  if (publicFormId && publicPageId) {
    return <PublicFormView formId={publicFormId} pageId={publicPageId} user={user} />;
  }

  if (!user) {
    return <LoginScreen />;
  }

  return (
    <div className="flex h-screen bg-[var(--bg-primary)] font-sans text-[var(--text-primary)] overflow-hidden">
      <GlobalStyles />
      <aside className={`fixed inset-y-0 left-0 z-50 w-72 bg-[var(--bg-sidebar)] text-[var(--text-primary)] flex flex-col border-r border-[var(--border-primary)] transition-transform duration-300 ease-in-out md:relative md:translate-x-0 ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-5 flex items-center gap-3 border-b border-[var(--border-primary)] md:pl-5 pl-14 text-[var(--text-primary)] bg-[var(--bg-sidebar-header)]">
          <div className="flex items-center gap-2.5 scale-105">
            <HubLumesLogo/>
            <span className="font-semibold text-base tracking-tight text-[var(--text-primary)]">Hub Lumes</span>
          </div>
          <button onClick={() => setIsMobileMenuOpen(false)} className="md:hidden text-gray-400 hover:text-[var(--text-primary)] ml-auto"><X size={20}/></button>
        </div>
        
        <div className="p-3 border-b border-[var(--border-primary)] mb-1">
            <button 
              onClick={() => setIsNotificationsOpen(!isNotificationsOpen)} 
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-semibold transition-all ${isNotificationsOpen ? 'bg-[var(--bg-hover)] text-[var(--text-primary)] shadow-sm' : 'text-gray-400 hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'}`}
            >
                <Bell size={16} /> 
                <span className="tracking-wide">Notificações</span> 
                {unreadNotificationsCount > 0 && <span className="ml-auto bg-rose-500 text-white text-[10px] font-semibold px-2 py-0.5 rounded-full">{unreadNotificationsCount}</span>}
            </button>
        </div>

        <div className="flex-1 px-3 py-2 overflow-y-auto custom-scrollbar">
          <div className="flex items-center justify-between mb-3 px-2">
            <div className="text-[10px] font-bold text-gray-500 tracking-wider uppercase">Espaços</div>
            <button onClick={handleCreateFolder} className="text-gray-400 hover:text-[var(--text-primary)] p-1 rounded hover:bg-[var(--bg-hover)] transition-colors" title="Nova Pasta">
              <FolderPlus size={14}/>
            </button>
          </div>

          {Object.keys(groupedPages).sort().map(folder => (
            <div key={folder} className="mb-2">
              <div 
                className="flex items-center justify-between px-2 py-1.5 hover:bg-[var(--bg-hover)] rounded-md cursor-pointer text-gray-400 hover:text-[var(--text-primary)] transition-all group" 
                onClick={() => toggleFolder(folder)} 
                onDragOver={handleDragOver} 
                onDrop={(e) => handleDrop(e, folder)}
              >
                <div className="flex items-center gap-2 text-xs font-medium">
                  {openFolders[folder] ? <FolderOpen size={14} className="text-[#46B594]"/> : <Folder size={14} className="text-gray-500"/>} 
                  <span className="truncate max-w-[140px]">{folder}</span>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={(e) => handleRenameFolder(e, folder)} className="opacity-0 group-hover:opacity-100 p-0.5 hover:bg-[var(--bg-hover)] rounded transition-all text-gray-500 hover:text-[var(--text-primary)]" title="Renomear">
                    <Edit2 size={10}/>
                  </button>
                  <ChevronDown size={12} className={`transform transition-transform duration-200 ${openFolders[folder] ? 'rotate-180 text-[#46B594]' : 'text-gray-500'}`}/>
                </div>
              </div>

              {openFolders[folder] && (
                <div className="mt-0.5 ml-2 border-l border-[var(--border-primary)] pl-2.5 space-y-0.5 animate-in slide-in-from-top-1 duration-150">
                  {groupedPages[folder].map(p => (
                    <div 
                      key={p.id} 
                      draggable 
                      onDragStart={(e) => handleDragStart(e, p.id)} 
                      onClick={() => { setActivePageId(p.id); setIsMobileMenuOpen(false); }} 
                      className={`px-2.5 py-1.5 rounded-md cursor-pointer flex items-center justify-between gap-2.5 group transition-all text-xs ${activePageId === p.id ? 'bg-[#46B594] text-black font-semibold shadow-[0_0_12px_rgba(70,181,148,0.35)]' : 'hover:bg-[var(--bg-hover)] text-gray-400 hover:text-[var(--text-primary)]'}`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        {p.imageIcon ? (
                          <img src={p.imageIcon} className="w-4 h-4 rounded-sm object-cover" alt="" />
                        ) : (
                          <span className="text-base leading-none">{p.emoji || (p.type === 'client' ? '🚀' : p.type === 'routine' ? '☀️' : p.type === 'daily_routine' ? '📅' : '📝')}</span>
                        )}
                        <span className="truncate">{p.title}</span>
                      </div>
                      {(p.createdBy === user.uid || user.email === ADMIN_EMAIL) && (
                        <button onClick={(e) => { e.stopPropagation(); setDeleteConfirm(p); }} className={`opacity-0 group-hover:opacity-100 transition-opacity p-0.5 rounded ${activePageId === p.id ? 'hover:bg-black/10 text-black hover:text-rose-700' : 'hover:bg-[var(--bg-hover)] hover:text-rose-500'}`}>
                          <Trash2 size={12}/>
                        </button>
                      )}
                    </div>
                  ))}
                  {groupedPages[folder].length === 0 && (
                    <div className="text-[10px] text-gray-500 pl-2.5 italic py-1">Pasta vazia</div>
                  )}
                </div>
              )}
            </div>
          ))}

          <button 
            onClick={() => { setIsNewOpen(true); setNameError(false); setNewPageEmoji('🚀'); }} 
            className="w-full text-left px-3 py-2 text-xs font-semibold text-[#46B594] hover:bg-[#46B594]/10 flex items-center gap-2 mt-4 rounded-md border border-dashed border-[#46B594]/20 hover:border-[#46B594]/50 transition-all justify-center"
          >
            <Plus size={12}/>
            <span>Novo Espaço</span>
          </button>
        </div>

        <div className="px-3 border-t border-[var(--border-primary)] bg-[var(--bg-sidebar)]">
          <PomodoroTimer />
        </div>

        <div className="p-4 border-t border-[var(--border-primary)] flex items-center gap-3 bg-[var(--bg-sidebar)]">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#46B594] to-[#00A3AD] text-black flex items-center justify-center text-xs font-bold shadow-sm">
            {user.displayName ? user.displayName[0] : (user.email ? user.email[0].toUpperCase() : 'U')}
          </div>
          <div className="flex-1 overflow-hidden">
            <div className="text-xs font-semibold truncate text-[var(--text-primary)]">{user.displayName || 'Usuário'}</div>
            <div className="text-[10px] text-gray-500 truncate">{user.email}</div>
          </div>
          <button 
            type="button"
            onClick={toggleTheme} 
            className="text-gray-400 hover:text-yellow-500 p-1.5 hover:bg-[var(--bg-hover)] rounded-md transition-colors" 
            title={theme === 'dark' ? "Ativar Modo Claro" : "Ativar Modo Escuro"}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <button onClick={() => signOut(auth)} className="text-gray-400 hover:text-rose-500 p-1.5 hover:bg-rose-500/10 rounded-md transition-colors" title="Sair">
            <LogOut size={16}/>
          </button>
        </div>
      </aside>
      <main className="flex-1 relative flex flex-col h-full bg-[var(--bg-primary)]">
        <button onClick={() => setIsMobileMenuOpen(true)} className="md:hidden absolute top-5 left-5 z-30 p-2.5 bg-[var(--bg-card)] rounded-md border border-[var(--border-primary)] text-[var(--text-primary)] shadow-sm"><Menu size={20} /></button>
        {activePage ? (
          <ErrorBoundary key={activePage.id}>
            <WorkspaceView key={activePage.id} page={activePage} user={user} pendingTaskToOpen={pendingTaskToOpen} onClearPendingTask={() => setPendingTaskToOpen(null)} onEditPage={openEditPageModal} />
          </ErrorBoundary>
        ) : (
          <div className="h-full flex flex-col items-center justify-center opacity-40 gap-6 text-[var(--text-primary)]"><div className="scale-150 grayscale opacity-80"><HubLumesLogo/></div><p className="font-manrope font-semibold text-lg tracking-tight text-gray-400">Selecione um espaço para começar</p></div>
        )}
      </main>
      
      {isNotificationsOpen && (
        <div className="fixed top-16 left-72 m-2 w-80 bg-[var(--bg-card)] shadow-2xl rounded-xl border border-[var(--border-primary)] z-50 max-h-[30rem] flex flex-col animate-in fade-in slide-in-from-top-4">
          <div className="flex justify-between items-center px-4 py-3 border-b border-[var(--border-primary)] bg-[var(--bg-modal-header)] rounded-t-xl">
            <div className="flex items-center gap-2">
              <Bell size={16} className="text-[#00A3AD]" />
              <h3 className="font-semibold text-sm text-[var(--text-primary)] tracking-wide">Notificações</h3>
              {unreadNotificationsCount > 0 && (
                <span className="bg-rose-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">{unreadNotificationsCount}</span>
              )}
            </div>
            <div className="flex items-center gap-1">
              {unreadNotificationsCount > 0 && (
                <button onClick={markAllNotificationsAsRead} className="text-[10px] text-[#00A3AD] hover:underline font-semibold mr-1 px-1.5 py-0.5">
                  Lidas
                </button>
              )}
              {notifications.length > 0 && (
                <button onClick={clearAllNotifications} className="text-[10px] text-gray-400 hover:text-red-400 font-semibold px-1.5 py-0.5">
                  Limpar
                </button>
              )}
              <button onClick={() => setIsNotificationsOpen(false)} className="clean-button p-1 rounded-full text-gray-400 hover:text-red-500 transition-colors ml-1">
                <X size={14}/>
              </button>
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto p-3 custom-scrollbar space-y-2">
            {notifications.length === 0 ? (
              <div className="text-center py-8">
                <Bell size={28} className="mx-auto text-gray-500/40 mb-2" />
                <p className="text-xs text-gray-400 font-medium">Nenhuma notificação nova.</p>
              </div>
            ) : (
              notifications.map(n => (
                <div 
                  key={n.id} 
                  onClick={() => handleNotificationClick(n)}
                  className={`p-3 rounded-lg border cursor-pointer transition-all flex flex-col gap-1 relative group ${
                    !n.read 
                      ? 'bg-[var(--bg-hover)] border-[#00A3AD]/40 shadow-sm hover:border-[#00A3AD]' 
                      : 'bg-[var(--bg-primary)] border-[var(--border-primary)] hover:border-[var(--border-input)] opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-xs text-[#00A3AD] flex items-center gap-1.5">
                      {!n.read && <span className="w-2 h-2 rounded-full bg-[#00A3AD] animate-pulse"></span>}
                      {n.title}
                    </span>
                    <span className="text-[9px] font-semibold text-gray-400">
                      {n.createdAt?.seconds ? new Date(n.createdAt.seconds * 1000).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : ''}
                    </span>
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] leading-relaxed font-medium line-clamp-2">
                    <FormattedText text={n.message} />
                  </div>
                  {n.taskId && (
                    <div className="mt-1 text-[9px] text-[#46B594] font-semibold flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <span>Clique para abrir a tarefa</span> &rarr;
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      <Modal isOpen={isNewOpen} onClose={() => setIsNewOpen(false)} title="Criar Novo Espaço">
        <div className="p-6">
            <div className="flex gap-4 mb-4">
              <button 
                type="button" 
                onClick={() => setNewPageIconType('emoji')} 
                className={`flex-1 py-2 text-xs font-semibold rounded-lg border transition-all ${newPageIconType === 'emoji' ? 'bg-[#00A3AD] text-white border-[#00A3AD]' : 'bg-[var(--bg-hover)] text-slate-400 border-[var(--border-primary)]'}`}
              >
                Emoji
              </button>
              <button 
                type="button" 
                onClick={() => setNewPageIconType('png')} 
                className={`flex-1 py-2 text-xs font-semibold rounded-lg border transition-all ${newPageIconType === 'png' ? 'bg-[#00A3AD] text-white border-[#00A3AD]' : 'bg-[var(--bg-hover)] text-slate-400 border-[var(--border-primary)]'}`}
              >
                Imagem PNG
              </button>
            </div>

            <div className="flex items-end gap-4 mb-6">
                <div className="flex-1">
                    <label className="text-xs font-semibold text-gray-400 block mb-2 tracking-wider">Nome do Espaço</label>
                    <input className={`clean-input w-full p-4 font-semibold text-lg ${nameError ? 'border-red-400 bg-red-50' : ''}`} placeholder="Ex: Planejamento 2024" value={newPageName} onChange={e=>{setNewPageName(e.target.value); if(e.target.value) setNameError(false);}} autoFocus />
                </div>
                {newPageIconType === 'emoji' ? (
                  <div className="flex flex-col items-center">
                      <label className="text-xs font-semibold text-gray-400 mb-2 tracking-wider">Emoji</label>
                      <div className="relative group">
                          <input className="w-14 h-14 text-center text-3xl clean-input cursor-pointer" value={newPageEmoji} readOnly />
                          <div className="absolute top-0 left-0 w-full h-full opacity-0 cursor-pointer flex flex-wrap gap-1 p-2 bg-[var(--bg-card)] shadow-xl rounded-xl z-50 group-hover:opacity-100 group-hover:w-64 transition-all overflow-hidden border border-[var(--border-primary)]" style={{transform: 'translate(-50%, -50%)', top: '50%', left: '50%'}}>
                              {quickEmojis.map(e => <button key={e} onClick={() => setNewPageEmoji(e)} className="text-2xl p-1 hover:bg-[var(--bg-hover)] rounded">{e}</button>)}
                          </div>
                      </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center">
                      <label className="text-xs font-semibold text-gray-400 mb-2 tracking-wider">Ícone PNG</label>
                      <div className="relative w-14 h-14 rounded-lg border border-[var(--border-input)] flex items-center justify-center bg-[var(--bg-hover)] overflow-hidden cursor-pointer hover:border-[#00A3AD]">
                        {newPageImageIcon ? (
                          <img src={newPageImageIcon} className="w-full h-full object-cover" alt="" />
                        ) : (
                          <Plus className="text-gray-400" size={20} />
                        )}
                        <input 
                          type="file" 
                          accept="image/png, image/jpeg, image/webp" 
                          className="absolute inset-0 opacity-0 cursor-pointer" 
                          onChange={(e) => handleFileChange(e, false)} 
                        />
                      </div>
                  </div>
                )}
            </div>
          {nameError && <div className="text-red-500 text-[10px] -mt-4 mb-4 flex items-center gap-1 font-semibold"><AlertCircle size={12}/> O nome é obrigatório</div>}
          
          <label className="text-xs font-semibold text-gray-400 block mb-2 tracking-wider">Pasta / Categoria</label>
          <input className="clean-input w-full p-4 mb-8 font-medium" placeholder="Ex: Trabalho, Pessoal..." list="folders-list" value={newCategory} onChange={e=>setNewCategory(e.target.value)} />
          <datalist id="folders-list">{Object.keys(groupedPages).map(f => <option key={f} value={f} />)}</datalist>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <button onClick={() => createPage('client')} className="p-4 clean-card rounded-xl flex flex-col items-center gap-3 hover:border-[#46B594] hover:bg-green-50/30 transition-all group"><div className="p-3 rounded-full bg-gray-100 group-hover:bg-[#46B594] group-hover:text-white text-gray-400 transition-colors"><Layout size={24}/></div><span className="font-semibold text-xs text-gray-700">Projeto</span></button>
            <button onClick={() => createPage('routine')} className="p-4 clean-card rounded-xl flex flex-col items-center gap-3 hover:border-[#00A3AD] hover:bg-cyan-50/30 transition-all group"><div className="p-3 rounded-full bg-gray-100 group-hover:bg-[#00A3AD] group-hover:text-white text-gray-400 transition-colors"><Sun size={24}/></div><span className="font-semibold text-xs text-gray-700">Rotina Semanal</span></button>
            <button onClick={() => createPage('daily_routine')} className="p-4 clean-card rounded-xl flex flex-col items-center gap-3 hover:border-[#00A3AD] hover:bg-cyan-50/30 transition-all group"><div className="p-3 rounded-full bg-gray-100 group-hover:bg-[#00A3AD] group-hover:text-white text-gray-400 transition-colors"><Clock size={24}/></div><span className="font-semibold text-xs text-gray-700">Rotina Diária</span></button>
            <button onClick={() => createPage('content')} className="p-4 clean-card rounded-xl flex flex-col items-center gap-3 hover:border-gray-800 hover:bg-gray-100 transition-all group"><div className="p-3 rounded-full bg-gray-100 group-hover:bg-gray-800 group-hover:text-white text-gray-400 transition-colors"><FileText size={24}/></div><span className="font-semibold text-xs text-gray-700">Conteúdo</span></button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={inputModal.isOpen} onClose={() => setInputModal({ ...inputModal, isOpen: false })} title={inputModal.title}>
         <div className="p-6">
            <input className="clean-input w-full p-4 mb-6 font-semibold" placeholder="Digite o nome..." defaultValue={inputModal.defaultValue} autoFocus onKeyDown={(e) => { if(e.key === 'Enter') { inputModal.onConfirm(e.target.value); setInputModal({ ...inputModal, isOpen: false }); } }} id="modal-input-field" />
            <div className="flex justify-end gap-3">
               <Button variant="secondary" onClick={() => setInputModal({ ...inputModal, isOpen: false })}>Cancelar</Button>
               <Button onClick={() => { const val = document.getElementById('modal-input-field').value; inputModal.onConfirm(val); setInputModal({ ...inputModal, isOpen: false }); }}>Confirmar</Button>
            </div>
         </div>
      </Modal>

      <Modal isOpen={isEditPageOpen} onClose={() => setIsEditPageOpen(false)} title="Editar Configurações do Espaço">
          <div className="p-6 space-y-6">
            <div className="flex gap-4">
              <button 
                type="button" 
                onClick={() => setEditPageIconType('emoji')} 
                className={`flex-1 py-2.5 text-xs font-semibold rounded-lg border transition-all ${editPageIconType === 'emoji' ? 'bg-[#00A3AD] text-white border-[#00A3AD]' : 'bg-[var(--bg-hover)] text-slate-400 border-[var(--border-primary)]'}`}
              >
                Emoji
              </button>
              <button 
                type="button" 
                onClick={() => setEditPageIconType('png')} 
                className={`flex-1 py-2.5 text-xs font-semibold rounded-lg border transition-all ${editPageIconType === 'png' ? 'bg-[#00A3AD] text-white border-[#00A3AD]' : 'bg-[var(--bg-hover)] text-slate-400 border-[var(--border-primary)]'}`}
              >
                Imagem PNG
              </button>
            </div>

            <div className="flex items-end gap-4">
                <div className="flex-1">
                    <label className="text-xs font-semibold text-gray-400 block mb-2 tracking-wider">Nome do Espaço</label>
                    <input className="clean-input w-full p-4 font-semibold text-lg" placeholder="Nome do Espaço" value={editPageName} onChange={e=>setEditPageName(e.target.value)} />
                </div>
                
                {editPageIconType === 'emoji' ? (
                  <div className="flex flex-col items-center">
                      <label className="text-xs font-semibold text-gray-400 mb-2 tracking-wider">Emoji</label>
                      <div className="relative group">
                          <input className="w-14 h-14 text-center text-3xl clean-input cursor-pointer" value={editPageEmoji} readOnly />
                          <div className="absolute top-0 left-0 w-full h-full opacity-0 cursor-pointer flex flex-wrap gap-1 p-2 bg-[var(--bg-card)] shadow-xl rounded-xl z-50 group-hover:opacity-100 group-hover:w-64 transition-all overflow-hidden border border-[var(--border-primary)]" style={{transform: 'translate(-50%, -50%)', top: '50%', left: '50%'}}>
                              {quickEmojis.map(e => <button key={e} onClick={() => setEditPageEmoji(e)} className="text-2xl p-1 hover:bg-[var(--bg-hover)] rounded">{e}</button>)}
                          </div>
                      </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center">
                      <label className="text-xs font-semibold text-gray-400 mb-2 tracking-wider">Ícone PNG</label>
                      <div className="relative w-14 h-14 rounded-lg border border-[var(--border-input)] flex items-center justify-center bg-[var(--bg-hover)] overflow-hidden cursor-pointer hover:border-[#00A3AD]">
                        {editPageImageIcon ? (
                          <img src={editPageImageIcon} className="w-full h-full object-cover animate-in fade-in duration-200" alt="" />
                        ) : (
                          <Plus className="text-gray-400" size={20} />
                        )}
                        <input 
                          type="file" 
                          accept="image/png, image/jpeg, image/webp" 
                          className="absolute inset-0 opacity-0 cursor-pointer" 
                          onChange={(e) => handleFileChange(e, true)} 
                        />
                      </div>
                  </div>
                )}
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-[var(--border-primary)]">
               <Button variant="secondary" onClick={() => setIsEditPageOpen(false)}>Cancelar</Button>
               <Button onClick={savePageSettings}>Salvar Alterações</Button>
            </div>
          </div>
        </Modal>

      <Modal isOpen={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} title="Excluir Espaço"><div className="p-8 text-center"><div className="mb-6 mx-auto w-16 h-16 bg-red-50 border border-red-100 rounded-full flex items-center justify-center text-red-500"><Trash2 size={32}/></div><p className="mb-8 text-gray-600 font-medium">Tem certeza que deseja excluir <strong>{deleteConfirm?.title}</strong>?<br/>Essa ação é irreversível.</p><div className="flex justify-center gap-4"><Button variant="ghost" onClick={() => setDeleteConfirm(null)}>Cancelar</Button><Button variant="danger" onClick={deletePage}>Sim, Excluir</Button></div></div></Modal>
    </div>
  );
}