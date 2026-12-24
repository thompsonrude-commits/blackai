import React, { useState, useEffect } from 'react';

interface CurrencyConverterProps {
  isOpen: boolean;
  onClose: () => void;
}

type Rates = Record<string, number>;

const SUPPORTED: { code: string; label: string; flag: string }[] = [
  { code: 'usd', label: 'USD – US Dollar', flag: '🇺🇸' },
  { code: 'gbp', label: 'GBP – British Pound', flag: '🇬🇧' },
  { code: 'eur', label: 'EUR – Euro', flag: '🇪🇺' },
  { code: 'ghs', label: 'GHS – Ghana Cedi', flag: '🇬🇭' },
  { code: 'zar', label: 'ZAR – S.A. Rand', flag: '🇿🇦' },
  { code: 'kes', label: 'KES – Kenyan Shilling', flag: '🇰🇪' },
  { code: 'xof', label: 'XOF – CFA Franc', flag: '🌍' },
];

const ALL_OPTIONS = [
  { code: 'ngn', label: 'NGN – Naira', flag: '🇳🇬' },
  ...SUPPORTED,
];

export default function CurrencyConverter({ isOpen, onClose }: CurrencyConverterProps) {
  const [amount, setAmount] = useState('1');
  const [baseCurrency, setBaseCurrency] = useState('ngn');
  const [rates, setRates] = useState<Rates>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const dragging = React.useRef(false);
  const dragOffset = React.useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);
    setError('');
    fetch('https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/ngn.json')
      .then(r => r.json())
      .then((data: { date: string; ngn: Rates }) => {
        setRates(data.ngn || {});
        setLoading(false);
      })
      .catch(() => {
        setError('Failed to load rates. Check your connection.');
        setLoading(false);
      });
  }, [isOpen]);

  const handleHeaderMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    dragging.current = true;
    dragOffset.current = { x: e.clientX - pos.x, y: e.clientY - pos.y };
    const onMouseMove = (me: MouseEvent) => {
      if (!dragging.current) return;
      setPos({ x: me.clientX - dragOffset.current.x, y: me.clientY - dragOffset.current.y });
    };
    const onMouseUp = () => {
      dragging.current = false;
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  const convert = (targetCode: string): string => {
    const num = parseFloat(amount);
    if (isNaN(num) || !rates[targetCode] || !rates[baseCurrency]) return '—';
    if (baseCurrency === 'ngn') {
      return (num * rates[targetCode]).toLocaleString(undefined, { maximumFractionDigits: 4 });
    }
    // base is a foreign currency: amount in base → NGN → target
    const inNgn = num / rates[baseCurrency];
    if (targetCode === 'ngn') return inNgn.toLocaleString(undefined, { maximumFractionDigits: 2 });
    return (inNgn * rates[targetCode]).toLocaleString(undefined, { maximumFractionDigits: 4 });
  };

  if (!isOpen) return null;

  const baseStyle: React.CSSProperties = {
    position: 'fixed',
    right: pos.x !== 0 ? undefined : 24,
    bottom: pos.y !== 0 ? undefined : 320,
    left: pos.x !== 0 ? pos.x : undefined,
    top: pos.y !== 0 ? pos.y : undefined,
    zIndex: 9100,
    width: 300,
    background: '#1e1e2e',
    borderRadius: 16,
    boxShadow: '8px 8px 24px #0d0d1a, -4px -4px 12px #2d2d4a, 0 0 0 1px rgba(0,255,136,0.15)',
    overflow: 'hidden',
    userSelect: 'none',
  };

  const targetList = SUPPORTED.filter(c => c.code !== baseCurrency);
  const baseLabel = ALL_OPTIONS.find(o => o.code === baseCurrency)?.label ?? baseCurrency.toUpperCase();

  return (
    <div style={baseStyle}>
      {/* Header */}
      <div
        onMouseDown={handleHeaderMouseDown}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 14px',
          background: '#16162a',
          cursor: 'grab',
          borderBottom: '1px solid rgba(0,255,136,0.1)',
        }}
      >
        <span style={{ color: '#00ff88', fontWeight: 700, fontSize: 13, letterSpacing: 1 }}>💱 CURRENCY CONVERTER</span>
        <button
          onClick={onClose}
          style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', fontSize: 16, lineHeight: 1, padding: 2 }}
          aria-label="Close currency converter"
        >✕</button>
      </div>

      {/* Controls */}
      <div style={{ padding: '12px 14px' }}>
        <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
          <input
            type="number"
            value={amount}
            onChange={e => setAmount(e.target.value)}
            style={{
              flex: 1,
              background: '#252538',
              border: '1px solid rgba(0,255,136,0.2)',
              borderRadius: 8,
              color: '#fff',
              padding: '8px 10px',
              fontSize: 16,
              outline: 'none',
            }}
            placeholder="Amount"
          />
          <select
            value={baseCurrency}
            onChange={e => setBaseCurrency(e.target.value)}
            style={{
              background: '#252538',
              border: '1px solid rgba(0,255,136,0.2)',
              borderRadius: 8,
              color: '#00ff88',
              padding: '8px 6px',
              fontSize: 12,
              outline: 'none',
              cursor: 'pointer',
            }}
          >
            {ALL_OPTIONS.map(o => (
              <option key={o.code} value={o.code}>{o.flag} {o.code.toUpperCase()}</option>
            ))}
          </select>
        </div>

        <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 11, marginBottom: 8 }}>
          Base: <span style={{ color: '#00ff88' }}>{baseLabel}</span>
        </div>

        {loading && (
          <div style={{ textAlign: 'center', color: 'rgba(255,255,255,0.4)', padding: '12px 0', fontSize: 13 }}>
            Loading rates...
          </div>
        )}

        {error && (
          <div style={{ color: '#ff6b6b', fontSize: 12, padding: '8px 0' }}>{error}</div>
        )}

        {!loading && !error && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {/* Show NGN if base is not ngn */}
            {baseCurrency !== 'ngn' && (
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                background: '#252538',
                borderRadius: 8,
                padding: '8px 10px',
                boxShadow: '2px 2px 5px #0d0d1a',
              }}>
                <span style={{ color: 'rgba(255,255,255,0.7)', fontSize: 13 }}>🇳🇬 NGN</span>
                <span style={{ color: '#00ff88', fontWeight: 600, fontSize: 14 }}>
                  ₦{convert('ngn')}
                </span>
              </div>
            )}
            {targetList.map(c => (
              <div
                key={c.code}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  background: '#252538',
                  borderRadius: 8,
                  padding: '8px 10px',
                  boxShadow: '2px 2px 5px #0d0d1a',
                }}
              >
                <span style={{ color: 'rgba(255,255,255,0.7)', fontSize: 13 }}>{c.flag} {c.code.toUpperCase()}</span>
                <span style={{ color: '#00ff88', fontWeight: 600, fontSize: 14 }}>{convert(c.code)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
