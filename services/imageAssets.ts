/**
 * Registry of bundled image assets, keyed by the `asset` field of ImageMetadata.
 *
 * Empty on purpose: the MVP ships no mushroom photographs or illustrations.
 * To add one (after checking licence and scientific validation):
 *   1. put the file in assets/images/
 *   2. add `'my-asset': require('../assets/images/my-file.webp')` below
 *   3. add an ImageMetadata entry to the dataset and reference its id from a node/option/group.
 */
export const IMAGE_ASSETS: Record<string, number> = {};
