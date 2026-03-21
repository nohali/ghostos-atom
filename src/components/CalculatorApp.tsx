import React, { useState } from 'react';

export const CalculatorApp: React.FC = () => {
  const [display, setDisplay] = useState('0');
  const [previousValue, setPreviousValue] = useState<number | null>(null);
  const [operator, setOperator] = useState<string | null>(null);
  const [waitingForNewValue, setWaitingForNewValue] = useState(false);

  const handleNum = (num: string) => {
    if (waitingForNewValue) {
      setDisplay(num);
      setWaitingForNewValue(false);
    } else {
      setDisplay(display === '0' ? num : display + num);
    }
  };

  const handleOp = (op: string) => {
    const current = parseFloat(display);
    if (previousValue === null) {
      setPreviousValue(current);
    } else if (operator) {
      const result = calculate(previousValue, current, operator);
      setDisplay(String(result));
      setPreviousValue(result);
    }
    setOperator(op);
    setWaitingForNewValue(true);
  };

  const calculate = (a: number, b: number, op: string) => {
    switch (op) {
      case '+': return a + b;
      case '-': return a - b;
      case '*': return a * b;
      case '/': return a / b;
      default: return b;
    }
  };

  const handleEqual = () => {
    if (operator && previousValue !== null) {
      const current = parseFloat(display);
      const result = calculate(previousValue, current, operator);
      setDisplay(String(result));
      setPreviousValue(null);
      setOperator(null);
      setWaitingForNewValue(true);
    }
  };

  const handleClear = () => {
    setDisplay('0');
    setPreviousValue(null);
    setOperator(null);
    setWaitingForNewValue(false);
  };

  const handleDot = () => {
    if (waitingForNewValue) {
      setDisplay('0.');
      setWaitingForNewValue(false);
    } else if (!display.includes('.')) {
      setDisplay(display + '.');
    }
  };

  const handlePercent = () => {
    const current = parseFloat(display);
    setDisplay(String(current / 100));
  };

  const handleToggleSign = () => {
    const current = parseFloat(display);
    setDisplay(String(current * -1));
  };

  return (
    <div className="flex flex-col h-full bg-[#2D2D2D] text-white p-4 select-none">
      <div className="flex-1 flex items-end justify-end pb-2 pr-2">
        <span className="text-5xl font-light tracking-tight truncate">{display}</span>
      </div>
      <div className="grid grid-cols-4 gap-2">
        <CalcBtn label="AC" onClick={handleClear} variant="secondary" />
        <CalcBtn label="+/-" onClick={handleToggleSign} variant="secondary" />
        <CalcBtn label="%" onClick={handlePercent} variant="secondary" />
        <CalcBtn label="÷" onClick={() => handleOp('/')} variant="accent" active={operator === '/'} />
        
        <CalcBtn label="7" onClick={() => handleNum('7')} />
        <CalcBtn label="8" onClick={() => handleNum('8')} />
        <CalcBtn label="9" onClick={() => handleNum('9')} />
        <CalcBtn label="×" onClick={() => handleOp('*')} variant="accent" active={operator === '*'} />
        
        <CalcBtn label="4" onClick={() => handleNum('4')} />
        <CalcBtn label="5" onClick={() => handleNum('5')} />
        <CalcBtn label="6" onClick={() => handleNum('6')} />
        <CalcBtn label="-" onClick={() => handleOp('-')} variant="accent" active={operator === '-'} />
        
        <CalcBtn label="1" onClick={() => handleNum('1')} />
        <CalcBtn label="2" onClick={() => handleNum('2')} />
        <CalcBtn label="3" onClick={() => handleNum('3')} />
        <CalcBtn label="+" onClick={() => handleOp('+')} variant="accent" active={operator === '+'} />
        
        <CalcBtn label="0" onClick={() => handleNum('0')} className="col-span-2" />
        <CalcBtn label="," onClick={handleDot} />
        <CalcBtn label="=" onClick={handleEqual} variant="accent" />
      </div>
    </div>
  );
};

const CalcBtn: React.FC<{ label: string; onClick: () => void; variant?: 'default' | 'secondary' | 'accent'; active?: boolean; className?: string }> = ({ label, onClick, variant = 'default', active, className = '' }) => {
  const baseClass = "h-12 rounded-full flex items-center justify-center text-xl font-medium transition-colors active:brightness-125";
  let variantClass = "bg-[#5E5E5E] text-white hover:bg-[#737373]";
  if (variant === 'secondary') variantClass = "bg-[#A5A5A5] text-black hover:bg-[#D4D4D4]";
  if (variant === 'accent') variantClass = active ? "bg-white text-[#FF9F0A]" : "bg-[#FF9F0A] text-white hover:bg-[#FFB340]";

  return (
    <button onClick={onClick} className={`${baseClass} ${variantClass} ${className}`}>
      {label}
    </button>
  );
};
