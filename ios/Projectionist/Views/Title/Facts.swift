import SwiftData
import UniformTypeIdentifiers
import SwiftUI

/// Facts (T3): pick the cut you watch, see where each fact falls on a film strip of its runtime, jump to one, react
/// to it, share it as a story card. A fact told differently in this cut says how; one the cut lacks fades back.
struct FactsSection: View {
    let title: Title
    let book: FactBook
    @Binding var cutID: String
    let jump: (Int) -> Void
    @Environment(AppModel.self) private var app
    @Environment(\.theme) private var theme

    var body: some View {
        let cut = book.cut(cutID)
        VStack(alignment: .leading, spacing: 18) {
            SectionHead(title: String(localized: "Facts"), code: "▸ 06A", subtitle: String(localized: "checked against sources"))
            if book.cuts.count > 1 {
                CutPicker(cuts: book.cuts, selection: Binding { cut.id } set: { cutID = $0 })
            }
            FilmStrip(book: book, cut: cut, jump: jump)
            Button {
                app.watching = title.ref
            } label: {
                HStack(spacing: 12) {
                    Image(systemName: "play.fill")
                    VStack(alignment: .leading, spacing: 2) {
                        Text("Watch-along").font(.headline)
                        Text("Facts arrive on your phone as their moment comes").font(.caption).opacity(0.8)
                    }
                    Spacer()
                    Image(systemName: "chevron.right").font(.footnote.weight(.bold))
                }
                .padding(.horizontal, 6)
                .padding(.vertical, 6)
                .frame(maxWidth: .infinity, alignment: .leading)
            }
            .buttonStyle(.glass)
            LazyVStack(spacing: 14) {
                ForEach(book.facts) { fact in
                    FactCard(title: title, fact: fact, cut: cut, book: book)
                        .id("fact-\(fact.id)")
                }
            }
        }
    }
}

/// The cuts as glass capsules; the chosen one's tint flows to the next.
struct CutPicker: View {
    let cuts: [Cut]
    @Binding var selection: String
    @Environment(\.theme) private var theme
    @Namespace private var glass

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("Which cut are you watching?")
                .font(.mono(.caption2))
                .foregroundStyle(Color.text3)
            ScrollView(.horizontal) {
            GlassEffectContainer(spacing: 8) {
                HStack(spacing: 8) {
                    ForEach(cuts) { c in
                        let on = c.id == selection
                        Button {
                            withAnimation(.bouncy) { selection = c.id }
                        } label: {
                            Text(verbatim: "\(c.short) · \(c.year)")
                                .font(.footnote.weight(.semibold))
                                .lineLimit(1)
                                .padding(.horizontal, 14)
                                .padding(.vertical, 9)
                                .foregroundStyle(on ? theme.onSignal : .white)
                        }
                        .buttonStyle(.plain)
                        .glassEffect(on ? .regular.tint(theme.signal).interactive() : .regular.interactive(), in: .capsule)
                        .glassEffectID(c.id, in: glass)
                        .accessibilityAddTraits(on ? .isSelected : [])
                    }
                }
            }
            }
            .scrollIndicators(.hidden)
            .scrollClipDisabled()
        }
        .sensoryFeedback(.selection, trigger: selection)
    }
}

/// The runtime as a strip of film, a mark where each fact falls. Tapping a mark goes to its fact.
struct FilmStrip: View {
    let book: FactBook
    let cut: Cut
    var position: Double?
    let jump: (Int) -> Void
    @Environment(\.theme) private var theme

    var body: some View {
        let marks = book.timeline(cut)
        VStack(spacing: 6) {
            GeometryReader { geo in
                ZStack(alignment: .leading) {
                    RoundedRectangle(cornerRadius: 5).fill(.black.opacity(0.6))
                    Sprockets().fill(.white.opacity(0.13))
                    if let position {
                        Rectangle()
                            .fill(theme.signal.opacity(0.22))
                            .frame(width: geo.size.width * min(1, position / cut.seconds))
                            .clipShape(.rect(cornerRadius: 5))
                    }
                    ForEach(marks, id: \.fact.id) { m in
                        Button {
                            jump(m.fact.id)
                        } label: {
                            Capsule()
                                .fill(position.map { m.at <= $0 } ?? true ? theme.signal : .white.opacity(0.45))
                                .frame(width: 3, height: 20)
                                .frame(width: 22, height: 44)
                                .contentShape(.rect)
                        }
                        .buttonStyle(.plain)
                        .position(x: max(2, min(geo.size.width - 2, geo.size.width * m.at / cut.seconds)), y: geo.size.height / 2)
                        .accessibilityLabel(Text(verbatim: "\(Timecode.string(m.at)) · \(m.fact.title)"))
                    }
                }
            }
            .frame(height: 44)
            HStack {
                Text(verbatim: "00:00:00")
                Spacer()
                Text("\(marks.count) facts · \(Timecode.string(cut.seconds))")
            }
            .font(.mono(.caption2))
            .foregroundStyle(Color.text2)
        }
    }
}

/// The perforation along both edges of a strip of film.
struct Sprockets: Shape {
    func path(in rect: CGRect) -> Path {
        var p = Path()
        let w: CGFloat = 5, h: CGFloat = 4, gap: CGFloat = 7
        var x = rect.minX + 6
        while x + w < rect.maxX - 4 {
            p.addRoundedRect(in: CGRect(x: x, y: rect.minY + 4, width: w, height: h), cornerSize: CGSize(width: 1, height: 1))
            p.addRoundedRect(in: CGRect(x: x, y: rect.maxY - 4 - h, width: w, height: h), cornerSize: CGSize(width: 1, height: 1))
            x += w + gap
        }
        return p
    }
}

/// One fact: where it falls, its scene heading, the story, how it stands in this cut, its sources, and what you
/// thought of it.
struct FactCard: View {
    let title: Title
    let fact: Fact
    let cut: Cut
    let book: FactBook
    var big = false
    @State private var revealed = false
    @Environment(\.modelContext) private var context
    @Environment(\.theme) private var theme
    @Query private var reactions: [FactReaction]

    init(title: Title, fact: Fact, cut: Cut, book: FactBook, big: Bool = false) {
        self.title = title
        self.fact = fact
        self.cut = cut
        self.book = book
        self.big = big
        let key = "\(title.ref)#\(fact.id)"
        _reactions = Query(filter: #Predicate<FactReaction> { $0.key == key })
    }

    var body: some View {
        let at = fact.at[cut.id]
        let reaction = reactions.first?.value
        VStack(alignment: .leading, spacing: 10) {
            HStack(spacing: 8) {
                if let at {
                    Text(Timecode.string(at)).font(.mono(.caption, weight: .semibold))
                }
                Tag(text: fact.category.up, color: theme.signal)
                if fact.disputed { Tag(text: String(localized: "DISPUTED"), color: .orange) }
                if fact.spoiler { Tag(text: String(localized: "SPOILER"), color: .pink) }
            }
            Text(fact.slug)
                .font(.mono(.caption2))
                .tracking(1)
                .foregroundStyle(Color.text3)
            Text(fact.title)
                .font(big ? .display(.title2, weight: .bold) : .title3.weight(.bold))
                .fixedSize(horizontal: false, vertical: true)
            if fact.spoiler && !revealed {
                Button {
                    withAnimation(.smooth) { revealed = true }
                } label: {
                    Text(RichText.attributed(fact.body))
                        .font(.body)
                        .blur(radius: 7)
                        .accessibilityHidden(true)
                        .overlay {
                            Text("Spoiler · show")
                                .font(.footnote.weight(.semibold))
                                .padding(.horizontal, 14)
                                .padding(.vertical, 8)
                                .glassEffect(.regular.interactive(), in: .capsule)
                        }
                }
                .buttonStyle(.plain)
                .accessibilityLabel(Text("Spoiler · show"))
            } else {
                Text(RichText.attributed(fact.body))
                    .font(.body)
                    .foregroundStyle(.white.opacity(0.88))
                    .fixedSize(horizontal: false, vertical: true)
            }
            if let note = fact.note(in: cut, of: book) {
                Label(note, systemImage: "film")
                    .font(.footnote)
                    .foregroundStyle(Color.text2)
            }
            if big || !fact.sources.isEmpty {
                HStack(alignment: .firstTextBaseline, spacing: 4) {
                    Text("Source:").foregroundStyle(Color.text3)
                    ForEach(Array(fact.sources.enumerated()), id: \.offset) { i, s in
                        if let url = s.url {
                            Link(s.name, destination: url).lineLimit(1)
                        } else {
                            Text(s.name)
                        }
                    }
                }
                .font(.caption)
            }
            HStack(spacing: 8) {
                react("New to me", "new", reaction)
                react("I knew it", "knew", reaction)
                Spacer(minLength: 0)
                ShareLink(item: StoryShare(ref: title.ref, fact: fact.id, cut: cut.id), preview: SharePreview(fact.title, image: Image(title.posterImage))) {
                    Label("Share", systemImage: "square.and.arrow.up").labelStyle(.iconOnly)
                }
                .buttonStyle(.glass)
                .buttonBorderShape(.circle)
            }
            Text(verbatim: Self.knew(fact.knew))
                .font(.mono(.caption2))
                .foregroundStyle(Color.text3)
        }
        .padding(18)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(theme.surface.opacity(big ? 0.9 : 0.72), in: .rect(cornerRadius: 22))
        .overlay { RoundedRectangle(cornerRadius: 22).strokeBorder(.white.opacity(0.06)) }
        .opacity(at == nil ? 0.5 : 1)
        .sensoryFeedback(.success, trigger: reaction)
    }

    /// "46% knew this". In Turkish the suffix follows how the number is read: "%46'sı", "%14'ü", "%21'i".
    static func knew(_ n: Int) -> String {
        guard Lang.current == .tr else { return "\(n)% knew this" }
        let ones = [1: "'i", 2: "'si", 3: "'ü", 4: "'ü", 5: "'i", 6: "'sı", 7: "'si", 8: "'i", 9: "'u"]
        let tens = [0: "'ı", 10: "'u", 20: "'si", 30: "'u", 40: "'ı", 50: "'si", 60: "'ı", 70: "'i", 80: "'i", 90: "'ı"]
        let suffix = n % 10 != 0 ? ones[n % 10] ?? "" : n == 100 ? "'ü" : tens[n] ?? ""
        return "%\(n)\(suffix) biliyordu"
    }

    private func react(_ label: LocalizedStringKey, _ value: String, _ current: String?) -> some View {
        let on = current == value
        return Button {
            withAnimation(.smooth) { context.react("\(title.ref)#\(fact.id)", value) }
        } label: {
            Text(label)
                .font(.footnote.weight(.semibold))
                .padding(.horizontal, 4)
        }
        .buttonStyle(.glass)
        .tint(on ? theme.signal : nil)
        .accessibilityAddTraits(on ? .isSelected : [])
    }
}

struct Tag: View {
    let text: String
    let color: Color

    var body: some View {
        Text(text)
            .font(.mono(.caption2, weight: .semibold))
            .tracking(0.6)
            .padding(.horizontal, 7)
            .padding(.vertical, 3)
            .foregroundStyle(color)
            .background(color.opacity(0.14), in: .capsule)
    }
}

// MARK: Story card

/// A fact as a 9:16 story card in the film's colors: our own drawing, the logo and the fact.
struct StoryCard: View {
    let title: Title
    let fact: Fact
    let at: Double?

    var body: some View {
        let text = RichText.plain(fact.body)
        let excerpt = text.count > 190 ? String(text.prefix(186)).replacingOccurrences(of: "\\s+\\S*$", with: "", options: .regularExpression) + "…" : text
        ZStack(alignment: .bottomLeading) {
            Color(hex: title.palette.bg)
            Image(title.artImage ?? title.posterImage)
                .resizable()
                .scaledToFill()
                .frame(width: 360, height: 640)
                .clipped()
            LinearGradient(stops: [.init(color: .clear, location: 0.25), .init(color: Color(hex: title.palette.bg).opacity(0.92), location: 0.62)], startPoint: .top, endPoint: .bottom)
            VStack(alignment: .leading, spacing: 12) {
                HStack(spacing: 8) {
                    ReelMark().frame(width: 20, height: 20)
                    Text(verbatim: "PROJECTIONIST").font(.mono(.caption, weight: .semibold)).tracking(3)
                }
                Spacer()
                Text(verbatim: "\(title.label) · \(Timecode.string(at ?? 0))")
                    .font(.mono(.caption, weight: .semibold))
                    .foregroundStyle(Color(hex: title.theme.sig))
                Text(fact.title)
                    .font(.system(size: 28, weight: .heavy).width(.expanded))
                    .fixedSize(horizontal: false, vertical: true)
                Text(excerpt)
                    .font(.system(size: 15))
                    .foregroundStyle(.white.opacity(0.88))
                    .fixedSize(horizontal: false, vertical: true)
            }
            .foregroundStyle(.white)
            .padding(28)
        }
        .frame(width: 360, height: 640)
        .environment(\.colorScheme, .dark)
    }
}

/// The story card, drawn only when you share it.
nonisolated struct StoryShare: Transferable {
    let ref: String
    let fact: Int
    let cut: String

    static var transferRepresentation: some TransferRepresentation {
        DataRepresentation(exportedContentType: .png) { item in
            try await item.png()
        }
    }

    func png() async throws -> Data {
        let data = await MainActor.run { () -> Data? in
            guard let t = Catalog.shared.title(ref: ref), let b = Catalog.shared.book(t), let f = b.facts.first(where: { $0.id == fact }) else { return nil }
            let renderer = ImageRenderer(content: StoryCard(title: t, fact: f, at: f.at[cut]))
            renderer.scale = 3
            return renderer.uiImage?.pngData()
        }
        guard let data else { throw CocoaError(.fileWriteUnknown) }
        return data
    }
}
