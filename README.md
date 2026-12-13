# Car Simulator

High-speed 3D arcade street-racing and driving simulator built with React, Three.js, React Three Fiber, TypeScript, and Vite.

Live Demo: [https://car-simulator-vert.vercel.app](https://car-simulator-vert.vercel.app)

## Features & Systems
- 3D Vehicles & Rivals (src/components/CarModel.tsx, src/systems/rivalSystem.ts)
- Procedural City & Race World (src/components/CityWorld.tsx, src/components/SkidMarks.tsx)
- Telemetry HUD & Warp FX (src/components/HUD.tsx)
- Procedural Audio (src/systems/soundEngine.ts, src/audio/engineAudio.ts)
- Garage, Career & Progression (src/components/GarageModal.tsx, src/components/CareerHubModal.tsx, src/systems/)

## Local Development
Run npm install and npm run dev to start the dev server, or npx tsc --noEmit and npm run build to build for production.
