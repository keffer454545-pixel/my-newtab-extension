import React, { useState, useEffect } from 'react';

interface ClockProps {
  timeFormat: '12h' | '24h';
  showSeconds: boolean;
}

const ClockWidget: React.FC<ClockProps> = ({ timeFormat = '24h', showSeconds = true }) => {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => {
      setTime(new Date());
    }, showSeconds ? 1000 : 30000);
    return () => clearInterval(interval);
  }, [showSeconds]);

  const formatTime = (date: Date): string => {
    let hours = date.getHours();
    if (timeFormat === '12h') {
      hours = hours % 12 || 12;
    }
    const minutes = String(date.getMinutes()).padStart(2, '0');
    if (showSeconds) {
      const seconds = String(date.getSeconds()).padStart(2, '0');
      return `${hours}:${minutes}:${seconds}`;
    }
    return `${hours}:${minutes}`;
  };

  const formatDate = (date: Date): string => {
    return date.toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  return (
    <div style={{ padding: '10px', background: 'white', borderRadius: '8px', height: '100%', boxSizing: 'border-box' }}>
      <div style={{ fontSize: '2em', fontWeight: 'bold' }}>{formatTime(time)}</div>
      <div style={{ fontSize: '0.9em', color: '#555' }}>{formatDate(time)}</div>
    </div>
  );
};

export default ClockWidget;