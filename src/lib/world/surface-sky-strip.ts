import { DEFAULT_GROUNDED_POSE } from "@/lib/world/grounded-surface-camera";

/**
 * Rotate sky strip sampling so the equirectangular u=0 seam sits behind the
 * default spawn camera (avoids the ~64% desktop vertical seam).
 */
/** Tuned so equirectangular u=0 seam sits out of default spawn FOV (~x 64% desktop). */
export const SKY_STRIP_U_OFFSET = DEFAULT_GROUNDED_POSE.yaw / (Math.PI * 2) + 0.288;