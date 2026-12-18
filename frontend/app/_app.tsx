"use client";
import React, { useEffect } from "react";
import gsap from "gsap";
import { ScrollSmoother } from "gsap/ScrollSmoother";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { HeroUIProvider } from "@heroui/react";

gsap.registerPlugin(ScrollSmoother, ScrollTrigger);
const App = ({ children }: { children: React.ReactNode }) => {
  useEffect(() => {
    const SMOOTHER = ScrollSmoother.create({
      wrapper: "#smooth-wrapper",
      content: "#smooth-content",
      smooth: 1.5,
      smoothTouch: 0.1,
      effects: true,
    });
  }, []);
  return (
    <div>
      <HeroUIProvider>
        <div id="smooth-wrapper">
          <div id="smooth-content">{children}</div>
        </div>
      </HeroUIProvider>
    </div>
  );
};

export default App;
