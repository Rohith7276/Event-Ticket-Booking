import { useEffect } from "react";
import gsap from "gsap";

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches)
  );
}

/**
 * Staggers hero entrance elements and floats the showcase ticket stub.
 */
export function useHeroReveal(scopeRef, enabled) {
  useEffect(() => {
    if (!enabled || !scopeRef.current || prefersReducedMotion()) {
      return;
    }

    const ctx = gsap.context(() => {
      const reveals = scopeRef.current.querySelectorAll(".hero-reveal");
      if (reveals.length > 0) {
        gsap.fromTo(
          reveals,
          { y: 20, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.55,
            stagger: 0.08,
            ease: "power3.out",
            clearProps: "transform",
          }
        );
      }

      const floaters = scopeRef.current.querySelectorAll(".hero-ticket-float");
      if (floaters.length > 0) {
        gsap.to(floaters, {
          y: -6,
          duration: 2.4,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      }
    }, scopeRef);

    return () => ctx.revert();
  }, [scopeRef, enabled]);
}

/**
 * Animates a list of cards inside scopeRef whenever triggerKey changes.
 */
export function useStaggerReveal(scopeRef, selector, triggerKey) {
  useEffect(() => {
    if (!scopeRef.current || prefersReducedMotion()) {
      return;
    }

    const ctx = gsap.context(() => {
      const targets = scopeRef.current.querySelectorAll(selector);
      if (targets.length === 0) {
        return;
      }

      gsap.fromTo(
        targets,
        { y: 18, opacity: 0, scale: 0.985 },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          duration: 0.42,
          stagger: 0.06,
          ease: "power2.out",
          clearProps: "transform",
        }
      );
    }, scopeRef);

    return () => ctx.revert();
  }, [scopeRef, selector, triggerKey]);
}

/**
 * Smooth entrance animation for panels and modals.
 */
export function usePanelEntrance(scopeRef, triggerKey) {
  useEffect(() => {
    if (!scopeRef.current || !triggerKey || prefersReducedMotion()) {
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        scopeRef.current,
        { y: 12, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.35,
          ease: "power2.out",
          clearProps: "transform",
        }
      );
    }, scopeRef);

    return () => ctx.revert();
  }, [scopeRef, triggerKey]);
}
