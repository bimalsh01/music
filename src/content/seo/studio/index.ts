import type { Locale } from "@/i18n/routing";
import type { StudioPages } from "./types";
import { en } from "./en";
import { pt } from "./pt";
import { es } from "./es";
import { fr } from "./fr";
import { de } from "./de";
import { it } from "./it";
import { ja } from "./ja";
import { ko } from "./ko";
import { zh } from "./zh";
import { ru } from "./ru";
import { pl } from "./pl";
import { nl } from "./nl";
import { tr } from "./tr";
import { id } from "./id";
import { hi } from "./hi";

/** Copy for the studio pages, kept apart from the existing pages' copy so that copy is never touched. */
export const STUDIO_SEO: Record<Locale, StudioPages> = { en, pt, es, fr, de, it, ja, ko, zh, ru, pl, nl, tr, id, hi };
