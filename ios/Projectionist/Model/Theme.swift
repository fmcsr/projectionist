import SwiftUI

/// A page's light and signal colors, as on the site (src/lib/catalog/theme.ts): the screen glow (c1–c3) takes the
/// film's colors on its page and navy elsewhere; the signal color is the film's accent, made readable on the dark base.
nonisolated struct Theme: Hashable, Sendable {
    let c1, c2, c3, mark, sig, onsig, surf, surf2: String

    static let base = "#080b10"
    static let neutral = Theme(c1: "#2b3a8a", c2: "#1a2658", c3: "#191438", mark: "#9aa8ff", sig: "#f2f2f4", onsig: "#111114", surf: "#111824", surf2: "#172131")

    init(c1: String, c2: String, c3: String, mark: String, sig: String, onsig: String, surf: String, surf2: String) {
        (self.c1, self.c2, self.c3, self.mark, self.sig, self.onsig, self.surf, self.surf2) = (c1, c2, c3, mark, sig, onsig, surf, surf2)
    }

    /// From two of the film's colors: the accent and the other color furthest from it in hue.
    init(accent: String, others: [String]) {
        let sig = Hex.readable(accent)
        let ha = Hex.hsl(accent).h
        let alt = others.map { c -> (c: String, k: Double) in
            let (h, s, _) = Hex.hsl(c)
            let d = min(abs(h - ha), 360 - abs(h - ha))
            return (c, d * (s > 0.18 ? 1 : 0.2))
        }
        .stableSorted { $0.k > $1.k }.first?.c ?? accent
        self.init(
            c1: Hex.mix(accent, Theme.base, 0.5),
            c2: Hex.mix(alt, Theme.base, 0.62),
            c3: Hex.mix(accent, Theme.base, 0.84),
            mark: sig,
            sig: sig,
            onsig: Hex.contrast("#ffffff", sig) >= 3.2 ? "#ffffff" : "#0b0f16",
            surf: Hex.mix("#111824", accent, 0.09),
            surf2: Hex.mix("#172131", accent, 0.12)
        )
    }
}

extension Theme {
    var light1: Color { Color(hex: c1) }
    var light2: Color { Color(hex: c2) }
    var light3: Color { Color(hex: c3) }
    var signal: Color { Color(hex: sig) }
    var onSignal: Color { Color(hex: onsig) }
    var surface: Color { Color(hex: surf) }
    var surface2: Color { Color(hex: surf2) }
}

extension Color {
    /// The steel-blue base under every page.
    static let base = Color(hex: Theme.base)
    static let text2 = Color(hex: "#9fb0c2")
    static let text3 = Color(hex: "#6d7d90")
}

nonisolated enum Hex {
    static func rgb(_ h: String) -> [Double] {
        var v: UInt64 = 0
        Scanner(string: h.trimmingCharacters(in: CharacterSet(charactersIn: "#"))).scanHexInt64(&v)
        return [Double((v >> 16) & 0xFF), Double((v >> 8) & 0xFF), Double(v & 0xFF)]
    }

    static func hex(_ a: [Double]) -> String {
        "#" + a.map { String(format: "%02x", Int(min(255, max(0, $0)).rounded())) }.joined()
    }

    static func mix(_ a: String, _ b: String, _ k: Double) -> String {
        let (x, y) = (rgb(a), rgb(b))
        return hex(zip(x, y).map { $0 + ($1 - $0) * k })
    }

    static func lum(_ h: String) -> Double {
        zip(rgb(h), [0.2126, 0.7152, 0.0722]).reduce(0) { t, p in
            let s = p.0 / 255
            return t + (s <= 0.04045 ? s / 12.92 : pow((s + 0.055) / 1.055, 2.4)) * p.1
        }
    }

    static func contrast(_ a: String, _ b: String) -> Double {
        let (x, y) = (lum(a), lum(b))
        return (max(x, y) + 0.05) / (min(x, y) + 0.05)
    }

    static func hsl(_ h: String) -> (h: Double, s: Double, l: Double) {
        let c = rgb(h).map { $0 / 255 }
        let (r, g, b) = (c[0], c[1], c[2])
        let mx = max(r, g, b), mn = min(r, g, b), d = mx - mn
        let l = (mx + mn) / 2
        guard d > 0 else { return (0, 0, l) }
        let s = d / (1 - abs(2 * l - 1))
        let hh: Double = mx == r ? ((g - b) / d).truncatingRemainder(dividingBy: 6) : mx == g ? (b - r) / d + 2 : (r - g) / d + 4
        return ((hh * 60 + 360).truncatingRemainder(dividingBy: 360), s, l)
    }

    /// Accents too dark to read on the dark base are lightened.
    static func readable(_ accent: String) -> String { lum(accent) < 0.09 ? mix(accent, "#ffffff", 0.35) : accent }
}
