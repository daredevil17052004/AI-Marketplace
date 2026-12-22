"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

type Direction = "TOP" | "LEFT" | "BOTTOM" | "RIGHT";

export function HoverBorderGradient({
  children,
  containerClassName,
  className,
  as: Tag = "button",
  duration = 1,
  clockwise = true,
  ...props
}: React.PropsWithChildren<
  {
    as?: React.ElementType;
    containerClassName?: string;
    className?: string;
    duration?: number;
    clockwise?: boolean;
  } & React.HTMLAttributes<HTMLElement>
>) {
  const [hovered, setHovered] = useState<boolean>(false);
  const [direction, setDirection] = useState<Direction>("TOP");

  const movingMap: Record<Direction, string> = {
    TOP: "radial-gradient(20.7% 50% at 50% 0%, #ea4c89 0%, rgba(234, 76, 137, 0) 100%)",
    LEFT: "radial-gradient(16.6% 43.1% at 0% 50%, #ea4c89 0%, rgba(234, 76, 137, 0) 100%)",
    BOTTOM: "radial-gradient(20.7% 50% at 50% 100%, #ea4c89 0%, rgba(234, 76, 137, 0) 100%)",
    RIGHT: "radial-gradient(16.2% 41.2% at 100% 50%, #ea4c89 0%, rgba(234, 76, 137, 0) 100%)",
  };

  const highlight =
    "radial-gradient(75% 181.1% at 50% 50%, #ea4c89 0%, rgba(234, 76, 137, 0) 100%)";

  useEffect(() => {
    if (!hovered) {
      const interval = setInterval(() => {
        setDirection((prevState) => {
          const directions: Direction[] = ["TOP", "LEFT", "BOTTOM", "RIGHT"];
          const currentIndex = directions.indexOf(prevState);
          const nextIndex = clockwise
            ? (currentIndex - 1 + directions.length) % directions.length
            : (currentIndex + 1) % directions.length;
          return directions[nextIndex];
        });
      }, duration * 1000);
      return () => clearInterval(interval);
    }
  }, [hovered, duration, clockwise]);

  return (
    <Tag
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={cn(
        "relative flex rounded-full border border-[#EAE3D9] content-center transition duration-500 items-center flex-col flex-nowrap gap-10 h-min justify-center overflow-visible p-px decoration-clone w-fit bg-[#FAF8F5]",
        containerClassName
      )}
      {...props}
    >
      <div
        className={cn(
          "w-auto text-[#201515] z-10 bg-white px-5 py-2.5 rounded-full text-sm font-medium transition-colors duration-200",
          className
        )}
      >
        {children}
      </div>
      <motion.div
        className={cn(
          "flex-none inset-0 overflow-hidden absolute z-0 rounded-[inherit]"
        )}
        style={{
          filter: "blur(2px)",
          position: "absolute",
          width: "100%",
          height: "100%",
        }}
        initial={{ background: movingMap[direction] }}
        animate={{
          background: hovered
            ? [movingMap[direction], highlight]
            : movingMap[direction],
        }}
        transition={{ ease: "linear", duration: duration ?? 1 }}
      />
      <div className="bg-[#FAF8F5] absolute z-1 flex-none inset-[1px] rounded-[inherit]" />
    </Tag>
  );
}
