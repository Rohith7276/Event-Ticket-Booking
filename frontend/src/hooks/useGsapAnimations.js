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

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function computeArrangeFromVars(slot, scopeEl, index, vh) {
  const scopeRect = scopeEl.getBoundingClientRect();
  const rect = slot.getBoundingClientRect();
  const inInitialView =
    rect.height === 0 ? true : rect.top < vh * 0.75 && rect.bottom > vh * 0.1;

  if (scopeRect.width > 0 && rect.width > 0) {
    const scopeCenterX = scopeRect.left + scopeRect.width / 2;
    const cardCenterX = rect.left + rect.width / 2;
    const xRatio = inInitialView ? 0.45 : 0.28;
    const x = clamp((scopeCenterX - cardCenterX) * xRatio, -180, 180);
    const y = inInitialView
      ? clamp((scopeRect.top - rect.top) * 0.35 - 24, -140, -24)
      : 48;
    const rotation = clamp(-x * 0.03, -5, 5);
    return {
      inInitialView,
      fromVars: {
        x,
        y,
        scale: inInitialView ? 0.86 : 0.92,
        rotation,
        opacity: 0,
      },
    };
  }

  const colOffset = 1 - (index % 3);
  const x = colOffset * 42;
  const y = inInitialView ? -28 : 48;
  const rotation = -colOffset * 3;
  return {
    inInitialView,
    fromVars: {
      x,
      y,
      scale: inInitialView ? 0.86 : 0.92,
      rotation,
      opacity: 0,
    },
  };
}

/**
 * Arranges fetched cards from a gathered origin into their final grid spots,
 * triggering below-fold cards at 3/4 viewport height and reversing when scrolled off.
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

      const vh = window.innerHeight || 768;
      const items = [];
      for (let index = 0; index < slots.length; index += 1) {
        const slot = slots[index];
        const card = cardSelector ? slot.querySelector(cardSelector) : slot;
        if (!card) continue;

        const { fromVars } = computeArrangeFromVars(
          slot,
          scopeRef.current,
          index,
          vh
        );

        const tween = gsap
          .fromTo(card, fromVars, {
            x: 0,
            y: 0,
            scale: 1,
            rotation: 0,
            opacity: 1,
            duration: 0.62,
            ease: "power3.out",
            paused: true,
          })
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
        const currentVh = window.innerHeight || 768;
        let inViewIndex = 0;

        for (const { slot, tween, trigger } of items) {
          const rect = slot.getBoundingClientRect();
          const inInitialView =
            rect.height === 0
              ? true
              : rect.top < currentVh * 0.75 && rect.bottom > currentVh * 0.1;

          if (inInitialView) {
            const staggerDelay = (inViewIndex % 6) * 0.06;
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
