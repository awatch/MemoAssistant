
import React, { useState } from 'react';

interface AuthViewProps {
  onLogin: (account: string) => void;
}

const AuthView: React.FC<AuthViewProps> = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [account, setAccount] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!account || !password) {
      setError('Please fill in all fields');
      return;
    }

    const users = JSON.parse(localStorage.getItem('memo_mind_users') || '{}');

    if (isLogin) {
      // Login Logic
      if (users[account] && users[account] === password) {
        onLogin(account);
      } else {
        setError('Invalid account or password');
      }
    } else {
      // Signup Logic
      if (users[account]) {
        setError('Account already exists');
      } else if (password.length < 6) {
        setError('Password must be at least 6 characters');
      } else {
        users[account] = password;
        localStorage.setItem('memo_mind_users', JSON.stringify(users));
        onLogin(account);
      }
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen w-full px-6 bg-ios-bg">
      <div className="w-full max-w-sm space-y-8 animate-in fade-in zoom-in duration-500">
        <div className="text-center space-y-2">
          <div className="w-20 h-20 bg-ios-blue rounded-3xl mx-auto flex items-center justify-center shadow-2xl shadow-ios-blue/20 mb-6">
            <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
            </svg>
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-white">MemoMind</h1>
          <p className="text-ios-gray text-sm">Your secure personal voice assistant</p>
        </div>

        <div className="bg-ios-card/50 backdrop-blur-2xl p-8 rounded-[2rem] border border-white/10 shadow-2xl">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-bold text-ios-gray uppercase tracking-widest ml-1">Account</label>
              <input
                type="text"
                value={account}
                onChange={(e) => setAccount(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-white/20 focus:ring-2 focus:ring-ios-blue transition-all outline-none"
                placeholder="Email or Username"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-ios-gray uppercase tracking-widest ml-1">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-white/20 focus:ring-2 focus:ring-ios-blue transition-all outline-none"
                placeholder="••••••••"
              />
            </div>

            {error && (
              <p className="text-ios-red text-xs text-center font-semibold bg-ios-red/10 py-2 rounded-lg animate-pulse">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="w-full bg-ios-blue text-white font-bold py-4 rounded-xl shadow-lg shadow-ios-blue/30 active:scale-[0.98] transition-transform mt-4"
            >
              {isLogin ? 'Log In' : 'Create Account'}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-white/5 text-center">
            <button
              onClick={() => { setIsLogin(!isLogin); setError(''); }}
              className="text-ios-blue text-sm font-semibold hover:underline"
            >
              {isLogin ? "Don't have an account? Sign Up" : "Already have an account? Log In"}
            </button>
          </div>
        </div>
        
        <p className="text-center text-[10px] text-ios-gray/40 uppercase tracking-[0.2em]">
          End-to-end Encrypted Processing
        </p>
      </div>
    </div>
  );
};

export default AuthView;
