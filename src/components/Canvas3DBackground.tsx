import React, { useEffect, useRef } from 'react';
import { useTheme } from '../context/ThemeContext.tsx';

interface Point3D {
  x: number;
  y: number;
  z: number;
  px: number; // projected x
  py: number; // projected y
}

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
    const pointCount = 75;
    const points: Point3D[] = [];
    const radius = Math.min(width, height) * 0.45;
    
    for (let i = 0; i < pointCount; i++) {
      // Distribute points spherically or randomly in a box
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);
      const r = radius * (0.6 + Math.random() * 0.4);
      
      points.push({
        x: r * Math.sin(phi) * Math.cos(theta),
        y: r * Math.sin(phi) * Math.sin(theta),
        z: r * Math.cos(phi),
        px: 0,
        py: 0
      });
    }
    
    const angleY = 0.0008; // initial Y rotation speed
    const angleX = 0.0004; // initial X rotation speed
    
    let targetMouseX = 0;
    let targetMouseY = 0;
    let mouseX = 0;
    let mouseY = 0;
    
    const handleMouseMove = (e: MouseEvent) => {
      targetMouseX = (e.clientX - width / 2) * 0.04;
      targetMouseY = (e.clientY - height / 2) * 0.04;
    };
    
    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('resize', handleResize);
    
    const perspective = 500;
    const distance = 400;
    
    // Colors based on theme
    const isDark = theme === 'dark';
    const primaryColor = isDark ? 'rgba(14, 165, 165, ' : 'rgba(30, 42, 94, ';
    const secondaryColor = isDark ? 'rgba(220, 38, 38, ' : 'rgba(220, 38, 38, ';
    
    const render = () => {
      ctx.clearRect(0, 0, width, height);
      
      // Interpolate mouse coordinates for inertia (lag filter)
      mouseX += (targetMouseX - mouseX) * 0.05;
      mouseY += (targetMouseY - mouseY) * 0.05;
      
      // Additional rotation speeds influenced by mouse position
      const currentAngleY = angleY + mouseX * 0.00005;
      const currentAngleX = angleX + mouseY * 0.00005;
      
      const cosY = Math.cos(currentAngleY);
      const sinY = Math.sin(currentAngleY);
      const cosX = Math.cos(currentAngleX);
      const sinX = Math.sin(currentAngleX);
      
      // Rotate and project points
      points.forEach((p) => {
        // Rotate around Y axis
        const x1 = p.x * cosY - p.z * sinY;
        const z1 = p.z * cosY + p.x * sinY;
        
        // Rotate around X axis
        const y2 = p.y * cosX - z1 * sinX;
        const z2 = z1 * cosX + p.y * sinX;
        
        p.x = x1;
        p.y = y2;
        p.z = z2;
        
        // Perspective projection
        const scale = perspective / (z2 + distance + perspective);
        p.px = x1 * scale + width / 2;
        p.py = y2 * scale + height / 2;
      });
      
      // Draw lines between close points
      const maxDistance = 150;
      
      for (let i = 0; i < points.length; i++) {
        const p1 = points[i];
        
        for (let j = i + 1; j < points.length; j++) {
          const p2 = points[j];
          
          const dx = p1.x - p2.x;
          const dy = p1.y - p2.y;
          const dz = p1.z - p2.z;
          const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
          
          if (dist < maxDistance) {
            const alpha = (1 - dist / maxDistance) * 0.12;
            ctx.beginPath();
            ctx.moveTo(p1.px, p1.py);
            ctx.lineTo(p2.px, p2.py);
            
            // Highlight lines connecting node clusters in red (alert status)
            if (i % 7 === 0 && j % 7 === 0) {
              ctx.strokeStyle = `${secondaryColor}${alpha * 1.5})`;
            } else {
              ctx.strokeStyle = `${primaryColor}${alpha})`;
            }
            ctx.lineWidth = 0.65;
            ctx.stroke();
          }
        }
      }
      
      // Draw points
      points.forEach((p, idx) => {
        const baseSize = p.z > 0 ? 2.5 : 1.2;
        const scale = perspective / (p.z + distance + perspective);
        const alpha = ((p.z + radius) / (radius * 2)) * 0.45 + 0.15; // depth-based opacity
        
        ctx.beginPath();
        ctx.arc(p.px, p.py, baseSize * scale * 1.6, 0, Math.PI * 2);
        if (idx % 7 === 0) {
          ctx.fillStyle = `${secondaryColor}${alpha * 1.5})`;
        } else {
          ctx.fillStyle = `${primaryColor}${alpha})`;
        }
        ctx.fill();
      });
      
      animationFrameId = requestAnimationFrame(render);
    };
    
    render();
    
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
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
