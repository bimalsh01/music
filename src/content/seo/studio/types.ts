import type { StudioId } from "@/tools/registry";
import type { PageSeo } from "../types";

/** Page copy for the four studio pages (song slower, pitch changer, chord identifier, song key finder). */
export type StudioPages = Record<StudioId, PageSeo>;
