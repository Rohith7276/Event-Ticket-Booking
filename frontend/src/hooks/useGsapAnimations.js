import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/**
 * Staggers hero entrance elements and floats the showcase ticket stub.
 */
export function useHeroReveal(scopeRef, enabled, replayKey = "default") {
  useEffect(() => {
    if (!enabled || !scopeRef.current || replayKey === null) {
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
  }, [scopeRef, enabled, replayKey]);
}

/**
 * Smoothly reveals fetched cards upward from below into their grid spots,
 * triggering below-fold cards near the lower viewport (90% height) and gently dimming when scrolled off.
 */
export function useScrollReveal(
  scopeRef,
  slotSelector,
  cardSelector,
  triggerKey
) {
  useEffect(() => {
    if (!scopeRef.current) {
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
            { y: 28, scale: 0.97, opacity: 0 },
            {
              y: 0,
              scale: 1,
              opacity: 1,
              duration: 0.45,
              ease: "power3.out",
              paused: true,
            }
          )
          .progress(0);

        const trigger = ScrollTrigger.create({
          trigger: slot,
          start: "top 90%",
          end: "bottom 10%",
          invalidateOnRefresh: true,
          onEnter: () => tween.delay(0).play(),
          onLeave: () => tween.delay(0).reverse(),
          onEnterBack: () => tween.delay(0).play(),
          onLeaveBack: () => tween.delay(0).reverse(),
        });

        items.push({ slot, tween, trigger });
      }

      const revealBottomVisibleItems = () => {
        const currentVh = window.innerHeight || 768;
        const docHeight = document.documentElement.scrollHeight || 0;
        const atPageBottom = window.scrollY + currentVh >= docHeight - 24;
        if (!atPageBottom) return;

        for (const { slot, tween } of items) {
          const rect = slot.getBoundingClientRect();
          const inViewport = rect.top < currentVh && rect.bottom > 0;
          if (inViewport && tween.paused() && tween.progress() === 0) {
            tween.delay(0).play();
          }
        }
      };

      window.addEventListener("scroll", revealBottomVisibleItems, {
        passive: true,
      });

      rafId = requestAnimationFrame(() => {
        ScrollTrigger.refresh();
        const currentVh = window.innerHeight || 768;
        const docHeight = document.documentElement.scrollHeight || 0;
        const atPageBottom = window.scrollY + currentVh >= docHeight - 24;
        let inViewIndex = 0;

        for (const { slot, tween, trigger } of items) {
          const rect = slot.getBoundingClientRect();
          const inUpperView =
            rect.height === 0
              ? true
              : rect.top < currentVh * 0.9 && rect.bottom > currentVh * 0.1;
          const visibleAtBottom =
            atPageBottom && rect.top < currentVh && rect.bottom > 0;

          if (inUpperView || visibleAtBottom) {
            const staggerDelay = (inViewIndex % 6) * 0.05;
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

      return () => {
        window.removeEventListener("scroll", revealBottomVisibleItems);
      };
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
 * Plays a one-time staggered arrival animation when a list loads or paginates
 * (without ScrollTrigger hide/reverse side effects).
 */
export function useOneTimeListArrival(scopeRef, rowSelector, triggerKey) {
  useEffect(() => {
    if (!scopeRef.current || !triggerKey) {
      return;
    }

    const ctx = gsap.context(() => {
      const rows = scopeRef.current.querySelectorAll(rowSelector);
      if (rows.length > 0) {
        gsap.fromTo(
          rows,
          { y: 14, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.35,
            stagger: 0.045,
            ease: "power2.out",
            clearProps: "transform",
          }
        );
      }
    }, scopeRef);

    return () => ctx.revert();
  }, [scopeRef, rowSelector, triggerKey]);
}

/**
 * Choreographs HomePage entrance timeline, metric counters, interactive pass tilt,
 * and ScrollTrigger staggered reveal for the How It Works strip.
 */
export function useHomeChoreography(
  scopeRef,
  ticketPassRef,
  { upcomingCount, totalOpenSeats, startingPrice, loading, theme = "light" }
) {
  useEffect(() => {
    if (!scopeRef.current || !theme) {
      return;
    }

    const ctx = gsap.context(() => {
      const heroItems = scopeRef.current.querySelectorAll(".home-hero-stagger");
      const heroTl = gsap.timeline();
      if (heroItems.length > 0) {
        heroTl.fromTo(
          heroItems,
          { y: 24, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            stagger: 0.08,
            ease: "power3.out",
            clearProps: "transform",
          }
        );
      }

      if (ticketPassRef?.current) {
        heroTl.fromTo(
          ticketPassRef.current,
          { x: 30, rotation: 1.5, opacity: 0 },
          {
            x: 0,
            rotation: 0,
            opacity: 1,
            duration: 0.8,
            ease: "power3.out",
          },
          heroItems.length > 0 ? "-=0.45" : 0
        );
      }

      if (!loading) {
        const counters = scopeRef.current.querySelectorAll(".hero-counter");
        counters.forEach((el) => {
          const targetValue = Math.max(0, Math.round(Number(el.dataset.target) || 0));
          const useLocale = el.dataset.locale === "true";
          const state = { val: 0 };
          gsap.to(state, {
            val: targetValue,
            duration: 1.2,
            ease: "power2.out",
            snap: { val: 1 },
            onUpdate: () => {
              const rounded = Math.round(state.val);
              el.textContent = useLocale
                ? rounded.toLocaleString("en-IN")
                : String(rounded);
            },
            onComplete: () => {
              el.textContent = useLocale
                ? targetValue.toLocaleString("en-IN")
                : String(targetValue);
            },
          });
        });
      }

      const howStrip = scopeRef.current.querySelector(".how-it-works-strip");
      const howItems = scopeRef.current.querySelectorAll(".how-it-works-item");
      if (howStrip && howItems.length > 0) {
        gsap.fromTo(
          howItems,
          { y: 28, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.6,
            stagger: 0.12,
            ease: "power2.out",
            scrollTrigger: {
              trigger: howStrip,
              start: "top 90%",
              toggleActions: "play none none reverse",
            },
          }
        );
      }
    }, scopeRef);

    const passEl = ticketPassRef?.current;
    const cleanupTilt = attachTicketTilt(passEl, 4);

    return () => {
      cleanupTilt?.();
      ctx.revert();
    };
  }, [
    scopeRef,
    ticketPassRef,
    upcomingCount,
    totalOpenSeats,
    startingPrice,
    loading,
    theme,
  ]);
}

/**
 * Smooth opacity entrance for route containers and modals without shifting scroll geometry.
 */
export function usePanelEntrance(scopeRef, triggerKey) {
  useEffect(() => {
    if (!scopeRef.current || !triggerKey) {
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

/**
 * Attaches a subtle GPU 3D tilt effect on mousemove and resets smoothly on mouseleave.
 */
function attachTicketTilt(passEl, maxDeg = 4) {
  if (!passEl) {
    return undefined;
  }

  const quickX = gsap.quickTo(passEl, "rotateX", {
    duration: 0.25,
    ease: "power2.out",
  });
  const quickY = gsap.quickTo(passEl, "rotateY", {
    duration: 0.25,
    ease: "power2.out",
  });

  const onMove = (e) => {
    const rect = passEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    quickX(Math.max(-maxDeg, Math.min(maxDeg, -ny * maxDeg * 2)));
    quickY(Math.max(-maxDeg, Math.min(maxDeg, nx * maxDeg * 2)));
  };

  const onLeave = () => {
    quickX(0);
    quickY(0);
  };

  passEl.addEventListener("mousemove", onMove);
  passEl.addEventListener("mouseleave", onLeave);

  return () => {
    passEl.removeEventListener("mousemove", onMove);
    passEl.removeEventListener("mouseleave", onLeave);
  };
}

/**
 * Staggers AuthPage left pitch columns, right elevated card, and sample ticket 3D hover tilt.
 */
export function useAuthChoreography(scopeRef, samplePassRef, theme = "light") {
  useEffect(() => {
    if (!scopeRef.current || !theme) {
      return;
    }

    const ctx = gsap.context(() => {
      const heroItems = scopeRef.current.querySelectorAll(".auth-hero-stagger");
      if (heroItems.length > 0) {
        gsap.fromTo(
          heroItems,
          { y: 22, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            stagger: 0.09,
            ease: "power3.out",
            clearProps: "transform",
          }
        );
      }

      const authCard = scopeRef.current.querySelector(".auth-card-entrance");
      if (authCard) {
        gsap.fromTo(
          authCard,
          { y: 24, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.7,
            delay: 0.15,
            ease: "power3.out",
            clearProps: "transform",
          }
        );
      }
    }, scopeRef);

    const cleanupTilt = attachTicketTilt(samplePassRef?.current, 3);

    return () => {
      cleanupTilt?.();
      ctx.revert();
    };
  }, [scopeRef, samplePassRef, theme]);
}

/**
 * Animates AuthModal form inputs smoothly whenever switching between login and register modes.
 */
export function useAuthTabTransition(fieldsRef, mode) {
  useEffect(() => {
    if (!fieldsRef.current || !mode) {
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        fieldsRef.current,
        { opacity: 0, y: 8 },
        {
          opacity: 1,
          y: 0,
          duration: 0.25,
          ease: "power2.out",
          clearProps: "transform",
        }
      );
    }, fieldsRef);

    return () => ctx.revert();
  }, [fieldsRef, mode]);
}
