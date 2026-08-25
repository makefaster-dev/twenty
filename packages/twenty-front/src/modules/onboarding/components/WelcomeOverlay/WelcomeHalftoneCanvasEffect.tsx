import { type RefObject, useEffect, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { type WelcomeHalftoneController } from '@/onboarding/components/WelcomeOverlay/welcomeHalftoneController.type';

// The controllers carry the halftone dot dataset, which is far too heavy for
// the boot bundle; they are fetched only when the animation actually mounts.
const importHalftoneControllers = () =>
  Promise.all([
    import(
      '@/onboarding/components/WelcomeOverlay/createWelcomeHalftoneWorkerController'
    ),
    import(
      '@/onboarding/components/WelcomeOverlay/createWelcomeHalftoneMainThreadController'
    ),
  ]);

type WelcomeHalftoneCanvasEffectProps = {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  isLeaving: boolean;
  hasWorkerFailed: boolean;
  onWorkerFailed: () => void;
};

export const WelcomeHalftoneCanvasEffect = ({
  canvasRef,
  isLeaving,
  hasWorkerFailed,
  onWorkerFailed,
}: WelcomeHalftoneCanvasEffectProps) => {
  const [activeHalftoneController, setActiveHalftoneController] =
    useState<WelcomeHalftoneController | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!isDefined(canvas)) {
      return;
    }

    const prefersReducedMotion =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const canvasStyles = getComputedStyle(canvas);
    const dotColor = canvasStyles
      .getPropertyValue('--welcome-dot-color')
      .trim();
    const readDevicePixelRatio = () =>
      Math.min(window.devicePixelRatio || 1, 2);
    const readCanvasClientSize = () => ({
      width: canvas.clientWidth,
      height: canvas.clientHeight,
    });

    const initialCanvasSize = readCanvasClientSize();
    const sharedControllerOptions = {
      canvas,
      dotColor,
      prefersReducedMotion,
      initialCanvasWidth: initialCanvasSize.width,
      initialCanvasHeight: initialCanvasSize.height,
      devicePixelRatio: readDevicePixelRatio(),
    };

    let isDisposed = false;
    let activeController: WelcomeHalftoneController | null = null;

    const handleWindowResize = () => {
      const nextCanvasSize = readCanvasClientSize();
      activeController?.resize(
        nextCanvasSize.width,
        nextCanvasSize.height,
        readDevicePixelRatio(),
      );
    };

    void importHalftoneControllers().then(
      ([
        { createWelcomeHalftoneWorkerController },
        { createWelcomeHalftoneMainThreadController },
      ]) => {
        if (isDisposed) {
          return;
        }

        activeController =
          (hasWorkerFailed
            ? null
            : createWelcomeHalftoneWorkerController({
                ...sharedControllerOptions,
                onWorkerUnavailable: onWorkerFailed,
              })) ??
          createWelcomeHalftoneMainThreadController(sharedControllerOptions);

        if (!isDefined(activeController)) {
          return;
        }
        setActiveHalftoneController(activeController);

        window.addEventListener('resize', handleWindowResize);
      },
    );

    return () => {
      isDisposed = true;
      window.removeEventListener('resize', handleWindowResize);
      activeController?.destroy();
    };
  }, [canvasRef, hasWorkerFailed, onWorkerFailed]);

  useEffect(() => {
    if (isLeaving) {
      activeHalftoneController?.leave();
    }
  }, [isLeaving, activeHalftoneController]);

  return null;
};
