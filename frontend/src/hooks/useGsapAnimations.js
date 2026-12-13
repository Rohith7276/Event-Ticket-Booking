import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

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
 * Uses a stationary slot element as ScrollTrigger trigger while animating the inner card.
 * Reverses cleanly when cards scroll off the viewport in either direction.
 */
export function useScrollReveal(
  scopeRef,
  slotSelector,
  cardSelector,
  triggerKey
) {
  useEffect(() => {
    if (!scopeRef.current || prefersReducedMotion()) {
      return;
    }

    let rafId;
    const ctx = gsap.context(() => {
      const slots = gsap.utils.toArray(
        scopeRef.current.querySelectorAll(slotSelector)
      );
      if (slots.length === 0) {
        return;
      }

      slots.forEach((slot, index) => {
        const card = cardSelector ? slot.querySelector(cardSelector) : slot;
        if (!card) {
          return;
        }

        gsap.fromTo(
          card,
          { y: 32, opacity: 0, scale: 0.96 },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.45,
            delay: (index % 3) * 0.05,
            ease: "power2.out",
            scrollTrigger: {
              trigger: slot,
              start: "top 88%",
              end: "bottom 12%",
              toggleActions: "play reverse play reverse",
              invalidateOnRefresh: true,
            },
          }
        );
      });

      rafId = requestAnimationFrame(() => {
        ScrollTrigger.refresh();
      });
    }, scopeRef);

    return () => {
      if (rafId !== undefined) {
        cancelAnimationFrame(rafId);
      }
      ctx.revert();
    };
  }, [scopeRef, slotSelector, cardSelector, triggerKey]);
}

/**
 * Smooth opacity entrance for route containers and modals without shifting scroll geometry.
 */
export function usePanelEntrance(scopeRef, triggerKey) {
  useEffect(() => {
    if (!scopeRef.current || !triggerKey || prefersReducedMotion()) {
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        scopeRef.current,
        { opacity: 0 },
        {
          opacity: 1,
          duration: 0.25,
          ease: "power2.out",
        }
      );
    }, scopeRef);

    return () => ctx.revert();
  }, [scopeRef, triggerKey]);
}
