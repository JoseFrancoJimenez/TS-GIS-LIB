import type { Badge } from '@/ui/badges';

/**
 * Anything that shows badges on the layers: the table of contents, the legend.
 * They do not know what a badge means, and each one has its own way to say it.
 */
interface BadgeHost {
    setBadge(layerId: string, badge: Badge): void;
    removeBadge(layerId: string, badgeId: string): void;
}

export type { BadgeHost };
