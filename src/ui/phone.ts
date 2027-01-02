/**
 * Whether the page is view only: a mobile browser on a screen that is too small for editing.
 * `Mobi` is how browsers say that they are mobile. 600 CSS px is Android's line between phones and
 * larger devices, and sorts out an open foldable or an iPad that says `Mobi`. Never the width of the
 * window: a zoomed desktop window is narrow too, and would lose its editor (WCAG 1.4.4).
 */
export function isPhone(userAgent: string, shorterSide: number): boolean {
  return userAgent.includes('Mobi') && shorterSide < 600;
}
