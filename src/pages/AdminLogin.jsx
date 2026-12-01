import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Lock, ArrowRight, Shield } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import PageMeta from '@/components/PageMeta';

const AdminLogin = () => {
  const [password, setPassword] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, mfaRequired, completeMfa } = useAuth();
  const navigate = useNavigate();

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!password) { setError('Enter password'); return; }
    setLoading(true);
    const result = await login(password);
    setLoading(false);
    if (result === 'mfa_required') {
      // MFA step will show
    } else if (result === true) {
      navigate('/admin');
    } else {
      setError('Incorrect password');
    }
  };

  const handleMfaSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!mfaCode || mfaCode.length < 6) { setError('Enter 6-digit code'); return; }
    setLoading(true);
    const ok = await completeMfa(mfaCode);
    setLoading(false);
    if (ok) {
      navigate('/admin');
    } else {
      setError('Invalid code');
    }
  };

  return (
    <>
      <PageMeta title="Admin | The Growth Bench" description="Admin sign-in." noindex={true} />
    <section className="bg-canvas min-h-screen flex items-center justify-center pt-16">
      <div className="container-site">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="max-w-sm mx-auto">
          <div className="w-16 h-16 rounded-full bg-soft-cloud flex items-center justify-center mx-auto mb-6">
            {mfaRequired ? <Shield className="w-8 h-8 text-ink" /> : <Lock className="w-8 h-8 text-ink" />}
          </div>
          <h1 className="font-display text-heading-xl md:text-display-md text-ink text-center mb-2">
            {mfaRequired ? 'Two-Factor Auth' : 'Admin Access'}
          </h1>
          <p className="text-body-sm text-mute text-center mb-8">
            {mfaRequired ? 'Enter the 6-digit code from your authenticator app.' : 'Enter the admin password to manage your site.'}
          </p>

          {mfaRequired ? (
            <form onSubmit={handleMfaSubmit} className="space-y-4">
              <input
                type="text"
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                autoFocus
                maxLength={6}
                className="w-full px-4 py-3 text-body-lg text-ink bg-canvas border border-hairline-soft rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/40 text-center font-mono tracking-[0.5em]"
                aria-label="MFA code"
              />
              {error && <p className="text-body-sm text-sale text-center">{error}</p>}
              <Button type="submit" size="lg" disabled={loading} className="w-full justify-center">
                {loading ? 'Verifying...' : 'Verify'} <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </form>
          ) : (
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                autoFocus
                className="w-full px-4 py-3 text-body-md text-ink bg-canvas border border-hairline-soft rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/40 text-center"
                aria-label="Password"
              />
              {error && <p className="text-body-sm text-sale text-center">{error}</p>}
              <Button type="submit" size="lg" disabled={loading} className="w-full justify-center">
                {loading ? 'Verifying...' : 'Sign In'} <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </form>
          )}
        </motion.div>
      </div>
    </section>
    </>
  );
};

export default AdminLogin;
