import React, { useEffect, useState } from 'react';
import './FallingShoes.css';

const shoeIcons = [
  (size, color) => (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      <path d="M8 44c0-4 2-8 6-10l12-8c2-1.5 4-4 4-7V16c0-2 2-4 4-4h2c2 0 3 1 4 3l4 8c1 2 3 3 5 3h7c4 0 8 3 8 7v3c0 4-3 8-7 8H8z" fill={color} opacity="0.7"/>
      <ellipse cx="20" cy="46" rx="6" ry="3" fill={color} opacity="0.5"/>
      <ellipse cx="44" cy="46" rx="6" ry="3" fill={color} opacity="0.5"/>
    </svg>
  ),
  (size, color) => (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      <path d="M6 40l10-16c2-3 5-5 9-5h6l4 6h10c6 0 11 3 13 8l2 5c1 2-1 4-3 4H8c-2 0-3-2-2-4z" fill={color} opacity="0.7"/>
      <rect x="14" y="38" width="36" height="4" rx="2" fill={color} opacity="0.4"/>
    </svg>
  ),
  (size, color) => (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      <path d="M18 46V20c0-4 3-8 7-8h4c3 0 6 2 7 5l6 14c1 2 3 4 5 4h7c3 0 5 3 5 6v1c0 3-2 5-5 5H18z" fill={color} opacity="0.7"/>
      <line x1="22" y1="24" x2="32" y2="24" stroke={color} strokeWidth="2" opacity="0.4"/>
      <line x1="22" y1="30" x2="30" y2="30" stroke={color} strokeWidth="2" opacity="0.4"/>
    </svg>
  ),
];

const FallingShoes = () => {
  const [shoes, setShoes] = useState([]);

  useEffect(() => {
    const createShoe = () => {
      const id = Date.now() + Math.random();
      const shoe = {
        id,
        iconIndex: Math.floor(Math.random() * shoeIcons.length),
        left: Math.random() * 100,
        duration: 12 + Math.random() * 8,
        delay: 0,
        size: 20 + Math.random() * 16,
        opacity: 0.04 + Math.random() * 0.04,
        rotation: Math.random() * 360,
        color: Math.random() > 0.5 ? 'rgba(250, 84, 0, 0.6)' : 'rgba(255, 255, 255, 0.3)',
      };
      setShoes(prev => [...prev, shoe]);
      setTimeout(() => {
        setShoes(prev => prev.filter(s => s.id !== id));
      }, shoe.duration * 1000);
    };

    for (let i = 0; i < 2; i++) {
      setTimeout(createShoe, i * 3000);
    }

    const interval = setInterval(createShoe, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="falling-shoes" aria-hidden="true">
      {shoes.map(shoe => (
        <span
          key={shoe.id}
          className="falling-shoes__shoe"
          style={{
            left: `${shoe.left}%`,
            animationDuration: `${shoe.duration}s`,
            opacity: shoe.opacity,
            transform: `rotate(${shoe.rotation}deg)`,
          }}
        >
          {shoeIcons[shoe.iconIndex](shoe.size, shoe.color)}
        </span>
      ))}
    </div>
  );
};

export default FallingShoes;
