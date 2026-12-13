# Car Simulator

High-speed 3D arcade street-racing and driving simulator built with React, Three.js, React Three Fiber, TypeScript, and Vite.

Live Demo: https://car-simulator-vert.vercel.app

## Features & Systems
- 3D Vehicles & Rivals (src/components/CarModel.tsx, src/systems/rivalSystem.ts): Player vehicle physics, 3D rival supercar with aero styling and target beacon, plus rubber-banding and personality-driven pace adjustments.
- Procedural City & Race World (src/components/CityWorld.tsx, src/components/SkidMarks.tsx): Night/day city skyline with glowing skyscraper bands, streetlamps, stunt ramps, cash crates, active/next race gates, mission checkpoints, and dual rear-wheel skid marks.
- Telemetry HUD & Warp FX (src/components/HUD.tsx): Drift combo multiplier, combo decay timer, Nitro status bar, and high-speed / boost radial edge warp lines.
- Procedural Audio (src/systems/soundEngine.ts, src/audio/engineAudio.ts): Real-time Web Audio synthesizer scaling with speed, boost, and drift alongside gate chimes, boost bursts, and impact SFX.
- Garage, Career & Progression (src/components/GarageModal.tsx, src/components/CareerHubModal.tsx, src/systems/): Vehicle customization, career ranks, missions, and persistent progress.

## Controls & Shortcuts
- Drive / Steer: WASD or Arrow Keys
- Drift / Handbrake: Spacebar
- Nitro Boost: Shift
- Garage & Career Modals: G (Garage) / Career Hub controls on HUD
- Audio Toggle: Mute/unmute button in HUD

## Local Development
Run npm install and npm run dev to start the dev server, or npx tsc --noEmit and npm run build to build for production.
