/**
 * Calculates the position of a speaker circle and its label
 * Position is calculated as percentage of container for better responsiveness
 * @param {number} index - Speaker index (0-3)
 * @param {Object} layoutConfig - Layout configuration object
 * @returns {Object} { position: {x, y}, labelPosition: {x, y} }
 */
export function calculateSpeakerPosition(index, layoutConfig) {
    const { SPEAKER_ANGLES } = layoutConfig;
    
    const angle = SPEAKER_ANGLES[index] || 0;
    const rad = (angle * Math.PI) / 180;
    
    // Use percentage-based positioning for responsive design
    // Center is at 50%, speakers orbit at 30% distance from center
    const centerPercent = 50;
    const orbitRadius = 30; // percentage
    
    // Calculate speaker position as percentage
    const speakerXPercent = centerPercent + orbitRadius * Math.cos(rad);
    const speakerYPercent = centerPercent + orbitRadius * Math.sin(rad);
    
    // Label offset based on angle
    const isTopHalf = angle < 0 || angle > 180;
    const labelYOffset = isTopHalf ? -8 : 8; // percentage
    
    return {
      position: { 
        x: `${speakerXPercent}%`, 
        y: `${speakerYPercent}%` 
      },
      labelPosition: { 
        x: `${speakerXPercent}%`, 
        y: `${speakerYPercent + labelYOffset}%` 
      }
    };
  }