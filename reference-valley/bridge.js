/* Original engine entry point from the supplied Fernhollow reference. */
self.webpackChunk_N_E.push([
  [90001],
  {},
  function (r) {
    window.__req = r;
  },
]);

const state = {
  ready: false,
  failed: false,
  frames: 0,
  progress: 0,
  disperse: 0,
  sound: false,
};
let valley,
  audio,
  active = false,
  still = false,
  hovering = false,
  destroyed = false,
  resizeTimer;
let travel = 0,
  travelTarget = 0,
  travelVelocity = 0,
  previousFrame = 0,
  autoTravel = true;
const wrapper = document.getElementById("valley");
const pause = () => {
  if (!valley) return;
  cancelAnimationFrame(valley.rafID);
  valley.rafID = null;
  valley.valleyScene.onFramePause();
  if (state.sound) {
    audio().muteBackgroundMusic();
    audio().stopBackgroundMusic();
    state.sound = false;
  }
};
let renderFailed = false;
const fail = () => {
  renderFailed = true;
  state.failed = true;
  pause();
};
window.addEventListener("error", fail);
window.addEventListener("unhandledrejection", fail);
const timeout = setTimeout(() => {
  state.failed = true;
  pause();
}, 25000);
const resizeStill = () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (state.ready && !state.failed && !destroyed && (!active || still))
      valley.render();
  }, 80);
};
window.addEventListener("resize", resizeStill);

window.dryCoreValley = {
  state,
  update(isActive, isStill, hover, x, y) {
    active = !!isActive;
    still = !!isStill;
    if (!valley || !state.ready || state.failed || destroyed) return;
    if (!active || still) {
      // Allow one complete, upright frame for the reduced-motion edition.
      if (state.frames > 0) pause();
      return;
    }
    if (hovering !== !!hover) {
      hovering = !!hover;
      hovering ? valley.startHoverTransition() : valley.stopHoverTransition();
    }
    if (Number.isFinite(x) && Number.isFinite(y))
      valley.onMouseMove({
        pageX: x * innerWidth,
        pageY: (1 - y) * innerHeight,
      });
    if (!valley.rafID) {
      // Discard time spent paused; retain the original clock's accumulated time.
      valley.valleyScene.clock.oldTime = performance.now();
      valley.valleyScene.onFrameStart();
      valley.startRender();
    }
  },
  wheel(delta, mode) {
    if (
      active &&
      !still &&
      state.ready &&
      !state.failed &&
      Number.isFinite(delta)
    ) {
      const pixels = delta * (mode === 1 ? 16 : mode === 2 ? innerHeight : 1);
      // Reverse the destination immediately, while the camera eases its velocity.
      if (pixels * (travelTarget - travel) < 0) travelTarget = travel;
      travelTarget += Math.max(-900, Math.min(900, pixels)) * 0.000012;
      travelTarget = Math.max(
        travel - 0.035,
        Math.min(travel + 0.035, travelTarget),
      );
    }
  },
  async toggleSound() {
    if (!state.ready || !active || still || state.failed) return false;
    try {
      const loading = audio().initAudio();
      await audio().audioManager.audioContext.resume();
      await loading;
      if (!audio().isInitialized || !active || still || destroyed) return false;
      state.sound = !audio().toggleMute();
    } catch {
      state.sound = false;
    }
    return state.sound;
  },
  dispose() {
    destroyed = true;
    clearTimeout(timeout);
    clearTimeout(resizeTimer);
    pause();
    audio?.().destroy();
    valley?.destroy();
    window.removeEventListener("error", fail);
    window.removeEventListener("unhandledrejection", fail);
    window.removeEventListener("resize", resizeStill);
  },
};

try {
  __req(889);
  const Valley = window.__GE.et();
  audio = window.__GE.Y();
  valley = new Valley(
    wrapper,
    () => {
      clearTimeout(timeout);
      // A slow texture download can complete after the loading deadline.
      state.failed = renderFailed;
      state.ready = true;
    },
    () => {},
  );
  valley.setScrollEventCallback((progress) => {
    state.progress = progress;
  });
  const scene = valley.valleyScene;
  // Drive the original camera path on its own render clock, without a second RAF.
  scene.scroller.destroy();
  scene.scroller = {
    start() {
      previousFrame = performance.now();
    },
    onStart() {
      previousFrame = performance.now();
    },
    onPause() {
      travelTarget = travel;
      travelVelocity = 0;
      previousFrame = 0;
    },
    toggleAutoScroll(enabled) {
      autoTravel = enabled;
    },
    getScrollPct() {
      const now = performance.now();
      const dt = previousFrame
        ? Math.min((now - previousFrame) / 1000, 0.05)
        : 0;
      previousFrame = now;
      if (active && !still) {
        travelTarget += (autoTravel ? 0.0012 : 0) * dt;
        const offset = travel - travelTarget;
        const impulse = (travelVelocity + 4.5 * offset) * dt;
        const decay = Math.exp(-4.5 * dt);
        travel = travelTarget + (offset + impulse) * decay;
        travelVelocity = (travelVelocity - 4.5 * impulse) * decay;
      }
      scene.settings.cameraEase = 1 - Math.exp(-dt / 0.12);
      return {
        normalized: ((travel % 1) + 1) % 1,
        scrollVelocity: travelVelocity * 100,
      };
    },
    destroy() {},
  };
  scene.settings.cameraMaxDistanceDiff = 8;
  scene.camera.fov = scene.cameraFov = 32;
  scene.camera.far = 120;
  scene.camera.updateProjectionMatrix();
  scene.uniforms.uCamFovBase.value = 32;
  scene.uniforms.uFlowerBloomDistance.value = 34;
  scene.uniforms.uLeafGrowDistance.value = 65;
  scene.uniforms.uFlowerBaseScale.value = 4200;
  scene.settings.uNoiseAlpha = 0.006;
  scene.settings.bloomParams.strength = 0.38;
  scene.settings.bloomParams.threshold = 0.5;
  scene.settings.bloomParams.radius = 0.35;
  const resizeScene = scene.updateSize;
  scene.updateSize = () => {
    // Resize must not promote the animated hover zoom into the permanent lens.
    scene.camera.fov = 32;
    resizeScene();
    scene.uniforms.uCamNear.value = 5;
    scene.uniforms.uCamFar.value = 105;
    if (scene.splitPass) {
      scene.splitPass.uniforms.uNoiseAlpha.value = 0.006;
      scene.splitPass.uniforms.intensity.value *= 0.6;
    }
    if (scene.bloomPass) {
      scene.bloomPass.strength = 0.38;
      scene.bloomPass.threshold = 0.5;
      scene.bloomPass.radius = 0.35;
    }
  };
  scene.updateSize();
  const originalFrame = valley.onFrame;
  valley.onFrame = () => {
    if (destroyed || state.failed) {
      pause();
      return;
    }
    if (still && state.frames === 0) {
      valley.valleyScene.introCameraAngle = 0;
      valley.valleyScene.isAnimatedIn = true;
    }
    originalFrame();
    state.frames++;
    state.disperse = valley.valleyScene.buttonHoverProgress;
    if (!active || still || document.hidden) pause();
  };
  valley.canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    fail();
  });
} catch {
  fail();
}
