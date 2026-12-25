// Look of the six lighthouses: sky, light, sea, wall, ledges and decoration.
export const THEMES = [
  { // 1 Gull Point: clear golden morning, red and white tower
    sky: { top: "#2f8fd8", mid: "#8fd0f0", low: "#ffe9c2", sun: "#fff3cf", az: 0.7, el: 0.34, glow: 0.9, cloud: 0.55, cloudCol: "#ffffff", cloudDark: "#b9cfe2", stars: 0 },
    light: { sun: "#fff0d2", power: 3.1, hemi: "#cfeaff", ground: "#7fb8b4", amb: 0.55, env: 0.7, rim: "#d8f1ff", exposure: 1.04 },
    fog: { a: "#bfe4ef", b: "#cfe8f2", near: 34, far: 190, max: 0.9 }, sea: { deep: "#0b5f86", shallow: "#38c4c0", foam: "#ffffff" },
    wall: { style: "bands", a: ["#f4f0e6", "#e9e3d5", "#fbf8f0"], b: ["#d8402f", "#c93527", "#e04e39"], mortar: "#a39a8c", w: 0.98, h: 0.56, bevel: 0.045, rough: 0.72 },
    ledge: { plank: "#b98455", plank2: "#a8744a", edge: "#f3efe4", bracket: "#8a5b38", rough: 0.75, metal: 0 }, frame: "#f6f3ea", glass: "#2c5d86", lamp: "#ffd98a", weather: "motes", decor: ["ring", "star", "rope"], night: 0 },
  { // 2 Coral Rock: pink evening, sandstone grown over with coral
    sky: { top: "#4a4aa8", mid: "#f08a8f", low: "#ffd29a", sun: "#ffe2a8", az: -0.5, el: 0.14, glow: 1.3, cloud: 0.6, cloudCol: "#ffc9b8", cloudDark: "#a0609a", stars: 0.15 },
    light: { sun: "#ffd2a6", power: 2.9, hemi: "#ffc2c2", ground: "#6a5c9a", amb: 0.6, env: 0.75, rim: "#ffd0dc", exposure: 1.03 },
    fog: { a: "#f0a9a0", b: "#e2a0b0", near: 32, far: 175, max: 0.9 }, sea: { deep: "#2c3f86", shallow: "#d97f9a", foam: "#fff0e6" },
    wall: { style: "stone", a: ["#e7bd8d", "#dba877", "#f0cda0", "#cf9a6c"], b: ["#49a79a", "#3b8f88"], mortar: "#8a5f52", w: 1.12, h: 0.66, bevel: 0.075, rough: 0.85 },
    ledge: { plank: "#e8c79c", plank2: "#d8b084", edge: "#f07f86", bracket: "#b2604f", rough: 0.85, metal: 0, coral: 1 }, frame: "#f2d9b4", glass: "#38447f", lamp: "#ffb27a", weather: "motes", decor: ["coral", "coral2", "star"], night: 0.2 },
  { // 3 Storm Tooth: dark slate in rain and lightning
    sky: { top: "#141c2e", mid: "#3b4c63", low: "#8fa3ac", sun: "#c9dbe6", az: 0.2, el: 0.2, glow: 0.35, cloud: 0.95, cloudCol: "#71849a", cloudDark: "#1d2738", stars: 0 },
    light: { sun: "#cfe2ff", power: 2.2, hemi: "#8fb0d6", ground: "#2c3a4a", amb: 0.75, env: 0.85, rim: "#a9d4ff", exposure: 1.06 },
    fog: { a: "#6d8290", b: "#566a7c", near: 26, far: 120, max: 0.95 }, sea: { deep: "#0d2230", shallow: "#2f5d6b", foam: "#dfeef2" },
    wall: { style: "stone", a: ["#4e5a6b", "#434e5e", "#5b687a", "#39434f"], b: ["#3f6a5c", "#35594e"], mortar: "#1b222c", w: 1.2, h: 0.62, bevel: 0.07, rough: 0.38 },
    ledge: { plank: "#6b5a4b", plank2: "#5b4c40", edge: "#8793a1", bracket: "#39434f", rough: 0.42, metal: 0 }, frame: "#8d9aa8", glass: "#ffd27a", lamp: "#ffd27a", weather: "rain", decor: ["rope", "ring", "weed"], night: 0.7 },
  { // 4 Iron Reef: riveted steel, pipes and steam in green dusk
    sky: { top: "#1b3a3f", mid: "#5d8f7d", low: "#f2c679", sun: "#ffd98f", az: -0.8, el: 0.12, glow: 1, cloud: 0.7, cloudCol: "#c2c79a", cloudDark: "#3f5a55", stars: 0.1 },
    light: { sun: "#ffdca6", power: 2.7, hemi: "#a9d6c2", ground: "#4a3a34", amb: 0.6, env: 1.05, rim: "#ffd9a0", exposure: 1.04 },
    fog: { a: "#b9b58a", b: "#8fa88e", near: 28, far: 140, max: 0.94 }, sea: { deep: "#12363a", shallow: "#6b8f6a", foam: "#f0eed8" },
    wall: { style: "plates", a: ["#a4552f", "#8e4a2c", "#b7633a", "#6f6a66"], b: ["#5f6d70", "#6d7b7d"], mortar: "#2a2422", w: 1.62, h: 1.1, bevel: 0.035, rough: 0.5, metal: 0.65 },
    ledge: { plank: "#6d7678", plank2: "#626b6e", edge: "#e2a93b", bracket: "#7a3f28", rough: 0.42, metal: 0.75, grate: 1 }, frame: "#c98a3c", glass: "#ffb04a", lamp: "#ffb04a", weather: "smoke", decor: ["pipe", "gauge", "gear"], night: 0.35 },
  { // 5 Frost Cape: ice tower under the northern lights
    sky: { top: "#0c1440", mid: "#27539c", low: "#a9e2f2", sun: "#e6f6ff", az: 0.4, el: 0.24, glow: 0.5, cloud: 0.35, cloudCol: "#cfe6ff", cloudDark: "#2c4a86", stars: 0.9, aurora: 1 },
    light: { sun: "#e4f2ff", power: 2.6, hemi: "#a6d2ff", ground: "#4a6aa6", amb: 0.75, env: 0.95, rim: "#8ff0e0", exposure: 1.02 },
    fog: { a: "#a4d2ea", b: "#6d9ad0", near: 30, far: 160, max: 0.92 }, sea: { deep: "#0d2f5c", shallow: "#4fb3d0", foam: "#f4fcff" },
    wall: { style: "stone", a: ["#9fc6e6", "#86b2da", "#bcdcf2", "#74a0cc"], b: ["#e8f5ff", "#d4ebfb"], mortar: "#3a5f92", w: 1.25, h: 0.7, bevel: 0.09, rough: 0.2 },
    ledge: { plank: "#8b6a55", plank2: "#7a5c49", edge: "#dff2ff", bracket: "#5f86b4", rough: 0.6, metal: 0, snow: 1 }, frame: "#e9f6ff", glass: "#ffcf7d", lamp: "#ffcf7d", weather: "snow", decor: ["ice", "snow", "ice"], night: 0.65 },
  { // 6 Last Light: black glass above the clouds
    sky: { top: "#070414", mid: "#31186a", low: "#e0568f", sun: "#ffc3dc", az: -0.3, el: 0.1, glow: 1.1, cloud: 0.65, cloudCol: "#a064c8", cloudDark: "#1d0f3e", stars: 1 },
    light: { sun: "#f2d6ff", power: 2.4, hemi: "#a58bff", ground: "#4a1f54", amb: 0.8, env: 1.1, rim: "#c89bff", exposure: 1.08 },
    fog: { a: "#8a4a96", b: "#4a2f86", near: 26, far: 130, max: 0.94 }, sea: { deep: "#1a0f3c", shallow: "#7a3f9a", foam: "#f0c8ff" },
    wall: { style: "stone", a: ["#3b3357", "#2f2947", "#483f69", "#262039"], b: ["#7a5cff", "#5f45d8"], mortar: "#120d20", w: 1.05, h: 0.9, bevel: 0.1, rough: 0.16, glowB: 0.8 },
    ledge: { plank: "#544a78", plank2: "#483f69", edge: "#c98bff", bracket: "#2b2443", rough: 0.25, metal: 0.1, glowEdge: 0.65 }, frame: "#b79aff", glass: "#ff9ad0", lamp: "#ffe9a6", weather: "ember", decor: ["crystal", "crystal", "rope"], night: 1 },
];
