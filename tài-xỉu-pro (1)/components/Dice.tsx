import React from 'react';

interface DiceProps {
  value: number;
  size?: number;
}

export const Dice: React.FC<DiceProps> = ({ value, size = 16 }) => {
  // Convert abstract size to pixels. Increase multiplier slightly for better visibility.
  const s = size * 4; 
  // Half size for Translate Z
  const tz = s / 2;

  // Determine container rotation based on desired value
  // This rotates the "cube" so the target face is Front
  const getTransform = (val: number) => {
    switch (val) {
      case 1: return 'rotateX(0deg) rotateY(0deg)';
      case 6: return 'rotateX(180deg) rotateY(0deg)';
      case 3: return 'rotateY(-90deg)';
      case 4: return 'rotateY(90deg)';
      case 5: return 'rotateX(-90deg)';
      case 2: return 'rotateX(90deg)';
      default: return 'rotateX(0deg) rotateY(0deg)';
    }
  };

  const renderDots = (faceVal: number) => {
    const dots = [];
    // Helper to add a dot - all dots are red and same size
    const add = (posClass: string) => (
      <div key={posClass} className={`dot ${posClass} red`}></div>
    );

    // Face 1: Center
    if (faceVal === 1) {
      dots.push(add('dp-center'));
    }
    // Face 2: TL, BR
    if (faceVal === 2) {
      dots.push(add('dp-tl'), add('dp-br'));
    }
    // Face 3: TL, Center, BR
    if (faceVal === 3) {
      dots.push(add('dp-tl'), add('dp-center'), add('dp-br'));
    }
    // Face 4: TL, TR, BL, BR
    if (faceVal === 4) {
      dots.push(add('dp-tl'), add('dp-tr'), add('dp-bl'), add('dp-br'));
    }
    // Face 5: TL, TR, Center, BL, BR
    if (faceVal === 5) {
      dots.push(add('dp-tl'), add('dp-tr'), add('dp-center'), add('dp-bl'), add('dp-br'));
    }
    // Face 6: TL, TR, ML, MR, BL, BR
    if (faceVal === 6) {
      dots.push(add('dp-tl'), add('dp-tr'), add('dp-ml'), add('dp-mr'), add('dp-bl'), add('dp-br'));
    }
    return dots;
  };

  return (
    <div className="dice-scene" style={{ width: `${s}px`, height: `${s}px` }}>
      <div 
        className="dice-cube"
        style={{
          transform: getTransform(value),
          '--tz': `${tz}px`
        } as React.CSSProperties}
      >
        {/* Render all 6 faces structure */}
        {/* Front (1) */}
        <div className="dice-face face-1">{renderDots(1)}</div>
        {/* Back (6) */}
        <div className="dice-face face-6">{renderDots(6)}</div>
        {/* Right (3) */}
        <div className="dice-face face-3">{renderDots(3)}</div>
        {/* Left (4) */}
        <div className="dice-face face-4">{renderDots(4)}</div>
        {/* Top (5) */}
        <div className="dice-face face-5">{renderDots(5)}</div>
        {/* Bottom (2) */}
        <div className="dice-face face-2">{renderDots(2)}</div>
      </div>
    </div>
  );
};