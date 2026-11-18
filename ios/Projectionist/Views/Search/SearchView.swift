import SwiftUI

/// Search: films, series and people, ignoring Turkish letters ("eskiya" finds Eşkıya). Before you type, browse by
/// genre.
struct SearchView: View {
    @State private var query = ""

    var body: some View {
        let found = Catalog.shared.search(query)
        ScrollView {
            VStack(alignment: .leading, spacing: 26) {
                if query.isEmpty {
                    browse
                } else if found.titles.isEmpty && found.people.isEmpty {
                    ContentUnavailableView {
                        Label("No results", systemImage: "magnifyingglass")
                    } description: {
                        Text("You can search without Turkish letters too: “eskiya”.")
                    }
                } else {
                    if !found.people.isEmpty {
                        VStack(alignment: .leading, spacing: 10) {
                            SectionHead(title: String(localized: "People"))
                            ForEach(found.people, id: \.person.key) { p in
                                NavigationLink(value: Route.person(p.person.key)) {
                                    HStack(spacing: 12) {
                                        Avatar(name: p.person.name, hue: Double(abs(p.person.key.hashValue) % 360), size: 36)
                                        VStack(alignment: .leading, spacing: 2) {
                                            Text(p.person.name).font(.headline)
                                            Text(p.known).font(.caption).foregroundStyle(Color.text2).lineLimit(1)
                                        }
                                        Spacer()
                                        Image(systemName: "chevron.right").font(.footnote).foregroundStyle(Color.text3)
                                    }
                                    .padding(12)
                                    .background(.white.opacity(0.05), in: .rect(cornerRadius: 14))
                                }
                                .buttonStyle(.plain)
                            }
                        }
                    }
                    if !found.titles.isEmpty {
                        VStack(alignment: .leading, spacing: 12) {
                            SectionHead(title: String(localized: "Titles"))
                            PosterGrid(titles: found.titles, source: "search")
                        }
                    }
                }
            }
            .padding(20)
        }
        .scrollDismissesKeyboard(.immediately)
        .background { Glow(theme: .neutral, height: 360) }
        .navigationTitle("Search")
        .searchable(text: $query, prompt: Text("Search films, series or people"))
        .searchToolbarBehavior(.minimize)
    }

    private var browse: some View {
        let catalog = Catalog.shared
        let genres = Array(Set(catalog.titles.flatMap(\.genres))).sorted { catalog.genreName($0).localizedCompare(catalog.genreName($1)) == .orderedAscending }
        return VStack(alignment: .leading, spacing: 26) {
            ForEach(genres, id: \.self) { g in
                let titles = catalog.titles.filter { $0.genres.contains(g) }
                if titles.count >= 3 {
                    VStack(alignment: .leading, spacing: 12) {
                        SectionHead(title: catalog.genreName(g), subtitle: String(localized: "\(titles.count) titles"))
                        ScrollView(.horizontal) {
                            LazyHStack(spacing: 12) {
                                ForEach(titles) { t in
                                    TitleLink(title: t, source: "genre-\(g):\(t.id)") {
                                        PosterCard(title: t, width: 96)
                                    }
                                }
                            }
                        }
                        .scrollIndicators(.hidden)
                    }
                }
            }
        }
    }
}

/// A person's titles: what they directed or created, or played in.
struct PersonView: View {
    let key: String

    var body: some View {
        if let found = Catalog.shared.person(key) {
            ScrollView {
                PosterGrid(titles: found.titles, source: "person-\(key)").padding(20)
            }
            .background { Glow(theme: found.titles.first?.theme ?? .neutral, height: 380) }
            .navigationTitle(found.person.name)
            .toolbarTitleDisplayMode(.inlineLarge)
        } else {
            ContentUnavailableView("This page could not be found.", systemImage: "person")
        }
    }
}
