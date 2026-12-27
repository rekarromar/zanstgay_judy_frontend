declare module "#app" {
  interface PageMeta {
    role?: "teacher" | "manager" | "owner";
    /** Pages about one group show the group switcher. */
    group?: boolean;
    /** The header lies on the night picture. */
    overArt?: boolean;
  }
}

export {};
