import React, { useState, useRef, useCallback } from 'react';

interface FloatingCalculatorProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function FloatingCalculator({ isOpen, onClose }: FloatingCalculatorProps) {
  const [display, setDisplay] = useState('0');
  const [expression, setExpression] = useState('');
  const [justEvaluated, setJustEvaluated] = useState(false);

  const [pos, setPos] = useState({ x: 0, y: 0 });
  const dragging = useRef(false);
  const dragOffset = useRef({ x: 0, y: 0 });

  const handleHeaderMouseDown = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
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
  }, [pos]);

  const handleDigit = (val: string) => {
    if (justEvaluated) {
      setDisplay(val);
      setExpression(val);
      setJustEvaluated(false);
      return;
    }
    const next = display === '0' ? val : display + val;
    setDisplay(next);
    setExpression(expression + val);
  };

  const handleOperator = (op: string) => {
    setJustEvaluated(false);
    setExpression(expression + op);
    setDisplay(op);
  };

  const handleDecimal = () => {
    if (justEvaluated) {
      setDisplay('0.');
      setExpression('0.');
      setJustEvaluated(false);
      return;
    }
    if (!display.includes('.')) {
      setDisplay(display + '.');
      setExpression(expression + '.');
    }
  };

  const handlePercent = () => {
    try {
      const val = parseFloat(display) / 100;
      setDisplay(String(val));
      setExpression(expression.slice(0, -display.length) + String(val));
    } catch {}
  };

  const handleClear = () => {
    setDisplay('0');
    setExpression('');
    setJustEvaluated(false);
  };

  const handleEquals = () => {
    try {
      // Safe eval using Function
      // eslint-disable-next-line no-new-func
      const result = Function('"use strict"; return (' + expression + ')')();
      const resultStr = String(parseFloat(result.toFixed(10)));
      setDisplay(resultStr);
      setExpression(resultStr);
      setJustEvaluated(true);
    } catch {
      setDisplay('Error');
      setExpression('');
      setJustEvaluated(true);
    }
  };

  if (!isOpen) return null;

  const baseStyle: React.CSSProperties = {
    position: 'fixed',
    right: pos.x !== 0 ? undefined : 24,
    bottom: pos.y !== 0 ? undefined : 24,
    left: pos.x !== 0 ? pos.x : undefined,
    top: pos.y !== 0 ? pos.y : undefined,
    zIndex: 9000,
    width: 260,
    background: '#1e1e2e',
    borderRadius: 16,
    boxShadow: '8px 8px 24px #0d0d1a, -4px -4px 12px #2d2d4a, 0 0 0 1px rgba(0,255,136,0.15)',
    overflow: 'hidden',
    userSelect: 'none',
  };

  const btnBase: React.CSSProperties = {
    background: '#252538',
    color: '#fff',
    border: 'none',
    borderRadius: 10,
    fontSize: 18,
    fontWeight: 600,
    cursor: 'pointer',
    padding: '14px 0',
    boxShadow: '3px 3px 7px #0d0d1a, -2px -2px 5px #2d2d4a',
    transition: 'box-shadow 0.1s, transform 0.1s',
  };

  const buttons = [
    { label: 'C', action: handleClear, style: { ...btnBase, color: '#ff6b6b' } },
    { label: '%', action: handlePercent, style: { ...btnBase, color: '#00ff88' } },
    { label: '/', action: () => handleOperator('/'), style: { ...btnBase, color: '#00ff88' } },
    { label: '*', action: () => handleOperator('*'), style: { ...btnBase, color: '#00ff88' } },
    { label: '7', action: () => handleDigit('7'), style: btnBase },
    { label: '8', action: () => handleDigit('8'), style: btnBase },
    { label: '9', action: () => handleDigit('9'), style: btnBase },
    { label: '-', action: () => handleOperator('-'), style: { ...btnBase, color: '#00ff88' } },
    { label: '4', action: () => handleDigit('4'), style: btnBase },
    { label: '5', action: () => handleDigit('5'), style: btnBase },
    { label: '6', action: () => handleDigit('6'), style: btnBase },
    { label: '+', action: () => handleOperator('+'), style: { ...btnBase, color: '#00ff88' } },
    { label: '1', action: () => handleDigit('1'), style: btnBase },
    { label: '2', action: () => handleDigit('2'), style: btnBase },
    { label: '3', action: () => handleDigit('3'), style: btnBase },
    { label: '=', action: handleEquals, style: { ...btnBase, background: '#00ff88', color: '#000', fontWeight: 700 }, rowSpan: 2 },
    { label: '0', action: () => handleDigit('0'), style: { ...btnBase, gridColumn: 'span 2' } },
    { label: '.', action: handleDecimal, style: btnBase },
  ];

  return (
    <div style={baseStyle}>
      {/* Header / drag handle */}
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
        <span style={{ color: '#00ff88', fontWeight: 700, fontSize: 13, letterSpacing: 1 }}>📐 CALCULATOR</span>
        <button
          onClick={onClose}
          style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', fontSize: 16, lineHeight: 1, padding: 2 }}
          aria-label="Close calculator"
        >
          ✕
        </button>
      </div>

      {/* Display */}
      <div style={{ padding: '12px 16px 8px', textAlign: 'right' }}>
        <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 12, minHeight: 16, marginBottom: 2 }}>{expression || '\u00a0'}</div>
        <div style={{ color: '#fff', fontSize: 32, fontWeight: 300, letterSpacing: 1, overflow: 'hidden', textOverflow: 'ellipsis' }}>{display}</div>
      </div>

      {/* Buttons */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, padding: '8px 12px 14px' }}>
        {buttons.map((btn, i) => (
          <button
            key={i}
            onClick={btn.action}
            style={btn.style}
            onMouseDown={(e) => { (e.currentTarget as HTMLButtonElement).style.boxShadow = '1px 1px 3px #0d0d1a, -1px -1px 2px #2d2d4a'; (e.currentTarget as HTMLButtonElement).style.transform = 'scale(0.97)'; }}
            onMouseUp={(e) => { (e.currentTarget as HTMLButtonElement).style.boxShadow = (btnBase as any).boxShadow; (e.currentTarget as HTMLButtonElement).style.transform = ''; }}
          >
            {btn.label}
          </button>
        ))}
      </div>
    </div>
  );
}
