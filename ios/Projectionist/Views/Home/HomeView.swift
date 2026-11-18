import SwiftData
import SwiftUI

/// Films and series each have a home that changes over time, as Steam's does: a featured showcase that turns by
/// itself, what is popular, what friends watched, what was added, the top rated and a genre spotlight. The screen's
/// light takes the colors of the featured title in view.
struct HomeView: View {
    @State private var kind: Kind = .movie
    @State private var featured: String?
    private let catalog = Catalog.shared

    var body: some View {
        let home = catalog.home(kind)
        let hero = home.featured.first { $0.id == featured } ?? home.featured.first
        // No navigation bar: the showcase reaches the top of the screen and the films / series switch floats on it,
        // so nothing thick stays at the top while you scroll.
        GeometryReader { proxy in
            ScrollView(.vertical) {
                VStack(alignment: .leading, spacing: 36) {
                    FeaturedShowcase(titles: home.featured, selection: $featured)
                        .overlay(alignment: .topLeading) {
                            KindSwitch(kind: $kind)
                                .padding(.top, proxy.safeAreaInsets.top + 6)
                                .padding(.horizontal, 16)
                        }
                    Shelf(title: kind == .movie ? String(localized: "Popular films this week") : String(localized: "Popular series this week"), code: "▸ 01A", titles: home.popular, source: "popular")
                    FriendsShelf(picks: home.friends)
                    Shelf(title: String(localized: "Recently added"), code: "▸ 03A", titles: home.added, source: "added")
                    TopShelf(items: home.top)
                    ForEach(Array(home.spotlight.enumerated()), id: \.element.id) { i, s in
                        Shelf(title: s.name, code: "▸ \(String(format: "%02d", i + 5))A · \(String(localized: "GENRE SPOTLIGHT"))", titles: s.titles, source: "spot-\(s.id)")
                    }
                    PopularLists()
                }
                .padding(.bottom, 32)
            }
            .scrollIndicators(.hidden)
            .ignoresSafeArea(edges: .top)
        }
        .background { Glow(theme: hero?.theme ?? .neutral) }
        .statusBarScrim()
        .toolbar(.hidden, for: .navigationBar)
        .navigationTitle("Home")
        .onChange(of: kind) { featured = nil }
    }
}

/// Films or series: the logo's reel and two words, the chosen one standing in a drop of glass that flows to the
/// other when you switch.
struct KindSwitch: View {
    @Binding var kind: Kind
    @Namespace private var glass

    var body: some View {
        HStack(spacing: 12) {
            ReelMark()
                .frame(width: 26, height: 26)
                .accessibilityHidden(true)
            GlassEffectContainer(spacing: 2) {
                HStack(spacing: 2) {
                    ForEach(Kind.allCases, id: \.self) { k in
                        let on = k == kind
                        Button {
                            withAnimation(.bouncy(duration: 0.45)) { kind = k }
                        } label: {
                            Text(k == .movie ? "Films" : "Series")
                                .font(.system(.subheadline, weight: .bold).width(.expanded))
                                .foregroundStyle(on ? Color.white : Color.white.opacity(0.62))
                                .padding(.horizontal, 15)
                                .padding(.vertical, 9)
                                .contentShape(.capsule)
                        }
                        .buttonStyle(.plain)
                        .glassEffect(on ? .regular.interactive() : .identity, in: .capsule)
                        .glassEffectID(on ? "chosen" : k.rawValue, in: glass)
                        .accessibilityAddTraits(on ? .isSelected : [])
                    }
                }
            }
        }
        .sensoryFeedback(.selection, trigger: kind)
    }
}

extension View {
    /// A soft dark fade under the status bar, so text stays readable over whatever scrolls beneath it, without a
    /// navigation bar's band.
    func statusBarScrim() -> some View { modifier(StatusBarScrim()) }
}

private struct StatusBarScrim: ViewModifier {
    @State private var top: CGFloat = 0

    func body(content: Content) -> some View {
        content
            .onGeometryChange(for: CGFloat.self) { $0.safeAreaInsets.top } action: { top = $0 }
            .overlay(alignment: .top) {
                LinearGradient(stops: [.init(color: Color.base.opacity(0.85), location: 0), .init(color: Color.base.opacity(0.45), location: 0.55), .init(color: .clear, location: 1)], startPoint: .top, endPoint: .bottom)
                    .frame(height: top + 14)
                    .offset(y: -top)
                    .allowsHitTesting(false)
                    .accessibilityHidden(true)
            }
    }
}

/// The logo: a film reel with the light of the projector showing through its holes.
struct ReelMark: View {
    var light = Color(hex: "#9aa8ff")

    var body: some View {
        ZStack {
            Circle().fill(light).scaleEffect(25 / 27)
            Reel().fill(Color(hex: "#eef3f8"), style: FillStyle(eoFill: true))
        }
    }
}

/// The reel's outline with five spool holes and the hub, filled even-odd.
struct Reel: Shape {
    func path(in rect: CGRect) -> Path {
        let r = min(rect.width, rect.height) / 2
        let c = CGPoint(x: rect.midX, y: rect.midY)
        var p = Path()
        p.addEllipse(in: CGRect(x: c.x - r, y: c.y - r, width: 2 * r, height: 2 * r))
        for i in 0..<5 {
            let a = -Double.pi / 2 + Double(i) * 2 * .pi / 5
            let hc = CGPoint(x: c.x + cos(a) * r * 16 / 27, y: c.y + sin(a) * r * 16 / 27)
            let hr = r * 6 / 27
            p.addEllipse(in: CGRect(x: hc.x - hr, y: hc.y - hr, width: 2 * hr, height: 2 * hr))
        }
        let hub = r * 3 / 27
        p.addEllipse(in: CGRect(x: c.x - hub, y: c.y - hub, width: 2 * hub, height: 2 * hub))
        return p
    }
}

// MARK: Featured

/// The showcase: one title at a time, full width, turning every few seconds with a cross-fade. It stays in place —
/// the page only scrolls up and down — and the dots below pick a title.
struct FeaturedShowcase: View {
    let titles: [Title]
    @Binding var selection: String?
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        let current = titles.first { $0.id == selection } ?? titles.first
        VStack(spacing: 14) {
            ZStack {
                if let current {
                    HeroCard(title: current)
                        .id(current.id)
                        .transition(.opacity)
                }
            }
            .frame(height: 600)
            .frame(maxWidth: .infinity)
            .clipped()

            PageDots(count: titles.count, index: current.flatMap { c in titles.firstIndex { $0.id == c.id } } ?? 0) { i in
                withAnimation(.easeInOut(duration: 0.6)) { selection = titles[i].id }
            }
        }
        .task(id: selection) {
            guard !reduceMotion, titles.count > 1 else { return }
            try? await Task.sleep(for: .seconds(7))
            guard !Task.isCancelled else { return }
            let i = titles.firstIndex { $0.id == (selection ?? titles.first?.id) } ?? 0
            withAnimation(.easeInOut(duration: 0.9)) { selection = titles[(i + 1) % titles.count].id }
        }
    }
}

private struct PageDots: View {
    let count: Int
    let index: Int
    let select: (Int) -> Void

    var body: some View {
        HStack(spacing: 0) {
            ForEach(0..<count, id: \.self) { i in
                Capsule()
                    .fill(i == index ? Color.white : Color.white.opacity(0.3))
                    .frame(width: i == index ? 18 : 6, height: 6)
                    .padding(.horizontal, 4)
                    .frame(height: 30)
                    .contentShape(.rect)
                    .onTapGesture { select(i) }
            }
        }
        .padding(.horizontal, 8)
        .glassEffect(.regular, in: .capsule)
        .animation(.smooth, value: index)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text("Featured \(index + 1) of \(count)"))
        .accessibilityAdjustableAction { direction in
            switch direction {
            case .increment: select(min(count - 1, index + 1))
            case .decrement: select(max(0, index - 1))
            @unknown default: break
            }
        }
    }
}

/// A featured title: its drawing across the screen, the name, a line about it and what you can do with it.
struct HeroCard: View {
    let title: Title
    @Environment(AppModel.self) private var app
    @Environment(\.modelContext) private var context
    @Query private var marks: [TitleMark]

    init(title: Title) {
        self.title = title
        let ref = title.ref
        _marks = Query(filter: #Predicate<TitleMark> { $0.ref == ref })
    }

    var body: some View {
        let facts = Catalog.shared.factCount(title)
        let mark = marks.first
        ZStack(alignment: .bottomLeading) {
            Group {
                if let art = title.artImage {
                    Image(art)
                        .resizable()
                        .scaledToFill()
                } else {
                    // No drawing apart from the poster (Jaws): the poster stands in the light of its colors.
                    LinearGradient(colors: [Color(hex: title.palette.tint), Color(hex: title.palette.surface)], startPoint: .top, endPoint: .bottom)
                        .overlay(alignment: .top) {
                            PosterImage(title: title, corner: 10)
                                .frame(width: 150)
                                .shadow(color: .black.opacity(0.55), radius: 24, y: 16)
                                .padding(.top, 122)
                        }
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
            .clipped()
            // The drawing melts into the light behind the page rather than ending at an edge; the text below sits on
            // the dark end of that light.
            .mask {
                LinearGradient(stops: [.init(color: .black, location: 0), .init(color: .black, location: 0.4), .init(color: .black.opacity(0.35), location: 0.75), .init(color: .clear, location: 1)], startPoint: .top, endPoint: .bottom)
            }
            .accessibilityHidden(true)

            VStack(alignment: .leading, spacing: 10) {
                Text(([title.kind == .movie ? String(localized: "FILM") : String(localized: "SERIES"), title.year] + title.genres.prefix(2).map { Catalog.shared.genreName($0).uppercased(with: Lang.current.locale) }).joined(separator: " · "))
                    .font(.mono(.caption2))
                    .tracking(1.6)
                    .foregroundStyle(.white.opacity(0.75))
                Text(title.name)
                    .font(.display(.largeTitle))
                    .minimumScaleFactor(0.6)
                    .lineLimit(2)
                Text(title.logline)
                    .font(.subheadline)
                    .foregroundStyle(.white.opacity(0.8))
                    .lineLimit(3)
                HStack(spacing: 10) {
                    TitleLink(title: title, source: "hero:\(title.id)") {
                        Label(facts > 0 ? String(localized: "\(facts) facts") : String(localized: "Open"), systemImage: facts > 0 ? "sparkles" : "arrow.up.right")
                            .font(.subheadline.weight(.semibold))
                            .padding(.horizontal, 16)
                            .padding(.vertical, 11)
                            .foregroundStyle(title.theme.onSignal)
                            .glassEffect(.regular.tint(title.theme.signal).interactive(), in: .capsule)
                    }
                    Button {
                        app.log = LogRequest(ref: title.ref)
                    } label: {
                        Label("Log", systemImage: "plus")
                            .font(.subheadline.weight(.semibold))
                    }
                    .buttonStyle(.glass)
                    Button {
                        context.toggleWatchlist(title.ref)
                    } label: {
                        Label(mark?.onWatchlist == true ? "On watchlist" : "Watchlist", systemImage: mark?.onWatchlist == true ? "checkmark" : "clock")
                            .labelStyle(.iconOnly)
                            .contentTransition(.symbolEffect(.replace))
                    }
                    .buttonStyle(.glass)
                    .buttonBorderShape(.circle)
                    .accessibilityValue(mark?.onWatchlist == true ? Text("On watchlist") : Text(verbatim: ""))
                }
                .padding(.top, 4)
            }
            .padding(.horizontal, 20)
            .padding(.bottom, 18)
        }
    }
}

// MARK: Shelves

/// A row of posters with a heading.
struct Shelf: View {
    let title: String
    var code: String?
    let titles: [Title]
    let source: String

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            SectionHead(title: title, code: code)
                .padding(.horizontal, 20)
            ScrollView(.horizontal) {
                LazyHStack(alignment: .top, spacing: 14) {
                    ForEach(titles) { t in
                        TitleLink(title: t, source: "\(source):\(t.id)") {
                            PosterCard(title: t)
                        }
                    }
                }
                .padding(.horizontal, 20)
                .scrollTargetLayout()
            }
            .scrollTargetBehavior(.viewAligned)
            .scrollIndicators(.hidden)
        }
    }
}

/// What friends watched lately, with their ratings.
struct FriendsShelf: View {
    let picks: [Home.FriendPick]

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            SectionHead(title: String(localized: "New from friends"), code: "▸ 02A")
                .padding(.horizontal, 20)
            ScrollView(.horizontal) {
                LazyHStack(alignment: .top, spacing: 14) {
                    ForEach(picks) { p in
                        TitleLink(title: p.title, source: "friends:\(p.id)") {
                            VStack(alignment: .leading, spacing: 8) {
                                PosterImage(title: p.title)
                                    .frame(width: 104)
                                    .shadow(color: .black.opacity(0.5), radius: 10, y: 8)
                                HStack(spacing: 6) {
                                    Avatar(name: p.by.name, hue: p.by.hue, size: 20)
                                    Stars(value: p.rating, size: 9)
                                }
                            }
                            .accessibilityElement(children: .ignore)
                            .accessibilityLabel(Text("\(p.title.name), \(p.by.name), \(p.rating.oneDecimal) stars"))
                        }
                    }
                }
                .padding(.horizontal, 20)
                .scrollTargetLayout()
            }
            .scrollTargetBehavior(.viewAligned)
            .scrollIndicators(.hidden)
        }
    }
}

/// The members' most liked lists.
struct PopularLists: View {
    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack(alignment: .lastTextBaseline) {
                SectionHead(title: String(localized: "Popular lists"), code: "▸ 10A")
                NavigationLink(value: Route.lists) {
                    Text("All lists").font(.subheadline.weight(.semibold))
                }
                .fixedSize()
            }
            .padding(.horizontal, 20)
            ScrollView(.horizontal) {
                LazyHStack(spacing: 12) {
                    ForEach(Catalog.shared.memberLists) { l in
                        NavigationLink(value: Route.memberList(l.id)) {
                            ListRow(name: l.name, by: l.by.name, count: l.items.count, posters: l.items, ranked: l.ranked, likes: l.likes)
                                .frame(width: 330)
                        }
                        .buttonStyle(.plain)
                    }
                }
                .padding(.horizontal, 20)
                .scrollTargetLayout()
            }
            .scrollTargetBehavior(.viewAligned)
            .scrollIndicators(.hidden)
        }
    }
}

/// A place in the top ten: the number behind the poster.
private struct RankedCard: View {
    let item: Home.Ranked

    var body: some View {
        let number = Text(verbatim: "\(item.rank)")
            .font(.system(size: 104, weight: .black).width(.compressed))
        HStack(alignment: .bottom, spacing: -14) {
            number
                .foregroundStyle(Color.base)
                .shadow(color: Color.white.opacity(0.9), radius: 0.6)
                .shadow(color: Color.white.opacity(0.5), radius: 1.5)
                .offset(y: 18)
            VStack(alignment: .leading, spacing: 6) {
                PosterImage(title: item.title)
                    .frame(width: 104)
                    .shadow(color: Color.black.opacity(0.6), radius: 10, y: 8)
                Text(item.score.oneDecimal)
                    .font(.mono(.caption2))
                    .foregroundStyle(Color.text2)
            }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: "\(item.rank). \(item.title.name), \(item.score.oneDecimal)"))
    }
}

/// The top ten, with big outlined numbers.
struct TopShelf: View {
    let items: [Home.Ranked]

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            SectionHead(title: String(localized: "Top rated"), code: "▸ 04A", subtitle: String(localized: "ranked by members"))
                .padding(.horizontal, 20)
            ScrollView(.horizontal) {
                LazyHStack(alignment: .bottom, spacing: 6) {
                    ForEach(items) { item in
                        TitleLink(title: item.title, source: "top:\(item.title.id)") {
                            RankedCard(item: item)
                        }
                    }
                }
                .padding(.horizontal, 20)
                .scrollTargetLayout()
            }
            .scrollTargetBehavior(.viewAligned)
            .scrollIndicators(.hidden)
        }
    }
}
