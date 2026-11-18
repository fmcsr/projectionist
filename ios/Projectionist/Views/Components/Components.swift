import SwiftUI

// Building blocks shared by the screens: posters, the screen glow, stars, section heads, avatars, rich text.

extension Font {
    /// Expanded heavy type for titles, as the site's Archivo Expanded.
    static func display(_ style: Font.TextStyle, weight: Font.Weight = .heavy) -> Font {
        .system(style, design: .default, weight: weight).width(.expanded)
    }

    /// Monospaced labels and timecodes, as the site's JetBrains Mono.
    static func mono(_ style: Font.TextStyle, weight: Font.Weight = .medium) -> Font {
        .system(style, design: .monospaced, weight: weight)
    }
}

/// A poster: our own drawing, as on the site.
struct PosterImage: View {
    let title: Title
    var corner: CGFloat = 6

    var body: some View {
        Image(title.posterImage)
            .resizable()
            .aspectRatio(2 / 3, contentMode: .fit)
            .clipShape(.rect(cornerRadius: corner))
            .overlay {
                RoundedRectangle(cornerRadius: corner).strokeBorder(.white.opacity(0.14), lineWidth: 0.5)
            }
            .accessibilityHidden(true)
    }
}

/// A poster with the mono label the site puts under each one.
struct PosterCard: View {
    let title: Title
    var width: CGFloat = 118
    var caption: String?

    var body: some View {
        VStack(alignment: .leading, spacing: 7) {
            PosterImage(title: title)
                .frame(width: width)
                .shadow(color: .black.opacity(0.5), radius: 10, y: 8)
            Text(caption ?? title.label)
                .font(.mono(.caption2))
                .tracking(0.8)
                .foregroundStyle(Color.text2)
                .lineLimit(1)
                .frame(width: width, alignment: .leading)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("\(title.name), \(title.year)")
    }
}

/// A link to a title's page that the page zooms out of.
struct TitleLink<Label: View>: View {
    let title: Title
    /// Tells apart cards of the same title on one screen.
    var source: String
    @ViewBuilder var label: Label
    @Environment(\.zoom) private var zoom

    var body: some View {
        NavigationLink(value: Route.title(title.ref, from: source)) {
            if let zoom {
                label.matchedTransitionSource(id: source, in: zoom)
            } else {
                label
            }
        }
        .buttonStyle(.plain)
    }
}

/// The projector's light from the top of the screen: in the film's colors on its page, navy elsewhere.
struct Glow: View {
    var theme: Theme
    var height: CGFloat = 560

    var body: some View {
        ZStack(alignment: .top) {
            Color.base
            MeshGradient(
                width: 3,
                height: 3,
                points: [[0, 0], [0.5, 0], [1, 0], [0, 0.45], [0.55, 0.5], [1, 0.42], [0, 1], [0.5, 1], [1, 1]],
                colors: [
                    theme.light2, theme.light1, theme.light2,
                    theme.light3, theme.light1.mix(with: .base, by: 0.45), theme.light3,
                    .base, .base, .base,
                ]
            )
            .frame(height: height)
            .opacity(0.95)
        }
        .ignoresSafeArea()
        .animation(.easeInOut(duration: 1.2), value: theme)
    }
}

/// A rating as stars: ★★★★½, in the page's signal color.
struct Stars: View {
    let value: Double
    var size: CGFloat = 11
    var color: Color?
    @Environment(\.theme) private var theme

    var body: some View {
        HStack(spacing: 1) {
            ForEach(0..<5) { i in
                let v = value - Double(i)
                if v >= 1 {
                    Image(systemName: "star.fill")
                } else if v >= 0.5 {
                    Image(systemName: "star.leadinghalf.filled")
                }
            }
        }
        .font(.system(size: size, weight: .semibold))
        .foregroundStyle(color ?? theme.signal)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text("\(value.formatted(.number.precision(.fractionLength(0...1)))) out of 5 stars"))
    }
}

/// A section's heading, with the film-edge code the site puts at section heads.
struct SectionHead: View {
    let title: String
    var code: String?
    var subtitle: String?

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            if let code {
                Text(code)
                    .font(.mono(.caption2))
                    .tracking(2.4)
                    .foregroundStyle(Color.text3)
                    .accessibilityHidden(true)
            }
            HStack(alignment: .firstTextBaseline) {
                Text(title).font(.display(.title3, weight: .bold))
                if let subtitle {
                    Text(subtitle).font(.mono(.caption)).foregroundStyle(Color.text2)
                }
            }
            .accessibilityAddTraits(.isHeader)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

/// A member's avatar: their initial on their hue.
struct Avatar: View {
    let name: String
    let hue: Double
    var size: CGFloat = 32

    var body: some View {
        Circle()
            .fill(LinearGradient(colors: [Color(hue: hue / 360, saturation: 0.55, brightness: 0.85), Color(hue: hue / 360, saturation: 0.7, brightness: 0.45)], startPoint: .topLeading, endPoint: .bottomTrailing))
            .overlay {
                Text(String(name.prefix(1)))
                    .font(.system(size: size * 0.44, weight: .bold).width(.expanded))
                    .foregroundStyle(.white)
            }
            .frame(width: size, height: size)
            .accessibilityHidden(true)
    }
}

/// Fact bodies and credits may contain <i>…</i>.
enum RichText {
    static func attributed(_ s: String) -> AttributedString {
        var out = AttributedString()
        var italic = false
        var rest = Substring(s)
        while !rest.isEmpty {
            let tag = italic ? "</i>" : "<i>"
            guard let r = rest.range(of: tag) else {
                out += piece(rest, italic)
                break
            }
            out += piece(rest[..<r.lowerBound], italic)
            rest = rest[r.upperBound...]
            italic.toggle()
        }
        return out
    }

    private static func piece(_ s: Substring, _ italic: Bool) -> AttributedString {
        var a = AttributedString(String(s))
        if italic { a.inlinePresentationIntent = .emphasized }
        return a
    }

    static func plain(_ s: String) -> String { s.replacingOccurrences(of: "<[^>]+>", with: "", options: .regularExpression) }
}

extension Double {
    /// "4.2" or "4,2", by the interface's language.
    var oneDecimal: String { formatted(.number.precision(.fractionLength(1))) }
}

extension Int {
    /// "12.4K", by the interface's language.
    var compact: String { formatted(.number.notation(.compactName)) }
}
