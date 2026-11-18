import SwiftUI

/// Search: films, series and people, ignoring Turkish letters ("eskiya" finds Eşkıya). Before you type, browse by
/// genre. The field is the only thing at the top: no title, no navigation bar.
struct SearchView: View {
    @State private var query = ""
    @FocusState private var focused: Bool

    var body: some View {
        let found = Catalog.shared.search(query)
        ScrollView(.vertical) {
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
                                        Avatar(name: p.person.name, hue: Double(p.person.key.unicodeScalars.reduce(0) { $0 + Int($1.value) } % 360), size: 36)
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
            .padding(.horizontal, 20)
            .padding(.top, 8)
            .padding(.bottom, 20)
        }
        .scrollIndicators(.hidden)
        // Dragging the results puts the keyboard away; typing never does.
        .scrollDismissesKeyboard(.interactively)
        .safeAreaInset(edge: .top, spacing: 0) {
            SearchField(text: $query, focused: $focused)
                .padding(.horizontal, 16)
                .padding(.top, 2)
                .padding(.bottom, 6)
        }
        .background { Glow(theme: .neutral, height: 360) }
        .statusBarScrim()
        .toolbar(.hidden, for: .navigationBar)
        .navigationTitle("Search")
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

/// The search field: a capsule of glass across the top. While you search, a close button comes out of its glass;
/// it clears the search and puts the keyboard away.
struct SearchField: View {
    @Binding var text: String
    var focused: FocusState<Bool>.Binding
    @Namespace private var glass

    var body: some View {
        let active = focused.wrappedValue || !text.isEmpty
        GlassEffectContainer(spacing: 10) {
            HStack(spacing: 10) {
                HStack(spacing: 8) {
                    Image(systemName: "magnifyingglass")
                        .foregroundStyle(Color.text2)
                        .accessibilityHidden(true)
                    TextField("Search films, series or people", text: $text)
                        .focused(focused)
                        .submitLabel(.search)
                        .autocorrectionDisabled()
                        .textInputAutocapitalization(.never)
                        .onSubmit { focused.wrappedValue = false }
                    if !text.isEmpty {
                        Button {
                            text = ""
                        } label: {
                            Label("Clear", systemImage: "xmark.circle.fill")
                                .labelStyle(.iconOnly)
                                .foregroundStyle(Color.text2)
                        }
                        .buttonStyle(.plain)
                    }
                }
                .padding(.horizontal, 15)
                .frame(height: 46)
                .contentShape(.capsule)
                .onTapGesture { focused.wrappedValue = true }
                .glassEffect(.regular.interactive(), in: .capsule)
                .glassEffectID("field", in: glass)
                if active {
                    Button {
                        text = ""
                        focused.wrappedValue = false
                    } label: {
                        Label("Cancel", systemImage: "xmark")
                            .labelStyle(.iconOnly)
                            .font(.headline)
                            .frame(width: 46, height: 46)
                            .contentShape(.circle)
                    }
                    .buttonStyle(.plain)
                    .glassEffect(.regular.interactive(), in: .circle)
                    .glassEffectID("close", in: glass)
                }
            }
        }
        .animation(.smooth(duration: 0.35), value: active)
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
