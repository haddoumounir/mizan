"use client";

import { domAnimation, LazyMotion, MotionConfig, m } from "motion/react";
import { Fragment, type ReactNode } from "react";

export const ease = [0.22, 1, 0.36, 1] as const;

/** Moves nothing for people who asked their device for less motion. */
export function LandingMotion({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}

/** Slides its content in, the first time it is scrolled to. */
export function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <m.div
      className={className}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-10% 0px" }}
      transition={{ duration: 0.65, delay, ease }}
    >
      {children}
    </m.div>
  );
}

/** Stands its content up from the page, for the things worth looking at. */
export function Rise({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <m.div
      className={className}
      style={{ transformPerspective: 1400, transformOrigin: "50% 100%" }}
      initial={{ opacity: 0, y: 90, scale: 0.92, rotateX: 16 }}
      whileInView={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
      viewport={{ once: true, margin: "0px 0px -15% 0px" }}
      transition={{ duration: 1.1, ease }}
    >
      {children}
    </m.div>
  );
}

/** A sentence that comes in word by word. */
export function Words({ children }: { children: string }) {
  return children.split(" ").map((word, index) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: a word can be there twice.
    <Fragment key={index}>
      <m.span
        className="inline-block"
        initial={{ opacity: 0, y: "0.6em" }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6, delay: index * 0.07, ease }}
      >
        {word}
      </m.span>{" "}
    </Fragment>
  ));
}
