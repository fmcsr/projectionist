import SwiftData
import SwiftUI

/// Your diary: what you watched, month by month, newest first. Swipe to edit or delete; tap to open the title.
struct DiaryView: View {
    @Query(sort: [SortDescriptor(\DiaryEntry.day, order: .reverse), SortDescriptor(\DiaryEntry.created, order: .reverse)]) private var entries: [DiaryEntry]
    @Environment(AppModel.self) private var app
    @Environment(\.modelContext) private var context

    var body: some View {
        let months = Dictionary(grouping: entries) { Calendar.current.dateInterval(of: .month, for: $0.day)?.start ?? $0.day }
            .sorted { $0.key > $1.key }
        List {
            if entries.isEmpty {
                ContentUnavailableView {
                    Label("Nothing logged yet", systemImage: "book.closed")
                } description: {
                    Text("Use the + tab to log your first film.")
                } actions: {
                    Button("Log a film") { app.log = LogRequest() }
                        .buttonStyle(.glassProminent)
                }
                .listRowBackground(Color.clear)
            }
            ForEach(months, id: \.key) { month, items in
                Section {
                    ForEach(items) { e in
                        DiaryRow(entry: e)
                            .swipeActions(edge: .trailing) {
                                Button("Delete", systemImage: "trash", role: .destructive) {
                                    context.delete(e)
                                    app.say(String(localized: "Entry deleted."))
                                }
                                Button("Edit", systemImage: "pencil") {
                                    app.log = LogRequest(ref: e.ref, entryID: e.id)
                                }
                                .tint(.indigo)
                            }
                    }
                } header: {
                    Text(month.formatted(.dateTime.month(.wide).year()).uppercased(with: Lang.current.locale))
                        .font(.mono(.caption, weight: .semibold))
                        .tracking(2)
                        .foregroundStyle(Color.text2)
                }
            }
        }
        .listStyle(.plain)
        .scrollContentBackground(.hidden)
        .background { Glow(theme: .neutral, height: 380) }
        .navigationTitle("Diary")
        .toolbarTitleDisplayMode(.inlineLarge)
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                Button("Log", systemImage: "plus") { app.log = LogRequest() }
            }
        }
    }
}

private struct DiaryRow: View {
    let entry: DiaryEntry

    var body: some View {
        if let t = Catalog.shared.title(ref: entry.ref) {
            NavigationLink(value: Route.title(t.ref)) {
                HStack(alignment: .center, spacing: 14) {
                    VStack(spacing: 0) {
                        Text(entry.day.formatted(.dateTime.day()))
                            .font(.system(size: 26, weight: .heavy).width(.expanded))
                        Text(entry.day.formatted(.dateTime.weekday(.abbreviated)).uppercased(with: Lang.current.locale))
                            .font(.mono(.caption2))
                            .foregroundStyle(Color.text3)
                    }
                    .frame(width: 44)
                    PosterImage(title: t, corner: 4).frame(width: 46)
                    VStack(alignment: .leading, spacing: 5) {
                        Text(t.name).font(.headline).lineLimit(1)
                        Text(([t.year] + [Catalog.shared.cutName(entry.ref, entry.cut)?.uppercased(with: Lang.current.locale)].compactMap { $0 }).joined(separator: " · "))
                            .font(.mono(.caption2))
                            .foregroundStyle(Color.text2)
                            .lineLimit(1)
                        HStack(spacing: 8) {
                            if let r = entry.rating { Stars(value: r, size: 11).environment(\.theme, t.theme) }
                            if entry.liked { Image(systemName: "heart.fill").foregroundStyle(.pink).accessibilityLabel(Text("Liked")) }
                            if entry.rewatch { Image(systemName: "arrow.trianglehead.2.clockwise").accessibilityLabel(Text("Rewatched")) }
                            if entry.reviewText != nil { Image(systemName: "text.alignleft").accessibilityLabel(Text("Reviewed")) }
                        }
                        .font(.caption2)
                        .foregroundStyle(Color.text2)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .layoutPriority(1)
                }
                .padding(.vertical, 4)
            }
            .listRowBackground(Color.clear)
            .listRowSeparatorTint(.white.opacity(0.08))
        }
    }
}
