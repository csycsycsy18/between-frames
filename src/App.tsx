import { useState } from 'react';
import { useReducedMotion } from './hooks/useReducedMotion';
import { AmbientArchitecture } from './components/layout/AmbientArchitecture';
import { GalleryHeader } from './components/layout/GalleryHeader';
import { DesignSystemShowcase } from './components/atelier/DesignSystemShowcase';

export function App() {
  const { isReducedMotion, isAmbientReduced, toggleReducedMotion } =
    useReducedMotion();
  const [activeZone, setActiveZone] = useState<string>('overview');
  const [showArchLines, setShowArchLines] = useState<boolean>(true);
  const [showMistLight, setShowMistLight] = useState<boolean>(true);
  const [atmosphereIntensity, setAtmosphereIntensity] = useState<
    'subtle' | 'balanced' | 'luminous'
  >('balanced');

  const handleSelectZone = (zoneId: string) => {
    setActiveZone(zoneId);
    const target = document.getElementById(zoneId);
    if (target) {
      target.scrollIntoView({
        behavior: isReducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    }
  };

  return (
    <>
      <AmbientArchitecture
        showArchLines={showArchLines}
        showMistLight={showMistLight}
        atmosphereIntensity={atmosphereIntensity}
      />
      <GalleryHeader
        isReducedMotion={isAmbientReduced}
        onToggleReducedMotion={toggleReducedMotion}
        activeZone={activeZone}
        onSelectZone={handleSelectZone}
      />
      <DesignSystemShowcase
        isReducedMotion={isReducedMotion}
        showArchLines={showArchLines}
        onToggleArchLines={() => setShowArchLines((prev) => !prev)}
        showMistLight={showMistLight}
        onToggleMistLight={() => setShowMistLight((prev) => !prev)}
        atmosphereIntensity={atmosphereIntensity}
        onChangeIntensity={setAtmosphereIntensity}
      />
    </>
  );
}

export default App;
