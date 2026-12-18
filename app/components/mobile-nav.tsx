"use client";

import { useEffect } from "react";

export function MobileNav() {
  useEffect(() => {
    const button = document.getElementById("mobile-toggle");
    const nav = document.getElementById("nav-links");
    const toggle = () => nav?.classList.toggle("open");
    button?.addEventListener("click", toggle);
    return () => button?.removeEventListener("click", toggle);
  }, []);
  return null;
}
