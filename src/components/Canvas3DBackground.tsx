import React, { useEffect, useRef } from 'react';
import { useTheme } from '../context/ThemeContext.tsx';

interface Point3D {
  x: number;
  y: number;
  z: number;
  px: number; // projected x
  py: number; // projected y
  label: string;
  isAlert: boolean;
}

const PROBLEM_SYMBOLS = [
  { text: '₹', isAlert: false },
  { text: 'UPI', isAlert: true },
  { text: '1930', isAlert: false },
  { text: '🔒', isAlert: false },
  { text: 'CBI', isAlert: true },
  { text: 'MULE', isAlert: true },
  { text: 'RISK', isAlert: true },
  { text: 'IP', isAlert: true },
  { text: 'SIM', isAlert: true },
  { text: 'SMS', isAlert: true },
  { text: 'SECURE', isAlert: false },
  { text: 'POLICE', isAlert: true },
  { text: 'Aadhaar', isAlert: true },
  { text: 'PORT', isAlert: false }
];

const Canvas3DBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { theme } = useTheme();
  
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);
    
    // Create 3D points
    const pointCount = 65;
    const points: Point3D[] = [];
    const radius = Math.min(width, height) * 0.45;
    
    for (let i = 0; i < pointCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);
      const r = radius * (0.55 + Math.random() * 0.45);
      
      const symbolDef = PROBLEM_SYMBOLS[i % PROBLEM_SYMBOLS.length];
      
      points.push({
        x: r * Math.sin(phi) * Math.cos(theta),
        y: r * Math.sin(phi) * Math.sin(theta),
        z: r * Math.cos(phi),
        px: 0,
        py: 0,
        label: symbolDef.text,
        isAlert: symbolDef.isAlert
      });
    }
    
    const angleY = 0.0006; // Y axis rotation speed
    const angleX = 0.0003; // X axis rotation speed
    
    let targetMouseX = 0;
    let targetMouseY = 0;
    let mouseX = 0;
    let mouseY = 0;
    
    // Exact cursor tracker coordinates
    let actualMouseX = 0;
    let actualMouseY = 0;
    let isMouseOnScreen = false;
    
    const handleMouseMove = (e: MouseEvent) => {
      targetMouseX = (e.clientX - width / 2) * 0.03;
      targetMouseY = (e.clientY - height / 2) * 0.03;
      actualMouseX = e.clientX;
      actualMouseY = e.clientY;
      isMouseOnScreen = true;
    };
    
    const handleMouseLeave = () => {
      isMouseOnScreen = false;
    };
    
    window.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseleave', handleMouseLeave);
    
    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);
    
    const perspective = 500;
    const distance = 400;
    
    // Colors based on theme
    const isDark = theme === 'dark';
    const primaryColor = isDark ? 'rgba(14, 165, 165, ' : 'rgba(30, 42, 94, ';
    const secondaryColor = isDark ? 'rgba(220, 38, 38, ' : 'rgba(220, 38, 38, ';
    
    const render = () => {
      ctx.clearRect(0, 0, width, height);
      
      // Lag filter on rotation pivot coordinates
      mouseX += (targetMouseX - mouseX) * 0.05;
      mouseY += (targetMouseY - mouseY) * 0.05;
      
      const currentAngleY = angleY + mouseX * 0.00004;
      const currentAngleX = angleX + mouseY * 0.00004;
      
      const cosY = Math.cos(currentAngleY);
      const sinY = Math.sin(currentAngleY);
      const cosX = Math.cos(currentAngleX);
      const sinX = Math.sin(currentAngleX);
      
      // Rotate and project points
      points.forEach((p) => {
        const x1 = p.x * cosY - p.z * sinY;
        const z1 = p.z * cosY + p.x * sinY;
        
        const y2 = p.y * cosX - z1 * sinX;
        const z2 = z1 * cosX + p.y * sinX;
        
        p.x = x1;
        p.y = y2;
        p.z = z2;
        
        const scale = perspective / (z2 + distance + perspective);
        p.px = x1 * scale + width / 2;
        p.py = y2 * scale + height / 2;
      });
      
      // Apply elastic gravitational warp around the actual mouse coordinates
      if (isMouseOnScreen) {
        points.forEach((p) => {
          const dx = p.px - actualMouseX;
          const dy = p.py - actualMouseY;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const warpRadius = 130; // range of cursor influence
          
          if (dist < warpRadius && dist > 0) {
            const force = (warpRadius - dist) / warpRadius; // force profile (0-1)
            const push = force * 38; // push magnitude in pixels
            
            p.px += (dx / dist) * push;
            p.py += (dy / dist) * push;
          }
        });
      }
      
      // Draw network lines connecting close security identifiers
      const maxDistance = 160;
      
      for (let i = 0; i < points.length; i++) {
        const p1 = points[i];
        
        for (let j = i + 1; j < points.length; j++) {
          const p2 = points[j];
          
          const dx = p1.x - p2.x;
          const dy = p1.y - p2.y;
          const dz = p1.z - p2.z;
          const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
          
          if (dist < maxDistance) {
            const alpha = (1 - dist / maxDistance) * 0.1;
            ctx.beginPath();
            ctx.moveTo(p1.px, p1.py);
            ctx.lineTo(p2.px, p2.py);
            
            if (p1.isAlert || p2.isAlert) {
              ctx.strokeStyle = `${secondaryColor}${alpha * 1.3})`;
            } else {
              ctx.strokeStyle = `${primaryColor}${alpha})`;
            }
            ctx.lineWidth = 0.55;
            ctx.stroke();
          }
        }
      }
      
      // Draw symbols & glyph label nodes
      points.forEach((p) => {
        const scale = perspective / (p.z + distance + perspective);
        const alpha = ((p.z + radius) / (radius * 2)) * 0.45 + 0.15;
        
        const fontSize = Math.max(8, Math.floor(11 * scale * 1.4));
        ctx.font = `${fontSize}px "Fira Code", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        if (p.isAlert) {
          ctx.fillStyle = `${secondaryColor}${alpha * 1.4})`;
        } else {
          ctx.fillStyle = `${primaryColor}${alpha})`;
        }
        
        ctx.fillText(p.label, p.px, p.py);
      });
      
      // Draw tactical scanning HUD reticle around the cursor
      if (isMouseOnScreen) {
        // Outer scan-radius indicator
        ctx.beginPath();
        ctx.arc(actualMouseX, actualMouseY, 130, 0, Math.PI * 2);
        ctx.strokeStyle = isDark ? 'rgba(14, 165, 165, 0.025)' : 'rgba(30, 42, 94, 0.02)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Inner glowing core
        ctx.beginPath();
        ctx.arc(actualMouseX, actualMouseY, 4, 0, Math.PI * 2);
        ctx.fillStyle = isDark ? 'rgba(14, 165, 165, 0.2)' : 'rgba(30, 42, 94, 0.15)';
        ctx.fill();
        
        // Reticle ticks
        ctx.strokeStyle = isDark ? 'rgba(14, 165, 165, 0.12)' : 'rgba(30, 42, 94, 0.08)';
        ctx.lineWidth = 0.75;
        
        // Horizontal vector line
        ctx.beginPath();
        ctx.moveTo(actualMouseX - 12, actualMouseY);
        ctx.lineTo(actualMouseX + 12, actualMouseY);
        ctx.stroke();
        
        // Vertical vector line
        ctx.beginPath();
        ctx.moveTo(actualMouseX, actualMouseY - 12);
        ctx.lineTo(actualMouseX, actualMouseY + 12);
        ctx.stroke();
      }
      
      animationFrameId = requestAnimationFrame(render);
    };
    
    render();
    
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, [theme]);
  
  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-0 transition-opacity duration-300"
    />
  );
};

export default Canvas3DBackground;
