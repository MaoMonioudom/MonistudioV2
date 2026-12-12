export const DEFAULT_ACCENT = "#3ea108" // brand green

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

// White text where it stays readable on this color, near-black otherwise.
export function textColorOn(hex) {
  return 1.05 / (luminance(hex) + 0.05) >= 4.5 ? "#ffffff" : "#0a0a0a"
}
