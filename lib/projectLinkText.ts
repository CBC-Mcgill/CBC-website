/** Bare web addresses are too long for a card or a button, so those links read "Open it". */
export const projectLinkText = (label?: string) => (label && !label.includes(".") ? label : "Open it");
