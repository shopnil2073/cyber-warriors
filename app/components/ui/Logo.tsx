import React from "react";

export default function Logo({ className = "h-10 w-auto", alt = "Cyber Warriors" }: { className?: string; alt?: string }) {
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo-light.jpg" alt={alt} className={`cw-logo-light ${className}`} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo-dark.jpg" alt="" aria-hidden="true" className={`cw-logo-dark ${className}`} />
    </>
  );
}