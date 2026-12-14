"use client";

import dynamic from "next/dynamic";

/**
 * The studio in its own client bundle, so the other tool pages (which share the same route)
 * don't download its code. Still rendered to static HTML.
 */
export const StudioLazy = dynamic(() => import("./Studio").then((m) => m.Studio));
