import { useCallback, useEffect, useSyncExternalStore } from 'react';
import type { RefObject } from 'react';

export const GYROSCOPE_STATUS = {
  OFF: 'off',
  ACTIVE: 'active',
  DENIED: 'denied',
  UNSUPPORTED: 'unsupported',
} as const;

export type GyroscopeStatus =
  (typeof GYROSCOPE_STATUS)[keyof typeof GYROSCOPE_STATUS];

interface DeviceOrientationConstructorWithPermission {
  new (
    type: string,
    eventInitDict?: DeviceOrientationEventInit
  ): DeviceOrientationEvent;
  prototype: DeviceOrientationEvent;
  requestPermission?: () => Promise<'granted' | 'denied' | 'default'>;
}

interface FrameGyroSubscriber {
  id: number;
  element: HTMLElement;
  isPaused: boolean;
  onTilt: (relX: number, relY: number) => void;
  onReset: () => void;
}

// ============================================================================
// Singleton Gyroscope Coordinator (Zero React Re-renders on Sensor Ticks)
// ============================================================================

let currentStatus: GyroscopeStatus = GYROSCOPE_STATUS.OFF;
let isModalPaused = false;
let isReducedMotionPaused = false;
let hasReceivedNumericSensorSample = false;
let sensorDetectTimerId: number | null = null;
let isListening = false;

let baselineCalibrated = false;
let baseTiltX = 0;
let baseTiltY = 0;
let smoothedRelX = 0;
let smoothedRelY = 0;

let nextSubscriberId = 1;
const frameSubscribers = new Map<number, FrameGyroSubscriber>();
const visibleSubscriberIds = new Set<number>();
const storeListeners = new Set<() => void>();

let sharedIntersectionObserver: IntersectionObserver | null = null;

function emitStoreChange(): void {
  storeListeners.forEach((listener) => listener());
}

function setStatus(next: GyroscopeStatus): void {
  if (currentStatus === next) {
    return;
  }
  currentStatus = next;
  emitStoreChange();
}

function clearSensorDetectTimer(): void {
  if (sensorDetectTimerId !== null && typeof window !== 'undefined') {
    window.clearTimeout(sensorDetectTimerId);
    sensorDetectTimerId = null;
  }
}

function resetAllSubscribers(): void {
  smoothedRelX = 0;
  smoothedRelY = 0;
  frameSubscribers.forEach((sub) => {
    sub.onReset();
  });
}

function getScreenOrientationAngle(): number {
  if (typeof window === 'undefined') {
    return 0;
  }
  if (
    window.screen?.orientation &&
    typeof window.screen.orientation.angle === 'number'
  ) {
    return window.screen.orientation.angle;
  }
  const legacyOrientation = (window as Window & { orientation?: number })
    .orientation;
  return typeof legacyOrientation === 'number' ? legacyOrientation : 0;
}

function mapOrientationAxes(
  beta: number,
  gamma: number
): { tiltX: number; tiltY: number } {
  const angle = ((getScreenOrientationAngle() % 360) + 360) % 360;
  if (angle === 90) {
    return { tiltX: beta, tiltY: -gamma };
  }
  if (angle === 270) {
    return { tiltX: -beta, tiltY: gamma };
  }
  if (angle === 180) {
    return { tiltX: -gamma, tiltY: -beta };
  }
  return { tiltX: gamma, tiltY: beta };
}

function applyDeadzone(deg: number, deadzone = 1.1): number {
  if (Math.abs(deg) <= deadzone) {
    return 0;
  }
  return deg > 0 ? deg - deadzone : deg + deadzone;
}

function handleDeviceOrientation(event: DeviceOrientationEvent): void {
  if (
    currentStatus !== GYROSCOPE_STATUS.ACTIVE ||
    isModalPaused ||
    isReducedMotionPaused
  ) {
    return;
  }

  if (
    typeof document !== 'undefined' &&
    document.visibilityState === 'hidden'
  ) {
    return;
  }

  const { beta, gamma } = event;
  if (
    beta === null ||
    gamma === null ||
    Number.isNaN(beta) ||
    Number.isNaN(gamma)
  ) {
    // Ignore initial null events fired by Chromium upon listener registration;
    // the 1400ms detection timeout transitions to UNSUPPORTED if no numeric sample arrives.
    return;
  }

  if (!hasReceivedNumericSensorSample) {
    hasReceivedNumericSensorSample = true;
    clearSensorDetectTimer();
  }

  const { tiltX, tiltY } = mapOrientationAxes(beta, gamma);

  if (!baselineCalibrated) {
    baseTiltX = tiltX;
    baseTiltY = tiltY;
    baselineCalibrated = true;
  }

  let deltaX = tiltX - baseTiltX;
  let deltaY = tiltY - baseTiltY;

  // Handle gamma wrap-around near ±90°
  if (deltaX > 180) deltaX -= 360;
  if (deltaX < -180) deltaX += 360;

  // Gentle posture drift adaptation if user shifts holding posture beyond ±24deg
  if (Math.abs(deltaX) > 24) {
    baseTiltX += (tiltX - baseTiltX) * 0.04;
    deltaX = tiltX - baseTiltX;
  }
  if (Math.abs(deltaY) > 24) {
    baseTiltY += (tiltY - baseTiltY) * 0.04;
    deltaY = tiltY - baseTiltY;
  }

  // Normalize ±18deg physical tilt into [-0.5, 0.5] after 1.1deg deadzone
  const targetRelX = Math.max(
    -0.5,
    Math.min(0.5, applyDeadzone(deltaX, 1.1) / 36)
  );
  const targetRelY = Math.max(
    -0.5,
    Math.min(0.5, applyDeadzone(deltaY, 1.1) / 36)
  );

  // Low-pass exponential smoothing to eliminate hand tremor / sensor noise
  const SMOOTHING = 0.22;
  smoothedRelX += (targetRelX - smoothedRelX) * SMOOTHING;
  smoothedRelY += (targetRelY - smoothedRelY) * SMOOTHING;

  visibleSubscriberIds.forEach((subId) => {
    const sub = frameSubscribers.get(subId);
    if (sub && !sub.isPaused) {
      sub.onTilt(smoothedRelX, smoothedRelY);
    }
  });
}

function handleRecalibratePosture(): void {
  baselineCalibrated = false;
  smoothedRelX = 0;
  smoothedRelY = 0;
  resetAllSubscribers();
}

function handleVisibilityChange(): void {
  if (typeof document === 'undefined') {
    return;
  }
  if (document.visibilityState === 'hidden') {
    resetAllSubscribers();
  } else {
    baselineCalibrated = false;
  }
}

function startSensorListeners(): void {
  if (typeof window === 'undefined' || isListening) {
    return;
  }
  isListening = true;
  baselineCalibrated = false;
  hasReceivedNumericSensorSample = false;
  smoothedRelX = 0;
  smoothedRelY = 0;

  window.addEventListener('deviceorientation', handleDeviceOrientation, {
    passive: true,
  });
  window.addEventListener('orientationchange', handleRecalibratePosture, {
    passive: true,
  });
  if (window.screen?.orientation?.addEventListener) {
    window.screen.orientation.addEventListener(
      'change',
      handleRecalibratePosture
    );
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibilityChange);
  }

  clearSensorDetectTimer();
  sensorDetectTimerId = window.setTimeout(() => {
    sensorDetectTimerId = null;
    if (
      currentStatus === GYROSCOPE_STATUS.ACTIVE &&
      !hasReceivedNumericSensorSample
    ) {
      stopSensorListeners();
      resetAllSubscribers();
      setStatus(GYROSCOPE_STATUS.UNSUPPORTED);
    }
  }, 1400);
}

function stopSensorListeners(): void {
  clearSensorDetectTimer();
  if (typeof window === 'undefined' || !isListening) {
    return;
  }
  isListening = false;
  window.removeEventListener('deviceorientation', handleDeviceOrientation);
  window.removeEventListener('orientationchange', handleRecalibratePosture);
  if (window.screen?.orientation?.removeEventListener) {
    window.screen.orientation.removeEventListener(
      'change',
      handleRecalibratePosture
    );
  }
  if (typeof document !== 'undefined') {
    document.removeEventListener('visibilitychange', handleVisibilityChange);
  }
}

function ensureIntersectionObserver(): IntersectionObserver | null {
  if (
    typeof window === 'undefined' ||
    typeof IntersectionObserver === 'undefined'
  ) {
    return null;
  }
  if (!sharedIntersectionObserver) {
    sharedIntersectionObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const rawId = (entry.target as HTMLElement).getAttribute(
            'data-gyro-sub-id'
          );
          const id = rawId ? Number.parseInt(rawId, 10) : Number.NaN;
          if (Number.isNaN(id)) continue;

          if (entry.isIntersecting) {
            visibleSubscriberIds.add(id);
          } else {
            visibleSubscriberIds.delete(id);
            const sub = frameSubscribers.get(id);
            sub?.onReset();
          }
        }
      },
      {
        threshold: 0.05,
      }
    );
  }
  return sharedIntersectionObserver;
}

export async function requestAndToggleGyroscope(): Promise<GyroscopeStatus> {
  if (isReducedMotionPaused) {
    stopSensorListeners();
    resetAllSubscribers();
    setStatus(GYROSCOPE_STATUS.OFF);
    return GYROSCOPE_STATUS.OFF;
  }

  if (currentStatus === GYROSCOPE_STATUS.ACTIVE) {
    stopSensorListeners();
    resetAllSubscribers();
    setStatus(GYROSCOPE_STATUS.OFF);
    return GYROSCOPE_STATUS.OFF;
  }

  if (
    typeof window === 'undefined' ||
    !('DeviceOrientationEvent' in window)
  ) {
    setStatus(GYROSCOPE_STATUS.UNSUPPORTED);
    return GYROSCOPE_STATUS.UNSUPPORTED;
  }

  const DeviceOrientationCtor =
    window.DeviceOrientationEvent as unknown as DeviceOrientationConstructorWithPermission;

  if (typeof DeviceOrientationCtor.requestPermission === 'function') {
    try {
      const permissionState = await DeviceOrientationCtor.requestPermission();
      if (permissionState !== 'granted') {
        stopSensorListeners();
        resetAllSubscribers();
        setStatus(GYROSCOPE_STATUS.DENIED);
        return GYROSCOPE_STATUS.DENIED;
      }
    } catch {
      stopSensorListeners();
      resetAllSubscribers();
      setStatus(GYROSCOPE_STATUS.DENIED);
      return GYROSCOPE_STATUS.DENIED;
    }
  }

  setStatus(GYROSCOPE_STATUS.ACTIVE);
  startSensorListeners();
  return currentStatus;
}

function subscribeGyroStore(listener: () => void): () => void {
  storeListeners.add(listener);
  return () => {
    storeListeners.delete(listener);
  };
}

function getGyroStoreSnapshot(): GyroscopeStatus {
  return currentStatus;
}

function getGyroServerSnapshot(): GyroscopeStatus {
  return GYROSCOPE_STATUS.OFF;
}

export interface UseGyroscopeControllerOptions {
  isReducedMotion: boolean;
  isModalOpen: boolean;
}

export function useGyroscopeController({
  isReducedMotion,
  isModalOpen,
}: UseGyroscopeControllerOptions) {
  const status = useSyncExternalStore(
    subscribeGyroStore,
    getGyroStoreSnapshot,
    getGyroServerSnapshot
  );

  useEffect(() => {
    isReducedMotionPaused = isReducedMotion;
    if (isReducedMotion && currentStatus === GYROSCOPE_STATUS.ACTIVE) {
      stopSensorListeners();
      resetAllSubscribers();
      setStatus(GYROSCOPE_STATUS.OFF);
    }
  }, [isReducedMotion]);

  useEffect(() => {
    isModalPaused = isModalOpen;
    if (isModalOpen) {
      resetAllSubscribers();
    } else {
      baselineCalibrated = false;
    }
  }, [isModalOpen]);

  const toggleGyroscope = useCallback(() => {
    void requestAndToggleGyroscope();
  }, []);

  const recalibrateGyroscope = useCallback(() => {
    handleRecalibratePosture();
  }, []);

  return {
    gyroStatus: status,
    isGyroActive: status === GYROSCOPE_STATUS.ACTIVE && !isReducedMotion,
    toggleGyroscope,
    recalibrateGyroscope,
  };
}

export interface UseArtworkFrameGyroscopeOptions {
  stageRef: RefObject<HTMLElement | null>;
  isFlipped: boolean;
  isReducedMotion: boolean;
  onTilt: (relX: number, relY: number) => void;
  onReset: () => void;
}

export function useArtworkFrameGyroscope({
  stageRef,
  isFlipped,
  isReducedMotion,
  onTilt,
  onReset,
}: UseArtworkFrameGyroscopeOptions): void {
  const status = useSyncExternalStore(
    subscribeGyroStore,
    getGyroStoreSnapshot,
    getGyroServerSnapshot
  );

  useEffect(() => {
    const el = stageRef.current;
    if (
      !el ||
      status !== GYROSCOPE_STATUS.ACTIVE ||
      isFlipped ||
      isReducedMotion
    ) {
      onReset();
      return undefined;
    }

    const id = nextSubscriberId++;
    el.setAttribute('data-gyro-sub-id', String(id));

    const subscriber: FrameGyroSubscriber = {
      id,
      element: el,
      isPaused: isFlipped || isReducedMotion,
      onTilt,
      onReset,
    };

    frameSubscribers.set(id, subscriber);
    const observer = ensureIntersectionObserver();
    if (observer) {
      observer.observe(el);
    } else {
      visibleSubscriberIds.add(id);
    }

    return () => {
      if (observer) {
        observer.unobserve(el);
      }
      el.removeAttribute('data-gyro-sub-id');
      visibleSubscriberIds.delete(id);
      frameSubscribers.delete(id);
      onReset();
    };
  }, [stageRef, status, isFlipped, isReducedMotion, onTilt, onReset]);
}
