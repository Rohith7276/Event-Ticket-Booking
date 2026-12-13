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
 * Animates initially visible cards immediately on render and triggers remaining cards
 * at 3/4 of the viewport height, reversing cleanly when scrolled out of view.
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
    let resizeObserver;
    const ctx = gsap.context(() => {
      const slots = gsap.utils.toArray(
        scopeRef.current.querySelectorAll(slotSelector)
      );
      if (slots.length === 0) {
        return;
      }

      const items = [];
      for (const slot of slots) {
        const card = cardSelector ? slot.querySelector(cardSelector) : slot;
        if (!card) continue;

        const tween = gsap
          .fromTo(
            card,
            { y: 36, opacity: 0, scale: 0.95 },
            {
              y: 0,
              opacity: 1,
              scale: 1,
              duration: 0.5,
              ease: "power3.out",
              paused: true,
            }
          )
          .progress(0);

        const trigger = ScrollTrigger.create({
          trigger: slot,
          start: "top 75%",
          end: "bottom 10%",
          invalidateOnRefresh: true,
          onEnter: () => tween.delay(0).play(),
          onLeave: () => tween.delay(0).reverse(),
          onEnterBack: () => tween.delay(0).play(),
          onLeaveBack: () => tween.delay(0).reverse(),
        });

        items.push({ slot, tween, trigger });
      }

      rafId = requestAnimationFrame(() => {
        ScrollTrigger.refresh();
        const vh = window.innerHeight || 768;
        let inViewIndex = 0;

        for (const { slot, tween, trigger } of items) {
          const rect = slot.getBoundingClientRect();
          const inInitialView =
            rect.height === 0
              ? true
              : rect.top < vh * 0.75 && rect.bottom > vh * 0.1;

          if (inInitialView) {
            const staggerDelay = (inViewIndex % 6) * 0.07;
            inViewIndex += 1;
            tween.eventCallback("onComplete", () => {
              tween.delay(0);
            });
            tween.delay(staggerDelay).play(0);
          } else if (!trigger.isActive) {
            tween.pause(0);
          }
        }
      });

      if (typeof ResizeObserver === "function") {
        let initialObservation = true;
        resizeObserver = new ResizeObserver(() => {
          if (initialObservation) {
            initialObservation = false;
            return;
          }
          ScrollTrigger.refresh();
        });
        resizeObserver.observe(scopeRef.current);
      }
    }, scopeRef);

    return () => {
      if (rafId !== undefined) {
        cancelAnimationFrame(rafId);
      }
      if (resizeObserver) {
        resizeObserver.disconnect();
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
