import Charts
import SwiftData
import SwiftUI

/// Your profile: who you are, your numbers, four favorites, how you rate, what you watched lately, your watchlist and
/// what you liked.
struct ProfileView: View {
    @Environment(\.modelContext) private var context
    @Query private var profiles: [Profile]
    @Query private var marks: [TitleMark]
    @Query(sort: [SortDescriptor(\DiaryEntry.day, order: .reverse)]) private var diary: [DiaryEntry]
    @Query(sort: \UserList.updated, order: .reverse) private var lists: [UserList]
    @State private var picking = false

    var body: some View {
        let p = profiles.first
        let watched = marks.filter(\.watched).count
        let year = Calendar.current.component(.year, from: .now)
        let thisYear = diary.filter { Calendar.current.component(.year, from: $0.day) == year }.count
        ScrollView {
            VStack(alignment: .leading, spacing: 30) {
                if let p {
                    header(p)
                    GlassEffectContainer(spacing: 8) {
                        HStack(spacing: 8) {
                            stat((p.watchedBefore + watched).compact, String(localized: "stat.films", defaultValue: "Films"))
                            stat(max(p.thisYear, thisYear).compact, String(localized: "stat.year", defaultValue: "This year"))
                            stat(lists.count.compact, String(localized: "stat.lists", defaultValue: "Lists"))
                            stat(p.following.compact, String(localized: "stat.following", defaultValue: "Following"))
                            stat(p.followers.compact, String(localized: "stat.followers", defaultValue: "Followers"))
                        }
                    }
                    .padding(.horizontal, 20)
                    favorites(p)
                }
                yourLists
                ratings
                shelf(String(localized: "Recent activity"), "▸ 04P", diary.prefix(8).compactMap { Catalog.shared.title(ref: $0.ref) }, "recent")
                shelf(String(localized: "Your watchlist"), "▸ 05P", marks.filter(\.onWatchlist).sorted { ($0.watchlistedAt ?? .distantPast) > ($1.watchlistedAt ?? .distantPast) }.compactMap { Catalog.shared.title(ref: $0.ref) }, "watchlist")
                shelf(String(localized: "Films you liked"), "▸ 06P", marks.filter(\.liked).sorted { ($0.likedAt ?? .distantPast) > ($1.likedAt ?? .distantPast) }.compactMap { Catalog.shared.title(ref: $0.ref) }, "liked")
            }
            .padding(.top, 8)
            .padding(.bottom, 20)
        }
        .scrollIndicators(.hidden)
        .background { Glow(theme: .neutral, height: 420) }
        // The name sits in the header instead of a navigation bar, so nothing thick stays at the top.
        .statusBarScrim()
        .toolbar(.hidden, for: .navigationBar)
        .navigationTitle(p?.name ?? String(localized: "Profile"))
        .sheet(isPresented: $picking) {
            NavigationStack {
                TitlePicker { t in
                    if let p, !p.favorites.contains(t.ref), p.favorites.count < 4 { p.favorites.append(t.ref) }
                    picking = false
                }
                .navigationTitle("Pick a favorite film")
                .toolbar {
                    ToolbarItem(placement: .cancellationAction) { Button("Cancel", systemImage: "xmark", role: .cancel) { picking = false } }
                }
            }
        }
    }

    private func header(_ p: Profile) -> some View {
        HStack(alignment: .center, spacing: 16) {
            Avatar(name: p.name, hue: p.hue, size: 68)
            VStack(alignment: .leading, spacing: 3) {
                Text(p.name)
                    .font(.display(.title2))
                    .lineLimit(1)
                    .minimumScaleFactor(0.7)
                    .accessibilityAddTraits(.isHeader)
                HStack(spacing: 10) {
                    Text(verbatim: "@\(p.handle)").font(.mono(.footnote))
                    if !p.displayCity.isEmpty {
                        Label(p.displayCity, systemImage: "mappin").font(.footnote)
                    }
                }
                .foregroundStyle(Color.text2)
                Text(p.displayBio).font(.subheadline)
            }
        }
        .padding(.horizontal, 20)
    }

    private func stat(_ value: String, _ label: String) -> some View {
        VStack(spacing: 3) {
            Text(value).font(.system(.headline, design: .default, weight: .heavy).width(.expanded)).lineLimit(1).minimumScaleFactor(0.7)
            Text(label).font(.caption2).foregroundStyle(Color.text2).lineLimit(1).minimumScaleFactor(0.7)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 12)
        .glassEffect(.regular, in: .rect(cornerRadius: 16))
        .accessibilityElement(children: .combine)
    }

    private func favorites(_ p: Profile) -> some View {
        VStack(alignment: .leading, spacing: 14) {
            SectionHead(title: String(localized: "Favorite films"), code: "▸ 02P")
            HStack(spacing: 12) {
                ForEach(0..<4, id: \.self) { i in
                    if i < p.favorites.count, let t = Catalog.shared.title(ref: p.favorites[i]) {
                        TitleLink(title: t, source: "fav:\(t.id)") {
                            PosterImage(title: t).shadow(color: .black.opacity(0.5), radius: 8, y: 6)
                        }
                        .contextMenu {
                            Button("Remove \(t.name) from favorites", systemImage: "minus.circle", role: .destructive) {
                                p.favorites.removeAll { $0 == t.ref }
                            }
                        }
                    } else {
                        Button {
                            picking = true
                        } label: {
                            RoundedRectangle(cornerRadius: 6)
                                .strokeBorder(.white.opacity(0.18), style: StrokeStyle(lineWidth: 1, dash: [4, 4]))
                                .aspectRatio(2 / 3, contentMode: .fit)
                                .overlay { Image(systemName: "plus").foregroundStyle(Color.text2) }
                        }
                        .buttonStyle(.plain)
                        .accessibilityLabel(Text("Add a favorite"))
                    }
                }
            }
        }
        .padding(.horizontal, 20)
    }

    /// Your lists, the latest first; all of them, and the members' lists, one tap away.
    private var yourLists: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(alignment: .lastTextBaseline) {
                SectionHead(title: String(localized: "Your lists"), code: "▸ 03P")
                NavigationLink(value: Route.lists) {
                    Text("All lists").font(.subheadline.weight(.semibold))
                }
                .fixedSize()
            }
            ForEach(lists.prefix(3)) { l in
                NavigationLink(value: Route.myList(l.id)) {
                    ListRow(name: l.displayName, by: nil, count: l.items.count, posters: l.titles, ranked: l.ranked)
                }
                .buttonStyle(.plain)
            }
        }
        .padding(.horizontal, 20)
    }

    /// How you rate: half-star bins of the titles you rated.
    private var ratings: some View {
        let rated = marks.compactMap(\.rating)
        return VStack(alignment: .leading, spacing: 14) {
            SectionHead(title: String(localized: "Ratings"), code: "▸ 03P", subtitle: rated.isEmpty ? nil : String(localized: "\(rated.count) rated"))
            Chart {
                ForEach(1...10, id: \.self) { i in
                    let v = Double(i) / 2
                    BarMark(x: .value("Stars", v), y: .value("Titles", rated.filter { $0 == v }.count), width: .ratio(0.8))
                        .foregroundStyle(LinearGradient(colors: [Color(hex: "#9aa8ff"), Color(hex: "#2b3a8a")], startPoint: .top, endPoint: .bottom))
                        .clipShape(.rect(cornerRadius: 3))
                }
            }
            .chartXAxis {
                AxisMarks(values: [0.5, 1, 2, 3, 4, 5]) { v in
                    AxisValueLabel { if let d = v.as(Double.self) { Text(d == 0.5 ? "½" : "\(Int(d))★") } }
                }
            }
            .chartYAxis(.hidden)
            .frame(height: 110)
        }
        .padding(.horizontal, 20)
    }

    @ViewBuilder private func shelf(_ title: String, _ code: String, _ titles: [Title], _ source: String) -> some View {
        if !titles.isEmpty {
            Shelf(title: title, code: code, titles: titles, source: source)
        }
    }
}
