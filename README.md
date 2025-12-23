# Interstellar Wormhole Experience

An immersive Three.js experience inspired by the Interstellar movie, featuring a journey between two solar systems through a dynamic wormhole.

![Interstellar Wormhole](https://img.shields.io/badge/Three.js-000000?style=flat&logo=three.js&logoColor=white)
![WebGL](https://img.shields.io/badge/WebGL-990000?style=flat&logo=webgl&logoColor=white)

## Features

### 🌟 Two Distinct Solar Systems
- **Alpha Centauri (System A)**: Starting location with a yellow-white star, 6 planets with varied properties, and an asteroid belt
- **Proxima Centauri (System B)**: Destination with an orange-red star, 7 planets, different layout and colors

### 🌀 Dynamic Wormhole
- Curved tunnel path using Catmull-Rom splines
- Custom GLSL shaders for:
  - Space distortion effects
  - Chromatic aberration
  - Animated interior textures
  - Swirling noise patterns
- Entry/exit portal effects with gravitational lensing

### 🚀 Controllable Spacecraft
- Low-poly model with emissive engine glow
- Full movement controls:
  - W/S or Up/Down arrows: Forward/Backward thrust
  - A/D or Left/Right arrows: Strafe
  - Q/E: Roll
  - Space: Ascend
  - Shift: Descend
- Auto-alignment during wormhole transit

### 🎬 Cinematic Effects
- Bloom/glare from stars
- Motion blur (velocity-based)
- Lens distortion during wormhole transitions
- Chromatic aberration
- Camera shake tied to acceleration
- Vignette effect
- Film grain

### 🔊 Immersive Audio
- Background music (Interstellar theme)
- Procedural space ambience
- Wormhole energy sound (builds during transit)
- Spacecraft engine hum (modulates with velocity)
- Smooth audio transitions between states

### 📊 HUD Interface
- Location indicator
- Velocity meter
- Compass direction
- Wormhole proximity warning
- Context-sensitive message prompts
- Controls help overlay

## Project Structure

```
wormhole-effect/
├── index.html          # Main HTML entry point
├── interstellar.mp3    # Background music (user-provided)
├── js/
│   ├── main.js         # Main game loop and state management
│   ├── AudioManager.js # Multi-track audio system
│   ├── Effects.js      # Post-processing effects
│   ├── SolarSystem.js  # Star, planet, asteroid generation
│   ├── Spacecraft.js   # Player ship with controls
│   ├── UI.js           # HUD overlay system
│   └── Wormhole.js     # Wormhole with custom shaders
├── shaders/            # (Optional) External shader files
├── assets/             # (Optional) Additional assets
└── README.md
```

## Getting Started

### Prerequisites
- A modern web browser with WebGL 2.0 support
- A local web server (due to ES modules)

### Running Locally

1. **Clone or download the repository**

2. **Start a local server** using one of these methods:

   Using Python 3:
   ```bash
   python -m http.server 8000
   ```

   Using Node.js (with `serve`):
   ```bash
   npx serve
   ```

   Using VS Code Live Server extension:
   - Right-click `index.html` → "Open with Live Server"

3. **Open in browser**
   Navigate to `http://localhost:8000` (or your server's URL)

4. **Add your audio file**
   Place `interstellar.mp3` in the root folder for the full audio experience

## Controls

| Key | Action |
|-----|--------|
| W / ↑ | Thrust forward |
| S / ↓ | Thrust backward |
| A / ← | Strafe left |
| D / → | Strafe right |
| Space | Ascend |
| Shift | Descend |
| Q | Roll left |
| E | Roll right |
| C | Cycle camera modes (Follow/Cockpit/Cinematic) |
| H | Toggle HUD visibility |
| R | Reset to starting position |

## Gameplay Flow

1. **Start** in Alpha Centauri solar system
2. **Explore** the system freely
3. **Locate** the wormhole (appears as a glowing portal)
4. **Approach** the wormhole entry
5. **Enter** when close enough (auto-capture)
6. **Transit** through the wormhole (auto-aligned travel)
7. **Exit** into Proxima Centauri
8. **Explore** the destination system

## Technical Details

### Technologies Used
- **Three.js** (v0.133.1) - 3D rendering engine
- **WebGL 2.0** - Hardware-accelerated graphics
- **GLSL** - Custom shader programming
- **Web Audio API** - Procedural and spatial audio

### Key Technical Features
- **Catmull-Rom Splines** for smooth wormhole paths
- **Instanced Rendering** for asteroid performance
- **Post-processing Pipeline** with custom shader passes
- **Procedural Audio Generation** for sound effects
- **State Machine** for game flow management

### Performance Optimizations
- Instanced mesh rendering for asteroids
- Level-of-detail considerations
- Efficient shader uniforms
- Proper resource disposal
- Delta-time based animations

## Browser Compatibility

| Browser | Support |
|---------|---------|
| Chrome | ✅ Full support |
| Firefox | ✅ Full support |
| Safari | ✅ Full support (14+) |
| Edge | ✅ Full support |

## Customization

### Modifying Solar Systems
Edit `SolarSystem.js` to customize:
- Star properties (size, color, glow)
- Planet configurations (orbit, size, rings, atmosphere)
- Asteroid belt parameters
- Background starfield density

### Adjusting Wormhole
Edit `Wormhole.js` to modify:
- Tunnel length and radius
- Spline curve points
- Shader colors and effects
- Animation speeds

### Tweaking Effects
Edit `Effects.js` to change:
- Bloom intensity and threshold
- Motion blur strength
- Lens distortion amount
- Vignette darkness

## Known Issues

- Audio may not play until user interaction (browser autoplay policy)
- High-end GPU recommended for best experience at 60fps
- Mobile devices not fully supported

## Credits

- Inspired by Christopher Nolan's "Interstellar" (2014)
- Built with [Three.js](https://threejs.org/)
- Shader techniques inspired by various WebGL tutorials

## License

This project is for educational purposes. The Interstellar movie and related assets are property of their respective owners.

---

*"We used to look up at the sky and wonder at our place in the stars. Now we just look down and worry about our place in the dirt."* - Cooper, Interstellar
