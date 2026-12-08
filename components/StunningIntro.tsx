"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

interface Props {
  onEnter: () => void;
}

export default function StunningIntro({ onEnter }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState<"loading" | "ready">("loading");

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Three.js setup
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      onEnter();
      return;
    }

    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    // Holographic Crystal/Diamond
    const geometry = new THREE.OctahedronGeometry(1.5, 0);
    
    // Shader Material for holographic effect
    const material = new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 0 },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vPosition;
        uniform float uTime;
        uniform float uProgress;
        
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vPosition = position;
          
          vec3 pos = position;
          float wave = sin(position.y * 3.0 + uTime * 2.0) * 0.1 * (1.0 - uProgress);
          pos += normal * wave;
          
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        varying vec3 vPosition;
        uniform float uTime;
        uniform float uProgress;
        
        void main() {
          vec3 color1 = vec3(0.4, 0.6, 1.0); // Blue
          vec3 color2 = vec3(0.8, 0.3, 1.0); // Purple
          vec3 color3 = vec3(0.2, 0.9, 0.9); // Cyan
          
          float fresnel = pow(1.0 - abs(dot(vNormal, vec3(0.0, 0.0, 1.0))), 2.0);
          
          float pattern = sin(vPosition.x * 10.0 + uTime) * 
                         sin(vPosition.y * 10.0 + uTime) * 
                         sin(vPosition.z * 10.0 + uTime);
          
          vec3 color = mix(color1, color2, fresnel);
          color = mix(color, color3, pattern * 0.3);
          
          float alpha = (fresnel * 0.8 + 0.2) * (1.0 - uProgress * 0.5);
          
          gl_FragColor = vec4(color, alpha);
        }
      `,
    });

    const crystal = new THREE.Mesh(geometry, material);
    scene.add(crystal);

    // Wireframe overlay
    const wireframeGeometry = new THREE.OctahedronGeometry(1.52, 0);
    const wireframeMaterial = new THREE.MeshBasicMaterial({
      color: 0x60a5fa,
      wireframe: true,
      transparent: true,
      opacity: 0.3,
    });
    const wireframe = new THREE.Mesh(wireframeGeometry, wireframeMaterial);
    scene.add(wireframe);

    // Particles
    const particlesCount = 1000;
    const positions = new Float32Array(particlesCount * 3);
    const colors = new Float32Array(particlesCount * 3);

    for (let i = 0; i < particlesCount; i++) {
      const i3 = i * 3;
      const radius = 5 + Math.random() * 5;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;

      positions[i3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i3 + 2] = radius * Math.cos(phi);

      colors[i3] = 0.5 + Math.random() * 0.5;
      colors[i3 + 1] = 0.6 + Math.random() * 0.4;
      colors[i3 + 2] = 1.0;
    }

    const particlesGeometry = new THREE.BufferGeometry();
    particlesGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particlesGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const particlesMaterial = new THREE.PointsMaterial({
      size: 0.05,
      vertexColors: true,
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending,
    });

    const particles = new THREE.Points(particlesGeometry, particlesMaterial);
    scene.add(particles);

    camera.position.z = 5;

    // Animation
    let startTime = Date.now();
    const duration = 3000; // 3 seconds loading

    const animate = () => {
      const currentTime = Date.now();
      const elapsed = currentTime - startTime;
      const time = elapsed * 0.001;

      // Update progress
      const prog = Math.min(elapsed / duration, 1);
      setProgress(Math.round(prog * 100));
      material.uniforms.uProgress.value = prog;

      if (prog >= 1 && phase === "loading") {
        setPhase("ready");
      }

      // Rotate crystal
      crystal.rotation.x = time * 0.3;
      crystal.rotation.y = time * 0.5;
      wireframe.rotation.x = time * 0.3;
      wireframe.rotation.y = time * 0.5;

      // Rotate particles
      particles.rotation.y = time * 0.1;

      // Update time uniform
      material.uniforms.uTime.value = time;

      renderer.render(scene, camera);
      requestAnimationFrame(animate);
    };

    animate();

    // Handle resize
    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      geometry.dispose();
      material.dispose();
      wireframeGeometry.dispose();
      wireframeMaterial.dispose();
      particlesGeometry.dispose();
      particlesMaterial.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [onEnter, phase]);

  const handleClick = () => {
    if (phase === "ready") {
      onEnter();
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        background: "linear-gradient(135deg, #0a0a1a 0%, #1a1a2e 50%, #16213e 100%)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        cursor: phase === "ready" ? "pointer" : "default",
      }}
      onClick={handleClick}
    >
      {/* 3D Canvas Container */}
      <div ref={mountRef} style={{ position: "absolute", inset: 0 }} />

      {/* Content Overlay */}
      <div
        style={{
          position: "relative",
          zIndex: 1,
          textAlign: "center",
          pointerEvents: "none",
        }}
      >
        {/* Loading Text */}
        <div
          style={{
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: "clamp(0.9rem, 2vw, 1.1rem)",
            color: "rgba(96, 165, 250, 0.9)",
            letterSpacing: "0.3em",
            textTransform: "uppercase",
            marginBottom: "2rem",
            opacity: phase === "loading" ? 1 : 0,
            transition: "opacity 0.5s",
          }}
        >
          Initializing Portfolio...
        </div>

        {/* Progress Bar */}
        <div
          style={{
            width: "clamp(200px, 40vw, 400px)",
            height: "3px",
            background: "rgba(96, 165, 250, 0.1)",
            borderRadius: "10px",
            overflow: "hidden",
            marginBottom: "1rem",
            opacity: phase === "loading" ? 1 : 0,
            transition: "opacity 0.5s",
          }}
        >
          <div
            style={{
              height: "100%",
              background: "linear-gradient(90deg, #60a5fa, #a78bfa)",
              borderRadius: "10px",
              width: `${progress}%`,
              transition: "width 0.1s linear",
              boxShadow: "0 0 20px rgba(96, 165, 250, 0.6)",
            }}
          />
        </div>

        {/* Progress Percentage */}
        <div
          style={{
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: "clamp(0.8rem, 1.5vw, 1rem)",
            color: "rgba(167, 139, 250, 0.8)",
            opacity: phase === "loading" ? 1 : 0,
            transition: "opacity 0.5s",
          }}
        >
          {progress}%
        </div>

        {/* Ready Message */}
        {phase === "ready" && (
          <div
            style={{
              animation: "fadeInScale 0.6s ease-out",
              marginTop: "2rem",
            }}
          >
            <div
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: "clamp(1.2rem, 3vw, 1.8rem)",
                fontWeight: 700,
                background: "linear-gradient(135deg, #60a5fa, #a78bfa, #34d399)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
                marginBottom: "1rem",
                animation: "pulse 2s ease-in-out infinite",
              }}
            >
              Click to Enter
            </div>
            <div
              style={{
                fontSize: "clamp(0.8rem, 1.5vw, 1rem)",
                color: "rgba(200, 200, 255, 0.6)",
              }}
            >
              Press Space or Click Anywhere
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes fadeInScale {
          from {
            opacity: 0;
            transform: scale(0.8);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.6;
          }
        }
      `}</style>
    </div>
  );
}
