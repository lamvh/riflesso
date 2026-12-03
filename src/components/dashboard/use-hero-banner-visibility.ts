"use client";

import { isPartShown, toggledParts } from "@/lib/content/site-visibility";

import { useAdmin } from "./admin-store";

/** Whether the homepage hero banner is shown, and its switch: shared by the Hero banner and Homepage screens. */
export function useHeroBannerVisibility() {
  const { state, dispatch } = useAdmin();
  return {
    shown: isPartShown(state.settings, "home:hero"),
    toggle: () =>
      dispatch({ type: "settings/set", patch: { hiddenParts: toggledParts(state.settings, "home:hero") } }),
  };
}
