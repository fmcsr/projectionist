import SwiftData
import SwiftUI

/// Logging what you watched: the day, the cut, your rating, like, rewatch and a review. Opened from a title, from the
/// prominent tab (pick a title first) or from the diary to edit an entry. Leaving with unsaved changes asks first.
struct LogSheet: View {
    let request: LogRequest
    @Environment(\.dismiss) private var dismiss
    @Environment(\.modelContext) private var context
    @Environment(AppModel.self) private var app
    @State private var ref: String?
    @State private var draft = Draft()
    @State private var original = Draft()
    @State private var askDelete = false
    @FocusState private var writing: Bool

    struct Draft: Equatable {
        var day = Date.now
        var time: String?
        var cut: String?
        var rating: Double = 0
        var liked = false
        var rewatch = false
        var review = ""
        var spoiler = false
    }

    private var entry: DiaryEntry? {
        guard let id = request.entryID else { return nil }
        return try? context.fetch(FetchDescriptor<DiaryEntry>(predicate: #Predicate { $0.id == id })).first
    }

    var body: some View {
        NavigationStack {
            Group {
                if let ref, let title = Catalog.shared.title(ref: ref) {
                    form(title)
                } else {
                    TitlePicker { picked in
                        withAnimation(.smooth) { choose(picked.ref) }
                    }
                }
            }
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel", systemImage: "xmark", role: .cancel) { dismiss() }
                }
                if ref != nil {
                    ToolbarItem(placement: .confirmationAction) {
                        Button("Save", systemImage: "checkmark", role: .confirm) { save() }
                    }
                }
            }
        }
        .tint(ref.flatMap { Catalog.shared.title(ref: $0)?.theme.signal })
        .dismissalConfirmationDialog("Discard your changes?", shouldPresent: ref != nil && draft != original) {
            Button("Discard", role: .destructive) { dismiss() }
        }
        .onAppear {
            if let e = entry {
                ref = e.ref
                draft = Draft(day: e.day, time: e.time, cut: e.cut, rating: e.rating ?? 0, liked: e.liked, rewatch: e.rewatch, review: e.reviewText ?? "", spoiler: e.spoiler)
                original = draft
            } else if let r = request.ref {
                choose(r)
            }
        }
    }

    private func choose(_ r: String) {
        ref = r
        guard let t = Catalog.shared.title(ref: r) else { return }
        let mark = context.mark(r)
        var d = Draft()
        d.cut = Catalog.shared.book(t).map { $0.cut(UserDefaults.standard.string(forKey: "cut.\(r)")).id }
        d.rating = mark?.rating ?? 0
        d.rewatch = mark?.watched == true
        draft = d
        original = Draft(cut: d.cut)
    }

    private func form(_ title: Title) -> some View {
        let book = Catalog.shared.book(title)
        return ScrollView {
            VStack(alignment: .leading, spacing: 22) {
                HStack(alignment: .bottom, spacing: 16) {
                    PosterImage(title: title).frame(width: 84)
                    VStack(alignment: .leading, spacing: 6) {
                        Text(entry == nil ? "I watched…" : "Edit entry")
                            .font(.mono(.caption2))
                            .foregroundStyle(Color.text3)
                        Text(title.name).font(.display(.title2)).lineLimit(2).minimumScaleFactor(0.7)
                        Text(title.year).font(.mono(.footnote)).foregroundStyle(Color.text2)
                    }
                }

                Group {
                    DatePicker("Date", selection: $draft.day, in: ...Date.now, displayedComponents: .date)
                    if let book, book.cuts.count > 1 {
                        CutPicker(cuts: book.cuts, selection: Binding { draft.cut ?? book.defaultCut.id } set: { draft.cut = $0 })
                    }
                    VStack(alignment: .leading, spacing: 10) {
                        Text("Rating").font(.mono(.caption2)).foregroundStyle(Color.text3)
                        RatingControl(value: $draft.rating, size: 36)
                    }
                    GlassEffectContainer(spacing: 10) {
                        HStack(spacing: 10) {
                            Toggle(isOn: $draft.liked) {
                                Label("Liked it", systemImage: draft.liked ? "heart.fill" : "heart")
                            }
                            .toggleStyle(.button)
                            .buttonStyle(.glass)
                            .tint(draft.liked ? .pink : nil)
                            Toggle(isOn: $draft.rewatch) {
                                Label("Rewatch", systemImage: "arrow.trianglehead.2.clockwise")
                            }
                            .toggleStyle(.button)
                            .buttonStyle(.glass)
                        }
                    }
                    VStack(alignment: .leading, spacing: 10) {
                        Text("Review").font(.mono(.caption2)).foregroundStyle(Color.text3)
                        TextField("What did you think? (Optional)", text: $draft.review, axis: .vertical)
                            .lineLimit(4...12)
                            .textFieldStyle(.bordered)
                            .textInputBorderShape(.roundedRectangle)
                            .focused($writing)
                        if !draft.review.isEmpty {
                            Toggle("Contains spoilers", isOn: $draft.spoiler)
                        }
                    }
                }
                .environment(\.theme, title.theme)

                if entry != nil {
                    Button("Delete entry", systemImage: "trash", role: .destructive) { askDelete = true }
                        .buttonStyle(.glass)
                        .confirmationDialog("Delete this entry?", isPresented: $askDelete, titleVisibility: .visible) {
                            Button("Yes, delete", role: .destructive) { remove() }
                        }
                }
            }
            .padding(20)
        }
        .scrollDismissesKeyboard(.interactively)
        .background { Glow(theme: title.theme, height: 420) }
        .environment(\.theme, title.theme)
        .tint(title.theme.signal)
        .navigationTitle(entry == nil ? "Log" : "Edit entry")
        .navigationBarTitleDisplayMode(.inline)
    }

    private func save() {
        guard let ref, let title = Catalog.shared.title(ref: ref) else { return }
        let review = draft.review.trimmingCharacters(in: .whitespacesAndNewlines)
        let e = entry ?? DiaryEntry(ref: ref, day: draft.day)
        e.day = Calendar.current.date(bySettingHour: 12, minute: 0, second: 0, of: draft.day) ?? draft.day
        if entry == nil {
            e.time = draft.day.formatted(.dateTime.hour(.twoDigits(amPM: .omitted)).minute(.twoDigits))
        }
        e.cut = draft.cut
        e.rating = draft.rating > 0 ? draft.rating : nil
        e.liked = draft.liked
        e.rewatch = draft.rewatch
        if review != (original.review) || e.seedID == nil {
            e.review = review.isEmpty ? nil : review
            e.seedID = nil
        }
        e.spoiler = !review.isEmpty && draft.spoiler
        context.log(e)
        let cut = draft.cut.flatMap { Catalog.shared.cutName(ref, $0) }
        app.say(entry == nil ? String(localized: "Logged. \(title.name)\(cut.map { " · \($0)" } ?? "").") : String(localized: "Entry updated."))
        original = draft
        dismiss()
    }

    private func remove() {
        guard let e = entry else { return }
        context.delete(e)
        app.say(String(localized: "Entry deleted."))
        original = draft
        dismiss()
    }
}

/// Picking the title to log: your watchlist first, then what is popular, or search.
struct TitlePicker: View {
    let pick: (Title) -> Void
    @State private var query = ""
    @Query(filter: #Predicate<TitleMark> { $0.watchlistedAt != nil }, sort: \TitleMark.watchlistedAt, order: .reverse) private var watchlist: [TitleMark]

    var body: some View {
        List {
            if query.isEmpty {
                let saved = watchlist.compactMap { Catalog.shared.title(ref: $0.ref) }
                if !saved.isEmpty {
                    Section("From your watchlist") {
                        ForEach(saved) { row($0) }
                    }
                }
                Section("Popular") {
                    ForEach(Catalog.shared.home(.movie).popular + Catalog.shared.home(.tv).popular) { row($0) }
                }
            } else {
                let found = Catalog.shared.search(query).titles
                if found.isEmpty {
                    ContentUnavailableView.search(text: query)
                }
                ForEach(found) { row($0) }
            }
        }
        .listStyle(.insetGrouped)
        .scrollContentBackground(.hidden)
        .background(Color.base)
        .searchable(text: $query, placement: .navigationBarDrawer(displayMode: .always), prompt: Text("Search a film or series"))
        .navigationTitle("What did you watch?")
        .navigationBarTitleDisplayMode(.inline)
    }

    private func row(_ t: Title) -> some View {
        Button {
            pick(t)
        } label: {
            HStack(spacing: 12) {
                PosterImage(title: t, corner: 3).frame(width: 34)
                VStack(alignment: .leading, spacing: 2) {
                    Text(t.name).font(.body.weight(.semibold))
                    Text(([t.year] + t.makers.map(\.name)).joined(separator: " · "))
                        .font(.caption)
                        .foregroundStyle(Color.text2)
                }
            }
        }
        .buttonStyle(.plain)
    }
}

/// Half-star rating, as on Letterboxd: tap or drag along the stars; tapping your rating again takes it away.
/// VoiceOver adjusts it in half stars.
struct RatingControl: View {
    @Binding var value: Double
    var size: CGFloat = 30
    @Environment(\.theme) private var theme
    @State private var held: Double?
    @State private var width: CGFloat = 1

    var body: some View {
        let shown = held ?? value
        HStack(spacing: size * 0.14) {
            ForEach(0..<5) { i in
                let v = shown - Double(i)
                Image(systemName: v >= 1 ? "star.fill" : v >= 0.5 ? "star.leadinghalf.filled" : "star")
                    .font(.system(size: size, weight: .semibold))
                    .foregroundStyle(v >= 0.5 ? theme.signal : .white.opacity(0.28))
                    .symbolEffect(.bounce, value: v >= 0.5)
            }
        }
        .fixedSize()
        .onGeometryChange(for: CGFloat.self) { $0.size.width } action: { width = max(1, $0) }
        .contentShape(.rect)
        .gesture(
            DragGesture(minimumDistance: 0)
                .onChanged { g in held = stars(at: g.location.x) }
                .onEnded { g in
                    let v = stars(at: g.location.x)
                    value = abs(g.translation.width) < 4 && v == value ? 0 : v
                    held = nil
                }
        )
        .sensoryFeedback(.selection, trigger: held)
        .accessibilityElement()
        .accessibilityLabel(Text("Rating"))
        .accessibilityValue(value > 0 ? Text("\(value.formatted()) out of 5 stars") : Text("No rating"))
        .accessibilityAdjustableAction { direction in
            switch direction {
            case .increment: value = min(5, value + 0.5)
            case .decrement: value = max(0, value - 0.5)
            @unknown default: break
            }
        }
    }

    private func stars(at x: CGFloat) -> Double {
        let f = Double(min(1, max(0, x / width)))
        return max(0.5, (f * 10).rounded(.up) / 2)
    }
}
