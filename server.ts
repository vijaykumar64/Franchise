import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, setDoc, doc, writeBatch } from "firebase/firestore";
import fs from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load Firebase config
const firebaseConfig = JSON.parse(fs.readFileSync(path.join(__dirname, "firebase-applet-config.json"), "utf8"));

// Initialize Firebase
const firebaseApp = initializeApp(firebaseConfig);
const db = getFirestore(firebaseApp, firebaseConfig.firestoreDatabaseId);

// Mock Data (In-memory storage for demo seeding)
const initialOpportunities = [
  {
    id: '1',
    type: 'franchise',
    name: 'Tea Point Express',
    category: 'Food & Beverage',
    investmentRange: '₹5L - ₹10L',
    minInvestment: 500000,
    areaRequired: '150 - 300 sq ft',
    roiMonths: 12,
    description: 'India\'s largest organized tea brand. Perfect for Tier 2 city transit hubs.',
    verified: true,
    image: 'https://picsum.photos/seed/chai/800/600',
    location: 'Pan India',
    tierTarget: ['Tier 2', 'Tier 3'],
    brandOwnerId: 'brand-1',
    customQuestions: [
      { id: 'q1', question: 'How much are you ready to invest?', type: 'select', options: ['₹5L - ₹7L', '₹7L - ₹10L', '₹10L+'] },
      { id: 'q2', question: 'Do you have a preferred location?', type: 'text' },
      { id: 'q3', question: 'Previous business experience?', type: 'text' }
    ]
  },
  {
    id: '2',
    type: 'franchise',
    name: 'Apollo Diagnostics',
    category: 'Healthcare',
    investmentRange: '₹10L - ₹15L',
    minInvestment: 1000000,
    areaRequired: '500 - 800 sq ft',
    roiMonths: 18,
    description: 'Trusted healthcare brand. High demand in Tier 3 cities with growing medical needs.',
    verified: true,
    image: 'https://picsum.photos/seed/health/800/600',
    location: 'Pan India',
    tierTarget: ['Tier 2', 'Tier 3'],
    brandOwnerId: 'brand-2',
    customQuestions: [
      { id: 'q1', question: 'Estimated investment capacity?', type: 'select', options: ['₹10L - ₹12L', '₹12L - ₹15L', '₹15L+'] },
      { id: 'q2', question: 'Current profession?', type: 'text' }
    ]
  },
  {
    id: 'd1',
    type: 'dealership',
    name: 'Noble Seeds & Agri',
    category: 'Agriculture',
    investmentRange: '₹25K - ₹50K',
    minInvestment: 25000,
    profitShare: '15-20% per sale',
    stockProvided: true,
    subDistributorsAllowed: true,
    description: 'High-yield organic seeds for rural farmers. Minimal security deposit, stock provided by brand.',
    verified: true,
    image: 'https://picsum.photos/seed/seeds/800/600',
    location: 'Rural India',
    tierTarget: ['Tier 3', 'Rural'],
    brandOwnerId: 'brand-1'
  },
  {
    id: 'd2',
    type: 'dealership',
    name: 'BrightLite Solar Systems',
    category: 'Energy',
    investmentRange: '₹15K - ₹30K',
    minInvestment: 15000,
    profitShare: '25% per unit',
    stockProvided: true,
    subDistributorsAllowed: true,
    description: 'Affordable solar lighting solutions for off-grid villages. Start with zero stock risk.',
    verified: true,
    image: 'https://picsum.photos/seed/solar/800/600',
    location: 'Pan India',
    tierTarget: ['Tier 3', 'Rural'],
    brandOwnerId: 'brand-3'
  },
  {
    id: 'd3',
    type: 'dealership',
    name: 'Artisan Textile Network',
    category: 'Textiles',
    investmentRange: '₹10K - ₹25K',
    minInvestment: 10000,
    profitShare: '30% margin',
    stockProvided: true,
    subDistributorsAllowed: false,
    description: 'Authentic hand-woven textiles from rural artisans. Direct from manufacturer to your local market.',
    verified: true,
    image: 'https://picsum.photos/seed/textile/800/600',
    location: 'Regional',
    tierTarget: ['Tier 2', 'Tier 3'],
    brandOwnerId: 'brand-4'
  },
  {
    id: '3',
    type: 'franchise',
    name: 'Baby Island',
    category: 'Retail',
    investmentRange: '₹15L - ₹25L',
    minInvestment: 1500000,
    areaRequired: '800 - 1200 sq ft',
    roiMonths: 24,
    description: 'Premium baby care and toy store. The ultimate destination for new parents in growing cities.',
    verified: true,
    image: 'https://picsum.photos/seed/baby/800/600',
    location: 'Pan India',
    tierTarget: ['Tier 2', 'Tier 3'],
    brandOwnerId: 'brand-5',
    expansionPlan: 'Baby Island is targeting 50 new outlets across Tier 2 and Tier 3 cities in the next 18 months. We focus on high-street locations and premium malls.',
    requirements: 'Minimum 800 sq ft carpet area, ground floor preferred. High visibility and easy access for parents with strollers. Passion for child care and retail excellence.',
    trainingSupport: '15 days of intensive on-site training for staff and owner. Ongoing support for inventory management, marketing, and seasonal promotions.',
    agreementDetails: '5-year renewable agreement. Standard royalty of 5% on gross sales. Marketing fee of 2% for national branding.',
    customQuestions: [
      { id: 'q1', question: 'Do you have retail experience?', type: 'select', options: ['Yes', 'No'] },
      { id: 'q2', question: 'Preferred city for expansion?', type: 'text' }
    ]
  }
];

interface Application {
  id: string;
  opportunityId: string;
  opportunityName: string;
  type: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  userPhone?: string;
  status: string;
  dateApplied: string;
  lastUpdate: string;
  notes?: string;
  followUps?: { date: string; note: string }[];
  documents?: { name: string; status: 'pending' | 'verified' | 'rejected' }[];
  isAuthorized?: boolean;
  responses?: { questionId: string; question: string; answer: string }[];
  setupPhoto?: string;
  isManualEntry?: boolean;
  referralCode?: string | null;
}

interface Influencer {
  id: string;
  name: string;
  code: string;
  email: string;
  totalLeads: number;
  totalConversions: number;
  earnings: number;
  paymentStatus: 'pending' | 'paid';
}

interface UserActivity {
  id: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  userPhone?: string;
  type: 'view_details' | 'apply' | 'search' | 'shortlist' | 'unshortlist' | 'interested' | 'view_duration';
  opportunityId?: string;
  opportunityName?: string;
  timestamp: string;
  metadata?: any;
  interestScore?: number;
  referralCode?: string;
  duration?: number;
}

let applications: Application[] = [
  {
    id: 'APP-1024',
    opportunityId: '1',
    opportunityName: 'Tea Point Express',
    type: 'franchise',
    userId: 'user-1',
    userName: 'Akash Singh',
    userEmail: 'singeakash2020@gmail.com',
    status: 'reviewing',
    dateApplied: '2026-04-01',
    lastUpdate: '2026-04-10',
    notes: 'Your site in Indore has been pre-approved. Waiting for final agreement signature.',
    followUps: [],
    documents: [
      { name: 'Identity Proof', status: 'verified' },
      { name: 'Financial Statement', status: 'pending' }
    ]
  }
];

let activities: UserActivity[] = [];
let callbacks = [];
const initialInfluencers: Influencer[] = [
  { id: 'inf-1', name: 'Business Guru', code: 'GURU20', email: 'guru@example.com', totalLeads: 12, totalConversions: 2, earnings: 5000, paymentStatus: 'paid' },
  { id: 'inf-2', name: 'Franchise King', code: 'KING50', email: 'king@example.com', totalLeads: 8, totalConversions: 1, earnings: 2500, paymentStatus: 'pending' }
];

// Helper to calculate interest score
function calculateInterestScore(userId: string, opportunityId: string) {
  const userActivities = activities.filter(a => a.userId === userId && a.opportunityId === opportunityId);
  let score = 0;
  userActivities.forEach(a => {
    if (a.type === 'view_details') score += 10;
    if (a.type === 'interested') score += 50;
    if (a.type === 'apply') score += 100;
    if (a.type === 'view_duration' && a.duration) {
      // Add 1 point for every 5 seconds spent, max 20 points
      score += Math.min(Math.floor(a.duration / 5), 20);
    }
  });
  // Bonus for repeat views
  const viewCount = userActivities.filter(a => a.type === 'view_details').length;
  if (viewCount > 2) score += 20;
  return score;
}

// Seed Firestore if empty
async function seedFirestore() {
  try {
    const oppsSnapshot = await getDocs(collection(db, "opportunities"));
    if (oppsSnapshot.empty) {
      console.log("Seeding Firestore with initial data...");
      const batch = writeBatch(db);
      
      initialOpportunities.forEach((opp) => {
        const ref = doc(collection(db, "opportunities"), opp.id);
        batch.set(ref, opp);
      });

      initialInfluencers.forEach((inf) => {
        const ref = doc(collection(db, "influencers"), inf.id);
        batch.set(ref, inf);
      });

      await batch.commit();
      console.log("Firestore seeded successfully!");
    }
  } catch (error) {
    console.error("Error seeding Firestore:", error);
  }
}

async function startServer() {
  await seedFirestore();
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
