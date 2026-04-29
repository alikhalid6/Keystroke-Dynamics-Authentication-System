import React, { useState, useEffect, useRef } from 'react';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  onAuthStateChanged, 
  signOut,
  User as FirebaseUser
} from 'firebase/auth';
import { 
  doc, 
  setDoc, 
  getDoc, 
  collection, 
  query, 
  where, 
  getDocs,
  updateDoc,
  addDoc,
  serverTimestamp,
  orderBy,
  limit,
  onSnapshot
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { motion, AnimatePresence } from 'motion/react';
import { 
  User, 
  Lock, 
  Type, 
  Timer, 
  ShieldCheck, 
  HelpCircle, 
  LogIn, 
  UserPlus, 
  LogOut, 
  AlertCircle,
  CheckCircle2,
  RefreshCw
} from 'lucide-react';
import { cn } from './lib/utils';

// --- Constants ---
const SAMPLE_PARAGRAPH = "Hello I am Arab open university.";
const TIME_MARGIN = 2; // seconds margin for typing time

// --- Types ---
type View = 'LANDING' | 'REGISTER' | 'LOGIN' | 'DASHBOARD' | 'HINT_LOGIN';

interface UserData {
  username: string;
  password?: string; // Optional because we might not always fetch it, but we need it for login check
  paragraphText: string;
  originalTime: number;
  hint: string;
  hintAnswer: string;
  uid: string;
  lastLogin?: any;
}

interface LoginAttempt {
  id: string;
  timestamp: any;
  status: string;
  method: string;
  typingTime?: number;
}

export default function App() {
  const [view, setView] = useState<View>('LANDING');
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
        if (userDoc.exists()) {
          setUserData(userDoc.data() as UserData);
          setView('DASHBOARD');
        }
      } else {
        setUserData(null);
        if (view === 'DASHBOARD') setView('LANDING');
      }
      setLoading(false);
    });
    return unsubscribe;
  }, [view]);

  const handleLogout = async () => {
    await signOut(auth);
    setView('LANDING');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-950 flex items-center justify-center">
        <RefreshCw className="w-8 h-8 text-blue-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 font-sans selection:bg-blue-500/30">
      <nav className="border-b border-neutral-800 bg-neutral-900/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setView('LANDING')}>
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center shadow-lg shadow-blue-500/20">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-xl tracking-tight">SecureType</span>
          </div>
          
          <div className="flex items-center gap-4">
            {user ? (
              <button 
                onClick={handleLogout}
                className="flex items-center gap-2 px-4 py-2 rounded-full bg-neutral-800 hover:bg-neutral-700 transition-colors text-sm font-medium"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            ) : (
              <>
                <button 
                  onClick={() => setView('LOGIN')}
                  className="text-sm font-medium hover:text-blue-400 transition-colors"
                >
                  Login
                </button>
                <button 
                  onClick={() => setView('REGISTER')}
                  className="px-5 py-2 rounded-full bg-blue-600 hover:bg-blue-500 transition-all shadow-lg shadow-blue-600/20 text-sm font-medium"
                >
                  Sign Up
                </button>
              </>
            )}
          </div>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto px-6 py-12">
        <AnimatePresence mode="wait">
          {view === 'LANDING' && <LandingView key="landing" setView={setView} />}
          {view === 'REGISTER' && <RegisterView key="register" setView={setView} setError={setError} setSuccess={setSuccess} />}
          {view === 'LOGIN' && <LoginView key="login" setView={setView} setError={setError} />}
          {view === 'HINT_LOGIN' && <HintLoginView key="hint" setView={setView} setError={setError} setSuccess={setSuccess} />}
          {view === 'DASHBOARD' && userData && <DashboardView key="dashboard" userData={userData} />}
        </AnimatePresence>
      </main>

      {/* Notifications */}
      <AnimatePresence>
        {error && (
          <motion.div 
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-8 right-8 bg-red-500/10 border border-red-500/50 backdrop-blur-md p-4 rounded-xl flex items-start gap-3 max-w-md shadow-2xl z-[100]"
          >
            <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-red-200 text-sm font-medium">{error}</p>
              <button onClick={() => setError(null)} className="text-red-400 text-xs mt-2 hover:underline">Dismiss</button>
            </div>
          </motion.div>
        )}
        {success && (
          <motion.div 
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-8 right-8 bg-green-500/10 border border-green-500/50 backdrop-blur-md p-4 rounded-xl flex items-start gap-3 max-w-md shadow-2xl z-[100]"
          >
            <CheckCircle2 className="w-5 h-5 text-green-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-green-200 text-sm font-medium">{success}</p>
              <button onClick={() => setSuccess(null)} className="text-green-400 text-xs mt-2 hover:underline">Dismiss</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// --- Sub-Views ---

function LandingView({ setView }: { setView: (v: View) => void, key?: string }) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="text-center py-20"
    >
      <h1 className="text-6xl font-black mb-6 tracking-tight leading-tight">
        Authentication <br />
        <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-500">
          Beyond Passwords
        </span>
      </h1>
      <p className="text-neutral-400 text-xl max-w-2xl mx-auto mb-12 leading-relaxed">
        A multi-layered security system that verifies your identity through typing rhythm, 
        interactive CAPTCHAs, and personalized security hints.
      </p>
      <div className="flex flex-col items-center gap-6">
        <div className="flex items-center justify-center gap-6">
          <button 
            onClick={() => setView('REGISTER')}
            className="px-8 py-4 rounded-2xl bg-blue-600 hover:bg-blue-500 transition-all shadow-xl shadow-blue-600/20 text-lg font-bold flex items-center gap-2"
          >
            <UserPlus className="w-5 h-5" />
            Create Account
          </button>
          <button 
            onClick={() => setView('LOGIN')}
            className="px-8 py-4 rounded-2xl bg-neutral-800 hover:bg-neutral-700 transition-all text-lg font-bold flex items-center gap-2"
          >
            <LogIn className="w-5 h-5" />
            Sign In
          </button>
        </div>
      </div>
    </motion.div>
  );
}

function RegisterView({ setView, setError, setSuccess }: { setView: (v: View) => void, setError: (s: string | null) => void, setSuccess: (s: string | null) => void, key?: string }) {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    hint: '',
    hintAnswer: ''
  });
  const [typingTime, setTypingTime] = useState(0);
  const [isTyping, setIsTyping] = useState(false);
  const [typedText, setTypedText] = useState('');
  const [captchaSolved, setCaptchaSolved] = useState(false);
  const timerRef = useRef<number | null>(null);

  const getPasswordStrength = (password: string) => {
    if (!password) return { score: 0, label: '', color: 'bg-neutral-700' };
    let score = 0;
    if (password.length > 6) score++;
    if (password.length > 10) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    if (score <= 2) return { score, label: 'Weak', color: 'bg-red-500' };
    if (score <= 4) return { score, label: 'Medium', color: 'bg-yellow-500' };
    return { score, label: 'Strong', color: 'bg-green-500' };
  };

  const strength = getPasswordStrength(formData.password);

  const startTimer = () => {
    if (!isTyping) {
      setIsTyping(true);
      const start = Date.now();
      timerRef.current = window.setInterval(() => {
        setTypingTime(Math.floor((Date.now() - start) / 1000));
      }, 100);
    }
  };

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsTyping(false);
  };

  const handleRegister = async () => {
    if (!captchaSolved) {
      setError("Please solve the CAPTCHA first.");
      return;
    }

    try {
      // For this demo, we use username as email (username@securetype.com)
      const email = `${formData.username}@securetype.com`;
      const userCredential = await createUserWithEmailAndPassword(auth, email, formData.password);
      
      await setDoc(doc(db, 'users', userCredential.user.uid), {
        username: formData.username,
        password: formData.password, // In real apps, don't store plain text
        paragraphText: SAMPLE_PARAGRAPH,
        originalTime: typingTime,
        hint: formData.hint,
        hintAnswer: formData.hintAnswer,
        uid: userCredential.user.uid
      });

      setSuccess("Account created successfully!");
      setView('DASHBOARD');
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="max-w-xl mx-auto bg-neutral-900 border border-neutral-800 rounded-3xl p-8 shadow-2xl"
    >
      <div className="flex items-center justify-between mb-8">
        <h2 className="text-2xl font-bold">Registration</h2>
        <span className="text-neutral-500 text-sm font-mono">Step {step} of 3</span>
      </div>

      {step === 1 && (
        <div className="space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-medium text-neutral-400">Username</label>
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-500" />
              <input 
                type="text" 
                value={formData.username}
                onChange={(e) => setFormData({...formData, username: e.target.value})}
                className="w-full bg-neutral-800 border border-neutral-700 rounded-xl py-3 pl-12 pr-4 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
                placeholder="Choose a username"
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-neutral-400">Password</label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-500" />
              <input 
                type="password" 
                value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
                className="w-full bg-neutral-800 border border-neutral-700 rounded-xl py-3 pl-12 pr-4 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
                placeholder="Create a strong password"
              />
            </div>
            {formData.password && (
              <div className="space-y-2 mt-2">
                <div className="flex justify-between items-center text-[10px] uppercase tracking-wider font-bold">
                  <span className={cn("transition-colors", strength.score <= 2 ? "text-red-500" : strength.score <= 4 ? "text-yellow-500" : "text-green-500")}>
                    Strength: {strength.label}
                  </span>
                  <span className="text-neutral-500">{Math.min(100, Math.round((strength.score / 5) * 100))}%</span>
                </div>
                <div className="h-1.5 w-full bg-neutral-800 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${(strength.score / 5) * 100}%` }}
                    className={cn("h-full transition-colors", strength.color)}
                  />
                </div>
              </div>
            )}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-neutral-400">Security Hint</label>
              <input 
                type="text" 
                value={formData.hint}
                onChange={(e) => setFormData({...formData, hint: e.target.value})}
                className="w-full bg-neutral-800 border border-neutral-700 rounded-xl py-3 px-4 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
                placeholder="e.g. First pet"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-neutral-400">Hint Answer</label>
              <input 
                type="text" 
                value={formData.hintAnswer}
                onChange={(e) => setFormData({...formData, hintAnswer: e.target.value})}
                className="w-full bg-neutral-800 border border-neutral-700 rounded-xl py-3 px-4 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
                placeholder="Your answer"
              />
            </div>
          </div>
          <button 
            disabled={!formData.username || !formData.password || !formData.hint || !formData.hintAnswer}
            onClick={() => setStep(2)}
            className="w-full py-4 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-bold"
          >
            Continue
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-6">
          <div className="p-4 bg-neutral-800/50 rounded-xl border border-neutral-700 italic text-neutral-300 leading-relaxed">
            "{SAMPLE_PARAGRAPH}"
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-neutral-400 flex items-center gap-2">
                <Type className="w-4 h-4" />
                Type the paragraph above
              </label>
              <div className="flex items-center gap-2 text-blue-400 font-mono text-sm">
                <Timer className="w-4 h-4" />
                <span>{typingTime}s</span>
              </div>
            </div>
            <textarea 
              value={typedText}
              onFocus={startTimer}
              onChange={(e) => {
                setTypedText(e.target.value);
                if (e.target.value === SAMPLE_PARAGRAPH) {
                  stopTimer();
                }
              }}
              className="w-full bg-neutral-800 border border-neutral-700 rounded-xl py-3 px-4 min-h-[120px] focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all resize-none"
              placeholder="Start typing..."
            />
          </div>
          <div className="flex gap-4">
            <button 
              onClick={() => setStep(1)}
              className="flex-1 py-4 rounded-xl bg-neutral-800 hover:bg-neutral-700 transition-all font-bold"
            >
              Back
            </button>
            <button 
              disabled={typedText !== SAMPLE_PARAGRAPH}
              onClick={() => setStep(3)}
              className="flex-[2] py-4 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-bold"
            >
              Verify Rhythm
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-8">
          <div className="text-center space-y-2">
            <h3 className="text-lg font-bold">Human Verification</h3>
            <p className="text-neutral-400 text-sm">Drag the shield to the target to prove you're human.</p>
          </div>
          
          <div className="relative h-48 bg-neutral-800/30 rounded-2xl border-2 border-dashed border-neutral-700 flex items-center justify-between px-12">
            <motion.div 
              drag
              dragConstraints={{ left: 0, right: 300, top: 0, bottom: 0 }}
              onDragEnd={(_, info) => {
                if (info.point.x > 500) { // Simple threshold check
                  setCaptchaSolved(true);
                }
              }}
              className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/30 cursor-grab active:cursor-grabbing z-10"
            >
              <ShieldCheck className="w-8 h-8 text-white" />
            </motion.div>

            <div className={cn(
              "w-20 h-20 border-4 border-dashed rounded-3xl flex items-center justify-center transition-all",
              captchaSolved ? "border-green-500 bg-green-500/20" : "border-neutral-600"
            )}>
              {captchaSolved ? <CheckCircle2 className="w-10 h-10 text-green-500" /> : <div className="w-4 h-4 bg-neutral-700 rounded-full" />}
            </div>
          </div>

          <div className="flex gap-4">
            <button 
              onClick={() => setStep(2)}
              className="flex-1 py-4 rounded-xl bg-neutral-800 hover:bg-neutral-700 transition-all font-bold"
            >
              Back
            </button>
            <button 
              disabled={!captchaSolved}
              onClick={handleRegister}
              className="flex-[2] py-4 rounded-xl bg-green-600 hover:bg-green-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-bold"
            >
              Complete Registration
            </button>
          </div>
        </div>
      )}
    </motion.div>
  );
}

function LoginView({ setView, setError }: { setView: (v: View) => void, setError: (s: string | null) => void, key?: string }) {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({ username: '', password: '' });
  const [targetUser, setTargetUser] = useState<UserData | null>(null);
  const [typingTime, setTypingTime] = useState(0);
  const [isTyping, setIsTyping] = useState(false);
  const [typedText, setTypedText] = useState('');
  const [showHintLink, setShowHintLink] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const timerRef = useRef<number | null>(null);

  const startTimer = () => {
    if (!isTyping) {
      setIsTyping(true);
      const start = Date.now();
      timerRef.current = window.setInterval(() => {
        setTypingTime(Math.floor((Date.now() - start) / 1000));
      }, 100);
    }
  };

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsTyping(false);
  };

  const checkUser = async () => {
    try {
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where("username", "==", formData.username));
      const querySnapshot = await getDocs(q);
      
      if (querySnapshot.empty) {
        setError("User not found.");
        return;
      }

      const userDoc = querySnapshot.docs[0];
      const data = userDoc.data() as UserData;
      
      if (data.password !== formData.password) {
        setError("Incorrect password.");
        setHasFailed(true);
        setShowHintLink(true);
        return;
      }

      setTargetUser(data);
      setStep(2);
    } catch (err: any) {
      setError(err.message);
      setHasFailed(true);
      setShowHintLink(true);
    }
  };

  const handleLogin = async () => {
    if (!targetUser) return;

    const timeDiff = Math.abs(typingTime - targetUser.originalTime);
    
    if (timeDiff > TIME_MARGIN) {
      setError(`Rhythm mismatch! Your original time was ${targetUser.originalTime}s. You typed in ${typingTime}s.`);
      setHasFailed(true);
      setShowHintLink(true);
      return;
    }

    try {
      const email = `${targetUser.username}@securetype.com`;
      await signInWithEmailAndPassword(auth, email, targetUser.password);
      
      // Update last login and history
      const userRef = doc(db, 'users', targetUser.uid);
      await updateDoc(userRef, { lastLogin: serverTimestamp() });
      await addDoc(collection(userRef, 'loginHistory'), {
        timestamp: serverTimestamp(),
        status: 'success',
        method: 'password',
        typingTime: typingTime
      });

      setView('DASHBOARD');
    } catch (err: any) {
      // Record failed attempt
      if (targetUser) {
        const userRef = doc(db, 'users', targetUser.uid);
        await addDoc(collection(userRef, 'loginHistory'), {
          timestamp: serverTimestamp(),
          status: 'failed',
          method: 'password',
          typingTime: typingTime
        });
      }
      setError(err.message);
      setHasFailed(true);
      setShowHintLink(true);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="max-w-xl mx-auto bg-neutral-900 border border-neutral-800 rounded-3xl p-8 shadow-2xl"
    >
      <h2 className="text-2xl font-bold mb-8">Sign In</h2>

      {step === 1 ? (
        <div className="space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-medium text-neutral-400">Username</label>
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-500" />
              <input 
                type="text" 
                value={formData.username}
                onChange={(e) => setFormData({...formData, username: e.target.value})}
                className="w-full bg-neutral-800 border border-neutral-700 rounded-xl py-3 pl-12 pr-4 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
                placeholder="Enter username"
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-neutral-400">Password</label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-500" />
              <input 
                type="password" 
                value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
                className="w-full bg-neutral-800 border border-neutral-700 rounded-xl py-3 pl-12 pr-4 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
                placeholder="Enter password"
              />
            </div>
            {showHintLink && (
              <button 
                onClick={() => setView('HINT_LOGIN')}
                className="text-xs text-blue-400 hover:underline mt-1 block"
              >
                Forgot password? Use security hint
              </button>
            )}
          </div>
          <button 
            disabled={!formData.username || !formData.password}
            onClick={checkUser}
            className="w-full py-4 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 transition-all font-bold"
          >
            Next
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="p-4 bg-neutral-800/50 rounded-xl border border-neutral-700 italic text-neutral-300 leading-relaxed">
            "{SAMPLE_PARAGRAPH}"
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-neutral-400 flex items-center gap-2">
                <Type className="w-4 h-4" />
                Verify your typing rhythm
              </label>
              <div className="flex items-center gap-2 text-blue-400 font-mono text-sm">
                <Timer className="w-4 h-4" />
                <span>{typingTime}s</span>
              </div>
            </div>
            <textarea 
              value={typedText}
              onFocus={startTimer}
              onChange={(e) => {
                setTypedText(e.target.value);
                if (e.target.value === SAMPLE_PARAGRAPH) {
                  stopTimer();
                }
              }}
              className="w-full bg-neutral-800 border border-neutral-700 rounded-xl py-3 px-4 min-h-[120px] focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all resize-none"
              placeholder="Type the paragraph exactly..."
            />
          </div>
          <div className="flex gap-4">
            <button 
              onClick={() => setStep(1)}
              className="flex-1 py-4 rounded-xl bg-neutral-800 hover:bg-neutral-700 transition-all font-bold"
            >
              Back
            </button>
            <button 
              disabled={typedText !== SAMPLE_PARAGRAPH}
              onClick={handleLogin}
              className="flex-[2] py-4 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 transition-all font-bold"
            >
              Verify & Login
            </button>
          </div>
        </div>
      )}
    </motion.div>
  );
}

function HintLoginView({ setView, setError, setSuccess }: { setView: (v: View) => void, setError: (s: string | null) => void, setSuccess: (s: string | null) => void, key?: string }) {
  const [step, setStep] = useState(1); // 1: Username, 2: Hint, 3: Reset
  const [username, setUsername] = useState('');
  const [targetUser, setTargetUser] = useState<UserData | null>(null);
  const [answer, setAnswer] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isResetting, setIsResetting] = useState(false);
  const [isVerified, setIsVerified] = useState(false);

  const fetchHint = async () => {
    try {
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where("username", "==", username));
      const querySnapshot = await getDocs(q);
      
      if (querySnapshot.empty) {
        setError("User not found.");
        return;
      }

      setTargetUser(querySnapshot.docs[0].data() as UserData);
      setStep(2);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const verifyAnswer = () => {
    if (!targetUser) return;
    if (answer.toLowerCase() === targetUser.hintAnswer.toLowerCase()) {
      setIsVerified(true);
    } else {
      setError("Incorrect answer to hint.");
    }
  };

  const handleIdentityLogin = async () => {
    if (!targetUser || !targetUser.password) return;
    setIsResetting(true);
    try {
      const email = `${targetUser.username}@securetype.com`;
      await signInWithEmailAndPassword(auth, email, targetUser.password);
      
      const userRef = doc(db, 'users', targetUser.uid);
      await updateDoc(userRef, { lastLogin: serverTimestamp() });
      await addDoc(collection(userRef, 'loginHistory'), {
        timestamp: serverTimestamp(),
        status: 'success',
        method: 'hint_recovery_login'
      });

      setSuccess("Identity verified! Logged in successfully.");
      setView('DASHBOARD');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsResetting(false);
    }
  };

  const handleResetPassword = async () => {
    if (!targetUser || !targetUser.password) return;
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setIsResetting(true);
    try {
      // 1. Sign in with old password (we have it in Firestore)
      const email = `${targetUser.username}@securetype.com`;
      const userCredential = await signInWithEmailAndPassword(auth, email, targetUser.password);
      
      // 2. Update Auth password
      const { updatePassword: firebaseUpdatePassword } = await import('firebase/auth');
      await firebaseUpdatePassword(userCredential.user, newPassword);
      
      // 3. Update Firestore password
      const { updateDoc: firebaseUpdateDoc, serverTimestamp: firebaseServerTimestamp, addDoc: firebaseAddDoc, collection: firebaseCollection } = await import('firebase/firestore');
      const userRef = doc(db, 'users', targetUser.uid);
      await firebaseUpdateDoc(userRef, {
        password: newPassword,
        lastLogin: firebaseServerTimestamp()
      });
      await firebaseAddDoc(firebaseCollection(userRef, 'loginHistory'), {
        timestamp: firebaseServerTimestamp(),
        status: 'success',
        method: 'hint_recovery'
      });

      setSuccess("Password reset successfully! You are now logged in.");
      setView('DASHBOARD');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="max-w-xl mx-auto bg-neutral-900 border border-neutral-800 rounded-3xl p-8 shadow-2xl"
    >
      <h2 className="text-2xl font-bold mb-8">Account Recovery</h2>

      {step === 1 && (
        <div className="space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-medium text-neutral-400">Enter Username</label>
            <input 
              type="text" 
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-neutral-800 border border-neutral-700 rounded-xl py-3 px-4 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
              placeholder="Username"
            />
          </div>
          <button 
            disabled={!username}
            onClick={fetchHint}
            className="w-full py-4 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 transition-all font-bold"
          >
            Get Hint
          </button>
          <button 
            onClick={() => setView('LOGIN')}
            className="w-full text-sm text-neutral-500 hover:text-neutral-300 transition-colors"
          >
            Back to Login
          </button>
        </div>
      )}

      {step === 2 && targetUser && (
        <div className="space-y-6">
          <div className="p-6 bg-blue-600/10 border border-blue-500/30 rounded-2xl flex items-start gap-4">
            <HelpCircle className="w-6 h-6 text-blue-400 shrink-0 mt-1" />
            <div>
              <p className="text-blue-200 text-sm font-medium uppercase tracking-wider mb-1">Security Hint</p>
              <p className="text-xl font-bold">{targetUser.hint}</p>
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-neutral-400">Your Answer</label>
            <input 
              type="text" 
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              className="w-full bg-neutral-800 border border-neutral-700 rounded-xl py-3 px-4 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
              placeholder="Enter the answer"
            />
          </div>
          <button 
            disabled={!answer || isResetting}
            onClick={verifyAnswer}
            className="w-full py-4 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 transition-all font-bold"
          >
            Verify Answer
          </button>

          {isVerified && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4 pt-4 border-t border-neutral-800"
            >
              <p className="text-green-500 text-sm font-medium text-center">Correct answer! What would you like to do?</p>
              <div className="flex gap-4">
                <button 
                  onClick={handleIdentityLogin}
                  disabled={isResetting}
                  className="flex-1 py-3 rounded-xl bg-green-600 hover:bg-green-500 transition-all shadow-lg shadow-green-600/20 font-bold text-sm"
                >
                  Proceed to Login
                </button>
                <button 
                  onClick={() => setStep(3)}
                  disabled={isResetting}
                  className="flex-1 py-3 rounded-xl bg-neutral-800 hover:bg-neutral-700 transition-all font-bold text-sm"
                >
                  Reset Password
                </button>
              </div>
            </motion.div>
          )}
          {!isVerified && (
            <button 
              onClick={() => setStep(1)}
              className="w-full text-sm text-neutral-500 hover:text-neutral-300 transition-colors"
            >
              Back to username
            </button>
          )}
        </div>
      )}

      {step === 3 && targetUser && (
        <div className="space-y-6">
          <div className="text-center space-y-2 mb-4">
            <div className="w-16 h-16 bg-green-500/10 rounded-full flex items-center justify-center mx-auto">
              <ShieldCheck className="w-8 h-8 text-green-500" />
            </div>
            <h3 className="text-xl font-bold">Identity Verified</h3>
            <p className="text-neutral-400 text-sm">You can now set a new password for your account.</p>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-neutral-400">New Password</label>
              <input 
                type="password" 
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full bg-neutral-800 border border-neutral-700 rounded-xl py-3 px-4 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
                placeholder="Minimum 6 characters"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-neutral-400">Confirm New Password</label>
              <input 
                type="password" 
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full bg-neutral-800 border border-neutral-700 rounded-xl py-3 px-4 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
                placeholder="Repeat new password"
              />
            </div>
          </div>

          <button 
            disabled={!newPassword || !confirmPassword || isResetting}
            onClick={handleResetPassword}
            className="w-full py-4 rounded-xl bg-green-600 hover:bg-green-500 disabled:opacity-50 transition-all font-bold flex items-center justify-center gap-2"
          >
            {isResetting ? <RefreshCw className="w-5 h-5 animate-spin" /> : "Reset Password & Login"}
          </button>
        </div>
      )}
    </motion.div>
  );
}

function DashboardView({ userData }: { userData: UserData, key?: string }) {
  const [history, setHistory] = useState<LoginAttempt[]>([]);

  useEffect(() => {
    const historyRef = collection(db, 'users', userData.uid, 'loginHistory');
    const q = query(historyRef, orderBy('timestamp', 'desc'), limit(5));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const attempts = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as LoginAttempt[];
      setHistory(attempts);
    });

    return unsubscribe;
  }, [userData.uid]);

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="max-w-4xl mx-auto space-y-8"
    >
      <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-[2rem] p-12 text-white shadow-2xl shadow-blue-600/20 relative overflow-hidden">
        <div className="relative z-10">
          <h2 className="text-4xl font-black mb-4">Welcome back, {userData.username}!</h2>
          <p className="text-blue-100 text-lg max-w-xl">
            Your account is secured with multi-factor biometric typing rhythm. 
            Your profile is now active and protected.
          </p>
        </div>
        <ShieldCheck className="absolute -right-12 -bottom-12 w-64 h-64 text-white/10 rotate-12" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-neutral-900 border border-neutral-800 p-8 rounded-3xl space-y-4">
          <div className="w-12 h-12 bg-blue-500/10 rounded-2xl flex items-center justify-center">
            <Timer className="w-6 h-6 text-blue-500" />
          </div>
          <div>
            <p className="text-neutral-500 text-sm font-medium uppercase tracking-wider">Typing Rhythm</p>
            <p className="text-3xl font-bold">{userData.originalTime}s</p>
          </div>
          <p className="text-neutral-400 text-sm">This is your unique biometric signature recorded during registration.</p>
        </div>

        <div className="bg-neutral-900 border border-neutral-800 p-8 rounded-3xl space-y-4">
          <div className="w-12 h-12 bg-indigo-500/10 rounded-2xl flex items-center justify-center">
            <HelpCircle className="w-6 h-6 text-indigo-500" />
          </div>
          <div>
            <p className="text-neutral-500 text-sm font-medium uppercase tracking-wider">Security Hint</p>
            <p className="text-3xl font-bold truncate">{userData.hint}</p>
          </div>
          <p className="text-neutral-400 text-sm">Used as an alternative verification method if you forget your password.</p>
        </div>

        <div className="bg-neutral-900 border border-neutral-800 p-8 rounded-3xl space-y-4">
          <div className="w-12 h-12 bg-green-500/10 rounded-2xl flex items-center justify-center">
            <ShieldCheck className="w-6 h-6 text-green-500" />
          </div>
          <div>
            <p className="text-neutral-500 text-sm font-medium uppercase tracking-wider">Status</p>
            <p className="text-3xl font-bold">Verified</p>
          </div>
          <p className="text-neutral-400 text-sm">Your identity has been confirmed through all security layers.</p>
        </div>
      </div>

      {/* Login History Section */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-8">
        <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
          <RefreshCw className="w-5 h-5 text-blue-500" />
          Recent Login Activity
        </h3>
        <div className="space-y-4">
          {history.length > 0 ? history.map((attempt) => (
            <div key={attempt.id} className="flex items-center justify-between p-4 bg-neutral-800/50 rounded-2xl border border-neutral-700/50">
              <div className="flex items-center gap-4">
                <div className={cn(
                  "w-10 h-10 rounded-xl flex items-center justify-center",
                  attempt.status === 'success' ? "bg-green-500/10 text-green-500" : "bg-red-500/10 text-red-500"
                )}>
                  {attempt.status === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                </div>
                <div>
                  <p className="font-bold text-sm capitalize">{attempt.method} Login {attempt.status}</p>
                  <p className="text-xs text-neutral-500">
                    {attempt.timestamp?.toDate ? attempt.timestamp.toDate().toLocaleString() : 'Just now'}
                  </p>
                </div>
              </div>
              {attempt.typingTime && (
                <div className="text-right">
                  <p className="text-xs text-neutral-500 uppercase tracking-widest font-bold">Rhythm</p>
                  <p className="text-sm font-mono text-blue-400">{attempt.typingTime}s</p>
                </div>
              )}
            </div>
          )) : (
            <p className="text-neutral-500 text-center py-4 italic">No login activity recorded yet.</p>
          )}
        </div>
      </div>
    </motion.div>
  );
}
