import React, { useState } from 'react';
import { Code2, CheckSquare, Award, Zap, ArrowRight, LogOut, ShieldCheck } from 'lucide-react';

export default function LoginScreen({ onLogin }) {
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [generatedCode, setGeneratedCode] = useState('');
  const [enteredCode, setEnteredCode] = useState('');
  const [error, setError] = useState('');

  const handleSendCode = (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !email.includes('@')) {
      setError('Please enter a valid full name and email address.');
      return;
    }
    const code = String(Math.floor(1000 + Math.random() * 9000));
    setGeneratedCode(code);
    setEnteredCode('');
    setError('');
    setStep(2);
  };

  const handleVerify = (e) => {
    e.preventDefault();
    if (enteredCode.trim() !== generatedCode) {
      setError('Invalid 4-digit code. Please check and try again.');
      return;
    }
    onLogin({
      name: name.trim(),
      email: email.trim().toLowerCase()
    });
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'radial-gradient(circle at top, #0f172a 0%, #020617 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
      fontFamily: "'Inter', system-ui, sans-serif",
      color: '#f8fafc'
    }}>
      <div style={{
        width: '100%',
        maxWidth: '460px',
        background: '#0b1120',
        borderRadius: '18px',
        border: '1px solid #1e293b',
        boxShadow: '0 25px 50px -12px rgba(0,0,0,0.7)',
        overflow: 'hidden'
      }}>
        {/* Top Hero Banner */}
        <div style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1d4ed8 55%, #0284c7 100%)',
          padding: '28px 24px 22px',
          textAlign: 'center',
          borderBottom: '1px solid #1e3a8a'
        }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            background: 'rgba(15, 23, 42, 0.75)',
            padding: '6px 14px',
            borderRadius: '999px',
            border: '1px solid rgba(56, 189, 248, 0.4)',
            marginBottom: '12px',
            fontSize: '12px',
            fontWeight: 700,
            color: '#38bdf8',
            letterSpacing: '0.5px'
          }}>
            <Code2 size={15} /> JAVA CE-2 ARENA
          </div>
          <h1 style={{ margin: 0, fontSize: '30px', fontWeight: 800, letterSpacing: '-0.5px' }}>
            Java<span style={{ color: '#38bdf8' }}>Quest</span>
          </h1>
          <p style={{ margin: '6px 0 18px', fontSize: '13px', color: '#cbd5e1' }}>
            Practice Collections &amp; Logic. Master CE-2.
          </p>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: '8px',
            fontSize: '11px',
            color: '#e2e8f0'
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
              <Code2 size={16} color="#38bdf8" />
              <span>43 Coding</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
              <CheckSquare size={16} color="#38bdf8" />
              <span>81 MCQs</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
              <Award size={16} color="#38bdf8" />
              <span>Track Score</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
              <Zap size={16} color="#38bdf8" />
              <span>Auto-Save</span>
            </div>
          </div>
        </div>

        {/* Form Body */}
        <div style={{ padding: '26px 24px' }}>
          {step === 1 ? (
            <form onSubmit={handleSendCode}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#cbd5e1', marginBottom: '6px' }}>
                Full Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '11px 14px',
                  borderRadius: '10px',
                  border: '1px solid #334155',
                  background: '#0f172a',
                  color: '#f8fafc',
                  fontSize: '14px',
                  marginBottom: '14px',
                  outline: 'none'
                }}
              />

              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#cbd5e1', marginBottom: '6px' }}>
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '11px 14px',
                  borderRadius: '10px',
                  border: '1px solid #334155',
                  background: '#0f172a',
                  color: '#f8fafc',
                  fontSize: '14px',
                  marginBottom: '18px',
                  outline: 'none'
                }}
              />

              {error && (
                <div style={{ color: '#f87171', fontSize: '12.5px', marginBottom: '12px' }}>
                  {error}
                </div>
              )}

              <button
                type="submit"
                style={{
                  width: '100%',
                  padding: '12px',
                  borderRadius: '10px',
                  border: 'none',
                  background: 'linear-gradient(90deg, #2563eb 0%, #0ea5e9 100%)',
                  color: '#ffffff',
                  fontSize: '14.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
              >
                Send 4-Digit Code <ArrowRight size={16} />
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerify}>
              <div style={{
                background: '#0f172a',
                border: '1px solid #1e3a8a',
                borderRadius: '10px',
                padding: '12px 14px',
                marginBottom: '16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}>
                <div>
                  <div style={{ fontSize: '12px', color: '#94a3b8' }}>Your 4-Digit Verification Code</div>
                  <div style={{ fontSize: '13px', color: '#cbd5e1', marginTop: '2px' }}>{email}</div>
                </div>
                <div style={{
                  fontSize: '22px',
                  fontWeight: 800,
                  letterSpacing: '4px',
                  color: '#38bdf8',
                  background: '#1e293b',
                  padding: '4px 12px',
                  borderRadius: '8px'
                }}>
                  {generatedCode}
                </div>
              </div>

              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#cbd5e1', marginBottom: '6px' }}>
                Enter 4-Digit Code
              </label>
              <input
                type="text"
                maxLength={4}
                value={enteredCode}
                onChange={(e) => setEnteredCode(e.target.value)}
                placeholder="e.g. 4821"
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '11px 14px',
                  borderRadius: '10px',
                  border: '1px solid #334155',
                  background: '#0f172a',
                  color: '#f8fafc',
                  fontSize: '16px',
                  letterSpacing: '4px',
                  textAlign: 'center',
                  marginBottom: '16px',
                  outline: 'none'
                }}
              />

              {error && (
                <div style={{ color: '#f87171', fontSize: '12.5px', marginBottom: '12px' }}>
                  {error}
                </div>
              )}

              <button
                type="submit"
                style={{
                  width: '100%',
                  padding: '12px',
                  borderRadius: '10px',
                  border: 'none',
                  background: 'linear-gradient(90deg, #059669 0%, #10b981 100%)',
                  color: '#ffffff',
                  fontSize: '14.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  marginBottom: '10px'
                }}
              >
                <ShieldCheck size={17} /> Verify &amp; Enter Arena
              </button>

              <button
                type="button"
                onClick={() => { setStep(1); setError(''); }}
                style={{
                  width: '100%',
                  padding: '8px',
                  background: 'transparent',
                  border: 'none',
                  color: '#94a3b8',
                  fontSize: '12.5px',
                  cursor: 'pointer'
                }}
              >
                ← Change Name or Email
              </button>
            </form>
          )}

          <p style={{
            margin: '16px 0 0',
            textAlign: 'center',
            fontSize: '11.5px',
            color: '#64748b',
            lineHeight: 1.5
          }}>
            You&apos;ll stay signed in on this device until you sign out. Your code &amp; progress are saved automatically.
          </p>
        </div>
      </div>
    </div>
  );
}
