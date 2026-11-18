import Charts
import SwiftData
import SwiftUI

/// A title's page. Everything takes the colors of its poster: the light from the top, the signal color of buttons and
/// stars, the surfaces. Its drawing fills the top of the screen; the facts follow the credits of the story.
struct TitleView: View {
    let ref: String
    @Environment(AppModel.self) private var app
    @Environment(\.modelContext) private var context
    @Query private var marks: [TitleMark]
    @Query(sort: \UserList.updated, order: .reverse) private var lists: [UserList]
    @AppStorage private var cutID: String
    @State private var newList = false

    init(ref: String) {
        self.ref = ref
        _marks = Query(filter: #Predicate<TitleMark> { $0.ref == ref })
        _cutID = AppStorage(wrappedValue: "", "cut.\(ref)")
    }

    var body: some View {
        if let title = Catalog.shared.title(ref: ref) {
            page(title)
        } else {
            ContentUnavailableView("This page could not be found.", systemImage: "film")
        }
    }

    private func page(_ title: Title) -> some View {
        let book = Catalog.shared.book(title)
        let details = Catalog.shared.details(title)
        let mark = marks.first
        return ScrollViewReader { proxy in
            ScrollView {
                VStack(alignment: .leading, spacing: 34) {
                    Backdrop(title: title)
                    VStack(alignment: .leading, spacing: 34) {
                        Header(title: title, details: details)
                        Actions(title: title, mark: mark, hasFacts: book != nil)
                        Text(Catalog.shared.overview(title))
                            .font(.body)
                            .foregroundStyle(.white.opacity(0.86))
                            .fixedSize(horizontal: false, vertical: true)
                        Ratings(stats: Catalog.shared.stats(title), yours: mark?.rating)
                        if let book {
                            FactsSection(title: title, book: book, cutID: $cutID) { id in
                                withAnimation(.smooth) { proxy.scrollTo("fact-\(id)", anchor: .top) }
                            }
                        } else {
                            FactsSoon()
                        }
                        if let details {
                            Credits(details: details)
                        }
                        Reviews(reviews: Catalog.shared.reviews(title))
                        MemberListsWith(lists: Catalog.shared.lists(with: title))
                    }
                    .padding(.horizontal, 20)
                    Shelf(title: String(localized: "Similar titles"), code: "▸ 09A", titles: Catalog.shared.similar(title), source: "similar-\(title.id)")
                }
                .padding(.bottom, 40)
            }
            .scrollIndicators(.hidden)
            .ignoresSafeArea(edges: .top)
        }
        .background { Glow(theme: title.theme, height: 700) }
        .environment(\.theme, title.theme)
        .tint(title.theme.signal)
        .navigationTitle(title.name)
        .navigationBarTitleDisplayMode(.inline)
        .toolbarMinimizationBehavior(.onScrollDown, for: .navigationBar)
        .toolbar {
            ToolbarItem(placement: .topBarPinnedTrailing) {
                ShareLink(item: Image(title.posterImage), preview: SharePreview(title.name, image: Image(title.posterImage)))
            }
            ToolbarItem(placement: .topBarTrailing) {
                Menu {
                    Section("Add to list") {
                        ForEach(lists) { list in
                            Button {
                                toggle(title, in: list)
                            } label: {
                                if list.items.contains(title.ref) {
                                    Label(list.displayName, systemImage: "checkmark")
                                } else {
                                    Text(list.displayName)
                                }
                            }
                        }
                    }
                    Button("New list", systemImage: "plus") { newList = true }
                } label: {
                    Label("Add to list", systemImage: "text.badge.plus")
                }
            }
            .visibilityPriority(.low)
        }
        .sheet(isPresented: $newList) {
            ListEditor(list: nil, firstItem: title.ref)
        }
    }

    private func toggle(_ title: Title, in list: UserList) {
        if let i = list.items.firstIndex(of: title.ref) {
            list.items.remove(at: i)
        } else {
            list.items.append(title.ref)
            app.say(String(localized: "Added to “\(list.displayName)”."))
        }
        list.updated = .now
    }
}

/// The title's drawing across the top of the page, fading into the base.
private struct Backdrop: View {
    let title: Title

    var body: some View {
        Group {
            if let art = title.artImage {
                Image(art).resizable().scaledToFill()
            } else {
                LinearGradient(colors: [Color(hex: title.palette.tint), Color(hex: title.palette.surface)], startPoint: .top, endPoint: .bottom)
            }
        }
        .frame(height: 420)
        .frame(maxWidth: .infinity)
        .clipped()
        // The drawing melts into the light behind it instead of ending at an edge.
        .mask {
            LinearGradient(stops: [.init(color: .black, location: 0), .init(color: .black, location: 0.45), .init(color: .clear, location: 1)], startPoint: .top, endPoint: .bottom)
        }
        .padding(.bottom, -170)
        .accessibilityHidden(true)
    }
}

private struct Header: View {
    let title: Title
    let details: Details?

    var body: some View {
        let runtime = Catalog.shared.runtime(title)
        HStack(alignment: .bottom, spacing: 18) {
            PosterImage(title: title, corner: 8)
                .frame(width: 118)
                .shadow(color: .black.opacity(0.6), radius: 18, y: 12)
            VStack(alignment: .leading, spacing: 8) {
                Text(title.name)
                    .font(.display(title.name.count > 18 ? .title2 : .largeTitle))
                    .lineLimit(3)
                    .minimumScaleFactor(0.7)
                    .accessibilityAddTraits(.isHeader)
                Text(([title.year] + (runtime.map { [String(localized: "\($0) min")] } ?? [])).joined(separator: " · "))
                    .font(.mono(.footnote))
                    .foregroundStyle(Color.text2)
                if !title.makers.isEmpty {
                    VStack(alignment: .leading, spacing: 2) {
                        Text(title.kind == .movie ? "Directed by" : "Created by")
                            .font(.mono(.caption2))
                            .foregroundStyle(Color.text3)
                        ForEach(title.makers) { p in
                            NavigationLink(value: Route.person(p.key)) {
                                Text(p.name).font(.subheadline.weight(.semibold))
                            }
                            .buttonStyle(.plain)
                        }
                    }
                }
                FlowGenres(title: title)
            }
        }
        .padding(.top, 8)
    }
}

private struct FlowGenres: View {
    let title: Title
    var body: some View {
        HStack(spacing: 6) {
            ForEach(title.genres.prefix(3), id: \.self) { g in
                Text(Catalog.shared.genreName(g))
                    .font(.caption.weight(.medium))
                    .padding(.horizontal, 9)
                    .padding(.vertical, 4)
                    .background(.white.opacity(0.08), in: .capsule)
            }
        }
    }
}

/// Watched, liked, on the watchlist, your rating; log it; watch along with it.
private struct Actions: View {
    let title: Title
    let mark: TitleMark?
    let hasFacts: Bool
    @Environment(AppModel.self) private var app
    @Environment(\.modelContext) private var context
    @Environment(\.theme) private var theme
    @Namespace private var glass

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            GlassEffectContainer(spacing: 10) {
                HStack(spacing: 10) {
                    toggle(mark?.watched == true, on: "Watched", off: "Watch", symbol: "eye", id: "w") { context.toggleWatched(title.ref) }
                    toggle(mark?.liked == true, on: "Liked", off: "Like", symbol: "heart", id: "l") { context.toggleLiked(title.ref) }
                    toggle(mark?.onWatchlist == true, on: "On watchlist", off: "Watchlist", symbol: "clock", id: "wl") { context.toggleWatchlist(title.ref) }
                }
            }
            HStack(spacing: 14) {
                VStack(alignment: .leading, spacing: 4) {
                    Text(mark?.rating == nil ? "Rate" : "Your rating")
                        .font(.mono(.caption2))
                        .foregroundStyle(Color.text3)
                    RatingControl(value: Binding { mark?.rating ?? 0 } set: { context.rate(title.ref, $0 > 0 ? $0 : nil) }, size: 26)
                }
                Spacer()
            }
            HStack(spacing: 10) {
                Button {
                    app.log = LogRequest(ref: title.ref)
                } label: {
                    Label("Log", systemImage: "plus")
                        .font(.headline)
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 4)
                }
                .buttonStyle(.glassProminent)
                .foregroundStyle(theme.onSignal)
                if hasFacts {
                    Button {
                        app.watching = title.ref
                    } label: {
                        Label("Watch-along", systemImage: "play.fill")
                            .font(.headline)
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 4)
                    }
                    .buttonStyle(.glass)
                }
            }
        }
        .sensoryFeedback(.selection, trigger: mark?.watched)
        .sensoryFeedback(.selection, trigger: mark?.liked)
        .sensoryFeedback(.selection, trigger: mark?.onWatchlist)
    }

    private func toggle(_ isOn: Bool, on: LocalizedStringKey, off: LocalizedStringKey, symbol: String, id: String, action: @escaping () -> Void) -> some View {
        Button(action: { withAnimation(.smooth) { action() } }) {
            VStack(spacing: 5) {
                Image(systemName: isOn ? "\(symbol).fill" : symbol)
                    .font(.title3)
                    .symbolEffect(.bounce, value: isOn)
                    .foregroundStyle(isOn ? theme.signal : .white)
                Text(isOn ? on : off)
                    .font(.caption2.weight(.semibold))
                    .lineLimit(1)
                    .minimumScaleFactor(0.8)
            }
            .frame(maxWidth: .infinity)
            .padding(.vertical, 12)
            .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .glassEffect(isOn ? .regular.tint(theme.signal.opacity(0.28)).interactive() : .regular.interactive(), in: .rect(cornerRadius: 18))
        .glassEffectID(id, in: glass)
        .accessibilityAddTraits(isOn ? .isSelected : [])
    }
}

/// The members' ratings: the average, a histogram of half stars and how many watched, reviewed and listed it.
private struct Ratings: View {
    let stats: Stats
    let yours: Double?
    @Environment(\.theme) private var theme

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            SectionHead(title: String(localized: "Ratings"), code: "▸ 05A")
            HStack(alignment: .bottom, spacing: 18) {
                VStack(alignment: .leading, spacing: 4) {
                    Text(stats.average.oneDecimal)
                        .font(.system(size: 44, weight: .heavy).width(.expanded))
                    Stars(value: (stats.average * 2).rounded() / 2, size: 12)
                }
                Chart {
                    ForEach(Array(stats.bins.enumerated()), id: \.offset) { i, v in
                        BarMark(x: .value("Stars", Double(i + 1) / 2), y: .value("Share", v), width: .ratio(0.82))
                            .foregroundStyle(yours == Double(i + 1) / 2 ? theme.signal : .white.opacity(0.28))
                            .clipShape(.rect(cornerRadius: 2))
                    }
                }
                .chartXAxis(.hidden)
                .chartYAxis(.hidden)
                .frame(height: 64)
                .accessibilityLabel(Text("Ratings distribution"))
            }
            HStack(spacing: 22) {
                count(stats.watched, "watched")
                count(stats.reviews, "reviews")
                count(stats.lists, "lists")
            }
        }
    }

    private func count(_ n: Int, _ label: LocalizedStringKey) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(n.compact).font(.mono(.headline, weight: .semibold))
            Text(label).font(.caption).foregroundStyle(Color.text2)
        }
        .accessibilityElement(children: .combine)
    }
}

private struct FactsSoon: View {
    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            SectionHead(title: String(localized: "Facts"), code: "▸ 06A")
            Text("Facts for this title are in the works. Each one appears here once it is tied to a scene and checked against a source.")
                .font(.subheadline)
                .foregroundStyle(Color.text2)
        }
    }
}

/// Cast, crew and awards, for titles that have full credits.
private struct Credits: View {
    let details: Details
    @Environment(\.theme) private var theme

    var body: some View {
        VStack(alignment: .leading, spacing: 26) {
            if !details.cast.isEmpty {
                VStack(alignment: .leading, spacing: 12) {
                    SectionHead(title: String(localized: "Cast"), code: "▸ 07A")
                    ScrollView(.horizontal) {
                        HStack(spacing: 10) {
                            ForEach(details.cast, id: \.person.key) { c in
                                NavigationLink(value: Route.person(c.person.key)) {
                                    VStack(alignment: .leading, spacing: 3) {
                                        Text(c.person.name).font(.subheadline.weight(.semibold))
                                        Text(c.role).font(.caption).foregroundStyle(Color.text2)
                                    }
                                    .padding(12)
                                    .frame(width: 150, alignment: .leading)
                                    .background(theme.surface.opacity(0.8), in: .rect(cornerRadius: 14))
                                }
                                .buttonStyle(.plain)
                            }
                        }
                    }
                    .scrollIndicators(.hidden)
                }
            }
            if !details.credits.isEmpty {
                VStack(alignment: .leading, spacing: 10) {
                    SectionHead(title: String(localized: "Crew"), code: "▸ 07B")
                    Grid(alignment: .leadingFirstTextBaseline, horizontalSpacing: 14, verticalSpacing: 8) {
                        ForEach(details.credits, id: \.role) { c in
                            GridRow {
                                Text(c.role).font(.mono(.caption2)).foregroundStyle(Color.text3)
                                Text(RichText.attributed(c.text)).font(.subheadline)
                            }
                        }
                    }
                }
            }
            if !details.awards.isEmpty {
                VStack(alignment: .leading, spacing: 12) {
                    SectionHead(title: String(localized: "Awards"), code: "▸ 07C")
                    ForEach(details.awards, id: \.heading) { a in
                        HStack(alignment: .top, spacing: 14) {
                            VStack(spacing: 0) {
                                Text(a.big).font(.system(size: 34, weight: .heavy).width(.expanded)).foregroundStyle(theme.signal)
                                Text(a.small).font(.mono(.caption2)).foregroundStyle(Color.text2)
                            }
                            .frame(width: 76)
                            VStack(alignment: .leading, spacing: 4) {
                                Text(a.heading).font(.mono(.caption2)).foregroundStyle(Color.text3)
                                Text(a.gist).font(.subheadline)
                            }
                        }
                        .accessibilityElement(children: .combine)
                    }
                }
            }
        }
    }
}

/// The members' reviews, the most liked first. Spoilers stay hidden until you ask.
private struct Reviews: View {
    let reviews: [Review]
    @State private var shown: Set<String> = []
    @Environment(\.theme) private var theme

    var body: some View {
        if !reviews.isEmpty {
            VStack(alignment: .leading, spacing: 14) {
                SectionHead(title: String(localized: "Popular reviews"), code: "▸ 08A")
                ForEach(reviews) { r in
                    VStack(alignment: .leading, spacing: 10) {
                        HStack(spacing: 10) {
                            Avatar(name: r.by.name, hue: r.by.hue, size: 28)
                            Text(r.by.name).font(.subheadline.weight(.semibold))
                            if let rating = r.rating { Stars(value: rating, size: 10) }
                            if r.liked { Image(systemName: "heart.fill").font(.caption2).foregroundStyle(.pink) }
                            Spacer()
                            Label("\(r.likes)", systemImage: "heart").font(.caption).foregroundStyle(Color.text2)
                        }
                        if r.spoiler && !shown.contains(r.id) {
                            Button {
                                withAnimation(.smooth) { _ = shown.insert(r.id) }
                            } label: {
                                Text(r.text)
                                    .font(.subheadline)
                                    .blur(radius: 6)
                                    .overlay { Text("Spoiler · show").font(.caption.weight(.semibold)).padding(.horizontal, 12).padding(.vertical, 7).glassEffect(.regular, in: .capsule) }
                            }
                            .buttonStyle(.plain)
                            .accessibilityLabel(Text("Spoiler · show"))
                        } else {
                            Text(r.text).font(.subheadline)
                        }
                    }
                    .padding(16)
                    .background(theme.surface.opacity(0.7), in: .rect(cornerRadius: 18))
                }
            }
        }
    }
}

private struct MemberListsWith: View {
    let lists: [MemberList]

    var body: some View {
        if !lists.isEmpty {
            VStack(alignment: .leading, spacing: 14) {
                SectionHead(title: String(localized: "Lists with this title"), code: "▸ 08B")
                ForEach(lists) { l in
                    NavigationLink(value: Route.memberList(l.id)) {
                        ListRow(name: l.name, by: l.by.name, count: l.items.count, posters: l.items)
                    }
                    .buttonStyle(.plain)
                }
            }
        }
    }
}
