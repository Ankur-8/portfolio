"use client";

import dynamic from "next/dynamic";

// three.js touches window and WebGL as soon as it runs, so keep it out of the
// server render and load it as its own chunk.
const Planet = dynamic(() => import("./PlanetCanvas"), { ssr: false });

export default Planet;
