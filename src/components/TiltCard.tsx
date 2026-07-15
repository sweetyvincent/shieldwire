import React, { useState, useRef } from 'react';

interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
  maxRotation?: number; // max rotation angle in degrees
  glowOpacity?: number; // opacity of the holographic reflection (0-1)
}

const TiltCard: React.FC<TiltCardProps> = ({
  children,
  className = '',
  maxRotation = 12,
  glowOpacity = 0.15
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [transformStyle, setTransformStyle] = useState('rotateX(0deg) rotateY(0deg) translateZ(0px)');
  const [glowStyle, setGlowStyle] = useState({ x: '50%', y: '50%', opacity: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const card = cardRef.current;
    if (!card) return;

    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left; // x coordinate within element
    const y = e.clientY - rect.top;  // y coordinate within element

    const width = rect.width;
    const height = rect.height;

    // Calculate rotation angles based on mouse position from center
    const xc = width / 2;
    const yc = height / 2;
    
    // Rotate relative to maxRotation degrees
    const rotateY = ((x - xc) / xc) * maxRotation; // -maxRotation to +maxRotation
    const rotateX = -((y - yc) / yc) * maxRotation; // -maxRotation to +maxRotation

    setTransformStyle(`rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(10px) scale3d(1.02, 1.02, 1.02)`);
    setGlowStyle({
      x: `${(x / width) * 100}%`,
      y: `${(y / height) * 100}%`,
      opacity: glowOpacity
    });
  };

  const handleMouseLeave = () => {
    setTransformStyle('rotateX(0deg) rotateY(0deg) translateZ(0px) scale3d(1, 1, 1)');
    setGlowStyle({
      x: '50%',
      y: '50%',
      opacity: 0
    });
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: transformStyle,
        transformStyle: 'preserve-3d',
        transition: 'transform 150ms cubic-bezier(0.25, 1, 0.5, 1), box-shadow 150ms ease',
        willChange: 'transform'
      }}
      className={`relative group ${className}`}
    >
      {/* Dynamic Holographic Glow Overlay */}
      <div
        className="absolute inset-0 pointer-events-none rounded-[inherit] transition-opacity duration-300 mix-blend-screen"
        style={{
          background: `radial-gradient(circle 200px at ${glowStyle.x} ${glowStyle.y}, rgba(14, 165, 165, ${glowStyle.opacity}) 0%, transparent 80%)`,
          zIndex: 5
        }}
      />
      
      {/* Inner wrapper to support child translateZ effects */}
      <div style={{ transform: 'translateZ(15px)', transformStyle: 'preserve-3d' }}>
        {children}
      </div>
    </div>
  );
};

export default TiltCard;
