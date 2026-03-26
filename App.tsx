/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion, useScroll, useTransform, useSpring, useMotionValue, useVelocity } from "motion/react";
import { 
  Menu, 
  ArrowRight, 
  Brain, 
  BarChart3, 
  Gem, 
  Globe, 
  Languages, 
  Share2, 
  ChevronDown,
} from "lucide-react";
import { useRef, Suspense, useMemo, useEffect } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, MeshDistortMaterial, Sphere, MeshWobbleMaterial, PerspectiveCamera, Environment, Text, MeshTransmissionMaterial } from "@react-three/drei";
import * as THREE from "three";

const Scene3D = () => {
  const { scrollYProgress } = useScroll();
  
  // Smooth out the scroll progress for a "momentum" feel
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 50,
    damping: 20,
    restDelta: 0.001
  });
  
  // Transform values for the 3D object based on smooth scroll
  const rotationY = useTransform(smoothProgress, [0, 1], [0, Math.PI * 8]);
  const scale = useTransform(smoothProgress, [0, 0.5, 1], [1, 2.5, 0.3]);
  const positionX = useTransform(smoothProgress, [0, 0.2, 0.4, 0.6, 0.8, 1], [0, 4, -4, 4, -4, 0]);
  const cameraZ = useTransform(smoothProgress, [0, 0.5, 1], [6, 1.5, 10]);
  const cameraY = useTransform(smoothProgress, [0, 0.5, 1], [0, 3, -3]);
  
  const gridOpacity = useTransform(smoothProgress, [0, 0.5, 1], [0.02, 0.15, 0.02]);
  
  // Section-specific opacities
  const heroObjectOpacity = useTransform(smoothProgress, [0, 0.1], [1, 0]);
  const philosophyObjectOpacity = useTransform(smoothProgress, [0.35, 0.45, 0.85, 0.95], [0, 1, 1, 0]);
  const contactObjectOpacity = useTransform(smoothProgress, [0.8, 0.9], [0, 1]);
  
  return (
    <div className="fixed inset-0 z-0 pointer-events-none">
      <Canvas>
        <PerspectiveCamera makeDefault position={[0, 0, 5]} />
        <SceneController z={cameraZ} y={cameraY} />
        
        {/* Dynamic Lighting - The 4th Dimension (Time) */}
        <DynamicLights progress={smoothProgress} />
        
        <Suspense fallback={null}>
          <Environment preset="night" />
          
          {/* Main Hero Object */}
          <MovingObject 
            rotationY={rotationY} 
            scale={scale} 
            positionX={positionX} 
            opacity={heroObjectOpacity} 
          />
          
          {/* Philosophy Monolith */}
          <PhilosophyObject opacity={philosophyObjectOpacity} />
          
          {/* Contact Object */}
          <ContactObject opacity={contactObjectOpacity} />
          
          {/* Background Grid */}
          <Grid opacity={gridOpacity} />
          
          {/* Floating Realistic Fragments */}
          <FloatingFragments progress={smoothProgress} />
          
          {/* Background particles */}
          <Particles count={400} />
        </Suspense>
      </Canvas>
    </div>
  );
};

const FloatingFragments = ({ progress }: { progress: any }) => {
  const fragments = useMemo(() => {
    return [...Array(15)].map((_, i) => ({
      position: [
        (Math.random() - 0.5) * 20,
        (Math.random() - 0.5) * 20,
        (Math.random() - 0.5) * 10 - 5
      ] as [number, number, number],
      rotation: [Math.random() * Math.PI, Math.random() * Math.PI, 0] as [number, number, number],
      scale: Math.random() * 0.5 + 0.2,
      speed: Math.random() * 0.5 + 0.2,
    }));
  }, []);

  return (
    <group>
      {fragments.map((frag, i) => (
        <Fragment key={i} {...frag} progress={progress} />
      ))}
    </group>
  );
};

const Fragment = ({ position, rotation, scale, speed, progress }: any) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const opacity = useTransform(progress, [0, 0.5, 1], [0.1, 0.4, 0.1]);

  useFrame((state) => {
    if (meshRef.current) {
      const time = state.clock.getElapsedTime();
      meshRef.current.rotation.x += 0.01 * speed;
      meshRef.current.rotation.y += 0.01 * speed;
      meshRef.current.position.y += Math.sin(time * speed) * 0.002;
      
      // @ts-ignore
      meshRef.current.material.opacity = opacity.get();
    }
  });

  return (
    <mesh ref={meshRef} position={position} rotation={rotation} scale={scale}>
      <icosahedronGeometry args={[1, 0]} />
      <MeshTransmissionMaterial 
        backside 
        samples={4} 
        thickness={1} 
        chromaticAberration={0.02} 
        anisotropy={0.1} 
        distortion={0.1} 
        distortionScale={0.1} 
        temporalDistortion={0.1} 
        transparent
        opacity={0.2}
      />
    </mesh>
  );
};

const DynamicLights = ({ progress }: { progress: any }) => {
  const lightRef = useRef<THREE.PointLight>(null);
  
  useFrame((state) => {
    if (lightRef.current) {
      const time = state.clock.getElapsedTime();
      const p = progress.get();
      // Light moves and changes color based on time and scroll
      lightRef.current.position.x = Math.sin(time * 0.5) * 10;
      lightRef.current.position.y = Math.cos(time * 0.3) * 10;
      lightRef.current.intensity = 1 + Math.sin(time) * 0.5 + p * 2;
    }
  });

  return (
    <>
      <ambientLight intensity={0.1} />
      <pointLight ref={lightRef} position={[10, 10, 10]} color="#ffffff" />
      <pointLight position={[-10, -10, -10]} intensity={0.5} color="#474747" />
      <spotLight position={[0, 20, 0]} angle={0.3} penumbra={1} intensity={2} castShadow />
    </>
  );
};

const SceneController = ({ z, y }: { z: any, y: any }) => {
  useFrame((state) => {
    state.camera.position.z = THREE.MathUtils.lerp(state.camera.position.z, z.get(), 0.05);
    state.camera.position.y = THREE.MathUtils.lerp(state.camera.position.y, y.get(), 0.05);
    state.camera.lookAt(0, 0, 0);
  });
  return null;
};

const PhilosophyObject = ({ opacity }: { opacity: any }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<any>(null);
  
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.y = state.clock.getElapsedTime() * 0.5;
      meshRef.current.position.y = Math.sin(state.clock.getElapsedTime()) * 0.2;
    }
    if (materialRef.current) {
      materialRef.current.opacity = opacity.get();
    }
  });

  return (
    <mesh ref={meshRef} position={[0, 0, -2]}>
      <boxGeometry args={[2, 4, 0.5]} />
      <MeshTransmissionMaterial 
        ref={materialRef}
        backside
        samples={8}
        thickness={2}
        chromaticAberration={0.05}
        anisotropy={0.3}
        distortion={0.2}
        distortionScale={0.5}
        temporalDistortion={0.1}
        color="#ffffff"
        transparent
        opacity={0}
      />
    </mesh>
  );
};

const ContactObject = ({ opacity }: { opacity: any }) => {
  const groupRef = useRef<THREE.Group>(null);
  const materialRef = useRef<THREE.MeshPhysicalMaterial>(null);

  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = state.clock.getElapsedTime() * 0.3;
      groupRef.current.rotation.z = Math.sin(state.clock.getElapsedTime() * 0.5) * 0.2;
    }
    if (materialRef.current) {
      materialRef.current.opacity = opacity.get();
    }
  });

  return (
    <group ref={groupRef} position={[3, 0, -2]} scale={1.5}>
      <mesh>
        <sphereGeometry args={[1, 64, 64]} />
        <meshPhysicalMaterial 
          ref={materialRef}
          color="#ffffff"
          metalness={1}
          roughness={0.1}
          clearcoat={1}
          clearcoatRoughness={0.1}
          transparent
          opacity={0}
        />
      </mesh>
      {[...Array(3)].map((_, i) => (
        <mesh key={i} rotation={[Math.PI / 2, 0, i * Math.PI / 3]}>
          <torusGeometry args={[1.5, 0.02, 16, 100]} />
          <meshPhysicalMaterial 
            color="#ffffff"
            metalness={1}
            roughness={0.1}
            transparent
            opacity={0.2}
          />
        </mesh>
      ))}
    </group>
  );
};

const Grid = ({ opacity }: { opacity: any }) => {
  const gridRef = useRef<THREE.GridHelper>(null);
  
  useFrame((state) => {
    if (gridRef.current) {
      gridRef.current.position.z = (state.clock.getElapsedTime() * 0.5) % 2;
      gridRef.current.material.opacity = opacity.get();
    }
  });

  return (
    <gridHelper 
      ref={gridRef} 
      args={[20, 20, "#ffffff", "#ffffff"]} 
      rotation={[Math.PI / 2, 0, 0]} 
      position={[0, 0, -5]}
    >
      <meshBasicMaterial transparent opacity={0.1} />
    </gridHelper>
  );
};

const MovingObject = ({ rotationY, scale, positionX, opacity }: any) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const detailMeshRef = useRef<THREE.Mesh>(null);
  const groupRef = useRef<THREE.Group>(null);
  const coreMaterialRef = useRef<any>(null);
  const distortMaterialRef = useRef<any>(null);
  const detailMaterialRef = useRef<any>(null);

  useFrame((state) => {
    const currentOpacity = opacity.get();
    const time = state.clock.getElapsedTime();

    if (meshRef.current) {
      meshRef.current.rotation.y = rotationY.get();
      meshRef.current.scale.setScalar(scale.get());
      meshRef.current.position.x = positionX.get();
      meshRef.current.rotation.x = time * 0.2;
    }

    if (detailMeshRef.current) {
      detailMeshRef.current.rotation.y = rotationY.get() * -1.2;
      detailMeshRef.current.scale.setScalar(scale.get() * 1.1);
      detailMeshRef.current.position.x = positionX.get();
      detailMeshRef.current.rotation.z = time * 0.3;
    }
    
    if (distortMaterialRef.current) {
      distortMaterialRef.current.opacity = 0.3 * currentOpacity;
    }

    if (detailMaterialRef.current) {
      detailMaterialRef.current.opacity = 0.1 * currentOpacity;
    }
    
    if (coreMaterialRef.current) {
      coreMaterialRef.current.opacity = currentOpacity;
    }
    
    // Mouse follow effect with "4D" warping
    if (groupRef.current) {
      const targetX = (state.mouse.x * 3);
      const targetY = (state.mouse.y * 3);
      groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, targetX, 0.05);
      groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, targetY, 0.05);
      groupRef.current.rotation.z = THREE.MathUtils.lerp(groupRef.current.rotation.z, state.mouse.x * 0.5, 0.05);
    }
  });

  return (
    <group ref={groupRef}>
      <Float speed={3} rotationIntensity={2} floatIntensity={2}>
        <mesh ref={meshRef}>
          <octahedronGeometry args={[1, 0]} />
          <MeshDistortMaterial 
            ref={distortMaterialRef}
            color="#ffffff" 
            speed={4} 
            distort={0.6} 
            radius={1} 
            wireframe
            opacity={0.3}
            transparent
          />
        </mesh>

        {/* High-detail secondary layer */}
        <mesh ref={detailMeshRef}>
          <icosahedronGeometry args={[1, 1]} />
          <MeshWobbleMaterial 
            ref={detailMaterialRef}
            color="#ffffff"
            speed={2}
            factor={0.4}
            wireframe
            transparent
            opacity={0.1}
          />
        </mesh>
        
        {/* Inner core */}
        <mesh scale={0.4}>
          <sphereGeometry args={[1, 32, 32]} />
          <MeshTransmissionMaterial 
            ref={coreMaterialRef}
            backside
            samples={16}
            thickness={5}
            chromaticAberration={0.1}
            anisotropy={1}
            distortion={0.5}
            distortionScale={1}
            temporalDistortion={0.2}
            color="#ffffff"
            transparent
          />
        </mesh>

        {/* Orbiting rings */}
        {[...Array(4)].map((_, i) => (
          <mesh key={i} rotation={[Math.random() * Math.PI, Math.random() * Math.PI, 0]}>
            <torusGeometry args={[1.5 + i * 0.3, 0.005, 16, 100]} />
            <meshStandardMaterial color="#ffffff" transparent opacity={0.05} />
          </mesh>
        ))}
      </Float>
    </group>
  );
};

const Particles = ({ count }: { count: number }) => {
  const points = useMemo(() => {
    const p = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      p[i * 3] = (Math.random() - 0.5) * 15;
      p[i * 3 + 1] = (Math.random() - 0.5) * 15;
      p[i * 3 + 2] = (Math.random() - 0.5) * 15;
    }
    return p;
  }, [count]);

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={points}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial size={0.05} color="#ffffff" transparent opacity={0.2} sizeAttenuation />
    </points>
  );
};

const Navbar = () => {
  return (
    <motion.nav 
      initial={{ y: -100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
      className="fixed top-0 w-full z-50 flex justify-between items-center px-8 py-6 bg-transparent backdrop-blur-md"
    >
      <div className="text-lg font-bold tracking-[0.2em] uppercase text-white font-sans">
        ROLAIRE DIGITAL
      </div>
      <div className="hidden md:flex items-center gap-12">
        {["Home", "Services", "Philosophy", "Contact"].map((item) => (
          <a 
            key={item}
            href={`#${item.toLowerCase()}`}
            className="font-sans font-light text-[0.75rem] tracking-[0.1rem] uppercase text-white/70 hover:text-white transition-colors"
          >
            {item}
          </a>
        ))}
      </div>
      <button className="text-white hover:scale-110 transition-transform cursor-pointer">
        <Menu size={24} strokeWidth={1.5} />
      </button>
    </motion.nav>
  );
};

const Hero = () => {
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 50, damping: 20 });
  
  const y = useTransform(smoothProgress, [0, 1], [0, 500]);
  const opacity = useTransform(smoothProgress, [0, 0.15], [1, 0]);
  const scale = useTransform(smoothProgress, [0, 0.15], [1, 1.2]);
  const skewX = useTransform(smoothProgress, [0, 0.15], [0, 10]);

  return (
    <section className="relative h-screen w-full flex flex-col justify-center items-center px-6 md:px-24 overflow-hidden">
      <motion.div 
        style={{ opacity, y, scale, skewX }}
        className="relative z-20 text-center max-w-5xl"
      >
        <motion.span 
          initial={{ opacity: 0, y: 20, letterSpacing: "1rem" }}
          animate={{ opacity: 1, y: 0, letterSpacing: "0.3rem" }}
          transition={{ delay: 0.5, duration: 1.5, ease: [0.22, 1, 0.36, 1] }}
          className="font-sans text-[0.75rem] uppercase text-white/60 mb-8 block"
        >
          EST. 2024 — TOKYO // NYC
        </motion.span>
        <motion.h1 
          initial={{ opacity: 0, scale: 0.8, filter: "blur(20px)" }}
          animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
          transition={{ delay: 0.7, duration: 1.2, ease: "easeOut" }}
          className="font-sans text-5xl md:text-8xl font-bold tracking-tighter text-white leading-[0.9] mb-8"
        >
          We Don’t Market. <br />
          <span className="font-light italic text-[#c6c6c6] text-glow">We Engineer Growth.</span>
        </motion.h1>
        <motion.p 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1, duration: 1 }}
          className="font-body text-lg md:text-xl text-[#c6c6c6] max-w-2xl mx-auto mb-12 font-light leading-relaxed"
        >
          ROLAIRE DIGITAL is an AI-driven digital marketing agency building the future of brand architecture through data-driven precision.
        </motion.p>
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.2, duration: 0.8 }}
          className="flex flex-col md:flex-row gap-6 justify-center"
        >
          <button className="bg-white text-black px-10 py-4 font-sans text-[0.75rem] uppercase tracking-[0.2rem] transition-all hover:bg-transparent hover:text-white border border-white hover:shadow-[0_0_30px_rgba(255,255,255,0.5)] cursor-pointer group overflow-hidden relative">
            <span className="relative z-10">Explore Our Tech</span>
            <div className="absolute inset-0 bg-white translate-y-full group-hover:translate-y-0 transition-transform duration-500" />
          </button>
          <button className="border border-white/20 text-white px-10 py-4 font-sans text-[0.75rem] uppercase tracking-[0.2rem] hover:bg-white/5 transition-all cursor-pointer">
            Philosophy
          </button>
        </motion.div>
      </motion.div>
      
      <motion.div 
        animate={{ y: [0, 15, 0], opacity: [0.2, 0.5, 0.2] }}
        transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
        className="absolute bottom-12 left-1/2 -translate-x-1/2"
      >
        <ChevronDown className="text-white/40" size={32} strokeWidth={1} />
      </motion.div>
    </section>
  );
};

const GlitchText = ({ text, className }: { text: string, className?: string }) => {
  return (
    <div className={`relative group inline-block ${className}`}>
      <span className="relative z-10">{text}</span>
      <span className="absolute top-0 left-0 -z-10 text-red-500 opacity-0 group-hover:opacity-70 group-hover:translate-x-1 group-hover:-translate-y-1 transition-all duration-75 animate-pulse">
        {text}
      </span>
      <span className="absolute top-0 left-0 -z-10 text-cyan-500 opacity-0 group-hover:opacity-70 group-hover:-translate-x-1 group-hover:translate-y-1 transition-all duration-75 animate-pulse">
        {text}
      </span>
    </div>
  );
};

const About = () => {
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 50, damping: 20 });
  
  const imageSkew = useTransform(smoothProgress, [0.1, 0.4], [10, -10]);
  const imageScale = useTransform(smoothProgress, [0.1, 0.25, 0.4], [0.8, 1.1, 0.8]);
  const textY = useTransform(smoothProgress, [0.1, 0.4], [100, -100]);

  return (
    <section id="about" className="py-24 md:py-48 px-6 md:px-24 bg-transparent relative overflow-hidden">
      {/* Horizontal Wipe Transition */}
      <motion.div 
        initial={{ x: "-100%" }}
        whileInView={{ x: "100%" }}
        viewport={{ once: true }}
        transition={{ duration: 1.5, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-0 bg-white/5 z-0 pointer-events-none"
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-24 items-center relative z-10">
        <motion.div 
          style={{ y: textY }}
          className="space-y-12 bg-black/40 p-8 backdrop-blur-sm border-l border-white/10"
        >
          <motion.span 
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="font-sans text-[0.75rem] uppercase tracking-[0.2rem] text-white/40"
          >
            01 — INTENT
          </motion.span>
          <motion.h2 
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="font-sans text-3xl md:text-5xl font-bold leading-tight text-white max-w-lg"
          >
            Transforming ideas into <GlitchText text="measurable success." className="text-[#c6c6c6] font-light" />
          </motion.h2>
          <motion.p 
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.3, duration: 0.8 }}
            className="font-body text-lg text-[#c6c6c6] leading-loose max-w-md"
          >
            At ROLAIRE DIGITAL, we reject the noise. We use AI, performance data, and radical creativity to engineer digital ecosystems that deliver absolute results.
          </motion.p>
          
          {/* Holographic Stats */}
          <div className="grid grid-cols-2 gap-8 pt-8 border-t border-white/5">
            <div className="group">
              <div className="font-mono text-[0.6rem] text-white/30 uppercase mb-2">Efficiency_Index</div>
              <div className="font-sans text-3xl font-bold text-white group-hover:text-glow transition-all">98.2%</div>
            </div>
            <div className="group">
              <div className="font-mono text-[0.6rem] text-white/30 uppercase mb-2">Neural_Load</div>
              <div className="font-sans text-3xl font-bold text-white group-hover:text-glow transition-all">0.04ms</div>
            </div>
          </div>

          <motion.a 
            href="#"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="inline-flex items-center gap-4 text-white font-sans text-[0.75rem] uppercase tracking-[0.15rem] group"
          >
            Our DNA <ArrowRight className="group-hover:translate-x-2 transition-transform" size={16} />
          </motion.a>
        </motion.div>
        
        <motion.div 
          style={{ skewY: imageSkew, scale: imageScale }}
          className="relative group perspective-container"
        >
          <div className="absolute inset-0 border border-white/5 -m-4 z-0 group-hover:m-0 transition-all duration-700" />
          <div className="relative aspect-[4/5] overflow-hidden">
            <img 
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuBcAB5A8AKBM4eWuvBAw8Mwo_HOX5GvXGY6eWzvGRbpE5pDTY_7E3v6FnNL86hWc559UeLk-PoJfHkeeL1l6wbs2Vk7u5xXKHqRAaweEfWkwqmGQIrKVJeVUBXpQj25OjPHRXgPko5Ufhem5gvgn0p6JzXhMjxUWVLB99h5HYAlJj_V3ergb1z4Yk3NmIECxIeOnmpitc9JB1ZdhvvylMe3Jc64j8BgdFloJecifJB-vgbB3wv27OpO5nv6pWsy1ZYndB4fLb6iganD"
              alt="High-tech circuit"
              className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110 grayscale brightness-50 group-hover:grayscale-0 group-hover:brightness-100"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
            
            {/* Scanline effect */}
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white/5 to-transparent h-20 w-full -translate-y-full animate-[scan_4s_linear_infinite] pointer-events-none" />
            
            <div className="absolute bottom-8 left-8">
              <span className="font-sans font-bold text-2xl text-white">PRECISION ARCHITECTURE</span>
            </div>
          </div>
          
          {/* Floating Micro-label */}
          <motion.div 
            animate={{ y: [0, -10, 0], x: [0, 5, 0] }}
            transition={{ repeat: Infinity, duration: 5, ease: "easeInOut" }}
            className="absolute -top-6 -right-6 bg-white text-black p-4 font-mono text-[0.5rem] uppercase tracking-tighter leading-none hidden md:block z-20"
          >
            SYS_LOG: 0x8F2 <br />
            AUTH: VERIFIED
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
};

const ServiceCard = ({ icon: Icon, title, description, index }: any) => {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 50, rotateX: -30, rotateY: 10 }}
      whileInView={{ opacity: 1, y: 0, rotateX: 0, rotateY: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.1, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -10, rotateY: 5, scale: 1.02, z: 50 }}
      className="bg-surface-container-low/40 backdrop-blur-md p-12 border border-outline-variant/10 group hover:bg-surface-container transition-all duration-500 relative overflow-hidden perspective-container"
    >
      {/* Holographic background glow */}
      <div className="absolute -inset-24 bg-white/5 blur-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />
      
      <Icon className="text-4xl mb-8 text-white/40 group-hover:text-white group-hover:text-glow transition-all duration-500 relative z-10" size={48} strokeWidth={1} />
      <h3 className="font-sans text-2xl font-bold mb-4 text-white relative z-10">{title}</h3>
      <p className="font-body text-[#c6c6c6] text-sm leading-relaxed mb-8 relative z-10">{description}</p>
      <div className="h-[1px] w-0 group-hover:w-full bg-white transition-all duration-700 relative z-10" />
      
      {/* Micro-label */}
      <div className="absolute top-4 right-4 font-mono text-[0.5rem] text-white/10 group-hover:text-white/40 transition-colors">
        MOD_0{index + 1}
      </div>
    </motion.div>
  );
};

const Capabilities = () => {
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 50, damping: 20 });
  
  // Reverse wipe transition
  const wipeX = useTransform(smoothProgress, [0.4, 0.6], ["100%", "-100%"]);

  const services = [
    {
      icon: Brain,
      title: "AI Marketing",
      description: "Next-gen predictive modeling to find your customers before they search for you."
    },
    {
      icon: BarChart3,
      title: "Performance",
      description: "Data-backed scaling strategies that prioritize ROI over vanity metrics."
    },
    {
      icon: Gem,
      title: "Branding",
      description: "Crafting iconic identities that resonate with digital-first audiences."
    }
  ];

  return (
    <section id="services" className="py-24 md:py-48 px-6 md:px-24 bg-transparent relative overflow-hidden">
      {/* Reverse Wipe Overlay */}
      <motion.div 
        style={{ x: wipeX }}
        className="absolute inset-0 bg-white/5 z-0 pointer-events-none origin-left"
      />

      <div className="flex flex-col md:flex-row justify-between items-baseline mb-24 gap-8 relative z-10">
        <motion.h2 
          initial={{ opacity: 0, x: 100 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 1 }}
          className="font-sans text-5xl md:text-7xl font-bold tracking-tighter text-white"
        >
          OUR <span className="font-light italic text-[#c6c6c6]">ENGINEERING</span>
        </motion.h2>
        <motion.p 
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="font-body text-[#c6c6c6] uppercase text-[0.75rem] tracking-[0.2rem]"
        >
          02 — CAPABILITIES
        </motion.p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-1 relative z-10">
        {services.map((service, i) => (
          <ServiceCard key={i} {...service} index={i} />
        ))}
      </div>
    </section>
  );
};

const Philosophy = () => {
  return (
    <section 
      id="philosophy" 
      className="py-64 px-6 md:px-24 bg-transparent text-center relative overflow-hidden perspective-container"
    >
      <div className="absolute top-0 left-0 w-full monolith-line" />
      
      <div className="relative z-10">
        <motion.h2 
          initial={{ opacity: 0, scale: 0.8 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1 }}
          className="font-sans text-5xl md:text-9xl font-extrabold tracking-tighter leading-none mb-12 flex flex-col items-center text-white"
        >
          <span>DATA MEETS</span>
          <span className="font-light italic text-[#c6c6c6]/40">CREATIVITY.</span>
        </motion.h2>
        <motion.p 
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.5, duration: 1 }}
          className="font-body text-lg md:text-xl text-[#c6c6c6] max-w-xl mx-auto font-light leading-relaxed"
        >
          The intersection where logic becomes art. We build systems that are as beautiful as they are functional.
        </motion.p>
      </div>
      
      <div className="absolute bottom-0 left-0 w-full monolith-line" />
    </section>
  );
};

const Contact = () => {
  return (
    <section id="contact" className="py-24 md:py-48 px-6 md:px-24 bg-transparent flex flex-col lg:flex-row gap-24 relative overflow-hidden">
      <div className="lg:w-1/2">
        <motion.span 
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          className="font-sans text-[0.7rem] uppercase tracking-[0.2rem] text-white/40 mb-8 block"
        >
          03 — CONNECT
        </motion.span>
        <motion.h2 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          className="font-sans text-5xl md:text-7xl font-bold tracking-tighter mb-12 text-white"
        >
          Let’s build <br /> something <br /> <span className="font-light text-[#c6c6c6] italic">powerful.</span>
        </motion.h2>
        <motion.p 
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          className="font-body text-[#c6c6c6] text-lg max-w-sm mb-12"
        >
          Ready to engineer your brand's next leap? Reach out for a consultation.
        </motion.p>
        <div className="space-y-4">
          <p className="font-sans uppercase tracking-widest text-sm text-white">Tokyo Office</p>
          <p className="font-body text-[#c6c6c6]">Minato City, Akasaka, 9 Chome−7−1</p>
        </div>
      </div>
      
      <motion.div 
        initial={{ opacity: 0, x: 50 }}
        whileInView={{ opacity: 1, x: 0 }}
        className="lg:w-1/2"
      >
        <form className="space-y-12 bg-surface-container-low/30 p-8 md:p-12 border border-white/5 backdrop-blur-sm">
          <div className="relative">
            <label className="font-sans text-[0.65rem] uppercase tracking-[0.15rem] text-white/60 mb-2 block">Name</label>
            <input 
              className="w-full bg-transparent border-0 border-b border-outline-variant/20 py-4 focus:ring-0 focus:border-white transition-all text-white font-light text-xl outline-none" 
              placeholder="Your Name" 
              type="text" 
            />
          </div>
          <div className="relative">
            <label className="font-sans text-[0.65rem] uppercase tracking-[0.15rem] text-white/60 mb-2 block">Email Address</label>
            <input 
              className="w-full bg-transparent border-0 border-b border-outline-variant/20 py-4 focus:ring-0 focus:border-white transition-all text-white font-light text-xl outline-none" 
              placeholder="email@example.com" 
              type="email" 
            />
          </div>
          <div className="relative">
            <label className="font-sans text-[0.65rem] uppercase tracking-[0.15rem] text-white/60 mb-2 block">Inquiry Type</label>
            <select className="w-full bg-transparent border-0 border-b border-outline-variant/20 py-4 focus:ring-0 focus:border-white transition-all text-[#c6c6c6] font-light text-xl appearance-none outline-none">
              <option className="bg-surface">AI Engineering</option>
              <option className="bg-surface">Performance Marketing</option>
              <option className="bg-surface">Digital Strategy</option>
            </select>
          </div>
          <button className="w-full py-6 bg-white text-black font-sans text-[0.8rem] uppercase tracking-[0.3rem] hover:bg-transparent hover:text-white border border-white transition-all group overflow-hidden relative cursor-pointer">
            <span className="relative z-10">Send Message</span>
            <div className="absolute inset-0 bg-white/10 translate-y-full group-hover:translate-y-0 transition-transform" />
          </button>
        </form>
      </motion.div>
    </section>
  );
};

const Footer = () => {
  return (
    <footer className="bg-black border-t border-white/10 w-full flex flex-col md:flex-row justify-between items-center px-8 md:px-24 py-12">
      <div className="mb-8 md:mb-0">
        <div className="text-white font-bold font-sans tracking-widest text-xl">ROLAIRE DIGITAL</div>
        <p className="font-body text-[0.75rem] uppercase tracking-[0.1rem] text-white/40 mt-4">
          © 2024 ROLAIRE DIGITAL. ALL RIGHTS RESERVED.
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-12">
        {["About", "Services", "Philosophy", "Privacy"].map((item) => (
          <a key={item} className="font-body text-[0.75rem] uppercase tracking-[0.1rem] text-white/40 hover:text-white transition-opacity" href="#">
            {item}
          </a>
        ))}
      </div>
      <div className="mt-12 md:mt-0 flex gap-6">
        <Globe className="text-white/40 hover:text-white transition-colors cursor-pointer" size={20} />
        <Languages className="text-white/40 hover:text-white transition-colors cursor-pointer" size={20} />
        <Share2 className="text-white/40 hover:text-white transition-colors cursor-pointer" size={20} />
      </div>
    </footer>
  );
};

const VideoProgressBar = () => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  });

  return (
    <div className="fixed bottom-0 left-0 right-0 h-1 z-[110] bg-white/10">
      <motion.div 
        className="h-full bg-white origin-left"
        style={{ scaleX }}
      />
    </div>
  );
};

const LiquidCursor = () => {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const springX = useSpring(mouseX, { stiffness: 100, damping: 30 });
  const springY = useSpring(mouseY, { stiffness: 100, damping: 30 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  return (
    <motion.div 
      style={{ x: springX, y: springY, translateX: "-50%", translateY: "-50%" }}
      className="fixed top-0 left-0 w-[400px] h-[400px] bg-white/[0.03] rounded-full blur-[100px] pointer-events-none z-10 mix-blend-screen"
    />
  );
};

export default function App() {
  const { scrollYProgress } = useScroll();
  const scrollVelocity = useVelocity(scrollYProgress);
  const smoothVelocity = useSpring(scrollVelocity, { stiffness: 100, damping: 30 });
  const noiseOpacity = useTransform(smoothVelocity, [-1, 0, 1], [0.1, 0.03, 0.1]);

  return (
    <div className="min-h-screen bg-black overflow-x-hidden relative">
      <LiquidCursor />
      
      {/* Cinematic Overlays */}
      <div className="fixed inset-0 z-[100] pointer-events-none">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(0,0,0,0.4)_100%)]" />
        <motion.div 
          style={{ opacity: noiseOpacity }}
          className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] pointer-events-none brightness-100 contrast-150 mix-blend-overlay" 
        />
      </div>

      <VideoProgressBar />
      <Scene3D />
      <Navbar />
      <main className="relative z-10">
        <Hero />
        <About />
        <Capabilities />
        <Philosophy />
        <Contact />
        <Footer />
      </main>
    </div>
  );
}
